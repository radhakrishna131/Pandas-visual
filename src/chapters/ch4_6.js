import {
  CUSTOMERS_SCHEMA,
  CUSTOMERS_ROWS,
  ORDERS_ROWS,
  SALES_SCHEMA,
  SALES_ROWS,
  PRODUCTS_SCHEMA,
  PRODUCTS_ROWS,
  appProducts,
} from './shared.js';

// ---------------- CHAPTER 4: Merging & Concatenating (6 lessons) ----------------

const mergeInner = {
  id: 'merge-inner',
  title: 'pd.merge() Inner Join',
  schema: CUSTOMERS_SCHEMA,
  db: { customers: { rows: CUSTOMERS_ROWS }, orders: { rows: ORDERS_ROWS } },
  fk: { from: 'orders.customer_id', to: 'customers.id' },
  tables: ['customers', 'orders'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'orders_joined.py',
    title: 'Orders with Customer',
    subtitle: ready ? `${rows.length} matched orders` : '',
    chips: [{ text: "how='inner'", on: true }],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('customers.name')?.[0] || '?',
      tone: 'b',
      title: `Order #${r.get('orders.id')} · ${r.get('customers.name')}`,
      sub: r.get('customers.city'),
      meta: `$${r.get('orders.total')}`,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'Two DataFrames linked by customer_id',
      tag: 'CONCEPT',
      query: null,
      sql: `# customers: id, name, city\n# orders:    id, customer_id, total`,
      hl: [1, 2],
      show: { links: ['fk'] },
      body: `<p><code>orders</code> holds <code>customer_id</code> while names live in <code>customers</code>. Order <code>104</code> points at nonexistent customer <code>9</code>, and customer <code>4</code> (Dan) has no orders.</p>`,
    },
    {
      title: 'Inner merge keeps only matched pairs (and resets Index)',
      tag: 'CODE',
      query: {
        from: 'orders',
        join: { type: 'inner', table: 'customers', on: ['orders.customer_id', 'customers.id'] },
        select: ['orders.id', 'customers.name', 'customers.city', 'orders.total'],
      },
      sql: `pd.merge(\n    orders, customers,\n    left_on='customer_id', right_on='id',\n    how='inner',\n)`,
      hl: [1, 2, 3, 4],
      show: { links: ['match', 'feed'] },
      callouts: [
        { at: 'orders:104', text: 'id 9 unmatched → dropped', side: 'r', dx: 64, dy: 0, tone: 'warn' },
        { at: 'customers:4', text: 'Dan has 0 orders → dropped', side: 'l', dx: -64, dy: 0, tone: 'warn' },
      ],
      body: `<p><code>how='inner'</code> emits a row only when a key matches on both sides, creating a brand-new <code>RangeIndex(0, 4)</code>.</p>`,
    },
  ],
};

const mergeLeftOuter = {
  id: 'merge-left-outer',
  title: 'Left, Right & Outer Merges',
  schema: CUSTOMERS_SCHEMA,
  db: { customers: { rows: CUSTOMERS_ROWS }, orders: { rows: ORDERS_ROWS } },
  fk: { from: 'orders.customer_id', to: 'customers.id' },
  tables: ['customers', 'orders'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'customers_orders.py',
    title: 'All Customers',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: (r.get('customers.name') || '?')[0],
      tone: 'a',
      title: r.get('customers.name') || 'Guest (#9)',
      sub: r.get('orders.id') ? `Order #${r.get('orders.id')}` : 'No orders yet',
      meta: r.get('orders.total') != null ? `$${r.get('orders.total')}` : 'NaN',
      warn: r.get('orders.id') == null || r.get('customers.name') == null,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: "how='left' keeps every left row, filling NaN on the right",
      tag: 'CODE',
      query: {
        from: 'customers',
        join: { type: 'left', table: 'orders', on: ['customers.id', 'orders.customer_id'] },
        select: ['customers.name', 'orders.id', 'orders.total'],
      },
      sql: `customers.merge(\n    orders, left_on='id', right_on='customer_id', how='left'\n)`,
      hl: [2],
      show: { links: ['match', 'feed'] },
      callouts: [{ at: 'res:customers:4+orders:∅', text: 'Dan kept with NaN', side: 'r', dx: 64, dy: 0, tone: 'ok' }],
      body: `<p>With <code>how='left'</code>, Dan stays in the result even with zero orders—missing order columns become <code>NaN</code>.</p>`,
    },
    {
      title: "how='outer' keeps unmatched rows from BOTH sides",
      tag: 'PATTERN',
      query: {
        from: 'customers',
        join: { type: 'outer', table: 'orders', on: ['customers.id', 'orders.customer_id'] },
        select: ['customers.name', 'orders.id', 'orders.total'],
      },
      sql: `customers.merge(\n    orders, left_on='id', right_on='customer_id',\n    how='outer', indicator=True\n)`,
      hl: [3],
      body: `<p><code>how='outer'</code> preserves both Dan and order <code>104</code>. Adding <code>indicator=True</code> attaches a <code>_merge</code> column (<code>both</code>, <code>left_only</code>, <code>right_only</code>).</p>`,
    },
  ],
};

