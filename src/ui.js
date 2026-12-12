import { ico } from './icons.js';
import { esc, formatVal } from './scene.js';

const PY_KEYWORDS = new Set([
  'import', 'as', 'from', 'def', 'return', 'if', 'else', 'elif', 'for', 'in',
  'and', 'or', 'not', 'True', 'False', 'None', 'lambda', 'with', 'try', 'except',
]);

const PD_METHODS = new Set([
  'read_csv', 'read_parquet', 'json_normalize', 'DataFrame', 'Series', 'merge', 'merge_asof',
  'concat', 'groupby', 'agg', 'transform', 'assign', 'query', 'loc', 'iloc', 'at', 'iat',
  'sort_values', 'head', 'tail', 'nlargest', 'nsmallest', 'drop_duplicates', 'isna', 'notna',
  'fillna', 'dropna', 'ffill', 'bfill', 'astype', 'to_datetime', 'melt', 'pivot', 'pivot_table',
  'crosstab', 'stack', 'unstack', 'explode', 'reset_index', 'set_index', 'reindex', 'xs',
  'swaplevel', 'shift', 'rank', 'rolling', 'resample', 'pct_change', 'mean', 'sum', 'count',
  'nunique', 'min', 'max', 'isin', 'where', 'mask', 'select', 'apply', 'iterrows', 'pipe',
  'copy', 'eval', 'memory_usage', 'str', 'dt', 'contains', 'extract', 'split', 'strip', 'lower',
  'tz_localize', 'tz_convert', 'diff', 'compare',
]);

const PIPELINE_STAGES = [
  ['df / read', /\b(?:df|orders|customers|products|sales|wide|logs|events|metrics|raw)\b|\bread_(?:csv|parquet)\b|\bjson_normalize\b/],
  ['merge/concat', /\.(?:merge|concat|join)\b|\bpd\.(?:merge|merge_asof|concat)\b/],
  ['filter/query', /\.query\b|\.loc\[|\.iloc\[|\.isin\b|\.dropna\b|\.where\b|\.mask\b|\[[^\]]*[><=!]/],
  ['assign/reshape', /\.assign\b|\.melt\b|\.pivot|\.stack\b|\.unstack\b|\.explode\b|\.fillna\b|\.astype\b|\.str\.|\.dt\./],
  ['groupby/resample', /\.groupby\b|\.resample\b/],
  ['agg/window', /\.(?:agg|transform|rolling|shift|rank|pct_change|sum|mean|count)\b/],
  ['sort_values', /\.sort_values\b|\.nlargest\b/],
  ['head/slice', /\.(?:head|tail|drop_duplicates)\b/],
];

export function highlightPython(code, tones = {}) {
  const escHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return code.split('\n').map((line) => {
    let out = '';
    const re = /(#.*$)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([\s\S])/g;
    let m;
    let afterDot = false;
    while ((m = re.exec(line))) {
      const [full, com, str, num, id] = m;
      if (com) out += `<span class="t-com">${escHtml(com)}</span>`;
      else if (str) out += `<span class="t-str">${escHtml(str)}</span>`;
      else if (num) out += `<span class="t-num">${num}</span>`;
      else if (id) {
        if (!afterDot && PY_KEYWORDS.has(id)) out += `<span class="t-kw">${id}</span>`;
        else if (id === 'pd' || id === 'np' || id === 'pandas') out += `<span class="t-pd">${id}</span>`;
        else if (afterDot && PD_METHODS.has(id)) out += `<span class="t-meth">${id}</span>`;
        else if (!afterDot && tones[id]) out += `<span class="tone-txt-${tones[id]}">${id}</span>`;
        else out += escHtml(id);
      } else {
        out += escHtml(full);
      }
      afterDot = full === '.';
    }
    return out || ' ';
  });
}

const TAG_CLASS = {
  QUERY: 'tag-query',
  CODE: 'tag-query',
  RESULT: 'tag-result',
  'WATCH OUT': 'tag-warn',
  PROBLEM: 'tag-warn',
  MUTATION: 'tag-change',
  'DB CHANGE': 'tag-change',
  PATTERN: 'tag-pattern',
  PERF: 'tag-pattern',
};

const REDUCED_MOTION = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)';

function rollText(el, text, { axis = 'y', dir = 1, duration = 300 } = {}) {
  const prev = el.lastElementChild;
  if (prev && prev.dataset.t === text) return;
  const next = document.createElement('span');
  next.dataset.t = text;
  next.textContent = text;
  el.appendChild(next);
  for (const ch of [...el.children]) {
    if (ch !== prev && ch !== next && !ch._leaving) ch.remove();
  }
  if (!prev || REDUCED_MOTION || !el.animate) {
    prev?.remove();
    return;
  }
  const shift = (d) => (axis === 'x' ? `translateX(${d * 45}%)` : axis === 'y' ? `translateY(${d * 95}%)` : 'none');
  prev._leaving = true;
  const out = prev.animate([{ transform: 'none', opacity: 1 }, { transform: shift(-dir), opacity: 0 }], {
    duration: duration * 0.75,
    easing: EASE_IN,
    fill: 'forwards',
  });
  out.onfinish = () => prev.remove();
  next.animate([{ transform: shift(dir), opacity: 0 }, { transform: 'none', opacity: 1 }], {
    duration,
    delay: duration * 0.12,
    easing: EASE_OUT,
    fill: 'backwards',
  });
}

function crossFade(el, applyFn, { outMs = 100, inMs = 190 } = {}) {
  if (REDUCED_MOTION || !el.animate) return applyFn();
  el._pending = applyFn;
  if (el._fading) return;
  el._fading = true;
  const out = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: outMs, easing: EASE_IN, fill: 'forwards' });
  out.onfinish = () => {
    el._pending();
    el._fading = false;
    out.cancel();
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: inMs, easing: EASE_OUT });
  };
}

