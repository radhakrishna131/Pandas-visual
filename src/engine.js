// Deterministic DataFrame execution + row/cell provenance engine for Well-Structured DataFrames.

export const rowKey = (table, row) => `${table}:${row.id}`;

export const readPath = (parts, ref) => {
  if (!ref) return null;
  if (ref === '_idx') {
    const first = Object.values(parts).find(Boolean);
    return first?._idx ?? first?.id ?? null;
  }
  const [tbl, col] = ref.split('.');
  const row = parts[tbl];
  if (row == null) return null;
  if (col === '_idx') return row._idx ?? row.id ?? null;
  return row[col] ?? null;
};

function comboKey(parts) {
  return Object.keys(parts)
    .sort()
    .map((t) => (parts[t] ? rowKey(t, parts[t]) : `${t}:∅`))
    .join('+');
}

const AGGS = {
  count: (vals, allRows) => (allRows ? vals.length : vals.filter((v) => v != null).length),
  sum: (vals) => (vals.some((v) => v != null) ? vals.reduce((a, b) => a + (b ?? 0), 0) : null),
  mean: (vals) => {
    const valid = vals.filter((v) => v != null);
    return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  },
  avg: (vals) => AGGS.mean(vals),
  min: (vals) => vals.filter((v) => v != null).reduce((a, b) => (a == null || b < a ? b : a), null),
  max: (vals) => vals.filter((v) => v != null).reduce((a, b) => (a == null || b > a ? b : a), null),
  nunique: (vals) => new Set(vals.filter((v) => v != null)).size,
};

function normalizeRows(rawRows, customIdx) {
  return rawRows.map((r, i) => ({
    ...r,
    _idx: r._idx !== undefined ? r._idx : customIdx ? r[customIdx] : i,
  }));
}

function evalConcat(db, schema, query) {
  const { frames, axis = 0, ignoreIndex = false } = query.concat;
  const srcTables = frames;
  const baseMap = Object.fromEntries(frames.map((f) => [f, f]));
  const srcState = {};
  const matches = [];

  if (axis === 0) {
    const colMap = new Map();
    for (const f of frames) {
      for (const c of schema[f]?.columns || []) {
        if (!colMap.has(c.name)) colMap.set(c.name, { ...c, table: f, ref: `${f}.${c.name}`, label: c.label || c.name });
      }
    }
    const cols = [
      { table: 'idx', col: '_idx', as: '_idx', w: 46, isIndex: true, label: '', ref: '_idx' },
      ...[...colMap.values()].map((c) => ({ table: c.table, col: c.name, w: c.w || 72, fmt: c.fmt, ref: `${c.table}.${c.name}`, label: c.label || c.name })),
    ];
    const rows = [];
    let seq = 0;
    for (const f of frames) {
      for (const r of db[f].rows) {
        const idxVal = ignoreIndex ? seq : (r._idx ?? seq);
        const key = `cat:${f}:${r.id}`;
        const values = [
          idxVal,
          ...[...colMap.values()].map((c) => (c.name in r ? r[c.name] : null)),
        ];
        rows.push({
          key,
          parts: { [f]: r },
          sources: [rowKey(f, r)],
          values,
          gates: cols.map(() => undefined),
          merged: [],
          group: null,
          cut: null,
          band: null,
          win: null,
          get: (ref) => {
            if (ref === '_idx') return idxVal;
            const col = ref.includes('.') ? ref.split('.')[1] : ref;
            const i = cols.findIndex((c) => !c.isIndex && (c.col === col || c.as === col));
            return i >= 0 ? values[i] : null;
          },
        });
        srcState[rowKey(f, r)] = 'match';
        seq++;
      }
    }
    return {
      tables: srcTables,
      base: baseMap,
      columns: cols,
      rows,
      matches,
      probes: [],
      srcState,
      mergedInto: {},
      dropped: [],
      grouped: false,
      offset: 0,
      limit: null,
    };
  }

  // axis === 1: align by _idx across frames
  const allIdxs = [];
  const seenIdx = new Set();
  for (const f of frames) {
    for (const r of db[f].rows) {
      const iv = r._idx ?? r.id;
      if (!seenIdx.has(iv)) {
        seenIdx.add(iv);
        allIdxs.push(iv);
      }
    }
  }
  const cols = [{ table: 'idx', col: '_idx', as: '_idx', w: 50, isIndex: true, label: '', ref: '_idx' }];
  for (const f of frames) {
    for (const c of schema[f]?.columns || []) {
      cols.push({ table: f, col: c.name, w: c.w || 70, fmt: c.fmt, ref: `${f}.${c.name}`, label: c.label || c.name });
    }
  }
  const rows = allIdxs.map((iv) => {
    const parts = {};
    const sources = [];
    for (const f of frames) {
      const found = db[f].rows.find((r) => (r._idx ?? r.id) === iv) || null;
      parts[f] = found;
      if (found) {
        sources.push(rowKey(f, found));
        srcState[rowKey(f, found)] = 'match';
      }
    }
    if (sources.length > 1) matches.push([sources[0], sources[1]]);
    const values = cols.map((c) => (c.isIndex ? iv : parts[c.table]?.[c.col] ?? null));
    return {
      key: `c1:${iv}`,
      parts,
      sources,
      values,
      gates: cols.map(() => undefined),
      merged: [],
      group: null,
      cut: null,
      band: null,
      win: null,
      get: (ref) => {
        if (ref === '_idx') return iv;
        const i = cols.findIndex((c) => c.ref === ref || c.as === ref || c.col === ref);
        return i >= 0 ? values[i] : null;
      },
    };
  });
  return {
    tables: srcTables,
    base: baseMap,
    columns: cols,
    rows,
    matches,
    probes: [],
    srcState,
    mergedInto: {},
    dropped: [],
    grouped: false,
    offset: 0,
    limit: null,
  };
}