const mergeAntiSemi = {
  id: 'merge-anti-semi',
  title: 'Anti-joins & indicator=True',
  schema: CUSTOMERS_SCHEMA,
  db: { customers: { rows: CUSTOMERS_ROWS }, orders: { rows: ORDERS_ROWS } },
  fk: { from: 'orders.customer_id', to: 'customers.id' },
  tables: ['customers', 'orders'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'inactive.py',
    title: 'Customers Without Orders',
    subtitle: ready ? `${rows.length} found` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('customers.name')?.[0] || '?',
      tone: 'a',
      title: r.get('customers.name'),
      sub: r.get('customers.city'),
      meta: '0 orders',
    })),
    status: ready ? `${rows.length} inactive` : '',
  }),
  steps: [
    {
      title: 'Find rows in A that are NOT in B',
      tag: 'PATTERN',
      query: {
        from: 'customers',
        join: { type: 'left', table: 'orders', on: ['customers.id', 'orders.customer_id'] },
        where: (r) => r.get('orders.id') == null,
        select: ['customers.id', 'customers.name', 'customers.city'],
      },
      sql: `# Method 1: ~isin() (fast, keeps customers Index)\ncustomers[~customers['id'].isin(orders['customer_id'])]\n\n# Method 2: left merge + indicator=True\ncustomers.merge(orders, left_on='id', right_on='customer_id',\n                how='left', indicator=True).query("_merge == 'left_only'")`,
      hl: [2],
      body: `<p>For a single key column, <code>~df['id'].isin(other['id'])</code> is fast and readable. For multi-column anti-joins, use <code>merge(..., how='left', indicator=True)</code> and keep <code>left_only</code>.</p>`,
    },
  ],
};

const rowExplosion = {
  id: 'row-explosion',
  title: 'Duplicate keys & validate=',
  schema: {
    orders: { tone: 'b', columns: [{ name: 'id', w: 42 }, { name: 'cust', w: 54 }, { name: 'total', w: 52 }] },
    tags: { tone: 'c', columns: [{ name: 'cust', w: 54 }, { name: 'tag', w: 68 }] },
  },
  db: {
    orders: { rows: [{ id: 101, cust: 'Ava', total: 40 }, { id: 102, cust: 'Ben', total: 120 }] },
    tags: { rows: [{ id: 1, cust: 'Ava', tag: 'VIP' }, { id: 2, cust: 'Ava', tag: 'EU' }, { id: 3, cust: 'Ben', tag: 'EU' }] },
  },
  tables: ['orders', 'tags'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'revenue_check.py',
    title: 'Sum of total',
    subtitle: ready ? `Sum = $${rows.reduce((s, r) => s + (r.get('orders.total') || 0), 0)}` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('orders.cust')[0],
      tone: 'b',
      title: `Order ${r.get('orders.id')} · ${r.get('tags.tag')}`,
      sub: r.get('orders.cust'),
      meta: `$${r.get('orders.total')}`,
    })),
    status: ready ? (rows.length > 2 ? 'WARNING: Ava $40 counted twice!' : 'Clean') : '',
  }),
  steps: [
    {
      title: 'Two matching rows on the right double-count the left',
      tag: 'WATCH OUT',
      query: {
        from: 'orders',
        join: { type: 'inner', table: 'tags', on: ['orders.cust', 'tags.cust'] },
        select: ['orders.id', 'orders.cust', 'orders.total', 'tags.tag'],
      },
      sql: `merged = orders.merge(tags, on='cust')\nmerged['total'].sum()  # 200 instead of 160!`,
      hl: [1, 2],
      show: { links: ['match'] },
      callouts: [{ at: 'orders:101', text: 'duplicated into 2 rows!', side: 'l', dx: -64, dy: 0, tone: 'warn' }],
      body: `<p>Ava has two rows in <code>tags</code>, so order <code>101</code> multiplies into two rows and inflates <code>total.sum()</code> from <code>$160</code> to <code>$200</code>.</p>`,
    },
    {
      title: 'Guard against silent multiplication with validate=',
      tag: 'PATTERN',
      query: { from: 'orders', error: 'MergeError: Merge keys are not unique in right dataset; not a many-to-one merge' },
      sql: `orders.merge(tags, on='cust', validate='many_to_one')`,
      hl: [1],
      body: `<p>Passing <code>validate='many_to_one'</code> (or <code>'one_to_one'</code>) fails immediately with a <code>MergeError</code> if duplicate keys appear.</p>`,
    },
  ],
};

