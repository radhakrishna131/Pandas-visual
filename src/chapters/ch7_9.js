import { SALES_SCHEMA, SALES_ROWS } from './shared.js';

// ---------------- CHAPTER 7: Strings, Dates & Time Series (6 lessons) ----------------

const strMethods = {
  id: 'str-methods',
  title: 'Vectorized text with .str',
  schema: {
    contacts: {
      tone: 'a',
      columns: [
        { name: 'name', w: 72 },
        { name: 'email', w: 120 },
      ],
    },
  },
  db: {
    contacts: {
      rows: [
        { id: 1, name: '  ava stone ', email: 'AVA@SHOP.IO' },
        { id: 2, name: 'ben ortiz', email: 'ben@mail.com' },
        { id: 3, name: 'Cleo Park', email: null },
      ],
    },
  },
  tables: ['contacts'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'clean_text.py',
    title: 'Normalized Contacts',
    subtitle: ready ? `${rows.length} contacts` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: (r.get('clean_name') || r.get('contacts.name') || '?').trim()[0].toUpperCase(),
      tone: 'a',
      title: r.get('clean_name') || r.get('contacts.name'),
      sub: r.get('clean_email') ?? r.get('contacts.email') ?? 'no email',
    })),
    status: ready ? `${rows.length} contacts` : '',
  }),
  steps: [
    {
      title: 'Clean whitespace and case safely across NaN values',
      tag: 'CODE',
      query: {
        from: 'contacts',
        select: [
          { as: 'clean_name', expr: (r) => r.get('contacts.name')?.trim().replace(/\b\w/g, (c) => c.toUpperCase()) ?? null, from: ['contacts.name'], w: 92 },
          { as: 'clean_email', expr: (r) => r.get('contacts.email')?.toLowerCase() ?? null, from: ['contacts.email'], w: 112 },
        ],
      },
      sql: `contacts.assign(\n    name=contacts['name'].str.strip().str.title(),\n    email=contacts['email'].str.lower(),\n)`,
      hl: [2, 3],
      body: `<p>The <code>.str</code> accessor runs string methods across an entire Series and automatically skips <code>NaN</code> (row <code>2</code>) instead of crashing with <code>AttributeError</code>.</p>`,
    },
    {
      title: 'Filter rows with .str.contains()',
      tag: 'PATTERN',
      query: {
        from: 'contacts',
        where: (r) => (r.get('contacts.email') || '').toLowerCase().includes('shop.io'),
        select: ['contacts.name', 'contacts.email'],
      },
      sql: `contacts[contacts['email'].str.contains('shop.io', case=False, na=False)]`,
      hl: [1],
      body: `<p>Always pass <code>na=False</code> to <code>.str.contains()</code> when nulls exist—otherwise the mask contains <code>NaN</code> and indexing raises a <code>ValueError</code>.</p>`,
    },
  ],
};

const strSplitExtract = {
  id: 'str-split-extract',
  title: '.str.split(expand=True) & .str.extract()',
  schema: {
    logs: { tone: 'b', columns: [{ name: 'raw', w: 150 }] },
  },
  db: {
    logs: {
      rows: [
        { id: 1, raw: 'ava@shop.io' },
        { id: 2, raw: 'ben@mail.com' },
        { id: 3, raw: 'cleo@corp.org' },
      ],
    },
  },
  tables: ['logs'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'parse.py',
    title: 'Parsed Domains',
    subtitle: ready ? `${rows.length} parsed` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: (r.get('user') || '?')[0].toUpperCase(),
      tone: 'b',
      title: r.get('user') || r.get('logs.raw'),
      sub: r.get('domain') ? `@${r.get('domain')}` : 'unparsed',
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'Split one string column into two DataFrame columns',
      tag: 'PATTERN',
      query: {
        from: 'logs',
        select: [
          { as: 'user', expr: (r) => r.get('logs.raw').split('@')[0], from: ['logs.raw'], w: 72 },
          { as: 'domain', expr: (r) => r.get('logs.raw').split('@')[1], from: ['logs.raw'], w: 86 },
        ],
      },
      sql: `logs[['user', 'domain']] = logs['raw'].str.split('@', expand=True)`,
      hl: [1],
      body: `<p><code>expand=True</code> turns the split lists directly into columns of a new DataFrame. For complex patterns, use named regex capture groups with <code>.str.extract(r'(?P&lt;user&gt;[^@]+)@(?P&lt;domain&gt;.+)')</code>.</p>`,
    },
  ],
};