export function createStepCard(el) {
  el.innerHTML = `
    <div class="sc-top">
      <span class="step-no"><span class="roll sc-no"></span></span>
      <span class="step-tag">CONCEPT</span>
    </div>
    <h2 class="sc-title"></h2>
    <div class="sc-body"></div>
    <div class="sc-nav">
      <button class="nav-btn sc-back" type="button" data-nav="back">${ico('chev-left')}<span>Back</span></button>
      <button class="nav-btn primary sc-next" type="button" data-nav="next"><span class="roll sc-next-lbl"></span>${ico('chev-right')}</button>
    </div>`;

  const q = (s) => el.querySelector(s);
  let total = 1;
  let nextLessonTitle = null;
  let prevIdx = 0;

  return {
    setLesson(models, nextTitle) {
      total = models.length;
      nextLessonTitle = nextTitle || null;
      prevIdx = 0;
    },
    show(model) {
      const dir = Math.sign(model.index - prevIdx) || 1;
      prevIdx = model.index;
      rollText(q('.sc-no'), `STEP ${model.index + 1} / ${total}`, { axis: 'y', dir });
      const tag = q('.step-tag');
      tag.textContent = model.tag;
      tag.className = `step-tag ${TAG_CLASS[model.tag] || ''}`;
      q('.sc-title').textContent = model.title;
      crossFade(q('.sc-body'), () => {
        q('.sc-body').innerHTML = model.body;
      });
      q('.sc-back').disabled = model.index === 0;
      const nextBtn = q('.sc-next');
      const nextLbl = q('.sc-next-lbl');
      if (model.index < total - 1) {
        rollText(nextLbl, 'Next step', { axis: 'x', dir });
        nextBtn.disabled = false;
      } else if (nextLessonTitle) {
        rollText(nextLbl, `Next: ${nextLessonTitle}`, { axis: 'x', dir });
        nextBtn.disabled = false;
      } else {
        rollText(nextLbl, 'Course complete', { axis: 'none' });
        nextBtn.disabled = true;
      }
    },
  };
}