const concatAxis = {
  id: 'concat-axis',
  title: 'pd.concat() Stack & Align',
  schema: {
    q1: { tone: 'a', columns: [{ name: 'item', w: 60 }, { name: 'rev', w: 54 }] },
    q2: { tone: 'b', columns: [{ name: 'item', w: 60 }, { name: 'rev', w: 54 }] },
  },
  db: {
    q1: { rows: [{ id: 1, _idx: 0, item: 'Lamp', rev: 200 }, { id: 2, _idx: 1, item: 'Desk', rev: 480 }] },
    q2: { rows: [{ id: 1, _idx: 0, item: 'Lamp', rev: 240 }, { id: 2, _idx: 1, item: 'Chair', rev: 300 }] },
  },
  tables: ['q1', 'q2'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'concat.py',
    title: 'Combined Quarters',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx')),
      tone: 'a',
      title: r.get('q1.item') || r.get('q2.item') || 'Row',
      sub: `Index: ${r.get('_idx')}`,
      meta: `$${r.get('q1.rev') ?? r.get('q2.rev')}`,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'axis=0 stacks rows—and keeps duplicate Index labels!',
      tag: 'WATCH OUT',
      query: { concat: { frames: ['q1', 'q2'], axis: 0, ignoreIndex: false } },
      sql: `pd.concat([q1, q2])  # Index is [0, 1, 0, 1]!`,
      hl: [1],
      callouts: [{ at: 'result', text: 'duplicate Index 0, 1', side: 't', dx: 0, dy: -32, tone: 'warn' }],
      body: `<p><code>pd.concat([q1, q2])</code> stacks vertically and preserves each DataFrame's original Index unless told otherwise.</p>`,
    },
    {
      title: 'Use ignore_index=True for a clean RangeIndex',
      tag: 'PATTERN',
      query: { concat: { frames: ['q1', 'q2'], axis: 0, ignoreIndex: true } },
      sql: `pd.concat([q1, q2], ignore_index=True)`,
      hl: [1],
      body: `<p><code>ignore_index=True</code> gives the stacked DataFrame a fresh <code>0..3</code> RangeIndex.</p>`,
    },
    {
      title: 'axis=1 aligns side-by-side by Index',
      tag: 'CODE',
      query: { concat: { frames: ['q1', 'q2'], axis: 1 } },
      sql: `pd.concat([q1, q2], axis=1)`,
      hl: [1],
      body: `<p><code>axis=1</code> joins DataFrames horizontally, matching rows by Index label.</p>`,
    },
  ],
};