const dtAccessor = {
  id: 'dt-accessor',
  title: 'Calendar features with .dt',
  schema: {
    events: { tone: 'a', columns: [{ name: 'ts', w: 96, tags: ['datetime64'] }, { name: 'views', w: 54 }] },
  },
  db: {
    events: {
      rows: [
        { id: 1, ts: '2026-01-05', views: 120 },
        { id: 2, ts: '2026-01-09', views: 190 },
        { id: 3, ts: '2026-02-14', views: 240 },
      ],
    },
  },
  tables: ['events'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'calendar.py',
    title: 'Calendar Breakdown',
    subtitle: ready ? `${rows.length} dates` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('month') ?? '—'),
      tone: 'a',
      title: r.get('events.ts'),
      sub: r.get('day_name') || '',
      meta: `${r.get('events.views')} views`,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'Extract year, month, and weekday via .dt',
      tag: 'CODE',
      query: {
        from: 'events',
        select: [
          'events.ts',
          { as: 'month', expr: (r) => Number(r.get('events.ts').split('-')[1]), from: ['events.ts'], w: 54 },
          { as: 'day_name', expr: (r) => ({ '2026-01-05': 'Monday', '2026-01-09': 'Friday', '2026-02-14': 'Saturday' }[r.get('events.ts')]), from: ['events.ts'], w: 78 },
          'events.views',
        ],
      },
      sql: `events.assign(\n    month=lambda d: d['ts'].dt.month,\n    day_name=lambda d: d['ts'].dt.day_name(),\n)`,
      hl: [2, 3],
      body: `<p>Once a column has <code>datetime64</code> dtype, the <code>.dt</code> accessor exposes <code>.dt.year</code>, <code>.dt.month</code>, <code>.dt.day_name()</code>, and <code>.dt.to_period('M')</code> without any Python date loops.</p>`,
    },
  ],
};

const datetimeResample = {
  id: 'datetime-resample',
  title: 'DatetimeIndex & .resample()',
  schema: {
    metrics: { tone: 'b', indexW: 86, columns: [{ name: 'date', w: 86 }, { name: 'orders', w: 58 }] },
  },
  db: {
    metrics: {
      indexCol: 'date',
      rows: [
        { id: 1, _idx: '2026-01-05', date: '2026-01-05', orders: 12 },
        { id: 2, _idx: '2026-01-20', date: '2026-01-20', orders: 18 },
        { id: 3, _idx: '2026-02-04', date: '2026-02-04', orders: 25 },
        { id: 4, _idx: '2026-02-19', date: '2026-02-19', orders: 15 },
      ],
    },
  },
  tables: ['metrics'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'monthly.py',
    title: 'Monthly Order Totals',
    subtitle: ready ? `${rows.length} months` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: String(r.get('_idx')),
      value: r.get('total') ?? 0,
      meta: `${r.get('total')} orders`,
      tone: 'b',
    })),
    status: ready ? `${rows.length} buckets` : '',
  }),
  steps: [
    {
      title: 'Group irregular timestamps into calendar buckets with .resample()',
      tag: 'PATTERN',
      query: {
        from: 'metrics',
        select: [
          { as: 'month', expr: (r) => r.get('metrics.date').slice(0, 7), from: ['metrics.date'], w: 72 },
          { as: 'total', agg: 'sum', of: 'metrics.orders', w: 62 },
        ],
        groupBy: ['month'],
      },
      aside: {
        kind: 'buckets',
        table: 'metrics',
        col: 'metrics.orders',
        title: "resample('ME')",
        token: (r) => `${r.date} (${r.orders})`,
        value: (g) => `${g.get('total')}`,
      },
      sql: `metrics.resample('ME')['orders'].sum()`,
      hl: [1],
      body: `<p><code>.resample('ME')</code> works like a time-aware <code>.groupby()</code> over a <code>DatetimeIndex</code>—even generating empty bins for months with zero events.</p>`,
    },
  ],
};

