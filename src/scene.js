import { ico } from './icons.js';

const SCALE = 1.12;
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG_NS = 'http://www.w3.org/2000/svg';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const colW = (c) => Math.round((c.w || 72) * SCALE);

function keyTone(val) {
  if (typeof val === 'number') return Math.abs(val) % 6;
  return [...String(val)].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9973, 7) % 6;
}

export function formatVal(v, fmt, isKey = false, mark = null) {
  if (v == null || (typeof v === 'number' && Number.isNaN(v))) {
    return `<i class="null">NaN</i>`;
  }
  if (isKey) {
    return `<b class="key k${keyTone(v)}">${esc(v)}</b>`;
  }
  if (fmt === 'dec2' && typeof v === 'number') {
    return `<span class="num">${v.toFixed(2)}</span>`;
  }
  if (typeof v === 'string') {
    const html = mark
      ? esc(v).split(esc(mark)).join(`<mark>${esc(mark)}</mark>`)
      : esc(v);
    return `<span class="str">${html}</span>`;
  }
  if (typeof v === 'boolean') {
    return `<span class="num">${v ? 'True' : 'False'}</span>`;
  }
  return `<span class="num">${esc(v)}</span>`;
}

function tableBox(tbl, maxRows) {
  const cols = tbl.showIndex
    ? [{ name: '_idx', label: tbl.indexName || '', w: tbl.indexW || 36, isIndex: true }, ...tbl.columns]
    : tbl.columns;
  const rawWidths = cols.map(colW);
  const rawTotal = rawWidths.reduce((a, b) => a + b, 0);
  const minHeader = Math.max(250, Math.ceil(110 + String(tbl.label || tbl.name).length * 9 + String(tbl.countLabel || '').length * 7));
  const factor = Math.max(1, (minHeader - 24) / Math.max(1, rawTotal));
  const widths = rawWidths.map((w) => Math.round(w * factor));
  const cw = widths.reduce((a, b) => a + b, 0);
  return { w: cw + 24, h: 74 + Math.max(1, maxRows) * 34 + 12, cw, widths, cols };
}

function resultBox(dims) {
  return {
    w: Math.max(Math.round(dims.resultWidth * SCALE) + 24, 240, dims.resultMinW || 0),
    h: 74 + Math.max(1, dims.resultRows) * 34 + 16,
  };
}

function uiBodyHeight(layout, items) {
  if (layout === 'grid' || layout === 'kpi') return Math.ceil(items.length / 2) * 96 + 10;
  if (layout === 'bars') return Math.max(108, items.length * 40 + 10);
  if (layout === 'table') return Math.max(108, 30 + items.length * 32 + 10);
  return Math.max(108, items.length * 52 + 8);
}

function uiBox(layout, dims) {
  return { w: 320, h: 128 + uiBodyHeight(layout, Array.from({ length: dims.uiItems })) + 46 };
}

const ASIDE_W = 340;
const tokW = (tok) => Math.round(String(tok.text).length * 7.1 + 18);

function computeAsideLayout(aside) {
  if (!aside) return null;
  const slots = aside.slots || [];
  const tokens = aside.tokens || [];
  const lblW =
    Math.max(
      0,
      ...slots.map((s) => String(s.text).length * 7.2 + (s.label != null ? String(s.label).length * 7 + 34 : 0))
    ) + 26;
  const tokX0 = 12 + lblW + 8;
  const tokAvail = Math.max(80, ASIDE_W - tokX0 - 14);
  let y = 52;
  const laidTokens = [];
  const laidSlots = slots.map((s) => {
    const mine = tokens.filter((t) => t.slot === s.id);
    let lx = 0;
    let ly = 0;
    mine.forEach((t) => {
      const w = Math.min(tokAvail, tokW(t));
      if (lx && lx + w > tokAvail) {
        lx = 0;
        ly++;
      }
      laidTokens.push({ ...t, x: tokX0 + lx, y: y + 7 + ly * 28, w, h: 22, ok: t.ok ?? s.ok !== false });
      lx += w + 4;
    });
    const h = Math.max(38, (ly + 1) * 28 + 10);
    const rec = { ...s, x: 12, y, w: ASIDE_W - 24, h, lw: lblW };
    y += h + 6;
    return rec;
  });
  return { w: ASIDE_W, h: Math.max(96, y + 6), slots: laidSlots, tokens: laidTokens };
}

function asideBox(aside) {
  const layout = computeAsideLayout(aside);
  return layout ? { w: layout.w, h: layout.h } : null;
}

function planBox(plan) {
  if (!plan) return null;
  return { w: 390, h: 52 + plan.nodes.length * 54 + 8 };
}