const mergeAsof = {
  id: 'merge-asof',
  title: 'Nearest-time join: pd.merge_asof()',
  schema: {
    trades: { tone: 'a', columns: [{ name: 'ts', w: 54 }, { name: 'sym', w: 46 }, { name: 'qty', w: 42 }] },
    quotes: { tone: 'b', columns: [{ name: 'ts', w: 54 }, { name: 'sym', w: 46 }, { name: 'bid', w: 48 }] },
  },
  db: {
    trades: { rows: [{ id: 1, ts: '10:02', sym: 'ACME', qty: 5 }, { id: 2, ts: '10:06', sym: 'ACME', qty: 8 }] },
    quotes: { rows: [{ id: 1, ts: '10:00', sym: 'ACME', bid: 42 }, { id: 2, ts: '10:05', sym: 'ACME', bid: 44 }] },
  },
  tables: ['trades', 'quotes'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'asof.py',
    title: 'Trades Matched to Prior Quote',
    subtitle: ready ? `${rows.length} trades` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('trades.ts'),
      tone: 'b',
      title: `${r.get('trades.qty')} shares @ $${r.get('bid')}`,
      sub: `quote from ${r.get('q_ts')}`,
    })),
    status: ready ? `${rows.length} matched` : '',
  }),
  steps: [
    {
      title: 'Match each trade to the most recent prior quote',
      tag: 'PATTERN',
      query: {
        from: 'trades',
        select: [
          'trades.ts',
          'trades.sym',
          'trades.qty',
          { as: 'q_ts', expr: (r) => (r.trades.id === 1 ? '10:00' : '10:05'), from: ['trades.ts'], w: 54 },
          { as: 'bid', expr: (r) => (r.trades.id === 1 ? 42 : 44), from: ['trades.ts'], w: 48 },
        ],
      },
      sql: `pd.merge_asof(\n    trades, quotes,\n    on='ts', by='sym', direction='backward'\n)`,
      hl: [1, 2, 3],
      body: `<p>Timestamps rarely match to the millisecond. <code>pd.merge_asof()</code> matches each left timestamp to the nearest <b>prior</b> (<code>direction='backward'</code>) sorted key on the right—essential for sensor and finance data.</p>`,
    },
  ],
};

// ---------------- CHAPTER 5: GroupBy, Aggregation & Windows (6 lessons) ----------------

const groupbyAgg = {
  id: 'groupby-agg',
  title: 'Split–Apply–Combine: .groupby().agg()',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'revenue.py',
    title: 'Revenue by Category',
    subtitle: ready ? `${rows.length} groups` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: r.get('sales.category') || r.get('_idx'),
      value: r.get('total') ?? 0,
      meta: `$${r.get('total') ?? 0} (${r.get('n') ?? 0})`,
      tone: 'c',
    })),
    status: ready ? `${rows.length} bars` : '',
  }),
  steps: [
    {
      title: 'Split rows into buckets by category, then aggregate',
      tag: 'CODE',
      query: {
        from: 'sales',
        groupBy: ['sales.category'],
        select: [
          { as: 'n', agg: 'count', of: '*', w: 46 },
          { as: 'total', agg: 'sum', of: 'sales.amount', w: 64 },
        ],
        orderBy: [{ col: 'total', dir: 'desc' }],
      },
      aside: {
        kind: 'buckets',
        table: 'sales',
        col: 'sales.amount',
        title: 'Split → Apply',
        token: (r) => `${r.product} ($${r.amount})`,
        value: (g) => `$${g.get('total')}`,
      },
      sql: `sales.groupby('category').agg(\n    n=('amount', 'count'),\n    total=('amount', 'sum'),\n).sort_values('total', ascending=False)`,
      hl: [1, 2, 3, 4],
      body: `<p><code>.groupby('category')</code> splits the 6 rows into 3 buckets, aggregates each, and returns a DataFrame indexed by <code>category</code>.</p>`,
    },
    {
      title: 'Keep group key as a regular column with as_index=False',
      tag: 'PATTERN',
      query: {
        from: 'sales',
        groupBy: ['sales.category'],
        asIndex: false,
        select: [
          'sales.category',
          { as: 'n', agg: 'count', of: '*', w: 46 },
          { as: 'total', agg: 'sum', of: 'sales.amount', w: 64 },
        ],
        orderBy: [{ col: 'total', dir: 'desc' }],
      },
      sql: `sales.groupby('category', as_index=False).agg(\n    n=('amount', 'count'),\n    total=('amount', 'sum'),\n)`,
      hl: [1],
      body: `<p><code>as_index=False</code> keeps <code>category</code> as a normal column with a clean <code>RangeIndex</code>, making downstream merges easier.</p>`,
    },
  ],
};