const rollingTime = {
  id: 'rolling-time',
  title: 'Time windows & .pct_change()',
  schema: {
    rev: { tone: 'a', columns: [{ name: 'month', w: 62 }, { name: 'amount', w: 64 }] },
  },
  db: {
    rev: {
      rows: [
        { id: 1, month: 'Jan', amount: 100 },
        { id: 2, month: 'Feb', amount: 150 },
        { id: 3, month: 'Mar', amount: 120 },
      ],
    },
  },
  tables: ['rev'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'growth.py',
    title: 'Month-over-Month Growth',
    subtitle: ready ? `${rows.length} months` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('rev.month'),
      tone: 'a',
      title: `$${r.get('rev.amount')}`,
      sub: r.get('pct') != null ? `${r.get('pct') > 0 ? '+' : ''}${r.get('pct')}% MoM` : 'baseline',
    })),
    status: ready ? `${rows.length} periods` : '',
  }),
  steps: [
    {
      title: 'Compute period-over-period growth in one call',
      tag: 'CODE',
      query: {
        from: 'rev',
        select: [
          'rev.month',
          'rev.amount',
          { as: 'prev', win: 'shift', of: 'rev.amount', offset: 1, w: 54 },
          {
            as: 'pct',
            post: true,
            expr: (r) => (r.get('=.prev') ? Math.round(((r.get('rev.amount') - r.get('=.prev')) / r.get('=.prev')) * 100) : null),
            from: ['rev.amount', '=.prev'],
            w: 58,
          },
        ],
      },
      show: { links: ['reach'] },
      sql: `rev.assign(pct=lambda d: d['amount'].pct_change() * 100)`,
      hl: [1],
      body: `<p><code>.pct_change()</code> is shorthand for <code>(s - s.shift(1)) / s.shift(1)</code>. On a <code>DatetimeIndex</code>, you can also pass time strings like <code>.rolling('7D').mean()</code>.</p>`,
    },
  ],
};

const timezonesTz = {
  id: 'timezones-tz',
  title: 'tz_localize() vs tz_convert()',
  schema: {
    logins: { tone: 'b', columns: [{ name: 'user', w: 56 }, { name: 'ts', w: 128 }] },
  },
  db: {
    logins: {
      rows: [
        { id: 1, user: 'Ava', ts: '2026-06-01 12:00' },
        { id: 2, user: 'Ben', ts: '2026-06-01 18:30' },
      ],
    },
  },
  tables: ['logins'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'tz.py',
    title: 'UTC → New York',
    subtitle: ready ? `${rows.length} events` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('logins.user')[0],
      tone: 'b',
      title: r.get('logins.user'),
      sub: r.get('ny_ts') || r.get('logins.ts'),
    })),
    status: ready ? `${rows.length} converted` : '',
  }),
  steps: [
    {
      title: 'Attach UTC first, then convert to local timezone',
      tag: 'PATTERN',
      query: {
        from: 'logins',
        select: [
          'logins.user',
          { as: 'ny_ts', expr: (r) => (r.logins.id === 1 ? '2026-06-01 08:00-04:00' : '2026-06-01 14:30-04:00'), from: ['logins.ts'], w: 150 },
        ],
      },
      sql: `(\n    logins['ts']\n    .dt.tz_localize('UTC')          # naive -> aware\n    .dt.tz_convert('America/New_York')  # shift clock\n)`,
      hl: [3, 4],
      body: `<p><code>tz_localize('UTC')</code> labels naive timestamps without shifting the clock; <code>tz_convert('America/New_York')</code> converts an already-aware timestamp to another timezone.</p>`,
    },
  ],
};

// ---------------- CHAPTER 8: MultiIndex & Advanced Reshaping (5 lessons) ----------------

const multiindexBasics = {
  id: 'multiindex-basics',
  title: 'Hierarchical MultiIndex rows',
  schema: {
    regional: {
      tone: 'c',
      columns: [
        { name: 'region', w: 60 },
        { name: 'category', w: 78 },
        { name: 'rev', w: 54 },
      ],
    },
  },
  db: {
    regional: {
      rows: [
        { id: 1, region: 'East', category: 'Lighting', rev: 100 },
        { id: 2, region: 'East', category: 'Furniture', rev: 220 },
        { id: 3, region: 'West', category: 'Lighting', rev: 140 },
        { id: 4, region: 'West', category: 'Furniture', rev: 180 },
      ],
    },
  },
  tables: ['regional'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'multiindex.py',
    title: 'MultiIndex Summary',
    subtitle: ready ? `${rows.length} pairs` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx'))[0],
      tone: 'c',
      title: String(r.get('_idx')),
      meta: `$${r.get('total')}`,
    })),
    status: ready ? `${rows.length} groups` : '',
  }),
  steps: [
    {
      title: 'Grouping by two columns creates a 2-level MultiIndex',
      tag: 'CONCEPT',
      query: {
        from: 'regional',
        groupBy: ['regional.region', 'regional.category'],
        indexW: 112,
        select: [{ as: 'total', agg: 'sum', of: 'regional.rev', w: 62 }],
      },
      sql: `mi = regional.groupby(['region', 'category'])['rev'].sum()\n# Index: MultiIndex([('East','Lighting'), ('East','Furniture'), ...])`,
      hl: [1, 2],
      body: `<p>Every <code>groupby(['a', 'b'])</code> or <code>set_index(['a', 'b'])</code> produces a tuple-keyed <b>MultiIndex</b> in the index gutter.</p>`,
    },
  ],
};

