import { ico } from './icons.js';
import { buildLesson } from './engine.js';
import { buildScene, measureBounds, SceneCanvas, esc } from './scene.js';
import {
  createStepCard,
  createResultCard,
  createCodeCard,
  createStepsBar,
  createSearchPalette,
  createInfoModal,
  createToasts,
} from './ui.js';
import { COURSE, LESSONS } from './lessons.js';

const store = {
  get(k, fallback) {
    try {
      const raw = localStorage.getItem(`vpd:${k}`);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(`vpd:${k}`, JSON.stringify(v));
    } catch {}
  },
};

const state = {
  lesson: null,
  built: null,
  step: 0,
  arr: 'stack',
  boundsBy: {},
  drawer: store.get('drawer', false),
  done: new Set(store.get('done', [])),
  openChap: null,
  playTimer: null,
  followPref: store.get('follow', true),
};

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const totalLessons = LESSONS.length;
const totalSteps = LESSONS.reduce((s, l) => s + l.steps.length, 0);

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#141311' : '#f3f0e9');
}
applyTheme(store.get('theme', 'light'));

const LOGO_SVG = `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
  <rect width="32" height="32" rx="9" fill="var(--logo-bg)"/>
  <g fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <rect x="7" y="7" width="18" height="5" rx="1.5" stroke="var(--logo-fg)"/>
    <rect x="7" y="14" width="18" height="5" rx="1.5" stroke="var(--accent)"/>
    <rect x="7" y="21" width="12" height="4" rx="1.5" stroke="var(--b)"/>
  </g>
</svg>`;

document.getElementById('app').innerHTML = `
<div class="app">
  <header class="top">
    <a class="brand" href="/app-df/1">
      ${LOGO_SVG}
      <div class="brand-txt">
        <b>Well-Structured DataFrames</b>
        <small>Learn pandas by watching it run</small>
      </div>
    </a>
    <nav class="tabs" aria-label="Views">
      <button class="tab on" type="button" data-tab="course">${ico('book')}<span class="tab-label">Course</span></button>
      <button class="tab" type="button" data-tab="cheatsheet">${ico('layers')}<span class="tab-label">Cheatsheet</span></button>
      <button class="tab" type="button" data-tab="progress">${ico('chart')}<span class="tab-label">Progress</span></button>
    </nav>
    <div class="top-right">
      <span class="pill-badge" title="Course size"><b>${totalLessons}</b> lessons · <b>${totalSteps}</b> steps</span>
      <button class="search" id="search" type="button" aria-haspopup="dialog">
        ${ico('search')}<span>Search lessons, methods…</span><kbd>${isMac ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      <button class="icon-btn" id="theme" type="button" aria-label="Toggle theme"></button>
    </div>
  </header>

  <main class="center">
    <div class="canvas" id="canvas">
      <div class="viewport" id="viewport"></div>
      <div class="hud">
        <div class="hud-tr" id="legend"></div>
        <div class="hud-br">
          <button type="button" data-z="play" id="play" title="Autoplay steps (P)">${ico('play')}</button>
          <button type="button" data-z="replay" title="Replay step (R)">${ico('reset')}</button>
          <button type="button" data-z="follow" id="follow" title="Camera follows changes" hidden>${ico('focus')}</button>
          <span class="hud-sep"></span>
          <button type="button" data-z="out" title="Zoom out">${ico('minus')}</button>
          <button type="button" data-z="fit" title="Reset view (F)">${ico('scan')}</button>
          <button type="button" data-z="in" title="Zoom in">${ico('plus')}</button>
          <span class="hud-sep m-only"></span>
          <button type="button" class="m-only" data-z="expand" id="m-expand" title="Expand canvas">${ico('chev-down')}</button>
        </div>
        <div class="hud-bl"><span>drag to pan · scroll to zoom · double-click to fit</span></div>
      </div>

      <button class="course-pill" id="course-pill" type="button" aria-controls="drawer" aria-expanded="false">
        <span class="cp-ico">${ico('panel-open')}</span>
        <span class="cp-num" id="cp-num"></span>
        <span class="cp-ch" id="cp-ch"></span>
        <span class="cp-sep">${ico('chev-right')}</span>
        <span class="cp-lesson" id="cp-lesson"></span>
      </button>

      <aside class="drawer" id="drawer" aria-label="Course">
        <div class="drawer-head">
          ${ico('folder')}<b>Course</b><span>${totalLessons} lessons</span>
          <button class="icon-btn" id="drawer-close" type="button" title="Hide course ([ or Esc)">${ico('panel-close')}</button>
        </div>
        <div class="chapters" id="chapters"></div>
        <div class="progress-card">
          <b>Progress</b><span id="prog-txt"></span>
          <div class="bar"><i id="prog-bar"></i></div>
        </div>
      </aside>
    </div>
    <div class="steps-bar" id="steps-bar"></div>
  </main>

  <aside class="right" id="right-panel" data-mtab="step">
    <div class="m-tabs" role="tablist" aria-label="Inspector panels">
      <button class="m-tab on" type="button" data-mtab="step">Step</button>
      <button class="m-tab" type="button" data-mtab="result">Result <small id="m-res-badge">0×0</small></button>
      <button class="m-tab" type="button" data-mtab="code">Code</button>
      <button class="m-tab" type="button" data-mtab="all">All</button>
      <div class="m-nav">
        <button class="icon-btn m-nav-btn" type="button" data-nav="back" id="m-back" aria-label="Previous step">${ico('chev-left')}</button>
        <button class="icon-btn m-nav-btn" type="button" data-nav="next" id="m-next" aria-label="Next step">${ico('chev-right')}</button>
      </div>
    </div>
    <section class="card step-card" id="step-card"></section>
    <section class="card result-card" id="result-card"></section>
    <section class="card sql-card" id="sql-card"></section>
  </aside>
</div>`;