const groupbyDropna = {
  id: 'groupby-dropna',
  title: 'groupby(..., dropna=False)',
  schema: {
    leads: { tone: 'a', columns: [{ name: 'name', w: 58 }, { name: 'source', w: 72 }, { name: 'val', w: 50 }] },
  },
  db: {
    leads: {
      rows: [
        { id: 1, name: 'Ava', source: 'Web', val: 40 },
        { id: 2, name: 'Ben', source: null, val: 90 },
        { id: 3, name: 'Cleo', source: 'Web', val: 60 },
      ],
    },
  },
  tables: ['leads'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'sources.py',
    title: 'Pipeline by Source',
    subtitle: ready ? `${rows.length} groups` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx'))[0],
      tone: 'a',
      title: String(r.get('_idx')),
      meta: `$${r.get('total')}`,
    })),
    status: ready ? `${rows.length} groups` : '',
  }),
  steps: [
    {
      title: 'By default, groupby() silently drops NaN keys!',
      tag: 'WATCH OUT',
      query: {
        from: 'leads',
        groupBy: ['leads.source'],
        select: [{ as: 'total', agg: 'sum', of: 'leads.val', w: 62 }],
      },
      sql: `# Ben ($90) disappears silently!\nleads.groupby('source')['val'].sum()`,
      hl: [2],
      callouts: [{ at: 'leads:2', text: 'dropped by dropna=True!', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
      body: `<p>Just like SQL keeps NULL groups, you might expect Ben's <code>NaN</code> source to form a group—but pandas defaults to <code>dropna=True</code> and drops it!</p>`,
    },
    {
      title: 'Pass dropna=False to keep missing group keys',
      tag: 'PATTERN',
      query: {
        from: 'leads',
        groupBy: ['leads.source'],
        dropna: false,
        select: [{ as: 'total', agg: 'sum', of: 'leads.val', w: 62 }],
      },
      sql: `leads.groupby('source', dropna=False)['val'].sum()`,
      hl: [1],
      body: `<p><code>dropna=False</code> preserves the <code>NaN</code> group so all <code>$190</code> is accounted for.</p>`,
    },
  ],
};

const groupbyFilter = {
  id: 'groupby-filter',
  title: 'Filtering groups with .groupby().filter()',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'having.py',
    title: 'Categories Over $100',
    subtitle: ready ? `${rows.length} categories` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx'))[0],
      tone: 'c',
      title: String(r.get('_idx')),
      sub: `${r.get('n')} items`,
      meta: `$${r.get('total')}`,
    })),
    status: ready ? `${rows.length} passed` : '',
  }),
  steps: [
    {
      title: 'Filter AFTER grouping (SQL HAVING equivalent)',
      tag: 'CODE',
      query: {
        from: 'sales',
        groupBy: ['sales.category'],
        select: [
          { as: 'n', agg: 'count', of: '*', w: 46 },
          { as: 'total', agg: 'sum', of: 'sales.amount', w: 64 },
        ],
        having: (g) => g.get('=.total') > 100,
      },
      aside: {
        kind: 'buckets',
        table: 'sales',
        col: 'sales.amount',
        title: 'sum > $100?',
        token: (r) => `${r.product} ($${r.amount})`,
        value: (g) => `$${g.get('total')}`,
      },
      sql: `(\n    sales.groupby('category')\n    .agg(n=('amount', 'count'), total=('amount', 'sum'))\n    .query('total > 100')\n)`,
      hl: [4],
      body: `<p>Filtering after <code>.agg()</code> tests each whole group, dropping <code>Kitchen</code> ($60) and <code>Lighting</code> ($100).</p>`,
    },
  ],
};

const groupbyTransform = {
  id: 'groupby-transform',
  title: '.agg() vs .transform()',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  app: ({ rows, ready, opts }) => ({
    url: 'compare.py',
    title: opts.title || 'Category Totals',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: (r.get('sales.category') || r.get('_idx') || '?')[0],
      tone: 'c',
      title: r.get('sales.product') ? `${r.get('sales.product')} (${r.get('sales.category')})` : r.get('_idx'),
      sub: r.get('share') != null ? `${r.get('share')}% of category` : 'group summary',
      meta: `$${r.get('sales.amount') ?? r.get('cat_total')}`,
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: '.agg() collapses 6 rows down to 3',
      tag: 'CONCEPT',
      query: {
        from: 'sales',
        groupBy: ['sales.category'],
        select: [{ as: 'cat_total', agg: 'sum', of: 'sales.amount', w: 78 }],
      },
      ui: { title: 'Collapsed to 3 group rows' },
      sql: `sales.groupby('category')['amount'].agg('sum')`,
      hl: [1],
      body: `<p><code>.agg()</code> shrinks each group to one summary row—great for totals, but individual product rows vanish.</p>`,
    },
    {
      title: '.transform() broadcasts the group total back onto all 6 rows',
      tag: 'PATTERN',
      query: {
        from: 'sales',
        select: [
          'sales.category',
          'sales.product',
          'sales.amount',
          { as: 'cat_total', win: 'transform_sum', of: 'sales.amount', partitionBy: ['sales.category'], w: 72 },
          {
            as: 'share',
            post: true,
            expr: (r) => Math.round((r.get('sales.amount') / r.get('=.cat_total')) * 100),
            from: ['sales.amount', '=.cat_total'],
            w: 58,
          },
        ],
        orderBy: [{ col: 'sales.category', dir: 'asc' }],
      },
      ui: { title: 'Same 6 rows + category share' },
      sql: `sales.assign(\n    cat_total=lambda d: d.groupby('category')['amount'].transform('sum'),\n    share=lambda d: (d['amount'] / d['cat_total'] * 100).round(),\n)`,
      hl: [2, 3],
      body: `<p><code>.transform('sum')</code> computes the group sum and aligns it back onto the original 6-row Index—just like a SQL <code>OVER (PARTITION BY ...)</code> window!</p>`,
    },
  ],
};