function evalMelt(db, schema, query) {
  const { from, melt } = query;
  const { idVars = [], valueVars = [], varName = 'variable', valueName = 'value' } = melt;
  const srcSchema = schema[from];
  const srcRows = db[from].rows;
  const cols = [
    { table: 'idx', col: '_idx', as: '_idx', w: 42, isIndex: true, label: '', ref: '_idx' },
    ...idVars.map((v) => {
      const c = srcSchema.columns.find((x) => x.name === v);
      return { table: from, col: v, w: c?.w || 72, fmt: c?.fmt, ref: `${from}.${v}`, label: v };
    }),
    { table: '=', col: varName, as: varName, w: 72, ref: `=.${varName}`, label: varName, from: [] },
    { table: '=', col: valueName, as: valueName, w: 66, ref: `=.${valueName}`, label: valueName, from: [] },
  ];
  const rows = [];
  const srcState = {};
  let seq = 0;
  for (const vv of valueVars) {
    for (const r of srcRows) {
      const idx = seq++;
      const vals = [idx, ...idVars.map((idv) => r[idv] ?? null), vv, r[vv] ?? null];
      srcState[rowKey(from, r)] = 'match';
      rows.push({
        key: `melt:${r.id}:${vv}`,
        parts: { [from]: r },
        sources: [rowKey(from, r)],
        values: vals,
        gates: cols.map(() => undefined),
        merged: [],
        group: null,
        cut: null,
        band: null,
        win: null,
        meltFrom: `${from}.${vv}`,
        get: (ref) => {
          if (ref === '_idx') return idx;
          const clean = ref.replace(/^=\./, '');
          const i = cols.findIndex((c) => c.ref === ref || c.as === clean || c.col === clean);
          return i >= 0 ? vals[i] : null;
        },
      });
    }
  }
  return {
    tables: [from],
    base: { [from]: from },
    columns: cols,
    rows,
    matches: [],
    probes: [],
    srcState,
    mergedInto: {},
    dropped: [],
    grouped: false,
    offset: 0,
    limit: null,
  };
}

function evalExplode(db, schema, query) {
  const { from, explode } = query;
  const { col, sep = ',', keepIndex = true } = explode;
  const srcSchema = schema[from];
  const cols = [
    { table: 'idx', col: '_idx', as: '_idx', w: 42, isIndex: true, label: '', ref: '_idx' },
    ...srcSchema.columns.map((c) => ({ table: from, col: c.name, w: c.w || 72, fmt: c.fmt, ref: `${from}.${c.name}`, label: c.name })),
  ];
  const rows = [];
  const srcState = {};
  let seq = 0;
  for (const r of db[from].rows) {
    const raw = r[col];
    const items = Array.isArray(raw)
      ? raw
      : typeof raw === 'string'
      ? raw.replace(/^\[|\]$/g, '').split(sep).map((s) => s.trim()).filter(Boolean)
      : [raw];
    const list = items.length ? items : [null];
    srcState[rowKey(from, r)] = 'match';
    list.forEach((item, ii) => {
      const idx = keepIndex ? r._idx ?? r.id : seq;
      seq++;
      const vals = [
        idx,
        ...srcSchema.columns.map((c) => (c.name === col ? item : r[c.name] ?? null)),
      ];
      rows.push({
        key: `exp:${r.id}:${ii}`,
        parts: { [from]: r },
        sources: [rowKey(from, r)],
        values: vals,
        gates: cols.map(() => undefined),
        merged: [],
        group: null,
        cut: null,
        band: null,
        win: null,
        get: (ref) => {
          if (ref === '_idx') return idx;
          const clean = ref.replace(/^=\./, '');
          const cIdx = cols.findIndex((c) => c.ref === ref || c.as === clean || c.col === clean);
          return cIdx >= 0 ? vals[cIdx] : null;
        },
      });
    });
  }
  return {
    tables: [from],
    base: { [from]: from },
    columns: cols,
    rows,
    matches: [],
    probes: [],
    srcState,
    mergedInto: {},
    dropped: [],
    grouped: false,
    offset: 0,
    limit: null,
  };
}