const $ = (id) => document.getElementById(id);
const stepsBar = createStepsBar($('steps-bar'));
const stepCard = createStepCard($('step-card'));
const resultCard = createResultCard($('result-card'), {
  onHoverRow: (key) => canvas.hoverGroups(key ? [key] : []),
});
const codeCard = createCodeCard($('sql-card'));
const canvas = new SceneCanvas($('viewport'), {
  onHover: (groups) => resultCard.mark(groups),
});
const palette = createSearchPalette({
  course: COURSE,
  lessons: LESSONS,
  getCurrent: () => (state.lesson ? { id: state.lesson.id, step: state.step } : null),
  isDone: (id) => state.done.has(id),
  onOpen: (id, step) => {
    setAutoplay(false);
    navigate(id, step);
  },
});
const infoModal = createInfoModal();
const toasts = createToasts();

const stepUrl = (id, step = 0) => `/${id}/${step + 1}`;

function parseRoute() {
  const m =
    location.hash.match(/^#\/([\w-]+)(?:\/(\d+))?/) ||
    location.pathname.match(/^\/([\w-]+)(?:\/(\d+))?\/?$/);
  return { id: m?.[1] || null, step: m?.[2] ? Math.max(0, Number(m[2]) - 1) : 0 };
}

function navigate(id, step = 0) {
  const next = stepUrl(id, step);
  if (location.pathname !== next || location.hash) {
    if (id === state.lesson?.id) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
  }
  syncFromLocation();
}

function nextLesson() {
  const idx = LESSONS.findIndex((l) => l.id === state.lesson.id);
  return LESSONS[idx + 1] || null;
}

function pickArrangement() {
  const el = $('canvas');
  const cw = Math.max(200, el.clientWidth - 56);
  const ch = Math.max(200, el.clientHeight - 106);
  let best = null;
  for (const arr of ['stack', 'row']) {
    const b = (state.boundsBy[arr] ||= measureBounds(state.built, arr));
    const scale = Math.min(cw / Math.max(1, b.x1 - b.x0), ch / Math.max(1, b.y1 - b.y0));
    if (!best || scale > best.s * 1.05) best = { arr, s: scale, b };
  }
  return best;
}

function syncDrawer() {
  $('canvas').classList.toggle('drawer-open', state.drawer);
  $('course-pill').setAttribute('aria-expanded', String(state.drawer));
}

function setDrawer(open) {
  if (state.drawer === open) return;
  state.drawer = open;
  store.set('drawer', open);
  syncDrawer();
}

function renderChapters() {
  $('chapters').innerHTML = COURSE.map((ch) => {
    const open = state.openChap === ch.n;
    const active = state.lesson?.chapter.n === ch.n;
    const items = ch.lessons.map((l) => l.lesson);
    const done = items.filter((l) => state.done.has(l.id)).length;
    return `
      <div class="chap ${open ? 'open' : ''} ${active ? 'active' : ''}" data-n="${ch.n}">
        <button class="chap-btn" data-chap="${ch.n}" type="button" aria-expanded="${open}">
          ${ico('chev-right', 'chev')}${ico('folder', 'fold fold-shut')}${ico('folder-open', 'fold fold-open')}
          <span>${ch.n}. ${esc(ch.title)}</span><small>${done}/${items.length}</small>
        </button>
        <div class="chap-body"><div class="chap-inner"><ul>
          ${items
            .map((l) => {
              const isCur = state.lesson?.id === l.id;
              const isD = state.done.has(l.id);
              return `<li><a href="${stepUrl(l.id, 0)}" class="${isCur ? 'on' : ''} ${isD ? 'is-done' : ''}">${ico(
                isD ? 'check' : 'file',
                'li-ico'
              )}<span>${esc(l.title)}</span></a></li>`;
            })
            .join('')}
        </ul></div></div>
      </div>`;
  }).join('');
  $('prog-bar').style.width = `${(state.done.size / totalLessons) * 100}%`;
  $('prog-txt').textContent = `${state.done.size} / ${totalLessons}`;
}

function renderLegend() {
  const l = state.lesson;
  $('legend').innerHTML =
    l.tables
      .map((t) => `<span class="lg"><i class="sw tone-bg-${l.schema[t].tone}"></i>${esc(t)}</span>`)
      .join('') + `<span class="lg"><i class="sw raised"></i>matched / active</span>`;
}

function renderPill() {
  const l = state.lesson;
  $('cp-num').textContent = l.chapter.n;
  $('cp-ch').textContent = l.chapter.title;
  $('cp-lesson').textContent = l.title;
}

const FORCE_FOLLOW = new URLSearchParams(location.search).has('follow');
function canFollow() {
  return !!state.lesson && (FORCE_FOLLOW || $('canvas').clientWidth < 720);
}
function isFollowActive() {
  return canFollow() && state.followPref;
}
function syncFollowBtn() {
  const btn = $('follow');
  if (!btn) return;
  btn.hidden = !canFollow();
  btn.classList.toggle('on', isFollowActive());
  btn.title = isFollowActive() ? 'Camera follows the changes (tap to show all)' : 'Show everything (tap to follow changes)';
}

function openLesson(id, step = 0, { instant = false } = {}) {
  const lesson = LESSONS.find((l) => l.id === id) || LESSONS[0];
  const changed = state.lesson?.id !== lesson.id;
  if (changed) {
    state.lesson = lesson;
    state.built = buildLesson(lesson);
    state.boundsBy = {};
    const best = pickArrangement();
    state.arr = best.arr;
    state.bounds = best.b;
    state.openChap = lesson.chapter.n;
    canvas.user = { zoom: 1, px: 0, py: 0 };
    document.title = `${lesson.title} · Well-Structured DataFrames`;
    stepCard.setLesson(state.built.models, nextLesson()?.title);
    resultCard.setLesson({ maxRows: state.built.dims.resultRows, tones: state.built.tones });
    codeCard.setLesson({ tones: state.built.tones });
    stepsBar.setSteps(state.built.models.map((m) => m.title));
    renderPill();
    renderChapters();
    renderLegend();
    syncFollowBtn();
  }
  goToStep(step, { instant, force: changed });
}

function goToStep(step, { instant = false, force = false } = {}) {
  const models = state.built.models;
  const clamped = Math.max(0, Math.min(models.length - 1, step));
  if (clamped === state.step && !force && !instant) return;
  state.step = clamped;
  const model = models[clamped];
  const scene = buildScene(state.built, model, state.arr);
  scene.bounds = state.bounds;
  canvas.render(scene, {
    instant,
    follow: isFollowActive() ? (force ? 'jump' : 'tour') : null,
  });
  stepCard.show(model);
  resultCard.show(model);
  codeCard.show(model);
  stepsBar.setCurrent(clamped);

  const resBadge = $('m-res-badge');
  if (resBadge) {
    const r = model.result;
    const cols = r ? r.columns.filter((c) => !c.isIndex).length : 0;
    resBadge.textContent = r ? (r.visible ? (r.error ? 'err' : `${r.count}×${cols}`) : '…') : '—';
  }
  const mBack = $('m-back');
  const mNext = $('m-next');
  if (mBack) mBack.disabled = clamped === 0;
  if (mNext) mNext.disabled = clamped >= models.length - 1 && !nextLesson();

  if (clamped === models.length - 1 && !state.done.has(state.lesson.id)) {
    state.done.add(state.lesson.id);
    store.set('done', [...state.done]);
    renderChapters();
  }
  const url = stepUrl(state.lesson.id, clamped);
  if (location.pathname !== url || location.hash) history.replaceState(null, '', url);
}

function replayStep() {
  const s = state.step;
  const follow = isFollowActive() ? 'tour' : null;
  if (s === 0) {
    canvas.render({ nodes: [], links: [], callouts: [], bounds: state.bounds }, { instant: true, follow: follow && 'hold' });
    requestAnimationFrame(() => {
      const scene = buildScene(state.built, state.built.models[0], state.arr);
      scene.bounds = state.bounds;
      canvas.render(scene, { follow });
    });
  } else {
    const prev = buildScene(state.built, state.built.models[s - 1], state.arr);
    prev.bounds = state.bounds;
    canvas.render(prev, { instant: true, follow: follow && 'hold' });
    requestAnimationFrame(() => {
      const scene = buildScene(state.built, state.built.models[s], state.arr);
      scene.bounds = state.bounds;
      canvas.render(scene, { follow });
    });
  }
}

function setAutoplay(on) {
  clearTimeout(state.playTimer);
  state.playTimer = null;
  if (on) {
    if (state.step >= state.built.models.length - 1) goToStep(0);
    const tick = () => {
      const wait = Math.max(3000, (canvas.tourUntil || 0) - performance.now() + 600);
      state.playTimer = setTimeout(() => {
        if (state.step >= state.built.models.length - 1) return setAutoplay(false);
        goToStep(state.step + 1);
        tick();
      }, wait);
    };
    tick();
  }
  $('play').innerHTML = ico(on ? 'pause' : 'play');
  $('play').classList.toggle('on', on);
}

function showCheatsheet() {
  const cards = [
    ['Selection & Indexing', "df[['col1', 'col2']]\ndf.loc['row_a':'row_b', ['col1']]\ndf.iloc[0:3, 0:2]  # stop exclusive"],
    ['Filtering & Assignment', "df.query('price >= 40 and qty > 1')\ndf[(df['a'] > 0) & (df['b'] < 5)]\ndf.assign(total=lambda d: d['qty']*d['price'])"],
    ['Missing Data & Types', "df['age'].isna()\ndf['age'].astype('Int64')\ndf['city'].fillna('Unknown')\npd.to_datetime(df['placed'])"],
    ['Merging & Concatenating', "df1.merge(df2, on='id', how='left')\ndf1.merge(df2, on='k', validate='one_to_many')\npd.concat([df1, df2], ignore_index=True)"],
    ['GroupBy & Windows', "df.groupby('cat', as_index=False).agg(s=('x','sum'))\ndf.groupby('cat')['x'].transform('mean')\ndf['x'].shift(1)\ndf['x'].rolling(3).mean()"],
    ['Reshaping & Safe Edits', "df.melt(id_vars=['id'], value_vars=['jan','feb'])\ndf.pivot_table(index='cat', values='amt', aggfunc='sum')\ndf.loc[mask, 'col'] = val  # never chained"],
    ['Strings & Time Series', "df['email'].str.split('@', expand=True)\ndf['ts'].dt.month_name()\ndf.set_index('ts').resample('ME').sum()"],
    ['MultiIndex & Explode', "df.set_index(['region', 'item']).xs('Lamp', level='item')\ndf.unstack(fill_value=0)\ndf.explode('tags', ignore_index=True)"],
    ['I/O & Memory', "pd.read_csv('file.csv', usecols=['id','total'], dtype={'cat':'category'})\ndf.to_parquet('out.parquet')\npd.json_normalize(records, record_path='items')"],
  ];
  infoModal.show(
    'pandas Cheatsheet',
    `<div class="cheat-grid">${cards
      .map(([t, c]) => `<div class="cheat-card"><b>${esc(t)}</b><pre>${esc(c)}</pre></div>`)
      .join('')}</div>`
  );
}

function showProgress() {
  const pct = Math.round((state.done.size / totalLessons) * 100);
  const rows = COURSE.map((ch) => {
    const ls = ch.lessons.map((x) => x.lesson);
    const done = ls.filter((l) => state.done.has(l.id)).length;
    return `<div class="cheat-card"><b>${ch.n}. ${esc(ch.title)} (${done}/${ls.length})</b><pre>${ls
      .map((l) => `${state.done.has(l.id) ? '✓' : '○'} ${l.title}`)
      .join('\n')}</pre></div>`;
  }).join('');
  infoModal.show(
    `Course Progress · ${state.done.size}/${totalLessons} (${pct}%)`,
    `<div style="display:flex;justify-content:space-between;align-items:center">
       <span>Lessons marked complete when you reach their final step.</span>
       <button class="nav-btn" id="reset-prog" type="button">Reset progress</button>
     </div>
     <div class="cheat-grid">${rows}</div>`
  );
  document.getElementById('reset-prog')?.addEventListener('click', () => {
    state.done.clear();
    store.set('done', []);
    renderChapters();
    infoModal.close();
    toasts.show('Progress cleared');
  });
}

function syncThemeIcon() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('theme').innerHTML = ico(dark ? 'sun' : 'moon');
}