const windowRolling = {
  id: 'window-rolling',
  title: '.rank(), .shift() & .rolling()',
  schema: { daily: { tone: 'b', columns: [{ name: 'day', w: 48 }, { name: 'rev', w: 54 }] } },
  db: {
    daily: {
      rows: [
        { id: 1, day: 'Mon', rev: 100 },
        { id: 2, day: 'Tue', rev: 140 },
        { id: 3, day: 'Wed', rev: 120 },
        { id: 4, day: 'Thu', rev: 180 },
        { id: 5, day: 'Fri', rev: 200 },
      ],
    },
  },
  tables: ['daily'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'trends.py',
    title: 'Daily Revenue Trend',
    subtitle: ready ? `${rows.length} days` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('daily.day'),
      tone: 'b',
      title: `$${r.get('daily.rev')}`,
      sub: r.get('roll3') != null ? `3-day avg: $${r.get('roll3')}` : r.get('prev') != null ? `prev: $${r.get('prev')}` : 'first day',
      meta: r.get('delta') != null ? `${r.get('delta') >= 0 ? '+' : ''}${r.get('delta')}` : '—',
    })),
    status: ready ? `${rows.length} days` : '',
  }),
  steps: [
    {
      title: '.shift(1) pulls the previous row down',
      tag: 'CODE',
      query: {
        from: 'daily',
        select: [
          'daily.day',
          'daily.rev',
          { as: 'prev', win: 'shift', of: 'daily.rev', offset: 1, w: 56 },
          {
            as: 'delta',
            post: true,
            expr: (r) => (r.get('=.prev') != null ? r.get('daily.rev') - r.get('=.prev') : null),
            from: ['daily.rev', '=.prev'],
            w: 58,
          },
        ],
      },
      show: { links: ['reach'] },
      sql: `daily.assign(\n    prev=lambda d: d['rev'].shift(1),\n    delta=lambda d: d['rev'] - d['prev'],\n)`,
      hl: [2, 3],
      body: `<p>Follow the amber arrows: <code>.shift(1)</code> pulls the previous day's value down (leaving <code>NaN</code> on Monday) for loop-free day-over-day diffs.</p>`,
    },
    {
      title: '.rolling(3).mean() averages a sliding 3-row window',
      tag: 'PATTERN',
      query: {
        from: 'daily',
        select: [
          'daily.day',
          'daily.rev',
          { as: 'roll3', win: 'rolling_mean', of: 'daily.rev', frame: [-2, 0], w: 64, fmt: 'dec2' },
        ],
      },
      sql: `daily.assign(\n    roll3=lambda d: d['rev'].rolling(3, min_periods=1).mean()\n)`,
      hl: [2],
      body: `<p><code>.rolling(3)</code> slides a 3-row window ending at each row to smooth noisy numbers.</p>`,
    },
  ],
};