const multiindexXs = {
  id: 'multiindex-xs',
  title: 'Slicing MultiIndex with .loc & .xs()',
  schema: {
    mi: { tone: 'c', indexW: 100, columns: [{ name: 'region', w: 54 }, { name: 'item', w: 58 }, { name: 'rev', w: 54 }] },
  },
  db: {
    mi: {
      rows: [
        { id: 1, _idx: 'East · Lamp', region: 'East', item: 'Lamp', rev: 100 },
        { id: 2, _idx: 'East · Desk', region: 'East', item: 'Desk', rev: 220 },
        { id: 3, _idx: 'West · Lamp', region: 'West', item: 'Lamp', rev: 140 },
        { id: 4, _idx: 'West · Desk', region: 'West', item: 'Desk', rev: 180 },
      ],
    },
  },
  tables: ['mi'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'xs.py',
    title: 'Cross-Section Slice',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx') || '?')[0],
      tone: 'c',
      title: String(r.get('_idx') || ''),
      meta: `$${r.get('mi.rev')}`,
    })),
    status: ready ? `${rows.length} matches` : '',
  }),
  steps: [
    {
      title: 'Slice an inner MultiIndex level directly with .xs()',
      tag: 'PATTERN',
      query: { from: 'mi', where: (r) => r.get('mi.item') === 'Lamp', select: ['mi.rev'] },
      sql: `# Outer level works with .loc['East']\n# Inner level uses cross-section .xs():\nmi.xs('Lamp', level='item')`,
      hl: [3],
      body: `<p><code>.xs('Lamp', level='item')</code> extracts every row matching an inner MultiIndex level without complex <code>pd.IndexSlice</code> syntax.</p>`,
    },
  ],
};

const stackUnstack = {
  id: 'stack-unstack',
  title: '.stack() & .unstack()',
  schema: {
    long: { tone: 'a', indexW: 98, columns: [{ name: 'region', w: 56 }, { name: 'item', w: 56 }, { name: 'rev', w: 54 }] },
  },
  db: {
    long: {
      rows: [
        { id: 1, _idx: 'East · Lamp', region: 'East', item: 'Lamp', rev: 100 },
        { id: 2, _idx: 'East · Desk', region: 'East', item: 'Desk', rev: 220 },
        { id: 3, _idx: 'West · Lamp', region: 'West', item: 'Lamp', rev: 140 },
        { id: 4, _idx: 'West · Desk', region: 'West', item: 'Desk', rev: 180 },
      ],
    },
  },
  tables: ['long'],
  copy: true,
  uiLayout: 'table',
  app: ({ rows, ready }) => ({
    url: 'unstack.py',
    title: 'Unstacked Matrix',
    subtitle: ready ? `${rows.length} regions` : '',
    chips: [],
    ready,
    colsW: [80, 80, 80],
    items: rows.map((r) => ({
      key: r.key,
      cols: [r.get('long.region'), `$${r.get('Lamp')}`, `$${r.get('Desk')}`],
    })),
    status: ready ? '2×2 matrix' : '',
  }),
  steps: [
    {
      title: '.unstack() pivots the inner Index level into columns',
      tag: 'PATTERN',
      query: {
        from: 'long',
        groupBy: ['long.region'],
        select: [
          { as: 'Lamp', agg: 'sum', of: 'long.rev', filter: (r) => r.get('long.item') === 'Lamp', w: 62 },
          { as: 'Desk', agg: 'sum', of: 'long.rev', filter: (r) => r.get('long.item') === 'Desk', w: 62 },
        ],
      },
      sql: `long.unstack(level='item', fill_value=0)`,
      hl: [1],
      body: `<p><code>.unstack()</code> moves an Index level up into the column headers; <code>.stack()</code> moves column headers back down into the Index.</p>`,
    },
  ],
};