function syncFromLocation() {
  const { id, step } = parseRoute();
  const target = LESSONS.find((l) => l.id === id) || LESSONS[0];
  if (state.playTimer && target.id !== state.lesson?.id) setAutoplay(false);
  openLesson(target.id, step);
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="/"]');
  if (link && !link.target && e.button === 0 && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    if (link.closest('#chapters')) setDrawer(false);
    const url = new URL(link.href);
    const m = url.pathname.match(/^\/([\w-]+)(?:\/(\d+))?\/?$/);
    if (m) navigate(m[1], m[2] ? Math.max(0, Number(m[2]) - 1) : 0);
    return;
  }

  const btn = e.target.closest('[data-step],[data-nav],[data-z],[data-chap],[data-tab],[data-mtab],#theme,#course-pill,#drawer-close,#search');
  if (!btn) return;

  if (btn.dataset.mtab) {
    const panel = $('right-panel');
    panel.dataset.mtab = btn.dataset.mtab;
    for (const t of panel.querySelectorAll('.m-tab')) t.classList.toggle('on', t.dataset.mtab === btn.dataset.mtab);
    panel.scrollTop = 0;
    return;
  }
  if (btn.id === 'search') return palette.open();
  if (btn.id === 'course-pill') return setDrawer(true);
  if (btn.id === 'drawer-close') return setDrawer(false);
  if (btn.id === 'theme') {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    store.set('theme', next);
    syncThemeIcon();
    return;
  }
  if (btn.dataset.tab === 'cheatsheet') return showCheatsheet();
  if (btn.dataset.tab === 'progress') return showProgress();
  if (btn.dataset.tab === 'course') return setDrawer(!state.drawer);

  if (btn.dataset.step || btn.dataset.nav) setAutoplay(false);
  if (btn.dataset.step) goToStep(+btn.dataset.step);
  else if (btn.dataset.nav === 'back') goToStep(state.step - 1);
  else if (btn.dataset.nav === 'next') {
    if (state.step < state.built.models.length - 1) goToStep(state.step + 1);
    else if (nextLesson()) navigate(nextLesson().id, 0);
  } else if (btn.dataset.z === 'in') canvas.zoomBy(1.2);
  else if (btn.dataset.z === 'out') canvas.zoomBy(1 / 1.2);
  else if (btn.dataset.z === 'fit') canvas.resetView();
  else if (btn.dataset.z === 'replay') replayStep();
  else if (btn.dataset.z === 'play') setAutoplay(!state.playTimer);
  else if (btn.dataset.z === 'follow') {
    state.followPref = !state.followPref;
    store.set('follow', state.followPref);
    syncFollowBtn();
    if (isFollowActive()) replayStep();
    else canvas.resetView();
  }
  else if (btn.dataset.z === 'expand') {
    const appEl = document.querySelector('.app');
    const expanded = appEl.classList.toggle('is-expanded');
    btn.classList.toggle('on', expanded);
  }
  else if (btn.dataset.chap) {
    state.openChap = state.openChap === btn.dataset.chap ? null : btn.dataset.chap;
    for (const el of $('chapters').querySelectorAll('.chap')) {
      const open = el.dataset.n === state.openChap;
      el.classList.toggle('open', open);
      el.querySelector('.chap-btn').setAttribute('aria-expanded', String(open));
    }
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    palette.toggle();
  } else if (palette.isOpen()) {
    if (e.key === 'Escape') palette.close();
  } else if (infoModal.isOpen()) {
    if (e.key === 'Escape') infoModal.close();
  } else if (e.key === 'Escape' && state.drawer) {
    setDrawer(false);
  } else if (!e.target.closest?.('input, textarea')) {
    if (e.key === '/') {
      e.preventDefault();
      palette.open();
    } else if (e.key === '[') setDrawer(!state.drawer);
    else if (e.key === 'ArrowRight') {
      setAutoplay(false);
      goToStep(state.step + 1);
    } else if (e.key === 'ArrowLeft') {
      setAutoplay(false);
      goToStep(state.step - 1);
    } else if (e.key.toLowerCase() === 'f') canvas.resetView();
    else if (e.key.toLowerCase() === 'r') replayStep();
    else if (e.key.toLowerCase() === 'p') setAutoplay(!state.playTimer);
  }
});

window.addEventListener('popstate', syncFromLocation);
window.addEventListener('hashchange', syncFromLocation);
let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    if (!state.built) return;
    const prevFollow = isFollowActive();
    syncFollowBtn();
    const best = pickArrangement();
    if (best.arr !== state.arr) {
      state.arr = best.arr;
      state.bounds = best.b;
      const scene = buildScene(state.built, state.built.models[state.step], state.arr);
      scene.bounds = state.bounds;
      canvas.render(scene, { instant: true, follow: isFollowActive() ? 'hold' : null });
    }
    if (isFollowActive() !== prevFollow) {
      if (isFollowActive()) replayStep();
      else canvas.resetView();
    }
  });
});

syncThemeIcon();
syncDrawer();
syncFromLocation();