const rankTopN = {
  id: 'rank-top-n',
  title: 'Top N per group with .rank()',
  schema: SALES_SCHEMA,
  db: { sales: { rows: SALES_ROWS } },
  tables: ['sales'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'top_per_cat.py',
    title: 'Top Product per Category',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: `#${r.get('rk')}`,
      tone: 'c',
      title: r.get('sales.product'),
      sub: r.get('sales.category'),
      meta: `$${r.get('sales.amount')}`,
    })),
    status: ready ? `${rows.length} items` : '',
  }),
  steps: [
    {
      title: 'Rank within each category, then keep rank 1',
      tag: 'PATTERN',
      query: {
        from: 'sales',
        select: [
          'sales.category',
          'sales.product',
          'sales.amount',
          { as: 'rk', win: 'rank', partitionBy: ['sales.category'], orderBy: [{ col: 'sales.amount', dir: 'desc' }], w: 46 },
        ],
        orderBy: [{ col: 'sales.category', dir: 'asc' }, { col: 'rk', dir: 'asc' }],
      },
      sql: `sales.assign(\n    rk=lambda d: d.groupby('category')['amount'].rank(ascending=False)\n).query('rk == 1')`,
      hl: [2, 3],
      body: `<p>Each category band ranks its own rows independently; <code>.query('rk == 1')</code> keeps the top item in each category.</p>`,
    },
  ],
};

// ---------------- CHAPTER 6: Views, Copies & Performance (5 lessons) ----------------

const viewsCopies = {
  id: 'views-copies',
  title: 'Views, Copies & Chained Indexing',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Chained indexing writes to a temporary copy',
      tag: 'WATCH OUT',
      query: { from: 'products', where: (r) => r.get('products.category') === 'Kitchen' },
      sql: `# SettingWithCopyWarning!\nproducts[products['category'] == 'Kitchen']['price'] = 10`,
      hl: [2],
      shake: ['products:4'],
      callouts: [{ at: 'products:4', text: 'original may NOT update!', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
      body: `<p>Chaining two <code>[...]</code> writes (<code>df[mask]['col'] = val</code>) may modify a temporary slice instead of <code>products</code>.</p>`,
    },
    {
      title: 'Use .loc[mask, col] = val for safe assignment',
      tag: 'PATTERN',
      apply: (db) => {
        db.products.rows.filter((r) => r.category === 'Kitchen').forEach((r) => (r.price = 10));
      },
      query: { from: 'products' },
      sql: `products.loc[products['category'] == 'Kitchen', 'price'] = 10`,
      hl: [1],
      body: `<p>One <code>.loc[mask, 'price'] = 10</code> makes the mutation unambiguous and avoids warnings.</p>`,
    },
  ],
};

const copyOnWrite = {
  id: 'copy-on-write',
  title: 'pandas 2.x/3.0 Copy-on-Write (CoW)',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Under CoW, derived DataFrames behave like independent copies',
      tag: 'CONCEPT',
      query: { from: 'products', select: ['products.name', 'products.price'] },
      sql: `pd.options.mode.copy_on_write = True  # default in pandas 3.0\nsub = products[['name', 'price']]\nsub.iloc[0, 1] = 999  # products stays $40!`,
      hl: [1, 3],
      body: `<p>With <b>Copy-on-Write</b> enabled, slicing or selecting shares memory lazily for speed—and automatically copies before any write, so mutating <code>sub</code> <i>never</i> corrupts <code>products</code>.</p>`,
    },
  ],
};

const vectorization = {
  id: 'vectorization',
  title: 'Vectorization vs .apply() & .iterrows()',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: '.iterrows() loops row by row in Python',
      tag: 'WATCH OUT',
      query: {
        from: 'products',
        select: [
          'products.name',
          'products.price',
          { as: 'sale', expr: (r) => Math.round(r.get('products.price') * 0.85 * 100) / 100, from: ['products.price'], w: 62 },
        ],
      },
      plan: {
        title: '1,000,000 rows benchmark',
        total: '4,820 ms',
        slowTotal: true,
        nodes: [
          { id: 'iter', label: 'for _, row in df.iterrows():', sub: 'Builds 1M Python Series objects', rows: '1,000,000 iters', ms: 4820, slow: true },
          { id: 'apply', label: "df['price'].apply(fn)", sub: 'Python call per row', rows: '1,000,000 calls', ms: 410, slow: true },
          { id: 'vec', label: "df['price'] * 0.85", sub: 'Contiguous NumPy C loop', rows: '1 array op', ms: 4, fixed: true },
        ],
      },
      sql: `# Slow: Python loop overhead on every row\nfor i, row in products.iterrows():\n    sale.append(row['price'] * 0.85)`,
      hl: [2, 3],
      body: `<p><code>.iterrows()</code> builds a new Python <code>Series</code> per row—roughly 1,000× slower than NumPy array arithmetic.</p>`,
    },
    {
      title: 'Vectorized arithmetic runs in compiled C loops',
      tag: 'PERF',
      sql: `products.assign(sale=lambda d: d['price'] * 0.85)`,
      hl: [1],
      body: `<p>Whole-column ops (<code>*</code>, <code>np.where</code>, <code>.str</code>, <code>.dt</code>) keep execution inside compiled NumPy loops.</p>`,
    },
  ],
};