const explodeLists = {
  id: 'explode-lists',
  title: '.explode() on list-valued cells',
  schema: {
    posts: { tone: 'b', columns: [{ name: 'title', w: 88 }, { name: 'tags', w: 112 }] },
  },
  db: {
    posts: {
      rows: [
        { id: 1, title: 'Intro', tags: 'pandas, python' },
        { id: 2, title: 'Joins', tags: 'merge, sql' },
      ],
    },
  },
  tables: ['posts'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'explode.py',
    title: 'One Row per Tag',
    subtitle: ready ? `${rows.length} tag rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx')),
      tone: 'b',
      title: `${r.get('posts.title')} → #${r.get('posts.tags')}`,
      sub: `Index: ${r.get('_idx')}`,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'Expand list cells into separate rows with .explode()',
      tag: 'PATTERN',
      query: { from: 'posts', explode: { col: 'tags', keepIndex: true } },
      sql: `posts.assign(tags=posts['tags'].str.split(', ')).explode('tags')`,
      hl: [1],
      body: `<p><code>.explode('tags')</code> turns each element of a Python list cell into its own row while duplicating the other columns and repeating the original Index label (<code>0, 0, 1, 1</code>).</p>`,
    },
  ],
};

const pivotTable = {
  id: 'pivot-table',
  title: '.pivot_table() & pd.crosstab()',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  uiLayout: 'table',
  app: ({ rows, ready }) => ({
    url: 'pivot.py',
    title: 'Summary Matrix',
    subtitle: ready ? `${rows.length} categories` : '',
    chips: [],
    ready,
    colsW: [110, 75, 75],
    items: rows.map((r) => ({
      key: r.key,
      cols: [r.get('_idx'), `$${r.get('total')}`, `$${r.get('avg')}`],
    })),
    status: ready ? 'pivoted' : '',
  }),
  steps: [
    {
      title: 'Aggregate into summary columns at once',
      tag: 'PATTERN',
      query: {
        from: 'sales',
        groupBy: ['sales.category'],
        select: [
          { as: 'total', agg: 'sum', of: 'sales.amount', w: 66 },
          { as: 'avg', agg: 'mean', of: 'sales.amount', w: 66 },
        ],
      },
      sql: `sales.pivot_table(\n    index='category',\n    values='amount',\n    aggfunc=['sum', 'mean'],\n)`,
      hl: [1, 2, 3, 4],
      body: `<p><code>pd.pivot_table()</code> handles duplicate keys by aggregating (unlike <code>.pivot()</code>, which rejects duplicates), and supports <code>margins=True</code> for grand totals.</p>`,
    },
  ],
};

// ---------------- CHAPTER 9: I/O, Memory & Production Pipelines (5 lessons) ----------------

const readCsvTypes = {
  id: 'read-csv-types',
  title: 'read_csv() dtypes, usecols & parse_dates',
  schema: {
    csv_raw: {
      tone: 'a',
      columns: [
        { name: 'id', w: 42 },
        { name: 'date', w: 86 },
        { name: 'cat', w: 72 },
        { name: 'notes', w: 90 },
      ],
    },
  },
  db: {
    csv_raw: {
      rows: [
        { id: 1, date: '2026-01-05', cat: 'Lamp', notes: 'unused blob' },
        { id: 2, date: '2026-01-09', cat: 'Desk', notes: 'unused blob' },
      ],
    },
  },
  tables: ['csv_raw'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'ingest.py',
    title: 'Typed Ingest',
    subtitle: ready ? `${rows.length} rows loaded` : '',
    chips: [{ text: 'usecols + dtype', on: true }],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('csv_raw.id')),
      tone: 'a',
      title: r.get('csv_raw.cat'),
      sub: r.get('csv_raw.date'),
    })),
    status: ready ? 'notes skipped' : '',
  }),
  steps: [
    {
      title: 'Skip unused columns and declare types at read time',
      tag: 'PERF',
      query: { from: 'csv_raw', select: ['csv_raw.id', 'csv_raw.date', 'csv_raw.cat'] },
      sql: `pd.read_csv(\n    'orders.csv',\n    usecols=['id', 'date', 'cat'],\n    dtype={'id': 'int32', 'cat': 'category'},\n    parse_dates=['date'],\n)`,
      hl: [3, 4, 5],
      body: `<p>Passing <code>usecols</code>, <code>dtype</code>, and <code>parse_dates</code> prevents pandas from scanning huge text blobs or guessing wrong types—cutting load time and RAM before the DataFrame even reaches memory.</p>`,
    },
  ],
};