function renderTableSlab(scene, tbl, x, y, opts) {
  const { w, h, cw, widths, cols } = tableBox(tbl, opts.maxRows);
  const delay = opts.delay || 0;
  const activeLanes = tbl.lanes;
  const isDimmed = (c) => activeLanes && !activeLanes.includes(c);

  const headCols = cols
    .map((c, i) => {
      const cls = [
        c.isIndex ? 'is-idx' : '',
        tbl.hlCols.includes(c.name) ? 'hl' : '',
        isDimmed(c.name) ? 'c-off' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const tags = (c.tags || []).map((t) => `<i class="ctag">${esc(t)}</i>`).join('');
      return `<span class="${cls}" style="width:${widths[i]}px">${esc(c.label ?? c.name)}${tags}</span>`;
    })
    .join('');

  scene.nodes.push({
    key: `tbl:${tbl.name}`,
    kind: 'slab',
    cls: `slab--table tone-${tbl.tone}`,
    html: `<div class="tb-head"><span class="tb-ico">${ico(tbl.icon || 'table')}</span><span class="tb-name">${esc(tbl.label)}</span><span class="tb-count">${esc(tbl.countLabel)}</span></div><div class="tb-cols" style="left:12px;top:46px;height:26px">${headCols}</div>`,
    x,
    y,
    w,
    h,
    delay,
    enter: 'rise',
    enterFrom: tbl.cloneOf ? `tbl:${tbl.cloneOf}` : null,
    enterO: 1,
    exitTo: tbl.cloneOf ? `tbl:${tbl.cloneOf}` : null,
  });

  const colGeo = {};
  let cx = 0;
  cols.forEach((c, i) => {
    colGeo[c.name] = [x + 12 + cx, widths[i]];
    cx += widths[i];
  });

  const rowGeo = {};
  tbl.rows.forEach((row, idx) => {
    const ry = y + 74 + idx * 34;
    rowGeo[row.key] = ry;
    const rowCls = [
      'row',
      `tone-${tbl.tone}`,
      `st-${row.state}`,
      row.isNew ? 'is-new' : '',
      row.focus ? 'is-focus' : '',
      row.blocked ? 'is-blocked' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const cellsHtml = cols
      .map((c, i) => {
        const val = c.isIndex ? row.values._idx : row.values[c.name];
        const isKey = !c.isIndex && opts.keys?.includes(`${tbl.name}.${c.name}`);
        const changed = !c.isIndex && row.changed.includes(c.name);
        const cls = [
          'rcell',
          c.isIndex ? 'is-idx' : '',
          isDimmed(c.name) ? 'c-off' : '',
          changed ? 'is-changed' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<span class="${cls}" style="width:${widths[i]}px">${formatVal(val, c.fmt, isKey, tbl.marks?.[c.name])}</span>`;
      })
      .join('');

    const badgeHtml = row.badge
      ? `<span class="rbadge tone-${row.badge.tone || 'warn'}">${esc(row.badge.text)}</span>`
      : '';

    scene.nodes.push({
      key: `row:${row.key}`,
      kind: 'row',
      cls: rowCls,
      html: cellsHtml + badgeHtml,
      x: x + 12,
      y: ry,
      w: cw,
      h: 28,
      delay: delay + idx * 25,
      enter: 'pop',
      enterFrom: row.copiedFrom ? `row:${row.copiedFrom}` : null,
      groups: row.groups || [],
    });
  });

  return {
    x,
    y,
    w,
    h,
    cell(rKey, colName) {
      const ry = rowGeo[rKey];
      const cg = colGeo[colName];
      if (ry == null || !cg) return null;
      return { x: cg[0], y: ry, w: cg[1], h: 28 };
    },
  };
}

function renderResultSlab(scene, res, dims, x, y, opts) {
  const box = resultBox(dims);
  const phase = opts.phase ?? 240;
  const visible = !!(res && res.visible);
  const hasErr = visible && res.error;
  const cols = res ? res.columns : [];
  const rows = visible && !hasErr ? res.rows : [];
  const countTxt = visible
    ? hasErr
      ? 'error'
      : res.showCut
      ? `${res.count} of ${res.total} rows`
      : `${res.count} row${res.count === 1 ? '' : 's'}`
    : res
    ? 'not run yet'
    : 'no operation';

  scene.nodes.push({
    key: 'res',
    kind: 'slab',
    cls: 'slab--result',
    html: `<div class="tb-head"><span class="tb-ico">${ico('rows')}</span><span class="tb-name">result</span><span class="tb-count">${esc(countTxt)}</span></div>${
      visible ? '' : `<div class="tb-empty" style="top:54px">${esc(res ? 'Waiting to evaluate…' : 'Run a pandas expression to inspect output')}</div>`
    }${hasErr ? `<div class="tb-empty is-error" style="top:54px">${ico('warn')}<b>Error</b><span>${esc(res.error)}</span></div>` : ''}`,
    x,
    y,
    w: box.w,
    h: box.h,
    delay: phase - 60,
  });

  const widths = cols.map(colW);
  const xOffs = [];
  let sumW = 0;
  widths.forEach((w) => {
    xOffs.push(sumW);
    sumW += w;
  });

  if (cols.length && !hasErr) {
    cols.forEach((c, ci) => {
      scene.nodes.push({
        key: `hcell:${c.ref}`,
        kind: 'hcell',
        cls: `hcell tone-txt-${opts.tones[c.table] || 'c'} ${c.isIndex ? 'is-idx' : ''} ${c.hl ? 'hl' : ''}`,
        html: esc(c.label ?? c.col),
        x: x + 12 + xOffs[ci],
        y: y + 46,
        w: widths[ci],
        h: 26,
        delay: phase - 30,
        enter: 'pop',
      });
    });
  }

  if (!visible || hasErr) return box;

  const rowTop = (i) => y + 74 + i * 34;

  if (res.bands) {
    const bands = [];
    rows.forEach((r) => {
      const prev = bands[bands.length - 1];
      if (prev && prev.id === r.band?.id) prev.rows.push(r);
      else bands.push({ id: r.band?.id, label: r.band?.label, rows: [r] });
    });
    let cursor = 0;
    bands.forEach((b, bi) => {
      if (b.id != null) {
        const y0 = rowTop(cursor) - 3;
        const y1 = rowTop(cursor + b.rows.length - 1) + 31;
        scene.nodes.push({
          key: `pband:${b.id}:${bi}`,
          kind: 'pband',
          cls: `pband pb-${bi % 4}`,
          html: b.label ? `<span class="pb-lbl">${esc(b.label)}</span>` : '',
          x: x + 6,
          y: y0,
          w: box.w - 12,
          h: y1 - y0,
          delay: phase + 90 + bi * 80,
          enter: 'pop',
          groups: b.rows.map((r) => r.key),
        });
      }
      cursor += b.rows.length;
    });
  }

  const primary = res.tables[0];
  rows.forEach((row, ri) => {
    const ry = rowTop(ri);
    const delay = phase + ri * 40;
    const srcKey = row.parts?.[primary] ? `row:${primary}:${row.parts[primary].id}` : null;
    const tone = opts.tones[primary] || 'a';

    scene.nodes.push({
      key: `rowbg:${row.key}`,
      kind: 'row',
      cls: `row seg rowbg tone-${tone}${row.cut ? ' is-cut' : ''}`,
      html: '',
      x: x + 12,
      y: ry,
      w: sumW,
      h: 28,
      delay,
      enterFrom: srcKey,
      enterO: opts.copy ? 1 : 0.25,
      exitTo: srcKey,
      groups: [row.key],
    });

    cols.forEach((c, ci) => {
      let enterAt = null;
      let enterFrom = null;
      let enterO = opts.copy ? 1 : 0.4;
      let cellDelay = delay + 50;
      if (c.win) {
        cellDelay = phase + 220 + ri * res.stagger;
      } else if (c.agg && opts.buckets && row.group) {
        enterFrom = `slot:${row.group.id}`;
        enterO = 1;
        cellDelay = phase + 380;
      } else if (c.agg) {
        cellDelay = phase + 380;
      } else if (c.table !== '=' && !c.isIndex && row.parts[c.table]) {
        enterAt = opts.geo?.[c.table]?.cell(`${c.table}:${row.parts[c.table].id}`, c.col);
      } else if (row.meltFrom) {
        const [mt, mc] = row.meltFrom.split('.');
        if (row.parts[mt]) enterAt = opts.geo?.[mt]?.cell(`${mt}:${row.parts[mt].id}`, mc);
      }
      const isFocusedCell = res.frame && res.frame.row === row.key && res.frame.col === c.as;
      const cellCls = [
        'cell',
        c.isIndex ? 'is-idx' : '',
        c.hl ? 'hl' : '',
        c.table === '=' ? 'is-expr' : '',
        c.win ? 'is-win' : '',
        isFocusedCell ? 'is-focus' : '',
      ]
        .filter(Boolean)
        .join(' ');

      scene.nodes.push({
        key: `cell:${row.key}:${c.ref}`,
        kind: 'cell',
        cls: cellCls,
        html: formatVal(row.values[ci], c.fmt, false, c.mark),
        x: x + 12 + xOffs[ci],
        y: ry,
        w: widths[ci],
        h: 28,
        delay: cellDelay,
        enterFrom,
        enterAt,
        enterO,
        enter: 'pop',
        groups: [row.key],
      });
    });
  });

  return box;
}

function renderAside(scene, aside, x, y, opts) {
  const layout = computeAsideLayout(aside);
  const delay = opts.delay ?? 120;
  scene.nodes.push({
    key: 'aside',
    kind: 'slab',
    cls: 'slab--aside',
    html: `<div class="as-head"><span class="tb-ico">${ico('layers')}</span><span class="tb-name">${esc(aside.title || 'groups')}</span></div>`,
    x,
    y,
    w: layout.w,
    h: layout.h,
    delay,
    enter: 'pop',
  });

  layout.slots.forEach((slot, idx) => {
    const outHtml =
      slot.label != null
        ? `<i class="slot-arrow">→</i><span class="slot-out tone-bg-${slot.tone || 'c'}">${esc(slot.label)}</span>`
        : '';
    scene.nodes.push({
      key: `slot:${slot.id}`,
      kind: 'slot',
      cls: `slot ${slot.ok === true ? 'is-ok' : slot.ok === false ? 'is-no' : ''}`,
      html: `<span class="slot-lbl" style="width:${slot.lw}px"><code>${esc(slot.text)}</code>${outHtml}</span>`,
      x: x + slot.x,
      y: y + slot.y,
      w: slot.w,
      h: slot.h,
      delay: delay + 70 + idx * 55,
      enter: 'pop',
    });
  });

  layout.tokens.forEach((tok, idx) => {
    const colRef = aside.col ? aside.col.split('.')[1] : null;
    const enterAt = colRef && aside.table ? opts.geo?.[aside.table]?.cell(tok.key, colRef) : null;
    scene.nodes.push({
      key: `tok:${tok.key}`,
      kind: 'token',
      cls: `token ${tok.ok ? 'is-ok' : 'is-no'}`,
      html: esc(tok.text),
      x: x + tok.x,
      y: y + tok.y,
      w: tok.w,
      h: tok.h,
      delay: delay + 190 + idx * 65,
      enterAt,
      enterFrom: enterAt ? null : `row:${tok.key}`,
      enterO: 1,
      enter: 'pop',
      groups: opts.groupsOf?.(tok.key) || [],
    });
  });
}

function renderPlan(scene, plan, x, y) {
  const box = planBox(plan);
  const maxMs = Math.max(1, ...plan.nodes.map((n) => n.ms || 0));
  scene.nodes.push({
    key: 'plan',
    kind: 'slab',
    cls: 'slab--aside slab--plan',
    html: `<div class="as-head"><code>${esc(plan.title || 'Timing')}</code>${
      plan.total ? `<b class="pl-total ${plan.slowTotal ? 'is-slow' : ''}">${esc(plan.total)}</b>` : ''
    }</div>`,
    x,
    y,
    w: box.w,
    h: box.h,
    delay: 120,
    enter: 'pop',
  });

  plan.nodes.forEach((node, idx) => {
    const pct = node.ms != null ? Math.max(4, Math.round((node.ms / maxMs) * 100)) : 0;
    scene.nodes.push({
      key: `pn:${node.id || idx}`,
      kind: 'pnode',
      cls: `pnode ${node.slow ? 'is-slow' : ''} ${node.fixed ? 'is-fixed' : ''}`,
      html: `<div class="pn-main"><b>${esc(node.label)}</b><span>${esc(node.sub || '')}</span></div><div class="pn-nums"><span class="pn-rows">${esc(node.rows ?? '')}</span>${
        node.ms != null ? `<span class="pn-ms">${esc(node.msLabel || `${node.ms} ms`)}</span>` : ''
      }</div>${node.ms != null ? `<span class="pn-bar" style="width:${pct}%"></span>` : ''}`,
      x: x + 12,
      y: y + 52 + idx * 54,
      w: box.w - 24,
      h: 46,
      delay: 240 + idx * 140,
      enter: 'pop',
    });
  });
}

function renderUiSlab(scene, ui, layout, dims, x, y, opts) {
  const box = uiBox(layout, dims);
  const phase = opts.phase ?? 520;
  const chipsHtml = (ui.chips || [])
    .map((c) => `<span class="ui-chip ${c.on ? 'on' : ''}">${esc(c.text)}</span>`)
    .join('');

  scene.nodes.push({
    key: 'ui',
    kind: 'slab',
    cls: 'slab--ui',
    html: `<div class="ui-bar"><span class="ui-dots"><i></i><i></i><i></i></span><span>${esc(ui.url || 'output.py')}</span></div><div class="ui-head"><div class="ui-title-row"><b>${esc(ui.title || 'Output')}</b><small>${esc(ui.subtitle || '')}</small></div>${chipsHtml ? `<div class="ui-chips">${chipsHtml}</div>` : ''}</div><div class="ui-foot"><span>${esc(ui.status || '')}</span>${ui.footer || ''}</div>`,
    x,
    y,
    w: box.w,
    h: box.h,
    delay: 80,
  });

  if (!ui.ready && !ui.items.length) return box;

  const innerX = x + 14;
  const innerY = y + 108;
  const innerW = box.w - 28;
  const items = ui.items || [];

  if (layout === 'bars') {
    const maxVal = Math.max(1, ...items.map((it) => it.value || 0));
    items.forEach((it, idx) => {
      const w = 90 + Math.round(((it.value || 0) / maxVal) * (innerW - 100));
      scene.nodes.push({
        key: `ui:${it.key}`,
        kind: 'item',
        cls: `ui-item--bars tone-${it.tone || 'a'} ${it.warn ? 'is-warn' : ''}`,
        html: `<b>${esc(it.title)}</b><span>${esc(it.meta || it.value)}</span>`,
        x: innerX,
        y: innerY + idx * 40,
        w,
        h: 32,
        delay: phase + idx * 60,
        enter: 'pop',
        groups: [it.key],
      });
    });
  } else if (layout === 'kpi' || layout === 'grid') {
    const colW2 = (innerW - 10) / 2;
    items.forEach((it, idx) => {
      scene.nodes.push({
        key: `ui:${it.key}`,
        kind: 'item',
        cls: `ui-item--${layout} tone-${it.tone || 'a'} ${it.warn ? 'is-warn' : ''}`,
        html: `<small class="it-sub">${esc(it.title)}</small><b class="kpi-val">${esc(it.meta ?? it.sub ?? '')}</b>${it.sub && it.meta ? `<small class="it-sub">${esc(it.sub)}</small>` : ''}`,
        x: innerX + (idx % 2) * (colW2 + 10),
        y: innerY + Math.floor(idx / 2) * 96,
        w: colW2,
        h: 86,
        delay: phase + idx * 60,
        enter: 'pop',
        groups: [it.key],
      });
    });
  } else if (layout === 'table') {
    const cols = ui.colsW || [100, 90, 80];
    const gridCols = cols.map((w) => `${w}px`).join(' ');
    items.forEach((it, idx) => {
      scene.nodes.push({
        key: `ui:${it.key}`,
        kind: 'item',
        cls: `ui-item--table ${it.warn ? 'is-warn' : ''}`,
        html: `<div style="display:grid;grid-template-columns:${gridCols};width:100%">${(it.cols || [])
          .map((v) => `<span>${esc(v)}</span>`)
          .join('')}</div>`,
        x: innerX,
        y: innerY + idx * 32,
        w: innerW,
        h: 28,
        delay: phase + idx * 45,
        enter: 'pop',
        groups: [it.key],
      });
    });
  } else {
    items.forEach((it, idx) => {
      const iconHtml = it.avatar
        ? `<span class="it-av">${esc(it.avatar)}</span>`
        : `<span class="it-ico">${ico(it.icon || 'package')}</span>`;
      scene.nodes.push({
        key: `ui:${it.key}`,
        kind: 'item',
        cls: `ui-item--list tone-${it.tone || 'a'} ${it.warn ? 'is-warn' : ''}`,
        html: `${iconHtml}<div class="it-main"><span class="it-title">${esc(it.title)}</span>${
          it.sub ? `<span class="it-sub">${esc(it.sub)}</span>` : ''
        }</div><div class="it-meta">${esc(it.meta || '')}${
          it.metaSub ? `<small>${esc(it.metaSub)}</small>` : ''
        }</div>`,
        x: innerX,
        y: innerY + idx * 52,
        w: innerW,
        h: 44,
        delay: phase + idx * 50,
        enter: 'pop',
        groups: [it.key],
      });
    });
  }
  return box;
}

export function buildScene(built, model, arr = 'stack') {
  const rowMode = arr === 'row';
  const { def, dims, tones } = built;
  const scene = { nodes: [], links: [], callouts: [], exitMap: {} };

  const tableNames = model.tableOrder || model.tables.map((t) => t.name);
  const tBoxes = tableNames.map((name) => {
    const t = model.tables.find((x) => x.name === name);
    return { t, ...tableBox(t, dims.tables[name]) };
  });

  const dbW = Math.max(260, tBoxes.reduce((s, b) => s + b.w, 0) + 56 * Math.max(0, tBoxes.length - 1));
  const dbH = Math.max(110, ...tBoxes.map((b) => b.h));

  const resB = resultBox(dims);
  const asB = asideBox(model.aside);
  const plB = planBox(model.plan);
  const sideExtras = [asB, plB].filter(Boolean);
  const sideW = sideExtras.length ? Math.max(...sideExtras.map((b) => b.w)) : 0;
  const sideH = sideExtras.reduce((s, b) => s + b.h, 0) + Math.max(0, sideExtras.length - 1) * 18;

  const resZoneW = rowMode ? Math.max(resB.w, sideW) : resB.w + (sideW ? sideW + 24 : 0);
  const resZoneH = rowMode ? resB.h + (sideH ? sideH + 24 : 0) : Math.max(resB.h, sideH);

  const uiB = uiBox(def.uiLayout || 'list', dims);

  const zonePad = 18;
  const zoneHead = 24;
  const gap = 36;

  const dbX = 0;
  const dbY = 0;
  const resX = rowMode ? dbW + zonePad * 2 + gap : 0;
  const resY = rowMode ? 0 : dbH + zonePad * 2 + zoneHead + gap;
  const uiX = rowMode ? resX + resZoneW + zonePad * 2 + gap : Math.max(dbW, resZoneW) + zonePad * 2 + gap;
  const uiY = 0;

  const commonH = rowMode ? Math.max(dbH, resZoneH, uiB.h) : null;

  const addZone = (key, x, y, w, h, label) => {
    scene.nodes.push({
      key,
      kind: 'zone',
      cls: 'zone',
      html: `<span class="zone-lbl">${esc(label)}</span>`,
      x: x - zonePad,
      y: y - zonePad - zoneHead,
      w: w + zonePad * 2,
      h: h + zonePad * 2 + zoneHead,
      enter: 'pop',
    });
  };

  addZone('zone:db', dbX, dbY, dbW, commonH || dbH, 'INPUT DATAFRAMES');
  addZone('zone:res', resX, resY, resZoneW, commonH || resZoneH, 'RESULT DATAFRAME');
  addZone('zone:ui', uiX, uiY, uiB.w, commonH || Math.max(uiB.h, resY + resZoneH), 'APP / OUTPUT');

  let curX = dbX;
  const geo = {};
  const fkKeys = [].concat(def.fk || []).flatMap((f) => [f.from, f.to]);
  tBoxes.forEach((b, idx) => {
    geo[b.t.name] = renderTableSlab(scene, b.t, curX, dbY, {
      keys: fkKeys,
      maxRows: dims.tables[b.t.name],
      delay: idx * 60,
    });
    curX += b.w + 56;
  });

  renderResultSlab(scene, model.result, dims, resX, resY, {
    tones,
    copy: def.copy || model.show.copy,
    geo,
    phase: model.timing.result,
    buckets: !!model.aside?.buckets,
  });

  const groupsOf = (rowK) =>
    model.tables.find((t) => rowK.startsWith(`${t.name}:`))?.rows.find((r) => r.key === rowK)?.groups || [];

  let sideY = rowMode ? resY + resB.h + 24 : resY;
  const sideX = rowMode ? resX : resX + resB.w + 24;
  if (model.aside) {
    renderAside(scene, model.aside, sideX, sideY, { delay: model.timing.result ?? 140, geo, groupsOf });
    sideY += asB.h + 18;
  }
  if (model.plan) {
    renderPlan(scene, model.plan, sideX, sideY);
  }

  renderUiSlab(scene, model.ui, def.uiLayout || 'list', dims, uiX, uiY, {
    phase: model.timing.ui,
  });

  if (model.packet) {
    const pw = Math.max(124, model.packet.text.length * 7.6 + 48);
    const dbPos = { x: Math.max(0, dbW - pw), y: -82, w: pw, h: 30 };
    const uiPos = { x: uiX, y: -82, w: pw, h: 30 };
    const isResp = model.packet.at === 'app';
    const [fromPos, toPos] = isResp ? [dbPos, uiPos] : [uiPos, dbPos];
    scene.nodes.push({
      key: 'packet',
      kind: 'packet',
      cls: `packet ${isResp ? 'is-resp' : 'is-req'}`,
      html: `<span class="pk-ico">${ico(isResp ? 'arrow-right' : 'arrow-left')}</span><code>${esc(model.packet.text)}</code>`,
      x: toPos.x,
      y: toPos.y,
      w: pw,
      h: 30,
      enterAt: fromPos,
      enterO: 1,
    });
  }

  // Links
  const resCols = model.result ? [...new Set(model.result.columns.filter((c) => !c.isIndex).map((c) => c.table))] : [];
  for (const lk of model.links) {
    if (lk.raw) {
      scene.links.push({
        key: lk.key,
        kind: lk.kind,
        from: { node: lk.from, side: lk.fromSide || 'r' },
        to: { node: lk.to, side: lk.toSide || 'l' },
        bend: lk.bend ?? 30,
        delay: lk.delay ?? 300,
        arrow: lk.arrow ?? true,
        dashed: !!lk.dashed,
        cls: lk.cls || '',
        groups: lk.groups || [],
      });
    } else if (lk.kind === 'match' || lk.kind === 'fk') {
      const lt = lk.from.split(':')[0];
      const rt = lk.to.split(':')[0];
      const leftFirst = tableNames.indexOf(lt) < tableNames.indexOf(rt);
      scene.links.push({
        key: lk.key,
        kind: lk.kind,
        from: { node: `row:${lk.from}`, side: leftFirst ? 'r' : 'l' },
        to: { node: `row:${lk.to}`, side: leftFirst ? 'l' : 'r' },
        bend: 34,
        delay: 280,
        arrow: lk.kind !== 'match',
        groups: lk.groups || [],
      });
    } else if (lk.kind === 'feed' && resCols.length) {
      scene.links.push({
        key: lk.key,
        kind: 'feed',
        from: { node: `rowbg:${lk.from}`, side: 'r' },
        to: { node: `ui:${lk.to}`, side: 'l' },
        bend: 60,
        delay: 480,
        dashed: true,
        head: 6,
        groups: lk.groups || [],
      });
    }
  }

  if (model.show.links?.includes('wire')) {
    scene.links.push({
      key: 'wire',
      kind: 'wire',
      from: { node: 'ui', side: 't' },
      to: { node: `tbl:${def.tables[0]}`, side: 't' },
      bend: 64,
      dashed: true,
      arrow: false,
      delay: 0,
    });
  }

  if (model.result?.visible) {
    for (const r of model.result.rows) {
      for (const s of r.sources) {
        scene.links.push({
          key: `tr:${r.key}:${s}`,
          kind: 'trace',
          cls: 'lk--hover',
          from: { node: `row:${s}`, side: rowMode ? 'r' : 'b' },
          to: { node: `rowbg:${r.key}`, side: rowMode ? 'l' : 't' },
          bend: 50,
          arrow: false,
          draw: false,
          dashed: true,
          groups: [r.key],
        });
      }
    }
  }

  // Callouts
  (model.callouts || []).forEach((co, ci) => {
    let node = `row:${co.at}`;
    if (co.at.startsWith('table:')) node = `tbl:${co.at.slice(6)}`;
    else if (co.at === 'result') node = 'res';
    else if (co.at === 'ui' || co.at.startsWith('ui:') || co.at.startsWith('rowbg:') || co.at.startsWith('cell:')) node = co.at;
    else if (co.at.startsWith('res:')) node = `rowbg:${co.at.slice(4)}`;

    scene.callouts.push({
      key: `co:${model.index}:${ci}`,
      node,
      side: co.side || 't',
      dx: co.dx ?? 0,
      dy: co.dy ?? -34,
      html: co.text,
      tone: co.tone || 'ink',
      kind: 'pill',
      delay: co.delay ?? 550,
    });
  });

  return scene;
}

export function measureBounds(built, arr = 'stack') {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const m of built.models) {
    for (const n of buildScene(built, m, arr).nodes) {
      b.x0 = Math.min(b.x0, n.x);
      b.y0 = Math.min(b.y0, n.y);
      b.x1 = Math.max(b.x1, n.x + n.w);
      b.y1 = Math.max(b.y1, n.y + n.h);
    }
  }
  return b;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 100) / 100;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;

const ANCHORS = {
  r: [1, 0.5, [1, 0]],
  l: [0, 0.5, [-1, 0]],
  t: [0.5, 0, [0, -1]],
  b: [0.5, 1, [0, 1]],
  c: [0.5, 0.5, [0, -1]],
  tr: [1, 0, [0, -1]],
  tl: [0, 0, [0, -1]],
};

const PAN_LEAD = 560;
const TRAVEL_HOLD = 760;
const SETTLE = 520;
const ZONE_RANK = { 'zone:db': 0, 'zone:res': 1, 'zone:ui': 2 };
const EXIT_BASE = { 'zone:db': 0, 'zone:res': 240, 'zone:ui': 880 };

const boxOf = (r) => ({ x: r.x, y: r.y, w: r.w, h: r.h });
const centerOf = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const inside = (r, [x, y]) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const unionBox = (list) => {
  const valid = list.filter(Boolean);
  if (!valid.length) return null;
  const x = Math.min(...valid.map((r) => r.x));
  const y = Math.min(...valid.map((r) => r.y));
  return { x, y, w: Math.max(...valid.map((r) => r.x + r.w)) - x, h: Math.max(...valid.map((r) => r.y + r.h)) - y };
};
const padBox = (r, mw, mh) => {
  const [cx, cy] = centerOf(r);
  const w = Math.max(r.w, mw);
  const h = Math.max(r.h, mh);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
};

function planTour(curNodes, scene, { jump = false, fits = () => true } = {}) {
  const nextMap = new Map(scene.nodes.map((n) => [n.key, n]));
  const zones = scene.nodes.filter((n) => n.kind === 'zone').map((n) => ({ key: n.key, r: boxOf(n) }));
  const slabs = scene.nodes.filter((n) => n.kind === 'slab').map((n) => ({ key: n.key, r: boxOf(n) }));
  const zoneOf = (r) => zones.find((z) => inside(z.r, centerOf(r)))?.key || 'free';
  const hostOf = (r) =>
    slabs
      .filter((s) => inside(s.r, centerOf(r)))
      .sort((a, b) => a.r.w * a.r.h - b.r.w * b.r.h)[0]?.r || null;
  const fromRect = (n) =>
    unionBox(
      []
        .concat(n.enterFrom || [])
        .map((k) => (nextMap.get(k) ? boxOf(nextMap.get(k)) : curNodes.get(k)?.cur))
        .filter(Boolean)
    ) || (n.enterAt ? boxOf(n.enterAt) : null);

  const events = [];
  for (const n of scene.nodes) {
    if (n.kind === 'zone') continue;
    const prev = curNodes.get(n.key);
    const r = boxOf(n);
    let from = null;
    if (!prev || prev.exiting) from = fromRect(n);
    else {
      const e = prev.spec || prev.cur;
      const moved = Math.abs(e.x - r.x) > 2 || Math.abs(e.y - r.y) > 2 || Math.abs(e.w - r.w) > 2 || Math.abs(e.h - r.h) > 2;
      const changed = !prev.spec || (n.html !== undefined && n.html !== prev.spec.html) || n.cls !== prev.spec.cls || n.kind !== prev.spec.kind;
      if ((!moved && !changed) || (n.kind === 'slab' && !moved)) continue;
    }
    events.push({ key: n.key, kind: n.kind, t: n.delay || 0, r, from });
  }

  const exiting = [...curNodes].filter(([k, v]) => !nextMap.has(k) && !v.exiting);
  exiting.forEach(([k, v]) => {
    const r = v.spec ? boxOf(v.spec) : { ...v.cur };
    events.push({ key: k, exit: true, t: EXIT_BASE[zoneOf(r)] ?? 0, r });
  });

  const groups = [];
  const byZone = new Map();
  const ensureZone = (z) => {
    if (!byZone.has(z)) {
      const g = { zone: z, t0: Infinity, exitT: Infinity, events: [], rank: ZONE_RANK[z] ?? 1 };
      byZone.set(z, g);
      groups.push(g);
    }
    return byZone.get(z);
  };
  const free = [];
  for (const ev of events) {
    const z = zoneOf(ev.r);
    if (z === 'free') free.push(ev);
    else {
      const g = ensureZone(z);
      g.events.push(ev);
      if (ev.exit) g.exitT = Math.min(g.exitT, ev.t);
      else g.t0 = Math.min(g.t0, ev.t);
    }
  }
  for (const g of byZone.values()) {
    g.onlyExits = g.t0 === Infinity;
    if (g.onlyExits) {
      g.t0 = g.exitT;
      g.host = unionBox(g.events.map((e) => hostOf(e.r)));
      g.silent = !g.host;
    }
  }
  for (const ev of free) {
    const [cx, cy] = centerOf(ev.r);
    const nearest = zones
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(Math.max(a.r.x - cx, 0, cx - a.r.x - a.r.w), Math.max(a.r.y - cy, 0, cy - a.r.y - a.r.h)) -
          Math.hypot(Math.max(b.r.x - cx, 0, cx - b.r.x - b.r.w), Math.max(b.r.y - cy, 0, cy - b.r.y - b.r.h))
      )[0]?.key;
    groups.push({ zone: 'free', t0: ev.t, events: [ev], rank: nearest === 'zone:ui' ? -0.5 : (ZONE_RANK[nearest] ?? 1) + 0.5 });
  }
  groups.sort((a, b) => a.t0 - b.t0 || a.rank - b.rank);

  for (const g of groups) {
    const zr = zones.find((z) => z.key === g.zone)?.r;
    const cross = g.events.filter((e) => e.from && (!zr || !inside(zr, centerOf(e.from))));
    g.travel = g.zone === 'free' || cross.length >= Math.max(1, g.events.length * 0.3);
  }

  let cursor = jump ? 0 : -Infinity;
  let offset = 0;
  let lastStart = 0;
  groups.forEach((g) => {
    if (g.silent) {
      g.offset = Math.max(offset, lastStart - g.t0);
      g.start = g.t0 + g.offset;
      return;
    }
    const target = Number.isFinite(cursor) ? (g.travel ? cursor : cursor + PAN_LEAD) : jump ? 0 : PAN_LEAD;
    offset = Math.max(offset, target - g.t0);
    g.offset = offset;
    g.start = g.t0 + offset;
    lastStart = g.start;
    cursor = g.start + (g.travel ? TRAVEL_HOLD : 0) + SETTLE;
  });

  const offByKey = new Map();
  groups.forEach((g) => g.events.forEach((e) => offByKey.set(e.key, g.offset)));
  const offByZone = new Map(groups.filter((g) => g.zone !== 'free').map((g) => [g.zone, g.offset]));
  const delayOf = (n) => offByKey.get(n.key) ?? offByZone.get(zoneOf(boxOf(n))) ?? 0;

  const frame = {
    ...scene,
    nodes: scene.nodes.map((n) => (n.kind === 'zone' ? n : { ...n, delay: (n.delay || 0) + delayOf(n) })),
  };
  const nodeOff = (key) => (nextMap.has(key) ? delayOf(nextMap.get(key)) : 0);
  frame.links = (scene.links || []).map((l) => ({
    ...l,
    delay: (l.delay || 0) + Math.max(nodeOff(l.from?.node), nodeOff(l.to?.node)),
  }));
  frame.callouts = (scene.callouts || []).map((c) => ({
    ...c,
    delay: (c.delay ?? 500) + nodeOff(c.node),
  }));

  const shots = [];
  for (const g of groups) {
    if (g.silent) continue;
    let rect;
    if (g.onlyExits) {
      rect = fits(g.host) ? g.host : padBox(unionBox(g.events.map((e) => e.r)), 300, 220);
      shots.push({ at: g.start - PAN_LEAD, rect, dur: PAN_LEAD });
    } else if (g.zone === 'free') {
      const ev = g.events[0];
      if (ev.from) shots.push({ at: g.start - PAN_LEAD, rect: padBox(ev.from, 340, 240), dur: PAN_LEAD });
      rect = padBox(ev.r, 340, 240);
    } else {
      const evs = g.events.filter((e) => !e.exit || g.events.every((x) => x.exit));
      const host = unionBox(evs.map((e) => (e.kind === 'slab' ? e.r : hostOf(e.r) || e.r)));
      const raw = unionBox(evs.map((e) => e.r));
      rect = host && fits(host) ? host : padBox(raw, 300, 220);
    }
    shots.push(g.travel ? { at: g.start + 60, rect, dur: TRAVEL_HOLD } : { at: g.start - PAN_LEAD, rect, dur: PAN_LEAD });
  }
  if (!shots.length) {
    const uiNode = scene.nodes.find((n) => n.key === 'ui');
    if (uiNode) shots.push({ at: 0, rect: boxOf(uiNode), dur: 500 });
  }
  if (jump && shots.length) shots[0].at = 0;
  shots.forEach((s) => (s.at = Math.max(0, s.at)));

  return {
    frame,
    shots,
    exitDelay: Object.fromEntries(exiting.map(([k]) => [k, offByKey.get(k) ?? 0])),
    end: Math.max(0, ...groups.filter((g) => !g.silent).map((g) => g.start)),
  };
}

export class SceneCanvas {
  constructor(host, { onHover } = {}) {
    this.host = host;
    this.onHover = onHover;
    host.classList.add('sc');
    host.innerHTML = `<div class="sc-world"></div><svg class="sc-links"><g class="sc-leaders"></g><g class="sc-linkg"></g></svg><div class="sc-callouts"></div>`;
    this.world = host.querySelector('.sc-world');
    this.leaderG = host.querySelector('.sc-leaders');
    this.linkG = host.querySelector('.sc-linkg');
    this.calloutLayer = host.querySelector('.sc-callouts');
    this.nodes = new Map();
    this.links = new Map();
    this.callouts = new Map();
    this.cam = { s: 1, tx: 0, ty: 0 };
    this.camAnim = null;
    this.user = { zoom: 1, px: 0, py: 0 };
    this.tourQ = [];
    this.followRect = null;
    this.bounds = { x0: 0, y0: 0, x1: 600, y1: 400 };
    this.raf = null;
    this.dirty = true;
    this.groupIndex = new Map();
    this._bindInput();
    this._ro = new ResizeObserver(() => this._setCam(this.followRect ? this._camFor(this.followRect) : this._targetCam(), 0));
    this._ro.observe(host);
  }

  _fit() {
    const w = this.host.clientWidth || 800;
    const h = this.host.clientHeight || 600;
    const b = this.bounds;
    const compact = w < 640;
    const pad = compact ? { l: 12, r: 12, t: 46, b: 46 } : { l: 28, r: 28, t: 54, b: 54 };
    const aw = Math.max(60, w - pad.l - pad.r);
    const ah = Math.max(60, h - pad.t - pad.b);
    return {
      s: Math.min(aw / Math.max(1, b.x1 - b.x0), ah / Math.max(1, b.y1 - b.y0), 1.25),
      ax: pad.l + aw / 2,
      ay: pad.t + ah / 2,
      cx: (b.x0 + b.x1) / 2,
      cy: (b.y0 + b.y1) / 2,
    };
  }

  _targetCam() {
    const f = this._fit();
    const s = f.s * this.user.zoom;
    return { s, tx: f.ax - s * f.cx + this.user.px, ty: f.ay - s * f.cy + this.user.py };
  }

  _followScale(rect) {
    const w = this.host.clientWidth || 800;
    const h = this.host.clientHeight || 600;
    const pad = w < 640 ? { l: 12, r: 12, t: 48, b: 46 } : { l: 14, r: 14, t: 56, b: 54 };
    const aw = Math.max(50, w - pad.l - pad.r);
    const ah = Math.max(50, h - pad.t - pad.b);
    const min = Math.max(0.5, this._fit().s);
    return { aw, ah, pad, fit: Math.min(aw / Math.max(1, rect.w), ah / Math.max(1, rect.h)), min };
  }

  _fits(rect) {
    const fs = this._followScale(rect);
    return fs.fit >= fs.min;
  }

  _camFor(rect) {
    const { aw, ah, pad, fit, min } = this._followScale(rect);
    const s = clamp(fit, min, 1.15);
    const ox = rect.w * s > aw ? rect.x + (aw - 12) / (2 * s) : rect.x + rect.w / 2;
    const oy = rect.h * s > ah ? rect.y + (ah - 12) / (2 * s) : rect.y + rect.h / 2;
    return { s, tx: pad.l + aw / 2 - s * ox, ty: pad.t + ah / 2 - s * oy };
  }

  _leaveTour() {
    if (!this.followRect && !this.tourQ.length) return;
    this.tourQ = [];
    this.followRect = null;
    this.camAnim = null;
    const f = this._fit();
    this.user = {
      zoom: this.cam.s / f.s,
      px: this.cam.tx - (f.ax - this.cam.s * f.cx),
      py: this.cam.ty - (f.ay - this.cam.s * f.cy),
    };
  }

  _setCam(cam, dur) {
    if (dur) {
      this.camAnim = { from: { ...this.cam }, to: cam, t0: performance.now(), dur };
    } else {
      this.cam = cam;
      this.camAnim = null;
    }
    this.dirty = true;
    this.kick();
  }

  resetView() {
    this.tourQ = [];
    this.followRect = null;
    this.user = { zoom: 1, px: 0, py: 0 };
    this._setCam(this._targetCam(), 500);
  }

  zoomBy(factor) {
    this._leaveTour();
    this._zoomAt(factor, this.host.clientWidth / 2, this.host.clientHeight / 2);
  }

  _zoomAt(factor, mx, my) {
    const curS = this.cam.s;
    const nextFactor = clamp(curS * factor, 0.25, 3.5) / curS;
    this.user.zoom *= nextFactor;
    const nx = mx - nextFactor * (mx - this.cam.tx);
    const ny = my - nextFactor * (my - this.cam.ty);
    const base = this._targetCam();
    this.user.px += nx - base.tx;
    this.user.py += ny - base.ty;
    this._setCam(this._targetCam(), 0);
  }

  _bindInput() {
    const pointers = new Map();
    let drag = null;
    let pinch = null;

    const startPinch = () => {
      const [a, b] = [...pointers.values()];
      pinch = {
        dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
      };
      drag = null;
    };

    this.host.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('button, a')) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        this.host.setPointerCapture(e.pointerId);
      } catch {}
      if (pointers.size === 2) startPinch();
      else if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, px: this.user.px, py: this.user.py, moved: false };
    });

    this.host.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinch) {
        this._leaveTour();
        const [a, b] = [...pointers.values()];
        const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const rect = this.host.getBoundingClientRect();
        this._zoomAt(dist / pinch.dist, mx - rect.left, my - rect.top);
        this.user.px += mx - pinch.mx;
        this.user.py += my - pinch.my;
        this._setCam(this._targetCam(), 0);
        pinch = { dist, mx, my };
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      if (!drag.moved && (this.followRect || this.tourQ.length)) {
        this._leaveTour();
        Object.assign(drag, { x: e.clientX, y: e.clientY, px: this.user.px, py: this.user.py });
      }
      drag.moved = true;
      this.host.classList.add('is-dragging');
      this.user.px = drag.px + dx;
      this.user.py = drag.py + dy;
      this._setCam(this._targetCam(), 0);
    });

    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 1) {
        const [rem] = [...pointers.values()];
        drag = { x: rem.x, y: rem.y, px: this.user.px, py: this.user.py, moved: false };
      } else if (pointers.size === 0) {
        drag = null;
        this.host.classList.remove('is-dragging');
      }
    };
    this.host.addEventListener('pointerup', endPointer);
    this.host.addEventListener('pointercancel', endPointer);
    this.host.addEventListener('dblclick', () => this.resetView());
    this.host.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this._leaveTour();
        const rect = this.host.getBoundingClientRect();
        this._zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
      },
      { passive: false }
    );
    this.host.addEventListener('pointerover', (e) => {
      if (drag) return;
      const el = e.target.closest('.n[data-key]');
      const entry = el && this.nodes.get(el.dataset.key);
      if (!entry || !entry.groups.length) return this._clearHover();
      this._hover(entry.groups);
    });
    this.host.addEventListener('pointerleave', () => this._clearHover());
  }

  _hover(groups) {
    const nSet = new Set();
    const lSet = new Set();
    groups.forEach((g) => {
      const rec = this.groupIndex.get(g);
      rec?.nodes.forEach((k) => nSet.add(k));
      rec?.links.forEach((k) => lSet.add(k));
    });
    this.host.classList.add('is-hovering');
    for (const [k, n] of this.nodes) n.el.classList.toggle('is-rel', nSet.has(k));
    for (const [k, l] of this.links) l.el.classList.toggle('is-rel', lSet.has(k));
    this.onHover?.(groups);
  }

  _clearHover() {
    this.host.classList.remove('is-hovering');
    for (const n of this.nodes.values()) n.el.classList.remove('is-rel');
    for (const l of this.links.values()) l.el.classList.remove('is-rel');
    this.onHover?.([]);
  }

  hoverGroups(groups) {
    if (!groups || !groups.length) this._clearHover();
    else this._hover(groups);
  }

  _scheduleAnim(rec, to, t0, dur, now) {
    const a = rec.anim;
    if (a && now >= a.t0 && now < a.t0 + a.dur && t0 > now) {
      rec.queued = { to, t0, dur: Math.max(1, dur) };
      return rec.queued;
    }
    rec.queued = null;
    rec.anim = { from: { ...rec.cur }, to, t0, dur: Math.max(1, dur) };
    return rec.anim;
  }

  render(scene, { duration = 760, instant = false, follow = null } = {}) {
    const now = performance.now();
    const mult = REDUCED ? 0.35 : 1;
    const dur = instant ? 0 : duration * mult;
    if (scene.bounds) this.bounds = scene.bounds;

    let tour = null;
    if ((follow === 'tour' || follow === 'jump') && !instant) {
      tour = planTour(this.nodes, scene, { jump: follow === 'jump', fits: (r) => this._fits(r) });
      scene = tour.frame;
    }

    const nextNodes = new Map(scene.nodes.map((n) => [n.key, n]));
    for (const spec of scene.nodes) {
      const target = { x: spec.x, y: spec.y, w: spec.w, h: spec.h, o: 1, s: 1 };
      const delay = instant ? 0 : (spec.delay || 0) * mult;
      let rec = this.nodes.get(spec.key);
      if (!rec) {
        const el = document.createElement('div');
        el.className = 'n';
        el.dataset.key = spec.key;
        this.world.appendChild(el);
        rec = { el, cur: null, spec: null, html: null, cls: null, last: {}, groups: [], hidden: false };
        this.nodes.set(spec.key, rec);

        const fromNode = spec.enterFrom && (nextNodes.get(spec.enterFrom) || this.nodes.get(spec.enterFrom)?.cur);
        const startBox = fromNode || spec.enterAt;
        if (instant) {
          rec.cur = { ...target };
        } else if (startBox) {
          rec.cur = { x: startBox.x, y: startBox.y, w: startBox.w, h: startBox.h, o: spec.enterO ?? 0, s: 1 };
        } else {
          rec.cur = { ...target, o: 0 };
          if (spec.enter === 'rise') rec.cur.y += 10;
          else if (spec.enter === 'pop') rec.cur.s = 0.86;
          else rec.cur.y -= 16;
        }
        rec.hidden = !instant && delay > 0;
        this._syncContent(rec, spec);
        this._applyNode(rec);
      } else {
        rec.exiting = false;
        if (instant || !delay) this._syncContent(rec, spec);
        else rec.pending = spec;
      }
      rec.spec = spec;
      rec.groups = spec.groups || [];
      const anim = this._scheduleAnim(rec, target, now + delay, spec.dur != null && !instant ? spec.dur * mult : dur, now);
      if (spec.fadeLate && anim) anim.fadeLate = true;
    }

    for (const [key, rec] of this.nodes) {
      if (nextNodes.has(key) || rec.exiting) continue;
      rec.exiting = true;
      rec.groups = [];
      const exitKey = scene.exitMap?.[key] ?? rec.spec?.exitTo;
      const dest = exitKey && (nextNodes.get(exitKey) || this.nodes.get(exitKey)?.cur);
      const to = dest
        ? { ...rec.cur, x: dest.x, y: dest.y, w: dest.w, h: dest.h, o: 0 }
        : { ...rec.cur, o: 0, y: rec.cur.y - 12 };
      if (scene.exitMap?.[key] && dest && !instant) {
        const anim = this._scheduleAnim(rec, to, now + (nextNodes.get(exitKey)?.delay || 0) * mult, dur * 1.1, now);
        if (anim) anim.fadeLate = true;
      } else {
        this._scheduleAnim(rec, to, now + (tour?.exitDelay[key] || 0) * mult, instant ? 0 : dur * 0.7, now);
      }
    }

    const nextLinks = new Set();
    for (const lk of scene.links || []) {
      nextLinks.add(lk.key);
      let rec = this.links.get(lk.key);
      if (!rec) {
        const g = document.createElementNS(SVG_NS, 'g');
        g.innerHTML = `<path class="lk-halo" pathLength="1"/><path class="lk-line"${lk.dashed ? '' : ' pathLength="1"'}/><path class="lk-head"/><circle class="lk-dot" r="3"/>`;
        this.linkG.appendChild(g);
        rec = { el: g, halo: g.children[0], line: g.children[1], head: g.children[2], dot: g.children[3], cur: { o: 0, p: instant || lk.draw === false ? 1 : 0 } };
        this.links.set(lk.key, rec);
      }
      rec.exiting = false;
      rec.spec = lk;
      rec.groups = lk.groups || [];
      rec.el.setAttribute('class', `lk lk--${lk.kind} ${lk.cls || ''}`);
      rec.anim = { from: { ...rec.cur }, to: { o: 1, p: 1 }, t0: now + (instant ? 0 : (lk.delay || 0) * mult), dur: Math.max(1, dur) };
    }
    for (const [key, rec] of this.links) {
      if (nextLinks.has(key) || rec.exiting) continue;
      rec.exiting = true;
      rec.groups = [];
      rec.anim = { from: { ...rec.cur }, to: { o: 0, p: rec.cur.p }, t0: now, dur: Math.max(1, dur * 0.45) };
    }

    const nextCallouts = new Set();
    for (const co of scene.callouts || []) {
      nextCallouts.add(co.key);
      let rec = this.callouts.get(co.key);
      if (!rec) {
        const el = document.createElement('div');
        const leader = document.createElementNS(SVG_NS, 'path');
        this.calloutLayer.appendChild(el);
        this.leaderG.appendChild(leader);
        rec = { el, leader, cur: { o: 0 } };
        this.callouts.set(co.key, rec);
      }
      rec.exiting = false;
      rec.spec = co;
      rec.el.innerHTML = co.html;
      rec.el.className = `co co--${co.kind || 'pill'} tone-${co.tone || 'ink'}`;
      rec.leader.setAttribute('class', `co-leader tone-${co.tone || 'ink'}`);
      rec.anim = { from: { ...rec.cur }, to: { o: 1 }, t0: now + (instant ? 0 : (co.delay ?? 500) * mult), dur: Math.max(1, dur * 0.6) };
    }
    for (const [key, rec] of this.callouts) {
      if (nextCallouts.has(key) || rec.exiting) continue;
      rec.exiting = true;
      rec.anim = { from: { ...rec.cur }, to: { o: 0 }, t0: now, dur: Math.max(1, dur * 0.35) };
    }

    this.groupIndex = new Map();
    const reg = (g, bucket, key) => {
      if (!this.groupIndex.has(g)) this.groupIndex.set(g, { nodes: new Set(), links: new Set() });
      this.groupIndex.get(g)[bucket].add(key);
    };
    for (const n of scene.nodes) (n.groups || []).forEach((g) => reg(g, 'nodes', n.key));
    for (const l of scene.links || []) (l.groups || []).forEach((g) => reg(g, 'links', l.key));

    this._clearHover();
    if (tour) {
      this.tourQ = tour.shots.map((s, i) => ({
        ...s,
        at: now + s.at * mult,
        dur: follow === 'jump' && i === 0 ? 0 : s.dur,
      }));
      this.tourUntil = now + (tour.end + 1400) * mult;
    } else if (follow) {
      this.tourQ = [];
      this._setCam(this.followRect ? this._camFor(this.followRect) : this._targetCam(), instant ? 0 : dur);
    } else {
      this.tourQ = [];
      this.followRect = null;
      this._setCam(this._targetCam(), instant ? 0 : dur);
    }
    this.kick();
  }

  _syncContent(rec, spec) {
    const cls = `n n--${spec.kind} ${spec.cls || ''}`;
    if (rec.cls !== cls) {
      const isRel = rec.el.classList.contains('is-rel');
      rec.el.className = cls + (isRel ? ' is-rel' : '');
      rec.cls = cls;
    }
    if (spec.html !== undefined && spec.html !== rec.html) {
      rec.el.innerHTML = spec.html;
      rec.html = spec.html;
    }
  }

  _applyNode(rec) {
    const c = rec.cur;
    const st = rec.el.style;
    const tr = `translate(${round2(c.x)}px,${round2(c.y)}px)${Math.abs(c.s - 1) > 0.001 ? ` scale(${round2(c.s)})` : ''}`;
    if (rec.last.tr !== tr) st.transform = rec.last.tr = tr;
    const w = round2(c.w);
    const h = round2(c.h);
    const o = rec.hidden ? 0 : round2(clamp(c.o, 0, 1));
    if (rec.last.w !== w) st.width = `${(rec.last.w = w)}px`;
    if (rec.last.h !== h) st.height = `${(rec.last.h = h)}px`;
    if (rec.last.o !== o) {
      st.opacity = rec.last.o = o;
      st.visibility = o < 0.01 ? 'hidden' : '';
    }
  }

  kick() {
    if (!this.raf) this.raf = requestAnimationFrame((t) => this._tick(t));
  }

  _project(pt) {
    return [this.cam.tx + this.cam.s * pt[0], this.cam.ty + this.cam.s * pt[1]];
  }

  _anchor(ref) {
    const rec = this.nodes.get(ref.node);
    if (!rec || !rec.cur) return null;
    const [ax, ay, dir] = ANCHORS[ref.side || 'c'];
    const c = rec.cur;
    return {
      p: [c.x + c.w / 2 + (ax - 0.5) * c.w * c.s, c.y + c.h / 2 + (ay - 0.5) * c.h * c.s],
      d: dir,
      o: rec.hidden ? 0 : c.o,
    };
  }

  _tick(now) {
    this.raf = null;
    let active = false;

    while (this.tourQ.length && now >= this.tourQ[0].at) {
      const shot = this.tourQ.shift();
      this.followRect = shot.rect;
      this._setCam(this._camFor(shot.rect), shot.dur === 0 ? 0 : (shot.dur ?? 650) * (REDUCED ? 0.35 : 1));
    }
    if (this.tourQ.length) active = true;

    if (this.camAnim) {
      const a = this.camAnim;
      const t = clamp((now - a.t0) / a.dur, 0, 1);
      const e = easeInOut(t);
      const hw = this.host.clientWidth / 2;
      const hh = this.host.clientHeight / 2;
      const center = (cam) => [(hw - cam.tx) / cam.s, (hh - cam.ty) / cam.s];
      const [cx0, cy0] = center(a.from);
      const [cx1, cy1] = center(a.to);
      const s = a.from.s * (a.to.s / a.from.s) ** e;
      this.cam = { s, tx: hw - s * (cx0 + (cx1 - cx0) * e), ty: hh - s * (cy0 + (cy1 - cy0) * e) };
      if (t >= 1) this.camAnim = null;
      else active = true;
      this.dirty = true;
    }

    if (this.dirty) {
      this.world.style.transform = `translate(${round2(this.cam.tx)}px,${round2(this.cam.ty)}px) scale(${this.cam.s})`;
      this.host.style.setProperty('--gs', `${round2(24 * this.cam.s)}px`);
      this.host.style.setProperty('--gx', `${round2(this.cam.tx)}px`);
      this.host.style.setProperty('--gy', `${round2(this.cam.ty)}px`);
    }

    let moved = this.dirty;

    for (const [key, rec] of this.nodes) {
      if (rec.queued && now >= rec.queued.t0) {
        rec.anim = { ...rec.queued, from: { ...rec.cur } };
        rec.queued = null;
      }
      const a = rec.anim;
      if (!a) {
        if (rec.queued) active = true;
        continue;
      }
      active = true;
      if (now < a.t0) continue;
      if (rec.pending && !rec.queued) {
        this._syncContent(rec, rec.pending);
        rec.pending = null;
      }
      rec.hidden = false;
      const t = clamp((now - a.t0) / a.dur, 0, 1);
      const es = easeInOut(t);
      const eo = a.fadeLate ? clamp((t - 0.62) / 0.38, 0, 1) : easeOut(t);
      for (const prop of ['x', 'y', 'w', 'h', 'o', 's']) {
        rec.cur[prop] = a.from[prop] + (a.to[prop] - a.from[prop]) * (prop === 'o' ? eo : es);
      }
      this._applyNode(rec);
      moved = true;
      if (t >= 1) {
        rec.anim = null;
        if (rec.exiting && !rec.queued) {
          rec.el.remove();
          this.nodes.delete(key);
        }
      }
    }

    for (const [key, rec] of this.links) {
      const a = rec.anim;
      if (!a) continue;
      active = true;
      if (now < a.t0) continue;
      const t = clamp((now - a.t0) / a.dur, 0, 1);
      rec.cur.o = a.from.o + (a.to.o - a.from.o) * easeOut(t);
      rec.cur.p = a.from.p + (a.to.p - a.from.p) * easeInOut(t);
      moved = true;
      if (t >= 1) {
        rec.anim = null;
        if (rec.exiting) {
          rec.el.remove();
          this.links.delete(key);
        }
      }
    }

    for (const [key, rec] of this.callouts) {
      const a = rec.anim;
      if (!a) continue;
      active = true;
      if (now < a.t0) continue;
      const t = clamp((now - a.t0) / a.dur, 0, 1);
      rec.cur.o = a.from.o + (a.to.o - a.from.o) * easeOut(t);
      moved = true;
      if (t >= 1) {
        rec.anim = null;
        if (rec.exiting) {
          rec.el.remove();
          rec.leader.remove();
          this.callouts.delete(key);
        }
      }
    }

    if (moved || active) {
      this._drawLinks();
      this._drawCallouts();
    }

    this.dirty = false;
    if (active) this.kick();
  }

  _drawLinks() {
    for (const rec of this.links.values()) {
      const spec = rec.spec;
      const from = this._anchor(spec.from);
      const to = this._anchor(spec.to);
      if (!from || !to) {
        rec.el.style.display = 'none';
        continue;
      }
      rec.el.style.display = '';
      const bend = spec.bend ?? 36;
      const c1 = [from.p[0] + from.d[0] * bend, from.p[1] + from.d[1] * bend];
      const c2 = [to.p[0] + to.d[0] * bend, to.p[1] + to.d[1] * bend];
      const [p0, p1, p2, p3] = [from.p, c1, c2, to.p].map((pt) => this._project(pt));
      const d = `M${round2(p0[0])} ${round2(p0[1])}C${round2(p1[0])} ${round2(p1[1])} ${round2(p2[0])} ${round2(p2[1])} ${round2(p3[0])} ${round2(p3[1])}`;
      rec.line.setAttribute('d', d);
      rec.halo.setAttribute('d', d);
      rec.el.style.opacity = round2(rec.cur.o * Math.min(from.o, to.o));
      const p = rec.cur.p;
      if (!spec.dashed) rec.line.style.strokeDasharray = `${round2(p)} 2`;
      rec.halo.style.strokeDasharray = `${round2(p)} 2`;
      rec.dot.setAttribute('cx', round2(p0[0]));
      rec.dot.setAttribute('cy', round2(p0[1]));
      if (spec.arrow !== false && p > 0.96) {
        let vx = p3[0] - p2[0];
        let vy = p3[1] - p2[1];
        let len = Math.hypot(vx, vy);
        if (len < 0.5) {
          vx = p3[0] - p0[0];
          vy = p3[1] - p0[1];
          len = Math.hypot(vx, vy) || 1;
        }
        vx /= len;
        vy /= len;
        const h = spec.head ?? 7;
        const bx = p3[0] - vx * h;
        const by = p3[1] - vy * h;
        const nx = -vy * h * 0.55;
        const ny = vx * h * 0.55;
        rec.head.setAttribute('d', `M${round2(p3[0])} ${round2(p3[1])}L${round2(bx + nx)} ${round2(by + ny)}L${round2(bx - nx)} ${round2(by - ny)}Z`);
        rec.head.style.display = '';
      } else {
        rec.head.style.display = 'none';
      }
    }
  }

  _drawCallouts() {
    for (const rec of this.callouts.values()) {
      const spec = rec.spec;
      const anchor = spec && this._anchor({ node: spec.node, side: spec.side || 't' });
      if (!anchor) {
        rec.el.style.display = 'none';
        rec.leader.style.display = 'none';
        continue;
      }
      rec.el.style.display = '';
      rec.leader.style.display = '';
      const [ax, ay] = this._project(anchor.p);
      const tx = Math.round(ax + (spec.dx ?? 0));
      const ty = Math.round(ay + (spec.dy ?? -34));
      rec.el.style.transform = `translate(${tx}px,${ty}px) translate(-50%,-50%)`;
      const o = round2(rec.cur.o * Math.min(1, anchor.o * 1.2));
      rec.el.style.opacity = o;
      rec.leader.style.opacity = o;
      rec.leader.setAttribute('d', `M${round2(ax)} ${round2(ay)}L${tx} ${ty}`);
    }
  }

  destroy() {
    this._ro.disconnect();
    cancelAnimationFrame(this.raf);
  }
}