const evalQueryPerf = {
  id: 'eval-query-perf',
  title: 'pd.eval() & avoiding temp arrays',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Fused expressions with pd.eval() / df.eval()',
      tag: 'PERF',
      query: {
        from: 'products',
        select: [
          'products.name',
          'products.price',
          'products.rating',
          { as: 'score', expr: (r) => Math.round(r.get('products.price') * r.get('products.rating')), from: ['products.price', 'products.rating'], w: 62 },
        ],
      },
      sql: `# On 10M+ rows, df.eval() avoids temporary intermediate arrays\nproducts.eval("score = price * rating")`,
      hl: [2],
      body: `<p>Complex multi-column formulas create temporary intermediate arrays in standard Python. On huge DataFrames, <code>df.eval()</code> evaluates compound arithmetic in chunked C/NumExpr passes.</p>`,
    },
  ],
};

const methodChaining = {
  id: 'method-chaining',
  title: 'Clean Pipelines with .pipe()',
  schema: CUSTOMERS_SCHEMA,
  db: { customers: { rows: CUSTOMERS_ROWS }, orders: { rows: ORDERS_ROWS } },
  fk: { from: 'orders.customer_id', to: 'customers.id' },
  tables: ['customers', 'orders'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'pipeline.py',
    title: 'City Spend Leaderboard',
    subtitle: ready ? 'End-to-end chain' : '',
    chips: [{ text: 'Immutable', on: true }],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: r.get('customers.city') || r.get('_idx'),
      value: r.get('revenue') ?? 0,
      meta: `$${r.get('revenue') ?? 0}`,
      tone: 'b',
    })),
    status: ready ? `${rows.length} cities` : '',
  }),
  steps: [
    {
      title: 'Chain merge → filter → groupby → sort in one expression',
      tag: 'PATTERN',
      query: {
        from: 'orders',
        join: { type: 'inner', table: 'customers', on: ['orders.customer_id', 'customers.id'] },
        where: (r) => r.get('orders.total') >= 40,
        groupBy: ['customers.city'],
        asIndex: false,
        select: ['customers.city', { as: 'revenue', agg: 'sum', of: 'orders.total', w: 72 }],
        orderBy: [{ col: 'revenue', dir: 'desc' }],
      },
      show: { links: ['match', 'feed'] },
      sql: `(\n    orders\n    .merge(customers, left_on='customer_id', right_on='id')\n    .query('total >= 40')\n    .groupby('city', as_index=False)\n    .agg(revenue=('total', 'sum'))\n    .sort_values('revenue', ascending=False)\n)`,
      hl: [2, 3, 4, 5, 6, 7],
      body: `<p>Every stage returns a new DataFrame without mutating <code>orders</code> or <code>customers</code>. For custom helper functions, insert <code>.pipe(my_fn)</code> anywhere in the chain.</p>`,
    },
  ],
};

export const CHAPTERS_4_6 = [
  {
    n: '04',
    title: 'Merging & Concatenating',
    lessons: [
      { lesson: mergeInner },
      { lesson: mergeLeftOuter },
      { lesson: mergeAntiSemi },
      { lesson: rowExplosion },
      { lesson: concatAxis },
      { lesson: mergeAsof },
    ],
  },
  {
    n: '05',
    title: 'GroupBy, Aggregation & Windows',
    lessons: [
      { lesson: groupbyAgg },
      { lesson: groupbyDropna },
      { lesson: groupbyFilter },
      { lesson: groupbyTransform },
      { lesson: windowRolling },
      { lesson: rankTopN },
    ],
  },
  {
    n: '06',
    title: 'Views, Copies & Performance',
    lessons: [
      { lesson: viewsCopies },
      { lesson: copyOnWrite },
      { lesson: vectorization },
      { lesson: evalQueryPerf },
      { lesson: methodChaining },
    ],
  },
];