const csvVsParquet = {
  id: 'csv-vs-parquet',
  title: 'CSV vs Parquet: speed, types & size',
  schema: {
    bench: { tone: 'b', columns: [{ name: 'format', w: 76 }, { name: 'size_mb', w: 66 }, { name: 'dtypes', w: 86 }] },
  },
  db: {
    bench: {
      rows: [
        { id: 1, format: 'CSV', size_mb: 420, dtypes: 'lost (text)' },
        { id: 2, format: 'Parquet', size_mb: 64, dtypes: 'preserved' },
      ],
    },
  },
  tables: ['bench'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'storage.py',
    title: 'Storage Comparison',
    subtitle: ready ? '5M rows' : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('bench.format')[0],
      tone: 'b',
      title: r.get('bench.format'),
      sub: `dtypes: ${r.get('bench.dtypes')}`,
      meta: `${r.get('bench.size_mb')} MB`,
    })),
    status: ready ? 'Parquet 6.5× smaller' : '',
  }),
  steps: [
    {
      title: 'Save intermediate datasets as Parquet, not CSV',
      tag: 'PERF',
      query: { from: 'bench' },
      plan: {
        title: 'Read 5M rows',
        total: '180 ms (Parquet)',
        nodes: [
          { id: 'csv', label: "pd.read_csv('events.csv')", sub: 'Parses text + guesses dtypes', rows: '420 MB', ms: 3400, slow: true },
          { id: 'pq', label: "pd.read_parquet('events.parquet')", sub: 'Columnar binary + exact dtypes', rows: '64 MB', ms: 180, fixed: true },
        ],
      },
      sql: `df.to_parquet('events.parquet', index=False)\ndf = pd.read_parquet('events.parquet')`,
      hl: [1, 2],
      body: `<p>CSV strips <code>datetime64</code> and <code>category</code> dtypes and must parse every character as text. <b>Parquet</b> stores compressed columnar binary data and preserves exact dtypes—loading ~15–20× faster.</p>`,
    },
  ],
};

const jsonNormalize = {
  id: 'json-normalize',
  title: 'Flattening nested JSON with pd.json_normalize()',
  schema: {
    api: { tone: 'c', columns: [{ name: 'order_id', w: 68 }, { name: 'customer', w: 96 }] },
  },
  db: {
    api: {
      rows: [
        { id: 1, order_id: 101, customer: '{name: Ava, city: Paris}' },
        { id: 2, order_id: 102, customer: '{name: Ben, city: Oslo}' },
      ],
    },
  },
  tables: ['api'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'api_ingest.py',
    title: 'Flattened API Payload',
    subtitle: ready ? `${rows.length} records` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('api.order_id')),
      tone: 'c',
      title: `Order ${r.get('api.order_id')}`,
      sub: `${r.get('customer.name')} · ${r.get('customer.city')}`,
    })),
    status: ready ? `${rows.length} flat rows` : '',
  }),
  steps: [
    {
      title: 'Turn nested dicts into dotted columns automatically',
      tag: 'PATTERN',
      query: {
        from: 'api',
        select: [
          'api.order_id',
          { as: 'customer.name', expr: (r) => (r.api.id === 1 ? 'Ava' : 'Ben'), from: ['api.customer'], w: 98 },
          { as: 'customer.city', expr: (r) => (r.api.id === 1 ? 'Paris' : 'Oslo'), from: ['api.customer'], w: 94 },
        ],
      },
      sql: `pd.json_normalize(payload)  # flattens nested dicts into 'customer.name'`,
      hl: [1],
      body: `<p><code>pd.json_normalize(payload)</code> recursively flattens nested JSON objects into columns like <code>customer.name</code> and <code>customer.city</code>—and supports <code>record_path=</code> for nested line-item arrays.</p>`,
    },
  ],
};