export function evalPandas(db, schema, query) {
  if (!query) return null;
  if (query.error) {
    const from = query.from || Object.keys(db)[0];
    return {
      tables: [from],
      base: { [from]: from },
      columns: [],
      rows: [],
      matches: [],
      probes: [],
      srcState: {},
      mergedInto: {},
      dropped: [],
      grouped: false,
      offset: 0,
      limit: null,
      error: query.error,
    };
  }
  if (query.concat) return evalConcat(db, schema, query);
  if (query.melt) return evalMelt(db, schema, query);
  if (query.explode) return evalExplode(db, schema, query);
  if (query.melt) return evalMelt(db, schema, query);

  const primary = query.from;
  const tables = [primary];
  const base = { [primary]: primary };
  let combos = [];
  const matches = [];
  const probes = [];
  const matchedLeft = new Set();
  const matchedRight = new Set();

  const makeAccessor = (c) => ({
    ...c,
    db,
    get: (ref) => readPath(c, ref),
  });

  if (query.joins) {
    combos = db[primary].rows.map((r) => ({ [primary]: r }));
    const seenMatch = new Set();
    for (const j of query.joins) {
      const alias = j.as || j.table;
      base[alias] = j.table;
      tables.push(alias);
      const [lhs, rhs] = j.on;
      const [lt, lc] = lhs.split('.');
      const [rt, rc] = rhs.split('.');
      const [aliasCol, parentTbl, parentCol] = lt === alias ? [lc, rt, rc] : [rc, lt, lc];
      const next = [];
      for (const c of combos) {
        const keyVal = c[parentTbl]?.[parentCol];
        const hits =
          keyVal == null
            ? []
            : db[j.table].rows.filter((r) => r[aliasCol] === keyVal && (!j.and || j.and(makeAccessor({ ...c, [alias]: r }))));
        for (const h of hits) {
          next.push({ ...c, [alias]: h });
          const mk = `${rowKey(parentTbl, c[parentTbl])}~${rowKey(alias, h)}`;
          if (!seenMatch.has(mk)) {
            seenMatch.add(mk);
            matches.push([rowKey(parentTbl, c[parentTbl]), rowKey(alias, h)]);
          }
        }
        if (!hits.length && j.type === 'left') {
          next.push({ ...c, [alias]: null });
        }
      }
      combos = next;
    }
  } else if (query.join) {
    const alias = query.join.as || query.join.table;
    base[alias] = query.join.table;
    tables.push(alias);
    const how = query.join.type || 'inner';
    let leftCol, rightCol;
    if (how !== 'cross') {
      const [a, b] = query.join.on;
      const [ta, ca] = a.split('.');
      const [, cb] = b.split('.');
      leftCol = ta === primary ? ca : cb;
      rightCol = ta === primary ? cb : ca;
    }
    const test = (l, r) =>
      how === 'cross' ||
      (l[leftCol] != null &&
        l[leftCol] === r[rightCol] &&
        (!query.join.and || query.join.and(makeAccessor({ [primary]: l, [alias]: r }))));

    for (const l of db[primary].rows) {
      let any = false;
      for (const r of db[base[alias]].rows) {
        if (test(l, r)) {
          combos.push({ [primary]: l, [alias]: r });
          matches.push([rowKey(primary, l), rowKey(alias, r)]);
          matchedLeft.add(rowKey(primary, l));
          matchedRight.add(rowKey(alias, r));
          any = true;
        }
      }
      if (!any && (how === 'left' || how === 'outer' || how === 'full')) {
        combos.push({ [primary]: l, [alias]: null });
      }
    }
    if (how === 'right' || how === 'outer' || how === 'full') {
      for (const r of db[base[alias]].rows) {
        if (!matchedRight.has(rowKey(alias, r))) {
          combos.push({ [primary]: null, [alias]: r });
        }
      }
    }
  } else {
    combos = db[primary].rows.map((r) => ({ [primary]: r }));
  }

  const preFilterSet = new Set();
  combos.forEach((c) => tables.forEach((t) => c[t] && preFilterSet.add(rowKey(t, c[t]))));

  const filtered = query.where ? combos.filter((c) => query.where(makeAccessor(c))) : combos.slice();
  const postFilterSet = new Set();
  filtered.forEach((c) => tables.forEach((t) => c[t] && postFilterSet.add(rowKey(t, c[t]))));

  const cols = [];
  const getSchema = (t) => schema[t] || schema[base[t]];

  // Always include pandas Index column unless hidden
  if (query.showIndex !== false) {
    cols.push({
      table: 'idx',
      col: '_idx',
      as: '_idx',
      w: query.indexW || 44,
      isIndex: true,
      label: query.indexLabel ?? '',
      ref: '_idx',
    });
  }

  for (const sel of query.select || ['*']) {
    if (typeof sel === 'object' && sel.ref) {
      const [t, cName] = sel.ref.split('.');
      const colDef = getSchema(t).columns.find((c) => c.name === cName);
      cols.push({
        table: t,
        col: cName,
        as: sel.as,
        w: sel.w ?? colDef?.w ?? 72,
        fmt: sel.fmt ?? colDef?.fmt,
        ref: sel.ref,
        label: sel.as || cName,
      });
      continue;
    }
    if (typeof sel === 'object') {
      cols.push({
        table: '=',
        col: sel.as,
        as: sel.as,
        w: sel.w ?? 80,
        fmt: sel.fmt,
        expr: sel.expr,
        case: sel.case,
        else: sel.else,
        agg: sel.agg,
        of: sel.of,
        filter: sel.filter,
        wrapAgg: sel.wrap,
        post: !!sel.post,
        win: sel.win,
        partitionBy: sel.partitionBy || [],
        wOrder: sel.orderBy || [],
        frame: sel.frame || null,
        offset: sel.offset ?? 1,
        dflt: sel.default ?? null,
        from: sel.from || (sel.win ? [] : sel.of && sel.of !== '*' ? [sel.of] : []),
        fill: !!sel.fill,
        ref: sel.key || `=.${sel.as}`,
        label: sel.label || sel.as,
      });
      continue;
    }
    const [tbl, colName] = sel.includes('.') ? sel.split('.') : [null, sel];
    if (colName === '*') {
      for (const t of tbl ? [tbl] : tables) {
        for (const c of getSchema(t).columns) {
          cols.push({ table: t, col: c.name, w: c.w, fmt: c.fmt, ref: `${t}.${c.name}` });
        }
      }
    } else {
      const colDef = getSchema(tbl).columns.find((c) => c.name === colName);
      cols.push({ table: tbl, col: colName, w: colDef?.w ?? 72, fmt: colDef?.fmt, ref: `${tbl}.${colName}` });
    }
  }

  const colNames = cols.map((c) => c.as || c.col);
  cols.forEach((c) => {
    if (!c.label && !c.isIndex) {
      const dupes = colNames.filter((n) => n === c.col).length > 1;
      c.label = c.table !== '=' && dupes ? `${c.table}.${c.col}` : c.col;
      if (c.label.length > 10) c.w = Math.max(c.w, c.label.length * 7 + 16);
    }
  });

  const buildRow = (c, seqIdx) => {
    const computed = {};
    const accessor = {
      ...c,
      db,
      get: (ref) => {
        if (ref === '_idx') return query.resetIndex || query.join ? seqIdx : readPath(c, '_idx');
        if (ref.startsWith('=.')) return computed[ref.slice(2)] ?? null;
        return readPath(c, ref);
      },
    };
    const values = [];
    const gates = [];
    for (const col of cols) {
      if (col.isIndex) {
        const idxVal = query.resetIndex || query.join ? seqIdx : (readPath(c, '_idx') ?? seqIdx);
        values.push(idxVal);
        gates.push(undefined);
        continue;
      }
      let val;
      if (col.case) {
        const hit = col.case.find((branch) => branch.when(accessor));
        val = hit ? hit.then : col.else ?? null;
        gates.push(hit ? hit.id : col.else === undefined ? 'none' : 'else');
      } else if (col.win || col.post) {
        val = null;
        gates.push(undefined);
      } else {
        val = col.expr ? col.expr(accessor) : readPath(c, `${col.table}.${col.col}`);
        gates.push(undefined);
      }
      values.push(val);
      if (col.as) computed[col.as] = val;
    }
    return { c, values, gates, merged: [], seqIdx };
  };

  const getField = (rowObj, colRef) => {
    const idx = cols.findIndex((c) => c.as && (c.as === colRef || `=.${c.as}` === colRef));
    if (idx >= 0) return rowObj.values[idx];
    return readPath(rowObj.c, colRef);
  };

  const makeComparator = (orderList) => (a, b) => {
    for (const ord of orderList) {
      const va = getField(a, ord.col);
      const vb = getField(b, ord.col);
      if (va === vb) continue;
      const desc = ord.dir === 'desc';
      if (va == null) return ord.naFirst ? -1 : 1;
      if (vb == null) return ord.naFirst ? 1 : -1;
      return (va < vb ? -1 : 1) * (desc ? -1 : 1);
    }
    return 0;
  };

  const applyWindows = (rowList) => {
    const keyOf = (r) => r.key || comboKey(r.c);
    for (const col of cols.filter((c) => c.win)) {
      const colIdx = cols.indexOf(col);
      const parts = new Map();
      for (const r of rowList) {
        const pVals = col.partitionBy.map((p) => getField(r, p));
        const pKey = JSON.stringify(pVals);
        if (!parts.has(pKey)) parts.set(pKey, { vals: pVals, rows: [] });
        parts.get(pKey).rows.push(r);
      }
      for (const [pKey, group] of parts) {
        const sorted = col.wOrder.length
          ? group.rows.map((e, i) => ({ e, i })).sort((a, b) => makeComparator(col.wOrder)(a.e, b.e) || a.i - b.i).map((x) => x.e)
          : group.rows.slice();
        const orderKey = (r) => JSON.stringify(col.wOrder.map((o) => getField(r, o.col)));
        const firstIdx = {};
        const lastIdx = {};
        const denseRanks = [];
        let dCounter = 0;
        sorted.forEach((r, idx) => {
          const ok = orderKey(r);
          if (!(ok in firstIdx)) {
            firstIdx[ok] = idx;
            dCounter++;
          }
          lastIdx[ok] = idx;
          denseRanks.push(dCounter);
        });
        sorted.forEach((r, idx) => {
          const ok = orderKey(r);
          let val = null;
          let members = [];
          let fromKey = null;
          if (col.win === 'row_number') val = idx + 1;
          else if (col.win === 'rank') val = firstIdx[ok] + 1;
          else if (col.win === 'dense_rank') val = denseRanks[idx];
          else if (col.win === 'shift' || col.win === 'lag' || col.win === 'lead') {
            const target = sorted[col.win === 'lead' ? idx + col.offset : idx - col.offset];
            val = target ? getField(target, col.of) : col.dflt;
            fromKey = target ? keyOf(target) : null;
          } else {
            // transform_* or rolling_*
            let start = 0;
            let end = sorted.length - 1;
            if (col.frame) {
              start = Math.max(0, idx + col.frame[0]);
              end = Math.min(sorted.length - 1, idx + col.frame[1]);
            }
            const slice = sorted.slice(start, end + 1);
            const aggFn = AGGS[col.win.replace(/^transform_/, '').replace(/^rolling_/, '')] || AGGS.mean;
            val = aggFn(
              col.of === '*' ? slice.map(() => 1) : slice.map((x) => getField(x, col.of)),
              col.of === '*'
            );
            if (typeof val === 'number' && !Number.isInteger(val)) val = Math.round(val * 100) / 100;
            members = slice.map(keyOf);
          }
          r.values[colIdx] = val;
          r.win = {
            ...(r.win || {}),
            [col.as]: { part: pKey, i: idx, members, from: fromKey, ties: lastIdx[ok] - firstIdx[ok] + 1 },
          };
          if (col.partitionBy.length && !r.band && query.bands !== false) {
            r.band = { id: pKey, label: group.vals.map((v) => String(v)).join(' · ') };
          }
        });
      }
    }
    rowList.forEach((r) => {
      const computed = {};
      cols.forEach((c, idx) => {
        if (c.as) computed[c.as] = r.values[idx];
      });
      cols.forEach((c, idx) => {
        if (c.post) {
          r.values[idx] = c.expr({
            ...r.c,
            db,
            get: (ref) => (ref.startsWith('=.') ? computed[ref.slice(2)] ?? null : readPath(r.c, ref)),
          });
          computed[c.as] = r.values[idx];
        }
      });
    });
  };

  const isGrouped = !!query.groupBy || cols.some((c) => c.agg);
  let outRows;
  const droppedGroups = [];

  if (isGrouped) {
    const groupCols = query.groupBy || [];
    const groups = new Map();
    if (!query.groupBy) {
      groups.set('[]', { keyVals: [], combos: filtered });
    } else {
      for (const c of filtered) {
        const keyVals = groupCols.map((g) => {
          const found = cols.find((x) => x.as === g);
          return found?.expr ? found.expr({ ...c, db, get: (r) => readPath(c, r) }) : readPath(c, g);
        });
        if (query.dropna !== false && keyVals.some((v) => v == null)) continue;
        const gKey = JSON.stringify(keyVals);
        if (!groups.has(gKey)) groups.set(gKey, { keyVals, combos: [] });
        groups.get(gKey).combos.push(c);
      }
    }

    const kept = [];
    let grpSeq = 0;
    for (const [gKey, g] of groups) {
      const first = g.combos[0] || {};
      const computed = {};
      const grpIdxVal = query.asIndex === false ? grpSeq : g.keyVals.length ? g.keyVals.join(' · ') : 0;
      const ctx = {
        db,
        members: g.combos,
        get: (ref) => (ref.startsWith('=.') ? computed[ref.slice(2)] ?? null : readPath(first, ref)),
        count: () => g.combos.length,
        sum: (ref) => AGGS.sum(g.combos.map((x) => readPath(x, ref))),
        mean: (ref) => AGGS.mean(g.combos.map((x) => readPath(x, ref))),
      };
      const values = cols.map((c) => {
        if (c.isIndex) return grpIdxVal;
        let val;
        if (c.agg) {
          const slice = c.filter ? g.combos.filter((x) => c.filter(makeAccessor(x))) : g.combos;
          val = AGGS[c.agg](
            c.of === '*' ? slice.map(() => 1) : slice.map((x) => readPath(x, c.of)),
            c.of === '*'
          );
          if (typeof val === 'number' && !Number.isInteger(val)) val = Math.round(val * 100) / 100;
          if (c.wrapAgg) val = c.wrapAgg(val);
        } else {
          val = c.post
            ? c.expr(ctx)
            : c.expr
            ? c.expr({ ...first, db, get: (r) => (r.startsWith('=.') ? computed[r.slice(2)] ?? null : readPath(first, r)) })
            : readPath(first, `${c.table}.${c.col}`);
        }
        if (c.as) computed[c.as] = val;
        return val;
      });
      const label = g.keyVals.length ? g.keyVals.map((v) => (v == null ? 'NaN' : String(v))).join(' · ') : 'all';
      const rowObj = {
        c: first,
        values,
        gates: cols.map(() => undefined),
        merged: [],
        group: { id: label, keyVals: g.keyVals, combos: g.combos },
        key: `grp:${gKey}`,
      };
      if (query.having && !query.having({ ...ctx, get: (r) => (r.startsWith('=.') ? computed[r.slice(2)] ?? null : readPath(first, r)) })) {
        droppedGroups.push(rowObj);
      } else {
        kept.push(rowObj);
        grpSeq++;
      }
    }
    outRows = kept;
  } else {
    outRows = filtered.map((c, idx) => buildRow(c, idx));
    applyWindows(outRows);
  }

  const mergedInto = {};
  if (query.distinct) {
    const seen = new Map();
    const startIdx = cols[0]?.isIndex ? 1 : 0;
    outRows = outRows.filter((r) => {
      const sig = JSON.stringify(r.values.slice(startIdx));
      const prev = seen.get(sig);
      if (prev) {
        prev.merged.push(comboKey(r.c));
        mergedInto[comboKey(r.c)] = comboKey(prev.c);
        return false;
      }
      seen.set(sig, r);
      return true;
    });
  }

  if (query.orderBy && query.orderBy.length) {
    outRows = outRows
      .map((e, i) => ({ e, i }))
      .sort((a, b) => makeComparator(query.orderBy)(a.e, b.e) || a.i - b.i)
      .map((x) => x.e);
    if (query.resetIndex && cols[0]?.isIndex) {
      outRows.forEach((r, idx) => {
        r.values[0] = idx;
      });
    }
  }

  const offset = query.offset || 0;
  const limit = query.limit ?? Infinity;
  const refToColIndex = new Map(cols.filter((c) => c.table !== '=' && !c.isIndex).map((c, i, arr) => [`${c.table}.${c.col}`, cols.indexOf(c)]));

  const finalizeRow = (r, pos) => {
    const cut = pos < offset ? 'before' : pos >= offset + limit ? 'after' : null;
    const sources = r.group
      ? [...new Set(r.group.combos.flatMap((c) => tables.filter((t) => c[t]).map((t) => rowKey(t, c[t]))))]
      : tables.filter((t) => r.c[t]).map((t) => rowKey(t, r.c[t]));
    return {
      key: r.key || comboKey(r.c),
      parts: r.c,
      sources,
      values: r.values,
      gates: r.gates,
      merged: r.merged,
      group: r.group || null,
      cut,
      band: r.band || null,
      win: r.win || null,
      get: (ref) => {
        if (ref === '_idx') return cols[0]?.isIndex ? r.values[0] : null;
        if (!ref.includes('.') || ref.startsWith('=.')) {
          const clean = ref.replace(/^=\./, '');
          const idx = cols.findIndex((c) => c.as === clean || c.col === clean);
          return idx >= 0 ? r.values[idx] : null;
        }
        const idx = refToColIndex.get(ref);
        return idx == null ? null : r.values[idx];
      },
    };
  };

  const finalized = outRows.map(finalizeRow);
  const srcState = {};
  for (const t of tables) {
    for (const row of db[base[t]].rows) {
      const k = rowKey(t, row);
      const isMatched = !query.join || (t === primary ? matchedLeft.has(k) : matchedRight.has(k));
      srcState[k] = postFilterSet.has(k) ? (isMatched ? 'match' : 'kept') : preFilterSet.has(k) ? 'out' : 'nomatch';
    }
  }

  return {
    tables,
    base,
    columns: cols,
    rows: finalized,
    matches,
    probes,
    srcState,
    mergedInto,
    dropped: droppedGroups.map(finalizeRow),
    grouped: isGrouped,
    offset,
    limit: query.limit ?? null,
    bands: finalized.some((r) => r.band),
    cutLabel: query.cutLabel || null,
  };
}