export function createResultCard(el, { onHoverRow } = {}) {
  el.innerHTML = `
    <div class="card-head">${ico('rows', 'tone-ico')}<b>Result DataFrame</b><span class="badge"><span class="roll rs-badge"></span></span></div>
    <div class="rs">
      <div class="rs-head"></div>
      <div class="rs-body"><div class="rs-list"></div><div class="rs-empty"></div></div>
    </div>`;

  const q = (s) => el.querySelector(s);
  const head = q('.rs-head');
  const body = q('.rs-body');
  const list = q('.rs-list');
  const empty = q('.rs-empty');
  const badge = q('.rs-badge');
  const rowEls = new Map();
  let tones = {};
  let prevCount = null;
  let prevColsSig = null;

  list.addEventListener('pointerover', (e) => onHoverRow?.(e.target.closest('.rr')?.dataset.key || null));
  list.addEventListener('pointerleave', () => onHoverRow?.(null));

  return {
    setLesson({ maxRows, tones: t }) {
      tones = t;
      prevCount = null;
      prevColsSig = null;
      body.style.height = `${Math.min(220, Math.max(76, maxRows * 30 + 8))}px`;
    },
    show(model) {
      const res = model.result;
      const visible = !!(res && res.visible);
      const cols = res ? res.columns : [];
      const rows = visible && !res.error ? res.rows : [];
      const colWidths = cols.map((c) => `minmax(${c.isIndex ? 32 : 46}px, ${c.w || 70}fr)`).join(' ');

      const dataCols = cols.filter((c) => !c.isIndex).length;
      const countNum = visible ? res.count : null;
      const badgeTxt = res
        ? visible
          ? res.error
            ? 'error'
            : `${res.count}×${dataCols}`
          : 'not run'
        : 'no code';
      rollText(badge, badgeTxt, countNum != null && prevCount != null && countNum !== prevCount ? { axis: 'y', dir: countNum > prevCount ? 1 : -1 } : { axis: 'none' });
      prevCount = countNum;

      const colsSig = cols.map((c) => c.label ?? c.col).join('|');
      const applyHead = () => {
        head.style.gridTemplateColumns = colWidths;
        head.innerHTML = cols
          .map(
            (c) =>
              `<span class="${c.isIndex ? 'is-idx' : `tone-txt-${tones[c.table] || 'c'}`} ${c.hl ? 'hl' : ''}">${esc(
                c.isIndex ? 'idx' : c.label ?? c.col
              )}</span>`
          )
          .join('');
      };
      if (colsSig !== prevColsSig) {
        if (prevColsSig === null) applyHead();
        else crossFade(head, applyHead);
        prevColsSig = colsSig;
      } else {
        [...head.children].forEach((span, i) => span.classList.toggle('hl', !!cols[i]?.hl));
      }

      let emptyHtml = '';
      if (!res) emptyHtml = `${ico('dashed')}<span>No pandas expression yet.</span>`;
      else if (!visible) emptyHtml = `${ico('loader')}<span>Code written, not executed yet.</span>`;
      else if (res.error) emptyHtml = `${ico('warn')}<span><b>Error:</b> ${esc(res.error)}</span>`;
      else if (!rows.length) emptyHtml = `${ico('inbox')}<span>Empty DataFrame (0 rows).</span>`;

      empty.innerHTML = emptyHtml;
      empty.classList.toggle('show', !!emptyHtml);

      list.style.height = `${rows.length * 30}px`;
      const active = new Set();
      rows.forEach((r, idx) => {
        active.add(r.key);
        let rowEl = rowEls.get(r.key);
        const cellsHtml = r.values
          .map((v, ci) => {
            const c = cols[ci];
            return `<span class="${c.isIndex ? 'is-idx' : ''}">${formatVal(v, c.fmt)}</span>`;
          })
          .join('');
        const valsSig = r.values.join('|');
        if (!rowEl) {
          rowEl = document.createElement('div');
          rowEl.className = 'rr enter';
          rowEl.dataset.key = r.key;
          rowEl.style.transform = `translateY(${idx * 30}px)`;
          list.appendChild(rowEl);
          rowEls.set(r.key, rowEl);
          requestAnimationFrame(() => rowEl.classList.remove('enter'));
        } else if (rowEl._vals !== valsSig && !rowEl.classList.contains('leave')) {
          rowEl.classList.remove('flash');
          void rowEl.offsetWidth;
          rowEl.classList.add('flash');
        }
        rowEl.classList.remove('leave');
        rowEl.classList.toggle('is-cut', !!r.cut);
        rowEl.style.gridTemplateColumns = colWidths;
        rowEl.style.transform = `translateY(${idx * 30}px)`;
        rowEl.style.transitionDelay = `${140 + idx * 28}ms`;
        if (rowEl._html !== cellsHtml) rowEl.innerHTML = rowEl._html = cellsHtml;
        rowEl._vals = valsSig;
      });

      for (const [k, rowEl] of rowEls) {
        if (!active.has(k)) {
          rowEl.classList.add('leave');
          setTimeout(() => {
            if (rowEl.classList.contains('leave')) {
              rowEl.remove();
              rowEls.delete(k);
            }
          }, 300);
        }
      }
    },
    mark(keys) {
      const s = new Set(keys || []);
      for (const [k, el2] of rowEls) el2.classList.toggle('is-rel', s.has(k));
      list.classList.toggle('is-hovering', s.size > 0);
    },
  };
}