const memoryCategory = {
  id: 'memory-category',
  title: 'Shrinking RAM with category & downcasting',
  schema: {
    logs: { tone: 'a', columns: [{ name: 'country', w: 72, tags: ['object'] }, { name: 'status', w: 66, tags: ['int64'] }] },
  },
  db: {
    logs: {
      rows: [
        { id: 1, country: 'US', status: 200 },
        { id: 2, country: 'FR', status: 200 },
        { id: 3, country: 'US', status: 404 },
      ],
    },
  },
  tables: ['logs'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'memory.py',
    title: 'Memory Footprint',
    subtitle: ready ? '1M rows' : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('logs.country'),
      tone: 'a',
      title: `HTTP ${r.get('logs.status')}`,
      sub: r.get('logs.country'),
    })),
    status: ready ? 'RAM reduced 90%' : '',
  }),
  steps: [
    {
      title: 'Encode repeated strings as integer codes via category',
      tag: 'PERF',
      schema: {
        logs: { tone: 'a', columns: [{ name: 'country', w: 80, tags: ['category'] }, { name: 'status', w: 66, tags: ['int16'] }] },
      },
      query: { from: 'logs' },
      plan: {
        title: '1,000,000 rows RAM',
        total: '3 MB (down from 65 MB)',
        nodes: [
          { id: 'obj', label: "object strings + int64", sub: '1M Python string pointers', rows: '65 MB', ms: 65, msLabel: '65 MB', slow: true },
          { id: 'cat', label: "category + int16", sub: '1-byte integer dictionary codes', rows: '3 MB', ms: 3, msLabel: '3 MB', fixed: true },
        ],
      },
      sql: `logs.assign(\n    country=logs['country'].astype('category'),\n    status=pd.to_numeric(logs['status'], downcast='integer'),\n)`,
      hl: [2, 3],
      body: `<p>Low-cardinality string columns (countries, categories, statuses) store a tiny lookup dictionary + integer codes under <code>'category'</code>, slashing RAM and speeding up <code>.groupby()</code>.</p>`,
    },
  ],
};

const productionPipeline = {
  id: 'production-pipeline',
  title: 'End-to-end typed, tested pipeline',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'prod_etl.py',
    title: 'Production Revenue Report',
    subtitle: ready ? `${rows.length} categories` : '',
    chips: [{ text: 'Immutable + Typed', on: true }],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: r.get('sales.category') || r.get('_idx'),
      value: r.get('total') ?? 0,
      meta: `$${r.get('total') ?? 0}`,
      tone: 'b',
    })),
    status: ready ? 'Ready for Parquet export' : '',
  }),
  steps: [
    {
      title: 'Combine typed ingest, filtering, grouping & sorting in one chain',
      tag: 'PATTERN',
      query: {
        from: 'sales',
        where: (r) => r.get('sales.amount') >= 40,
        groupBy: ['sales.category'],
        asIndex: false,
        select: ['sales.category', { as: 'total', agg: 'sum', of: 'sales.amount', w: 66 }],
        orderBy: [{ col: 'total', dir: 'desc' }],
      },
      sql: `(\n    pd.read_parquet('sales.parquet')\n    .query('amount >= 40')\n    .groupby('category', as_index=False, observed=True)\n    .agg(total=('amount', 'sum'))\n    .sort_values('total', ascending=False)\n    .pipe(validate_non_empty)\n)`,
      hl: [2, 3, 4, 5, 6, 7],
      body: `<p>A production pandas pipeline reads typed Parquet data, filters declaratively, uses <code>observed=True</code> on categorical groupbys, never mutates inputs, and validates outputs with <code>.pipe()</code>.</p>`,
    },
  ],
};

export const CHAPTERS_7_9 = [
  {
    n: '07',
    title: 'Strings, Dates & Time Series',
    lessons: [
      { lesson: strMethods },
      { lesson: strSplitExtract },
      { lesson: dtAccessor },
      { lesson: datetimeResample },
      { lesson: rollingTime },
      { lesson: timezonesTz },
    ],
  },
  {
    n: '08',
    title: 'MultiIndex & Advanced Reshaping',
    lessons: [
      { lesson: multiindexBasics },
      { lesson: multiindexXs },
      { lesson: stackUnstack },
      { lesson: explodeLists },
      { lesson: pivotTable },
    ],
  },
  {
    n: '09',
    title: 'I/O, Memory & Production Pipelines',
    lessons: [
      { lesson: readCsvTypes },
      { lesson: csvVsParquet },
      { lesson: jsonNormalize },
      { lesson: memoryCategory },
      { lesson: productionPipeline },
    ],
  },
];