const DEFAULT_SHOW = { result: true, ui: true, states: true, links: [], cut: false };

export function buildLesson(def) {
  let db = structuredClone(
    Object.fromEntries(
      Object.entries(def.db).map(([name, tbl]) => [
        name,
        { rows: normalizeRows(tbl.rows, tbl.indexCol) },
      ])
    )
  );

  let prevState = {
    query: null,
    sql: '',
    show: { ...DEFAULT_SHOW },
    ui: {},
    lanes: null,
    aside: null,
    tableOrder: null,
    plan: null,
    schema: def.schema,
  };
  let lastValidEval = null;
  let prevMerged = {};
  const models = [];

  def.steps.forEach((step, idx) => {
    let beforeDb = db;
    let affected = null;
    if (step.apply) {
      db = structuredClone(db);
      affected = step.apply(db) ?? null;
      // ensure _idx exists on newly pushed rows
      for (const tbl of Object.values(db)) {
        tbl.rows.forEach((r, i) => {
          if (r._idx === undefined) r._idx = i;
        });
      }
    }
    if (step.rewind) beforeDb = db;

    const query = step.query === undefined ? prevState.query : step.query;
    const show = { ...DEFAULT_SHOW, ...(step.show || {}) };
    const sql = step.sql ?? prevState.sql;
    const uiOpts = { ...prevState.ui, ...(step.ui || {}) };
    const focus = { cols: [], rows: [], ...(step.focus || {}) };
    const lanes = step.lanes === undefined ? prevState.lanes : step.lanes;
    const aside = step.aside === undefined ? prevState.aside : step.aside;
    const schema = step.schema === undefined ? prevState.schema : { ...prevState.schema, ...step.schema };

    const shouldRun = step.run !== false;
    const evalResult = query ? evalPandas(shouldRun || !lastValidEval ? db : lastValidEval.db, schema, query) : null;
    if (query && shouldRun) lastValidEval = { db };

    const stale = new Set();
    if (query && !shouldRun && evalResult) {
      const fresh = evalPandas(db, schema, query);
      const freshMap = new Map(fresh.rows.map((r) => [r.key, JSON.stringify(r.values)]));
      evalResult.rows.forEach((r) => {
        if (freshMap.get(r.key) !== JSON.stringify(r.values)) stale.add(r.key);
      });
    }

    const laneMap = {};
    if (lanes) {
      for (const t of def.tables) {
        const allCols = schema[t].columns.map((c) => c.name);
        if (Array.isArray(lanes)) {
          laneMap[t] = lanes.filter((x) => x.startsWith(`${t}.`)).map((x) => x.split('.')[1]);
        } else if (lanes === 'query' && evalResult) {
          const active = new Set();
          evalResult.columns.forEach((c) => {
            if (c.table === t) active.add(c.col);
            (c.from || []).forEach((f) => f.startsWith(`${t}.`) && active.add(f.split('.')[1]));
          });
          laneMap[t] = allCols.filter((c) => active.has(c));
        } else {
          laneMap[t] = allCols;
        }
      }
    }

    const rowToResultGroups = {};
    if (evalResult && show.result) {
      evalResult.rows.forEach((r) => r.sources.forEach((s) => (rowToResultGroups[s] ||= []).push(r.key)));
    }

    const extraAlias =
      query?.join?.as && query.join.as !== query.join.table && def.tables.includes(query.join.table)
        ? [{ name: query.join.as, base: query.join.table }]
        : [];

    const tableModels = [...def.tables.map((t) => ({ name: t, base: t })), ...extraAlias].map(({ name, base }) => {
      const sDef = schema[base];
      const curRows = db[base].rows;
      const oldRows = (beforeDb[base] || db[base]).rows;
      const curKeys = new Set(curRows.map((r) => rowKey(name, r)));
      const oldMap = new Map(oldRows.map((r) => [rowKey(name, r), r]));
      const oldCols = new Set((prevState.schema[base] || sDef).columns.map((c) => c.name));

      const rows = curRows.map((r) => {
        const k = rowKey(name, r);
        const prevRow = oldMap.get(k);
        const changed = prevRow
          ? sDef.columns.filter((c) => oldCols.has(c.name) && prevRow[c.name] !== r[c.name]).map((c) => c.name)
          : [];
        let state = 'idle';
        if (evalResult && show.states && evalResult.tables.includes(name)) {
          state = evalResult.srcState[k] || 'idle';
        }
        return {
          key: k,
          values: r,
          state,
          isNew: !prevRow && idx > 0,
          changed,
          focus: focus.rows.includes(k),
          groups: rowToResultGroups[k] || [],
          badge: step.badges?.[k] || null,
          copiedFrom: step.copied?.[k] || null,
          blocked: !!step.shake?.includes(k),
        };
      });

      oldRows.forEach((r, i) => {
        const k = rowKey(name, r);
        if (!curKeys.has(k)) {
          rows.splice(Math.min(i, rows.length), 0, {
            key: k,
            values: r,
            state: 'deleted',
            isNew: false,
            changed: [],
            focus: false,
            groups: [],
          });
        }
      });

      return {
        name,
        cloneOf: name === base ? null : base,
        label: name === base ? sDef.label || name : `${base} (${name})`,
        tone: name === base ? sDef.tone : 'b',
        icon: sDef.icon || null,
        showIndex: sDef.showIndex !== false,
        indexW: sDef.indexW || 36,
        columns: sDef.columns,
        rows,
        hlCols: focus.cols.filter((c) => c.startsWith(`${name}.`)).map((c) => c.split('.')[1]),
        lanes: laneMap[name] || null,
        marks: Object.fromEntries(
          Object.entries(step.marks || {})
            .filter(([k]) => k.startsWith(`${name}.`))
            .map(([k, v]) => [k.split('.')[1], v])
        ),
        countLabel: sDef.countLabel || `${curRows.length}×${sDef.columns.length}`,
      };
    });

    let resultModel = null;
    if (evalResult) {
      const visibleRows = show.result ? (show.cut ? evalResult.rows : evalResult.rows.filter((r) => !r.cut)) : [];
      resultModel = {
        visible: show.result,
        columns: evalResult.columns.map((c) => ({ ...c, hl: focus.cols.includes(c.ref), mark: step.marks?.[c.ref] })),
        rows: visibleRows,
        tables: evalResult.tables,
        count: evalResult.rows.filter((r) => !r.cut).length,
        total: evalResult.rows.length,
        offset: evalResult.offset,
        limit: evalResult.limit,
        showCut: show.cut && show.result,
        merged: evalResult.mergedInto,
        grouped: !!evalResult.grouped,
        error: evalResult.error || null,
        bands: !!evalResult.bands && show.result,
        frame: step.frame || null,
        stagger: step.stagger ?? def.winStagger ?? 90,
      };
    }

    let asideModel = null;
    if (aside?.kind === 'buckets') {
      const tbl = aside.table;
      const slots = [];
      const tokens = [];
      const pushGroup = (gRow, ok) => {
        const gId = gRow.group.id;
        slots.push({ id: gId, text: aside.label ? aside.label(gRow) : gId, label: aside.value ? aside.value(gRow) : null, ok, tone: 'c' });
        gRow.group.combos.forEach((c) => c[tbl] && tokens.push({ key: rowKey(tbl, c[tbl]), text: aside.token(c[tbl]), slot: gId, ok }));
      };
      if (evalResult && !evalResult.error && show.result) {
        evalResult.rows.forEach((r) => pushGroup(r, true));
        evalResult.dropped.forEach((r) => pushGroup(r, false));
      }
      asideModel = { ...aside, kind: 'slots', first: true, buckets: true, slots, tokens };
    } else if (aside?.tokens) {
      asideModel = { ...aside, table: null };
    } else if (aside) {
      const tbl = aside.table || def.tables[0];
      const tokens = db[tbl].rows
        .map((r) => ({ key: rowKey(tbl, r), text: aside.token(r), slot: aside.assign?.(r), tone: aside.tone?.(r) }))
        .filter((t) => t.slot != null);
      asideModel = { ...aside, table: tbl, tokens };
    }

    const activeRows = resultModel && resultModel.visible ? resultModel.rows.filter((r) => !r.cut) : [];
    const uiModel = def.app({
      rows: activeRows,
      ready: !!(resultModel && resultModel.visible && show.ui),
      error: resultModel?.visible ? resultModel.error : null,
      opts: uiOpts,
      db,
      step: idx,
    });
    if (resultModel?.visible && resultModel.error && show.ui && uiModel.error !== false) {
      uiModel.error ??= resultModel.error;
      uiModel.status = 'error raised';
    }

    const links = [];
    const linkTypes = show.links || [];
    if (linkTypes.includes('fk') && def.fk) {
      for (const fk of [].concat(def.fk)) {
        const [ft, fc] = fk.from.split('.');
        const [tt, tc] = fk.to.split('.');
        if (db[ft] && db[tt]) {
          for (const row of db[ft].rows) {
            if (row[fc] == null) continue;
            const target = db[tt].rows.find((r) => r[tc] === row[fc]);
            if (target) {
              links.push({
                kind: 'fk',
                key: `fk:${rowKey(ft, row)}:${fc}`,
                from: rowKey(ft, row),
                to: rowKey(tt, target),
                groups: rowToResultGroups[rowKey(ft, row)] || [],
              });
            }
          }
        }
      }
    }
    if (linkTypes.includes('match') && evalResult) {
      evalResult.matches.forEach(([a, b]) => {
        const r = evalResult.rows.find((x) => x.sources.includes(a) && x.sources.includes(b));
        links.push({ kind: 'match', key: `m:${a}~${b}`, from: a, to: b, groups: r ? [r.key] : [] });
      });
    }
    if (linkTypes.includes('feed') && resultModel) {
      activeRows.forEach((r) => links.push({ kind: 'feed', key: `feed:${r.key}`, from: r.key, to: r.key, groups: [r.key] }));
    }
    if (linkTypes.includes('reach') && resultModel?.visible && !resultModel.error) {
      const present = new Set(resultModel.rows.map((r) => r.key));
      resultModel.rows.forEach((r, ri) => {
        evalResult.columns.forEach((c) => {
          const w = c.win && r.win?.[c.as];
          if (!w?.from || !present.has(w.from)) return;
          links.push({
            raw: true,
            kind: 'reach',
            key: `rch:${r.key}:${c.as}`,
            from: `rowbg:${w.from}`,
            to: `cell:${r.key}:${c.ref}`,
            fromSide: 'r',
            toSide: 'l',
            bend: 24,
            delay: 550 + ri * resultModel.stagger,
            groups: [r.key],
          });
        });
      });
    }
    if (step.extraLinks) {
      step.extraLinks({ db, res: evalResult }).forEach((l, li) => {
        links.push({ raw: true, key: `x:${l.kind}:${l.from}~${l.to}~${li}`, groups: [], ...l });
      });
    }

    const timing = { ...(step.timing || {}) };
    if (timing.ui == null && resultModel?.visible && !resultModel.error && evalResult.columns.some((c) => c.win)) {
      timing.ui = Math.max(900, 260 + resultModel.stagger * resultModel.rows.length + 400);
    }

    models.push({
      index: idx,
      title: step.title,
      tag: step.tag || 'CONCEPT',
      body: step.body,
      sql: sql,
      hl: step.hl || [],
      db,
      tables: tableModels,
      result: resultModel,
      ui: uiModel,
      links,
      show,
      callouts: step.callouts || [],
      affected,
      cut: show.cut,
      stale,
      aside: asideModel,
      packet: step.packet || null,
      plan: step.plan === undefined ? prevState.plan : step.plan,
      timing,
      prevMerged,
      tableOrder: step.tableOrder === undefined ? prevState.tableOrder : step.tableOrder,
    });

    prevMerged = resultModel?.merged || {};
    prevState = {
      query,
      sql,
      show,
      ui: uiOpts,
      lanes,
      aside,
      tableOrder: step.tableOrder === undefined ? prevState.tableOrder : step.tableOrder,
      plan: step.plan === undefined ? prevState.plan : step.plan,
      schema,
    };
  });

  const allTables = [...new Set(models.flatMap((m) => m.tables.map((t) => t.name)))];
  const tones = { '=': 'c', idx: 'idx' };
  models.forEach((m) => m.tables.forEach((t) => (tones[t.name] = t.tone)));

  const dims = {
    tables: Object.fromEntries(
      allTables.map((name) => [
        name,
        Math.max(1, ...models.map((m) => m.tables.find((t) => t.name === name)?.rows.length || 0)),
      ])
    ),
    resultMinW: def.resultW || 0,
    resultRows: Math.max(1, ...models.map((m) => (m.result ? (m.result.error ? 3 : m.result.rows.length) : 0))),
    resultWidth: Math.max(
      230,
      ...models.map((m) => (m.result ? m.result.columns.reduce((s, c) => s + (c.w || 70), 0) : 0))
    ),
    uiItems: Math.max(1, ...models.map((m) => m.ui.items.length)),
  };

  return { def, models, dims, tones };
}