export function createCodeCard(el) {
  el.innerHTML = `
    <div class="card-head">${ico('file-code', 'tone-ico')}<b>Python · pandas</b><span class="badge dark">2.x</span></div>
    <div class="code"><div class="code-in"><div class="hl-layer"></div><div class="lines"></div></div></div>
    <div class="order">
      <span class="order-lbl">Chain</span>
      <span class="og og-none"><span class="order-lbl" style="font-weight:500">No code yet.</span></span>
      ${PIPELINE_STAGES.map(
        ([name]) => `<span class="og ck" data-c="${name}"><i class="arr">${ico('chev-right')}</i><span class="cl">${name}</span></span>`
      ).join('')}
    </div>`;

  const q = (s) => el.querySelector(s);
  const codeWrap = q('.code');
  const linesEl = q('.lines');
  const hlLayer = q('.hl-layer');
  let tones = {};
  let lastSql = null;

  const renderLines = (sql, hl) => {
    linesEl.innerHTML = highlightPython(sql, tones)
      .map((lineHtml, idx) => `<div class="ln${hl.includes(idx + 1) ? ' on' : ''}"><span class="no">${idx + 1}</span><span class="tx">${lineHtml}</span></div>`)
      .join('');
  };

  const renderBands = (hl) => {
    const spans = [];
    [...hl]
      .sort((a, b) => a - b)
      .forEach((ln) => {
        const last = spans[spans.length - 1];
        if (last && ln === last[1] + 1) last[1] = ln;
        else spans.push([ln, ln]);
      });
    hlLayer.innerHTML = spans
      .map(([a, b]) => `<div class="hl-band" style="top:${10 + (a - 1) * 22}px;height:${(b - a + 1) * 22}px"></div>`)
      .join('');
    if (spans.length) {
      const top = 10 + (spans[0][0] - 1) * 22;
      const bot = 10 + spans[spans.length - 1][1] * 22;
      if (top < codeWrap.scrollTop || bot > codeWrap.scrollTop + codeWrap.clientHeight) {
        codeWrap.scrollTo({ top: Math.max(0, top - 36), behavior: 'smooth' });
      }
    }
  };

  const updateChain = (sql, hl) => {
    const clean = (s) => s.replace(/#.*$/gm, '');
    const full = clean(sql);
    const activeTxt = clean(
      sql
        .split('\n')
        .filter((_, i) => hl.includes(i + 1))
        .join('\n')
    );
    let any = false;
    let first = true;
    for (const og of el.querySelectorAll('.ck')) {
      const stage = PIPELINE_STAGES.find(([n]) => n === og.dataset.c);
      const on = stage[1].test(full);
      const hot = stage[1].test(activeTxt);
      og.classList.toggle('off', !on);
      og.classList.toggle('first', on && first);
      og.querySelector('.cl').classList.toggle('hot', hot);
      if (on) {
        any = true;
        first = false;
      }
    }
    q('.og-none').classList.toggle('off', any);
  };

  return {
    setLesson({ tones: t }) {
      tones = t;
    },
    show(model) {
      if (model.sql !== lastSql) {
        if (lastSql === null) renderLines(model.sql, model.hl);
        else crossFade(linesEl, () => renderLines(model.sql, model.hl));
        lastSql = model.sql;
      } else {
        [...linesEl.children].forEach((div, idx) => div.classList.toggle('on', model.hl.includes(idx + 1)));
      }
      renderBands(model.hl);
      updateChain(model.sql, model.hl);
    },
  };
}

export function createStepsBar(el) {
  el.innerHTML = `
    <button class="sb-arrow prev" type="button" aria-label="Earlier steps">${ico('chev-left')}</button>
    <div class="sb-scroller"><ol class="sb-steps"></ol></div>
    <button class="sb-arrow next" type="button" aria-label="Later steps">${ico('chev-right')}</button>`;

  const scroller = el.querySelector('.sb-scroller');
  const list = el.querySelector('.sb-steps');

  const syncArrows = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    el.classList.toggle('can-l', scroller.scrollLeft > 2);
    el.classList.toggle('can-r', scroller.scrollLeft < max - 2);
  };
  scroller.addEventListener('scroll', syncArrows, { passive: true });
  new ResizeObserver(syncArrows).observe(scroller);
  el.querySelector('.prev').addEventListener('click', () => scroller.scrollBy({ left: -scroller.clientWidth * 0.6, behavior: 'smooth' }));
  el.querySelector('.next').addEventListener('click', () => scroller.scrollBy({ left: scroller.clientWidth * 0.6, behavior: 'smooth' }));

  return {
    setSteps(titles) {
      list.innerHTML = titles
        .map((t, i) => `<li><button type="button" data-step="${i}"><span class="dot">${i + 1}</span><span>${esc(t)}</span></button></li>`)
        .join('');
      scroller.scrollLeft = 0;
      requestAnimationFrame(syncArrows);
    },
    setCurrent(idx) {
      const btns = [...list.querySelectorAll('button')];
      btns.forEach((b, i) => {
        b.classList.toggle('on', i === idx);
        b.classList.toggle('done', i < idx);
      });
      const active = btns[idx];
      if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    },
  };
}

export function createSearchPalette({ course, lessons, getCurrent, isDone, onOpen }) {
  const modal = document.createElement('div');
  modal.className = 'pal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="pal-box" role="dialog" aria-modal="true" aria-label="Search lessons">
      <div class="pal-head">${ico('search')}<input id="pal-q" type="text" placeholder="Search lessons, methods (.merge, .groupby, .loc)..." autocomplete="off" spellcheck="false" /><button class="icon-btn" id="pal-close" type="button">${ico('close')}</button></div>
      <div class="pal-list" id="pal-list"></div>
      <div class="pal-foot"><span>↑↓ navigate · Enter open · Esc close</span><b>${lessons.length} lessons</b></div>
    </div>`;
  document.body.appendChild(modal);

  const input = modal.querySelector('#pal-q');
  const list = modal.querySelector('#pal-list');
  let items = [];
  let sel = 0;

  const render = () => {
    const q = input.value.trim().toLowerCase();
    items = [];
    let html = '';
    if (!q) {
      const cur = getCurrent();
      for (const ch of course) {
        const chLessons = ch.lessons.map((l) => l.lesson).filter(Boolean);
        const doneCount = chLessons.filter((l) => isDone(l.id)).length;
        html += `<div class="pal-sec"><span>${ch.n} · ${esc(ch.title)}</span><span>${doneCount}/${chLessons.length}</span></div>`;
        for (const l of chLessons) {
          const i = items.length;
          items.push({ id: l.id, step: 0 });
          const isCur = cur?.id === l.id;
          html += `<button class="pal-item ${i === sel ? 'is-sel' : ''}" data-idx="${i}">${ico(isDone(l.id) ? 'check' : 'file')}<span class="pal-t">${esc(l.title)}</span><span class="pal-s">${isCur ? 'current' : `${l.steps.length} steps`}</span></button>`;
        }
      }
    } else {
      const terms = q.split(/\s+/).filter(Boolean);
      const hits = [];
      for (const l of lessons) {
        const titleL = l.title.toLowerCase();
        const chL = l.chapter.title.toLowerCase();
        l.steps.forEach((s, si) => {
          const hay = `${titleL} ${chL} ${s.title.toLowerCase()} ${(s.sql || '').toLowerCase()} ${(s.body || '').toLowerCase()}`;
          if (terms.every((t) => hay.includes(t))) {
            const score = (terms.every((t) => titleL.includes(t)) ? 10 : 0) + (terms.every((t) => s.title.toLowerCase().includes(t)) ? 5 : 1);
            hits.push({ l, step: si, stepTitle: s.title, score });
          }
        });
      }
      hits.sort((a, b) => b.score - a.score);
      const seen = new Set();
      for (const h of hits.slice(0, 24)) {
        const key = `${h.l.id}:${h.step}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const i = items.length;
        items.push({ id: h.l.id, step: h.step });
        html += `<button class="pal-item ${i === sel ? 'is-sel' : ''}" data-idx="${i}">${ico('search')}<span class="pal-t">${esc(h.l.title)} · ${esc(h.stepTitle)}</span><span class="pal-s">step ${h.step + 1}</span></button>`;
      }
      if (!items.length) html = `<div style="padding:24px;text-align:center;color:var(--muted)">No matching lessons or pandas methods.</div>`;
    }
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.innerHTML = html;
  };

  const open = () => {
    modal.hidden = false;
    input.value = '';
    sel = 0;
    render();
    requestAnimationFrame(() => input.focus());
  };
  const close = () => (modal.hidden = true);

  input.addEventListener('input', () => {
    sel = 0;
    render();
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('#pal-close')) close();
    const btn = e.target.closest('.pal-item');
    if (btn) {
      const hit = items[+btn.dataset.idx];
      if (hit) {
        close();
        onOpen(hit.id, hit.step);
      }
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      sel = (sel + 1) % Math.max(1, items.length);
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      sel = (sel - 1 + Math.max(1, items.length)) % Math.max(1, items.length);
      render();
    } else if (e.key === 'Enter' && items[sel]) {
      e.preventDefault();
      const hit = items[sel];
      close();
      onOpen(hit.id, hit.step);
    }
  });

  return {
    open,
    close,
    toggle: () => (modal.hidden ? open() : close()),
    isOpen: () => !modal.hidden,
  };
}

export function createInfoModal() {
  const modal = document.createElement('div');
  modal.className = 'pal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="pal-box" role="dialog" aria-modal="true">
      <div class="pal-head"><b id="im-title" style="margin-right:auto;font-size:15px"></b><button class="icon-btn" id="im-close" type="button">${ico('close')}</button></div>
      <div class="modal-body" id="im-body"></div>
    </div>`;
  document.body.appendChild(modal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('#im-close')) modal.hidden = true;
  });

  return {
    show(title, html) {
      modal.querySelector('#im-title').textContent = title;
      modal.querySelector('#im-body').innerHTML = html;
      modal.hidden = false;
    },
    close: () => (modal.hidden = true),
    isOpen: () => !modal.hidden,
  };
}

export function createToasts() {
  const host = document.createElement('div');
  host.className = 'toasts';
  document.body.appendChild(host);
  return {
    show(msg) {
      const t = document.createElement('div');
      t.className = 'toast';
      t.innerHTML = `${ico('zap')}<span>${esc(msg)}</span>`;
      host.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));
      setTimeout(() => {
        t.classList.remove('show');
        setTimeout(() => t.remove(), 220);
      }, 2600);
    },
  };
}
