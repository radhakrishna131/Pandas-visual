// 6 Chapters, 20 Lessons, 80+ interactive animated steps for Well-Structured DataFrames.

const CAT_ICON = { Lighting: 'lamp', Furniture: 'chair', Kitchen: 'cup', Decor: 'package' };

const PRODUCTS_SCHEMA = {
  products: {
    tone: 'a',
    columns: [
      { name: 'id', w: 40, tags: ['int64'] },
      { name: 'name', w: 74, tags: ['str'] },
      { name: 'category', w: 80, tags: ['str'] },
      { name: 'price', w: 54, tags: ['int64'] },
      { name: 'rating', w: 56, tags: ['float64'] },
    ],
  },
};

const PRODUCTS_ROWS = [
  { id: 1, name: 'Lamp', category: 'Lighting', price: 40, rating: 4.5 },
  { id: 2, name: 'Desk', category: 'Furniture', price: 120, rating: 4.7 },
  { id: 3, name: 'Chair', category: 'Furniture', price: 75, rating: 4.1 },
  { id: 4, name: 'Mug', category: 'Kitchen', price: 12, rating: 4.8 },
  { id: 5, name: 'Rug', category: 'Decor', price: 60, rating: 4.3 },
  { id: 6, name: 'Kettle', category: 'Kitchen', price: 45, rating: 4.6 },
];

const CUSTOMERS_SCHEMA = {
  customers: {
    tone: 'a',
    columns: [
      { name: 'id', w: 40 },
      { name: 'name', w: 58 },
      { name: 'city', w: 58 },
    ],
  },
  orders: {
    tone: 'b',
    columns: [
      { name: 'id', w: 46 },
      { name: 'customer_id', w: 88 },
      { name: 'total', w: 54 },
    ],
  },
};

const CUSTOMERS_ROWS = [
  { id: 1, name: 'Ava', city: 'Paris' },
  { id: 2, name: 'Ben', city: 'Oslo' },
  { id: 3, name: 'Cleo', city: 'Paris' },
  { id: 4, name: 'Dan', city: 'Lima' },
];

const ORDERS_ROWS = [
  { id: 101, customer_id: 1, total: 40 },
  { id: 102, customer_id: 2, total: 120 },
  { id: 103, customer_id: 1, total: 75 },
  { id: 104, customer_id: 9, total: 25 },
  { id: 105, customer_id: 3, total: 60 },
];

const appProducts = ({ rows, ready, opts }) => ({
  url: 'shop.py / dashboard',
  title: opts.title || 'Products',
  subtitle: ready ? `${rows.length} products` : opts.subtitle || 'Nothing loaded yet',
  chips: [{ text: opts.chip || 'All', on: true }],
  ready,
  items: rows.map((r) => ({
    key: r.key,
    icon: CAT_ICON[r.get('products.category')] || 'package',
    tone: 'a',
    title: r.get('products.name'),
    sub: r.get('products.category'),
    meta: `$${r.get('products.price')}`,
    metaSub: `★ ${r.get('products.rating')}`,
  })),
  status: ready ? `${rows.length} cards` : opts.status || 'waiting for code',
});

// ---------------- CHAPTER 1: DataFrames, Series & Indexes ----------------

const appDf = {
  id: 'app-df',
  title: 'How apps & scripts read DataFrames',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'A script with nothing loaded yet',
      tag: 'CONCEPT',
      query: null,
      sql: `# dashboard.py is open,
# but it hasn't evaluated products yet`,
      hl: [],
      ui: { status: 'waiting for DataFrame' },
      body: `<p>Your dashboard or notebook cell wants to display the shop catalog. Right now the UI frame is empty.</p>
             <p>The rows sit inside a DataFrame named <code>products</code> in memory. Notice the left-most gutter (<code>0..5</code>): every pandas DataFrame carries an <b>Index</b> alongside its columns.</p>`,
    },
    {
      title: 'Evaluate the DataFrame expression',
      tag: 'CODE',
      query: { from: 'products' },
      sql: `products  # returns all rows & columns`,
      hl: [1],
      show: { result: false, ui: false, links: ['wire'] },
      packet: { at: 'db', text: 'products' },
      ui: { status: 'evaluating…' },
      body: `<p>Running <code>products</code> (or <code>products.copy()</code>) asks pandas to return the table. Unlike SQL, pandas executes eagerly in Python as soon as the line runs.</p>`,
    },
    {
      title: 'Rows materialize into the result',
      tag: 'RESULT',
      show: { result: true, ui: true },
      packet: { at: 'app', text: '6 rows × 5 cols' },
      body: `<p>The result DataFrame carries the same Index (<code>0..5</code>) and all 5 columns. The dashboard renders one card per row.</p>
             <p>Hover any card, result row, or input row to trace its provenance across all three zones.</p>`,
    },
    {
      title: 'The source DataFrame changes underneath',
      tag: 'MUTATION',
      apply: (db) => {
        db.products.rows.find((r) => r.id === 1).price = 35;
        db.products.rows.push({ id: 7, name: 'Vase', category: 'Decor', price: 30, rating: 4.4 });
      },
      run: false,
      sql: `# meanwhile, another cell mutates products:
products.loc[0, 'price'] = 35
products.loc[6] = [7, 'Vase', 'Decor', 30, 4.4]`,
      hl: [2, 3],
      body: `<p>Another cell discounts the Lamp to <code>$35</code> and appends a Vase. The <code>products</code> DataFrame updates immediately in memory.</p>
             <p>Previously captured outputs don't auto-refresh in Python unless you re-run the pipeline cell.</p>`,
      callouts: [
        { at: 'ui:products:1', text: 'still shows $40', side: 'l', dx: -75, dy: 0, tone: 'warn' },
        { at: 'products:7', text: 'not in last output', side: 'r', dx: 75, dy: 0, tone: 'warn' },
      ],
    },
    {
      title: 'Re-run to pick up the new state',
      tag: 'CODE',
      packet: { at: 'db', text: 're-evaluate' },
      sql: `# re-run the display cell:
products`,
      hl: [2],
      body: `<p>Re-running evaluates <code>products</code> against the current DataFrame: Lamp updates to <code>$35</code> and row <code>6</code> (Vase) appears on the page.</p>`,
    },
  ],
};

const dfAnatomy = {
  id: 'df-anatomy',
  title: 'DataFrames, Series & the Index',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  copy: true,
  uiLayout: 'grid',
  app: appProducts,
  steps: [
    {
      title: 'A DataFrame is a dict of Series sharing an Index',
      tag: 'CONCEPT',
      query: null,
      sql: `products = pd.DataFrame({...})
# shape: (6, 5), RangeIndex(0, 6)`,
      hl: [1, 2],
      body: `<p>Think of a pandas <code>DataFrame</code> as a dictionary of 1-D columns (each a <code>Series</code>) glued together by a shared <b>Index</b> (<code>0, 1, 2, 3, 4, 5</code>).</p>`,
    },
    {
      title: 'Each column has one NumPy-backed dtype',
      tag: 'CONCEPT',
      lanes: '*',
      sql: `products.dtypes
# id          int64
# name          str
# price       int64
# rating    float64`,
      hl: [2, 3, 4, 5],
      body: `<p>Every column enforces a single <code>dtype</code>. Because values are stored contiguously per column, columnar math (like <code>products['price'] * 0.9</code>) runs in fast compiled C loops.</p>`,
    },
    {
      title: 'Selecting one column vs a 1-column DataFrame',
      tag: 'CODE',
      lanes: null,
      query: { from: 'products', select: ['products.name', 'products.price'] },
      sql: `products['name']          # Series (1-D)
products[['name', 'price']]  # DataFrame (2-D)`,
      hl: [2],
      focus: { cols: ['products.name', 'products.price'] },
      body: `<p>Single brackets <code>df['col']</code> return a 1-D <code>Series</code>; double brackets <code>df[['name', 'price']]</code> return a 2-D <code>DataFrame</code> while preserving the original Index.</p>`,
    },
    {
      title: 'A custom Index labels every row',
      tag: 'PATTERN',
      query: { from: 'products', select: ['products.name', 'products.price'], indexLabel: 'id' },
      apply: (db) => {
        db.products.rows.forEach((r) => {
          r._idx = `p${r.id}`;
        });
      },
      sql: `products.set_index('id')[['name', 'price']]`,
      hl: [1],
      focus: { cols: [] },
      callouts: [{ at: 'result', text: 'Index travels with rows', side: 't', dx: 0, dy: -32, tone: 'ok' }],
      body: `<p>Unlike SQL tables—which have no intrinsic row address unless you pick a key—every DataFrame row always has an Index label, and pandas preserves it across selections.</p>`,
    },
  ],
};

const selectAssign = {
  id: 'select-assign',
  title: 'Selecting columns & .assign()',
  schema: {
    cart: {
      tone: 'a',
      columns: [
        { name: 'id', w: 38 },
        { name: 'product', w: 68 },
        { name: 'qty', w: 42 },
        { name: 'price', w: 54 },
      ],
    },
  },
  db: {
    cart: {
      rows: [
        { id: 1, product: 'Lamp', qty: 2, price: 40 },
        { id: 2, product: 'Desk', qty: 1, price: 120 },
        { id: 3, product: 'Mug', qty: 4, price: 12 },
      ],
    },
  },
  tables: ['cart'],
  cells: true,
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'checkout.py',
    title: 'Cart Summary',
    subtitle: ready ? `${rows.length} line items` : '',
    chips: [{ text: 'Vectorized', on: true }],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      icon: 'cart',
      tone: 'a',
      title: r.get('cart.product'),
      sub: `${r.get('cart.qty') ?? ''} × $${r.get('cart.price') ?? ''}`,
      meta: `$${r.get('total') ?? r.get('cart.price')}`,
    })),
    status: ready ? `Total $${rows.reduce((s, r) => s + (r.get('total') ?? 0), 0)}` : '',
  }),
  steps: [
    {
      title: 'Pick just the columns you need',
      tag: 'CODE',
      query: { from: 'cart', select: ['cart.product', 'cart.price'] },
      sql: `cart[['product', 'price']]`,
      hl: [1],
      body: `<p>Pass a list of column names to project a narrower DataFrame. Notice the cells slide straight across without altering <code>cart</code>.</p>`,
    },
    {
      title: 'Compute a new column with .assign()',
      tag: 'PATTERN',
      query: {
        from: 'cart',
        select: [
          'cart.product',
          'cart.qty',
          'cart.price',
          { as: 'total', expr: (r) => r.get('cart.qty') * r.get('cart.price'), from: ['cart.qty', 'cart.price'], w: 64 },
        ],
      },
      sql: `cart.assign(
    total=lambda d: d['qty'] * d['price']
)`,
      hl: [1, 2, 3],
      body: `<p><code>.assign()</code> returns a <b>new</b> DataFrame with the computed column added—leaving the original <code>cart</code> untouched. Using a <code>lambda d:</code> lets you chain multiple expressions cleanly.</p>`,
      callouts: [{ at: 'table:cart', text: 'original untouched', side: 'tr', dx: 20, dy: -32, tone: 'ok' }],
    },
    {
      title: 'Reference earlier .assign() columns in the same call',
      tag: 'CODE',
      query: {
        from: 'cart',
        select: [
          'cart.product',
          { as: 'total', expr: (r) => r.get('cart.qty') * r.get('cart.price'), from: ['cart.qty', 'cart.price'], w: 64 },
          { as: 'after_tax', expr: (r) => Math.round(r.get('=.total') * 1.1 * 100) / 100, from: ['=.total'], w: 78, fmt: 'dec2' },
        ],
      },
      sql: `cart.assign(
    total=lambda d: d['qty'] * d['price'],
    after_tax=lambda d: d['total'] * 1.10,
)[['product', 'total', 'after_tax']]`,
      hl: [3],
      body: `<p>Because <code>after_tax</code> uses <code>lambda d:</code>, it reads the <code>total</code> column created on the previous line inside the very same <code>.assign()</code>.</p>`,
    },
  ],
};

const locIloc = {
  id: 'loc-iloc',
  title: '.loc vs .iloc',
  schema: {
    items: {
      tone: 'b',
      columns: [
        { name: 'sku', w: 56 },
        { name: 'name', w: 68 },
        { name: 'price', w: 54 },
      ],
    },
  },
  db: {
    items: {
      indexCol: 'sku',
      rows: [
        { id: 1, _idx: 'A10', sku: 'A10', name: 'Lamp', price: 40 },
        { id: 2, _idx: 'B20', sku: 'B20', name: 'Desk', price: 120 },
        { id: 3, _idx: 'C30', sku: 'C30', name: 'Chair', price: 75 },
        { id: 4, _idx: 'D40', sku: 'D40', name: 'Mug', price: 12 },
      ],
    },
  },
  tables: ['items'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'slice.py',
    title: 'Selected Rows',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: String(r.get('_idx')),
      tone: 'b',
      title: r.get('items.name'),
      sub: `Index: ${r.get('_idx')}`,
      meta: `$${r.get('items.price')}`,
    })),
    status: ready ? `${rows.length} selected` : '',
  }),
  steps: [
    {
      title: '.loc selects by Index label (inclusive!)',
      tag: 'CODE',
      query: { from: 'items', where: (r) => ['A10', 'B20', 'C30'].includes(r.get('_idx')), select: ['items.name', 'items.price'] },
      sql: `# .loc[start_label:end_label, cols]
items.loc['A10':'C30', ['name', 'price']]`,
      hl: [2],
      body: `<p><code>.loc</code> looks up <b>Index labels</b>. Crucially, label slices in pandas are <b>inclusive on both ends</b>: <code>'A10':'C30'</code> includes <code>C30</code> (3 rows).</p>`,
      callouts: [{ at: 'res:items:3', text: 'C30 is included', side: 'r', dx: 68, dy: 0, tone: 'ok' }],
    },
    {
      title: '.iloc selects by integer position (exclusive stop)',
      tag: 'WATCH OUT',
      query: { from: 'items', where: (r) => r.items.id <= 2, select: ['items.name', 'items.price'] },
      sql: `# .iloc[start_pos:stop_pos, col_pos]
items.iloc[0:2, [1, 2]]  # stops BEFORE 2`,
      hl: [2],
      body: `<p><code>.iloc</code> uses zero-based integer positions just like Python lists. So <code>0:2</code> returns positions <code>0</code> and <code>1</code>—stopping <b>before</b> position <code>2</code> (2 rows, not 3).</p>`,
    },
    {
      title: 'Combining boolean mask + column list with .loc',
      tag: 'PATTERN',
      query: { from: 'items', where: (r) => r.get('items.price') >= 50, select: ['items.name', 'items.price'] },
      sql: `items.loc[items['price'] >= 50, ['name', 'price']]`,
      hl: [1],
      body: `<p>Passing a boolean mask as the row selector and column names as the second argument is the safest, clearest way to filter and project in one step.</p>`,
    },
  ],
};

// ---------------- CHAPTER 2: Filtering, Missing Data & Types ----------------

const booleanMasks = {
  id: 'boolean-masks',
  title: 'Boolean masks & .query()',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'A comparison produces a boolean Series',
      tag: 'CONCEPT',
      query: { from: 'products', where: (r) => r.get('products.price') < 60 },
      sql: `mask = products['price'] < 60
products[mask]`,
      hl: [1, 2],
      body: `<p><code>products['price'] &lt; 60</code> compares every row at once and returns a <code>True/False</code> Series aligned by Index. Passing it inside <code>products[...]</code> keeps only the <code>True</code> rows.</p>`,
    },
    {
      title: 'Combine masks with & and parentheses',
      tag: 'WATCH OUT',
      query: {
        from: 'products',
        where: (r) => r.get('products.category') === 'Kitchen' && r.get('products.price') < 40,
      },
      sql: `# Must use & (not 'and') + parentheses!
products[(products['category'] == 'Kitchen') & (products['price'] < 40)]`,
      hl: [2],
      body: `<p>Python's <code>and</code> / <code>or</code> keywords fail on a Series because a Series has many booleans, not one. Always use bitwise <code>&amp;</code>, <code>|</code>, <code>~</code> and wrap each condition in parentheses.</p>`,
    },
    {
      title: 'Cleaner chains with .isin() and .query()',
      tag: 'PATTERN',
      query: {
        from: 'products',
        where: (r) => ['Kitchen', 'Decor'].includes(r.get('products.category')) && r.get('products.price') >= 30,
      },
      sql: `products.query("category in ['Kitchen', 'Decor'] and price >= 30")`,
      hl: [1],
      body: `<p><code>.query()</code> accepts readable string expressions with standard <code>and</code> / <code>or</code> / <code>in</code>—and plugs smoothly into multi-step method chains.</p>`,
    },
  ],
};

const nanNull = {
  id: 'nan-null',
  title: 'NaN, None & Nullable Int64',
  schema: {
    users: {
      tone: 'a',
      columns: [
        { name: 'name', w: 62 },
        { name: 'age', w: 68, tags: ['float64'] },
        { name: 'city', w: 68 },
      ],
    },
  },
  db: {
    users: {
      rows: [
        { id: 1, name: 'Ava', age: 29, city: 'Paris' },
        { id: 2, name: 'Ben', age: null, city: 'Oslo' },
        { id: 3, name: 'Cleo', age: 34, city: null },
        { id: 4, name: 'Dan', age: 25, city: 'Lima' },
      ],
    },
  },
  tables: ['users'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'missing.py',
    title: 'Users',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('users.name')?.[0] || '?',
      tone: 'a',
      title: r.get('users.name'),
      sub: r.get('users.city') ?? 'city unknown',
      meta: r.get('users.age') != null ? `${r.get('users.age')} yrs` : 'NaN',
    })),
    status: ready ? `${rows.length} users` : '',
  }),
  steps: [
    {
      title: 'NaN turns an int column into float64',
      tag: 'WATCH OUT',
      query: { from: 'users' },
      sql: `# Ben's age is missing -> whole column becomes float64!
users['age'].dtype  # float64 (29.0, NaN, 34.0, 25.0)`,
      hl: [1, 2],
      focus: { rows: ['users:2'], cols: ['users.age'] },
      body: `<p>Classic NumPy <code>int64</code> cannot store a missing value, so a single <code>None</code>/<code>NaN</code> promotes the entire integer column to <code>float64</code>.</p>`,
      callouts: [{ at: 'users:2', text: 'forces float64', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
    },
    {
      title: 'Why == None fails and .isna() works',
      tag: 'CODE',
      query: { from: 'users', where: (r) => r.get('users.age') == null },
      sql: `# users[users['age'] == np.nan]  -> 0 rows (NaN != NaN!)
users[users['age'].isna()]`,
      hl: [2],
      focus: { rows: [], cols: [] },
      body: `<p>In IEEE floating point, <code>NaN == NaN</code> is <code>False</code>. Always use <code>.isna()</code> or <code>.notna()</code> to detect missing values.</p>`,
    },
    {
      title: 'Fill or use nullable Int64',
      tag: 'PATTERN',
      schema: {
        users: {
          tone: 'a',
          columns: [
            { name: 'name', w: 62 },
            { name: 'age', w: 68, tags: ['Int64'] },
            { name: 'city', w: 68 },
          ],
        },
      },
      query: {
        from: 'users',
        select: [
          'users.name',
          'users.age',
          { as: 'city', expr: (r) => r.get('users.city') ?? 'Unknown', from: ['users.city'], w: 74 },
        ],
      },
      sql: `users.assign(
    age=users['age'].astype('Int64'),  # nullable int!
    city=users['city'].fillna('Unknown'),
)`,
      hl: [2, 3],
      body: `<p>pandas' nullable <code>'Int64'</code> (capital I) supports missing <code>&lt;NA&gt;</code> values without turning integers into floats, while <code>.fillna()</code> replaces missing strings cleanly.</p>`,
    },
  ],
};

const dtypesDates = {
  id: 'dtypes-dates',
  title: 'dtypes, Money & pd.to_datetime',
  schema: {
    orders: {
      tone: 'b',
      columns: [
        { name: 'id', w: 42 },
        { name: 'placed', w: 84, tags: ['str'] },
        { name: 'total', w: 54, tags: ['float64'] },
      ],
    },
  },
  db: {
    orders: {
      rows: [
        { id: 101, placed: '1/5', total: 40 },
        { id: 102, placed: '9/1', total: 75 },
        { id: 103, placed: '10/2', total: 60 },
        { id: 104, placed: '11/20', total: 90 },
      ],
    },
  },
  tables: ['orders'],
  copy: true,
  app: ({ rows, ready, opts }) => ({
    url: 'orders.py',
    title: 'Latest Orders',
    subtitle: ready ? opts.subtitle || 'Sorted newest first' : '',
    chips: [],
    ready,
    items: rows.map((r, i) => ({
      key: r.key,
      avatar: String(i + 1),
      tone: 'b',
      title: `Order ${r.get('orders.id')}`,
      sub: `placed ${r.get('orders.placed')}`,
      meta: `$${r.get('orders.total')}`,
      warn: !!opts.wrongFirst && i === 0,
    })),
    status: ready ? `${rows.length} orders` : '',
  }),
  steps: [
    {
      title: 'String dates sort alphabetically, not by calendar',
      tag: 'WATCH OUT',
      query: { from: 'orders', orderBy: [{ col: 'orders.placed', dir: 'desc' }] },
      sql: `# placed has dtype 'str' ('month/day')
orders.sort_values('placed', ascending=False)`,
      hl: [2],
      ui: { wrongFirst: true, subtitle: 'Newest first?' },
      callouts: [{ at: 'res:orders:102', text: "'9' > '1' so Sep beats Nov!", side: 'r', dx: 76, dy: 0, tone: 'warn' }],
      body: `<p>When dates stay as strings (<code>'9/1'</code>, <code>'11/20'</code>), <code>.sort_values()</code> compares character by character: <code>'9' &gt; '1'</code> puts September above November.</p>`,
    },
    {
      title: 'Parse with pd.to_datetime()',
      tag: 'PATTERN',
      schema: {
        orders: {
          tone: 'b',
          columns: [
            { name: 'id', w: 42 },
            { name: 'placed', w: 96, tags: ['datetime64'] },
            { name: 'total', w: 54, tags: ['float64'] },
          ],
        },
      },
      apply: (db) => {
        const map = { '1/5': '2026-01-05', '9/1': '2026-09-01', '10/2': '2026-10-02', '11/20': '2026-11-20' };
        db.orders.rows.forEach((r) => {
          r.placed = map[r.placed] || r.placed;
        });
      },
      query: { from: 'orders', orderBy: [{ col: 'orders.placed', dir: 'desc' }], resetIndex: true },
      sql: `orders = orders.assign(
    placed=pd.to_datetime(orders['placed'] + '/2026')
)
orders.sort_values('placed', ascending=False)`,
      hl: [2, 4],
      ui: { wrongFirst: false, subtitle: 'Real chronological order' },
      body: `<p>Converting to <code>datetime64[ns]</code> fixes sorting, range slicing, and unlocks the <code>.dt</code> accessor (<code>.dt.month</code>, <code>.dt.day_name()</code>).</p>`,
    },
  ],
};

// ---------------- CHAPTER 3: Index Alignment & Reshaping ----------------

const indexAlignment = {
  id: 'index-alignment',
  title: 'Index alignment magic (and traps)',
  schema: {
    jan: {
      tone: 'a',
      columns: [
        { name: 'item', w: 58 },
        { name: 'units', w: 52 },
      ],
    },
    feb: {
      tone: 'b',
      columns: [
        { name: 'item', w: 58 },
        { name: 'units', w: 52 },
      ],
    },
  },
  db: {
    jan: {
      indexCol: 'item',
      rows: [
        { id: 1, _idx: 'Lamp', item: 'Lamp', units: 10 },
        { id: 2, _idx: 'Desk', item: 'Desk', units: 4 },
        { id: 3, _idx: 'Mug', item: 'Mug', units: 15 },
      ],
    },
    feb: {
      indexCol: 'item',
      rows: [
        { id: 1, _idx: 'Desk', item: 'Desk', units: 6 },
        { id: 2, _idx: 'Lamp', item: 'Lamp', units: 12 },
        { id: 3, _idx: 'Rug', item: 'Rug', units: 5 },
      ],
    },
  },
  tables: ['jan', 'feb'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'align.py',
    title: 'Jan + Feb Units',
    subtitle: ready ? 'Combined by Index label' : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: r.get('_idx'),
      value: r.get('total_units') ?? 0,
      meta: r.get('total_units') == null ? 'NaN!' : `${r.get('total_units')}`,
      tone: r.get('total_units') == null ? 'c' : 'b',
      warn: r.get('total_units') == null,
    })),
    status: ready ? `${rows.length} items aligned` : '',
  }),
  steps: [
    {
      title: 'Arithmetic aligns by Index label, not row position',
      tag: 'CONCEPT',
      query: {
        from: 'jan',
        join: { type: 'outer', table: 'feb', on: ['jan.item', 'feb.item'] },
        select: [
          { as: '_idx_lbl', expr: (r) => r.get('jan.item') || r.get('feb.item'), from: [], w: 62, label: 'item' },
          'jan.units',
          'feb.units',
          {
            as: 'total_units',
            expr: (r) => (r.get('jan.units') != null && r.get('feb.units') != null ? r.get('jan.units') + r.get('feb.units') : null),
            from: ['jan.units', 'feb.units'],
            w: 76,
          },
        ],
        showIndex: false,
      },
      sql: `# Note: Lamp & Desk are in different row positions!
jan['units'] + feb['units']`,
      hl: [2],
      show: { links: ['match'] },
      body: `<p>Even though <code>Desk</code> is row 1 in <code>jan</code> and row 0 in <code>feb</code>, pandas pairs them by <b>Index label</b>—never silently misaligning by position.</p>
             <p>The catch: <code>Mug</code> and <code>Rug</code> only appear in one table, and <code>15 + NaN = NaN</code>!</p>`,
      callouts: [{ at: 'res:jan:3+feb:∅', text: '15 + NaN = NaN', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
    },
    {
      title: 'Pass fill_value=0 to .add() to avoid NaN',
      tag: 'PATTERN',
      query: {
        from: 'jan',
        join: { type: 'outer', table: 'feb', on: ['jan.item', 'feb.item'] },
        select: [
          { as: '_idx_lbl', expr: (r) => r.get('jan.item') || r.get('feb.item'), from: [], w: 62, label: 'item' },
          'jan.units',
          'feb.units',
          {
            as: 'total_units',
            expr: (r) => (r.get('jan.units') ?? 0) + (r.get('feb.units') ?? 0),
            from: ['jan.units', 'feb.units'],
            w: 76,
          },
        ],
        showIndex: false,
      },
      sql: `jan['units'].add(feb['units'], fill_value=0)`,
      hl: [1],
      body: `<p><code>.add(..., fill_value=0)</code> treats an Index label missing from one side as <code>0</code> instead of propagating <code>NaN</code>.</p>`,
    },
  ],
};

const meltPivot = {
  id: 'melt-pivot',
  title: 'Wide vs Long: .melt() & .pivot()',
  schema: {
    wide: {
      tone: 'a',
      columns: [
        { name: 'product', w: 68 },
        { name: 'jan', w: 50 },
        { name: 'feb', w: 50 },
        { name: 'mar', w: 50 },
      ],
    },
  },
  db: {
    wide: {
      rows: [
        { id: 1, product: 'Lamp', jan: 40, feb: 55, mar: 60 },
        { id: 2, product: 'Desk', jan: 120, feb: 90, mar: 130 },
      ],
    },
  },
  tables: ['wide'],
  cells: true,
  copy: true,
  uiLayout: 'table',
  app: ({ rows, ready }) => ({
    url: 'tidy.py',
    title: 'Long Tidy Data',
    subtitle: ready ? `${rows.length} observations` : '',
    chips: [],
    ready,
    colsW: [90, 80, 70],
    items: rows.map((r) => ({
      key: r.key,
      cols: [r.get('wide.product'), r.get('month') ?? '—', `$${r.get('sales') ?? r.get('wide.jan')}`],
    })),
    status: ready ? `${rows.length} rows` : '',
  }),
  steps: [
    {
      title: 'Wide data hides values inside column headers',
      tag: 'CONCEPT',
      query: { from: 'wide' },
      sql: `# Columns 'jan', 'feb', 'mar' are actually values of 'month'
wide`,
      hl: [2],
      body: `<p>Spreadsheets often store one column per month. That's easy to read by eye, but hard to <code>.groupby('month')</code> or plot.</p>`,
    },
    {
      title: 'Unpivot wide → long with .melt()',
      tag: 'PATTERN',
      query: {
        from: 'wide',
        melt: { idVars: ['product'], valueVars: ['jan', 'feb', 'mar'], varName: 'month', valueName: 'sales' },
      },
      sql: `wide.melt(
    id_vars=['product'],
    value_vars=['jan', 'feb', 'mar'],
    var_name='month',
    value_name='sales',
)`,
      hl: [1, 2, 3, 4, 5],
      body: `<p>Watch the cells fly from the <code>jan</code>, <code>feb</code>, and <code>mar</code> columns into stacked rows: 2 products × 3 months = 6 tidy rows, ready for <code>groupby</code> or plotting.</p>`,
    },
  ],
};

const sortHead = {
  id: 'sort-head',
  title: '.sort_values(), .nlargest() & .head()',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  copy: true,
  uiLayout: 'bars',
  app: ({ rows, ready }) => ({
    url: 'top.py',
    title: 'Top Products by Price',
    subtitle: ready ? `Top ${rows.length}` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      title: r.get('products.name'),
      value: r.get('products.price'),
      meta: `$${r.get('products.price')}`,
      tone: 'a',
    })),
    status: ready ? `${rows.length} shown` : '',
  }),
  steps: [
    {
      title: 'Sort descending and take top 3',
      tag: 'CODE',
      query: {
        from: 'products',
        select: ['products.name', 'products.category', 'products.price'],
        orderBy: [{ col: 'products.price', dir: 'desc' }],
        limit: 3,
      },
      show: { cut: true },
      sql: `products[['name', 'category', 'price']] \\
    .sort_values('price', ascending=False) \\
    .head(3)`,
      hl: [2, 3],
      body: `<p><code>.sort_values('price', ascending=False)</code> reorders the rows while keeping their original Index labels (<code>1, 2, 4</code>). Then <code>.head(3)</code> slices the first three.</p>`,
    },
    {
      title: 'Or use .nlargest() in one pass',
      tag: 'PERF',
      query: {
        from: 'products',
        select: ['products.name', 'products.category', 'products.price'],
        orderBy: [{ col: 'products.price', dir: 'desc' }],
        limit: 3,
      },
      show: { cut: false },
      sql: `products.nlargest(3, 'price')[['name', 'category', 'price']]`,
      hl: [1],
      body: `<p><code>.nlargest(3, 'price')</code> avoids sorting the entire DataFrame when you only want the top <i>k</i> rows—much faster on millions of rows.</p>`,
    },
  ],
};

// ---------------- CHAPTER 4: Merging & Concatenating ----------------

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
      sql: `# customers: id, name, city
# orders:    id, customer_id, total`,
      hl: [1, 2],
      show: { links: ['fk'] },
      body: `<p><code>orders</code> holds <code>customer_id</code>, while names live in <code>customers</code>. Notice order <code>104</code> has <code>customer_id = 9</code> (nobody), and customer <code>4</code> (Dan) has no orders.</p>`,
    },
    {
      title: 'Inner merge keeps only matched pairs (and resets Index)',
      tag: 'CODE',
      query: {
        from: 'orders',
        join: { type: 'inner', table: 'customers', on: ['orders.customer_id', 'customers.id'] },
        select: ['orders.id', 'customers.name', 'customers.city', 'orders.total'],
      },
      sql: `pd.merge(
    orders, customers,
    left_on='customer_id', right_on='id',
    how='inner',
)`,
      hl: [1, 2, 3, 4],
      show: { links: ['match', 'feed'] },
      callouts: [
        { at: 'orders:104', text: 'id 9 unmatched → dropped', side: 'r', dx: 64, dy: 0, tone: 'warn' },
        { at: 'customers:4', text: 'Dan has 0 orders → dropped', side: 'l', dx: -64, dy: 0, tone: 'warn' },
      ],
      body: `<p><code>how='inner'</code> (the default) emits a row only when a key exists on both sides. Notice also that <code>pd.merge()</code> creates a brand-new <code>RangeIndex(0, 4)</code>.</p>`,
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
      sql: `customers.merge(
    orders, left_on='id', right_on='customer_id', how='left'
)`,
      hl: [2],
      show: { links: ['match', 'feed'] },
      callouts: [{ at: 'res:customers:4+orders:∅', text: 'Dan kept with NaN', side: 'r', dx: 64, dy: 0, tone: 'ok' }],
      body: `<p>With <code>how='left'</code>, Dan stays in the result even though he placed zero orders—missing order columns become <code>NaN</code>.</p>`,
    },
    {
      title: "how='outer' keeps unmatched rows from BOTH sides",
      tag: 'PATTERN',
      query: {
        from: 'customers',
        join: { type: 'outer', table: 'orders', on: ['customers.id', 'orders.customer_id'] },
        select: ['customers.name', 'orders.id', 'orders.total'],
      },
      sql: `customers.merge(
    orders, left_on='id', right_on='customer_id',
    how='outer', indicator=True
)`,
      hl: [3],
      body: `<p><code>how='outer'</code> preserves both Dan (missing order) and order <code>104</code> (missing customer). Adding <code>indicator=True</code> attaches a <code>_merge</code> column (<code>both</code>, <code>left_only</code>, <code>right_only</code>) to audit mismatches.</p>`,
    },
  ],
};

const rowExplosion = {
  id: 'row-explosion',
  title: 'Duplicate keys & validate=',
  schema: {
    orders: {
      tone: 'b',
      columns: [
        { name: 'id', w: 42 },
        { name: 'cust', w: 54 },
        { name: 'total', w: 52 },
      ],
    },
    tags: {
      tone: 'c',
      columns: [
        { name: 'cust', w: 54 },
        { name: 'tag', w: 68 },
      ],
    },
  },
  db: {
    orders: {
      rows: [
        { id: 101, cust: 'Ava', total: 40 },
        { id: 102, cust: 'Ben', total: 120 },
      ],
    },
    tags: {
      rows: [
        { id: 1, cust: 'Ava', tag: 'VIP' },
        { id: 2, cust: 'Ava', tag: 'EU' },
        { id: 3, cust: 'Ben', tag: 'EU' },
      ],
    },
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
      sql: `merged = orders.merge(tags, on='cust')
merged['total'].sum()  # 200 instead of 160!`,
      hl: [1, 2],
      show: { links: ['match'] },
      callouts: [{ at: 'orders:101', text: 'duplicated into 2 rows!', side: 'l', dx: -64, dy: 0, tone: 'warn' }],
      body: `<p>Ava has two rows in <code>tags</code> (<code>VIP</code> and <code>EU</code>). Merging multiplies order <code>101</code> into two rows, inflating <code>total.sum()</code> from <code>$160</code> to <code>$200</code>!</p>`,
    },
    {
      title: 'Guard against silent multiplication with validate=',
      tag: 'PATTERN',
      query: { from: 'orders', error: 'MergeError: Merge keys are not unique in right dataset; not a many-to-one merge' },
      sql: `orders.merge(tags, on='cust', validate='many_to_one')`,
      hl: [1],
      body: `<p>Passing <code>validate='many_to_one'</code> tells pandas to fail loudly with a <code>MergeError</code> if the right table ever has duplicate keys—catching silent revenue bugs early.</p>`,
    },
  ],
};

const concatAxis = {
  id: 'concat-axis',
  title: 'pd.concat() Stack & Align',
  schema: {
    q1: {
      tone: 'a',
      columns: [
        { name: 'item', w: 60 },
        { name: 'rev', w: 54 },
      ],
    },
    q2: {
      tone: 'b',
      columns: [
        { name: 'item', w: 60 },
        { name: 'rev', w: 54 },
      ],
    },
  },
  db: {
    q1: {
      rows: [
        { id: 1, _idx: 0, item: 'Lamp', rev: 200 },
        { id: 2, _idx: 1, item: 'Desk', rev: 480 },
      ],
    },
    q2: {
      rows: [
        { id: 1, _idx: 0, item: 'Lamp', rev: 240 },
        { id: 2, _idx: 1, item: 'Chair', rev: 300 },
      ],
    },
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
      body: `<p>By default, <code>pd.concat([q1, q2])</code> stacks vertically (<code>axis=0</code>) and preserves each table's original Index, giving duplicate <code>0, 1, 0, 1</code>.</p>`,
    },
    {
      title: 'Use ignore_index=True for a clean RangeIndex',
      tag: 'PATTERN',
      query: { concat: { frames: ['q1', 'q2'], axis: 0, ignoreIndex: true } },
      sql: `pd.concat([q1, q2], ignore_index=True)`,
      hl: [1],
      body: `<p><code>ignore_index=True</code> assigns a fresh <code>0..3</code> RangeIndex.</p>`,
    },
    {
      title: 'axis=1 aligns side-by-side by Index',
      tag: 'CODE',
      query: { concat: { frames: ['q1', 'q2'], axis: 1 } },
      sql: `pd.concat([q1, q2], axis=1)`,
      hl: [1],
      body: `<p><code>axis=1</code> places DataFrames side by side, matching rows by their Index label.</p>`,
    },
  ],
};

// ---------------- CHAPTER 5: GroupBy, Aggregation & Windows ----------------

const SALES_SCHEMA = {
  sales: {
    tone: 'a',
    columns: [
      { name: 'id', w: 38 },
      { name: 'category', w: 80 },
      { name: 'product', w: 64 },
      { name: 'amount', w: 58 },
    ],
  },
};

const SALES_ROWS = [
  { id: 1, category: 'Furniture', product: 'Desk', amount: 120 },
  { id: 2, category: 'Lighting', product: 'Lamp', amount: 40 },
  { id: 3, category: 'Furniture', product: 'Chair', amount: 80 },
  { id: 4, category: 'Kitchen', product: 'Mug', amount: 12 },
  { id: 5, category: 'Lighting', product: 'Sconce', amount: 60 },
  { id: 6, category: 'Kitchen', product: 'Kettle', amount: 48 },
];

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
        title: 'Split → Apply',
        token: (r) => `${r.product} ($${r.amount})`,
        value: (g) => `$${g.get('total')}`,
      },
      sql: `sales.groupby('category').agg(
    n=('amount', 'count'),
    total=('amount', 'sum'),
).sort_values('total', ascending=False)`,
      hl: [1, 2, 3, 4],
      body: `<p><code>.groupby('category')</code> splits the 6 rows into 3 buckets, applies <code>count</code> and <code>sum</code> to each bucket, and combines them into a 3-row DataFrame whose <b>Index</b> is <code>category</code>.</p>`,
    },
    {
      title: 'Keep group key as a normal column with as_index=False',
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
      sql: `sales.groupby('category', as_index=False).agg(
    n=('amount', 'count'),
    total=('amount', 'sum'),
)`,
      hl: [1],
      body: `<p>Passing <code>as_index=False</code> keeps <code>category</code> as a regular column with a standard <code>RangeIndex(0, 3)</code>—which is much easier to <code>.merge()</code> downstream.</p>`,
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
      body: `<p><code>.agg()</code> shrinks each group to a single summary row. Great for totals, but you lose the individual products (<code>Desk</code>, <code>Chair</code>).</p>`,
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
      sql: `sales.assign(
    cat_total=lambda d: d.groupby('category')['amount'].transform('sum'),
    share=lambda d: (d['amount'] / d['cat_total'] * 100).round(),
)`,
      hl: [2, 3],
      body: `<p><code>.transform('sum')</code> computes the sum per <code>category</code> band and aligns the result back to the original 6-row Index—just like a SQL <code>SUM(...) OVER (PARTITION BY category)</code> window function!</p>`,
    },
  ],
};

const windowRolling = {
  id: 'window-rolling',
  title: '.rank(), .shift() & .rolling()',
  schema: {
    daily: {
      tone: 'b',
      columns: [
        { name: 'day', w: 48 },
        { name: 'rev', w: 54 },
      ],
    },
  },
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
      sql: `daily.assign(
    prev=lambda d: d['rev'].shift(1),
    delta=lambda d: d['rev'] - d['prev'],
)`,
      hl: [2, 3],
      body: `<p>Follow the amber arrows: <code>.shift(1)</code> shifts values down by 1 row (leaving <code>NaN</code> on Monday) so you can compute day-over-day change without loops.</p>`,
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
      sql: `daily.assign(
    roll3=lambda d: d['rev'].rolling(3, min_periods=1).mean()
)`,
      hl: [2],
      body: `<p><code>.rolling(3)</code> slides a 3-row window ending at each row to smooth noisy daily numbers.</p>`,
    },
  ],
};

// ---------------- CHAPTER 6: Views, Copies & Performance ----------------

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
      sql: `# SettingWithCopyWarning!
products[products['category'] == 'Kitchen']['price'] = 10`,
      hl: [2],
      shake: ['products:4'],
      callouts: [{ at: 'products:4', text: 'original may NOT update!', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
      body: `<p>Two bracket lookups in a row (<code>df[mask]['col'] = val</code>) may mutate a temporary slice instead of <code>products</code>—triggering <code>SettingWithCopyWarning</code> (and an error in pandas 3.0 Copy-on-Write).</p>`,
    },
    {
      title: 'Use .loc[mask, col] = val for safe in-place assignment',
      tag: 'PATTERN',
      apply: (db) => {
        db.products.rows.filter((r) => r.category === 'Kitchen').forEach((r) => (r.price = 10));
      },
      query: { from: 'products' },
      sql: `# Single .loc operation: guaranteed to update products
products.loc[products['category'] == 'Kitchen', 'price'] = 10`,
      hl: [2],
      body: `<p>Combining row mask and column name inside one <code>.loc[mask, 'price'] = 10</code> makes the intent unambiguous and mutates the DataFrame cleanly.</p>`,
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
          { id: 'apply', label: "df['price'].apply(fn)", sub: 'Python function call per row', rows: '1,000,000 calls', ms: 410, slow: true },
          { id: 'vec', label: "df['price'] * 0.85", sub: 'Contiguous NumPy C loop', rows: '1 array op', ms: 4, fixed: true },
        ],
      },
      sql: `# Slow: Python loop overhead on every row
for i, row in products.iterrows():
    sale.append(row['price'] * 0.85)`,
      hl: [2, 3],
      body: `<p><code>.iterrows()</code> constructs a new Python <code>Series</code> on every iteration—hundreds of times slower than NumPy arithmetic on the underlying column array.</p>`,
    },
    {
      title: 'Vectorized arithmetic runs ~1,000× faster',
      tag: 'PERF',
      sql: `# Fast: operates on the whole float/int array at once
products.assign(sale=lambda d: d['price'] * 0.85)`,
      hl: [2],
      body: `<p>Operating on whole columns (<code>d['price'] * 0.85</code>, <code>np.where</code>, <code>.str</code>, <code>.dt</code>) keeps execution inside compiled C/NumPy loops.</p>`,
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
      sql: `(
    orders
    .merge(customers, left_on='customer_id', right_on='id')
    .query('total >= 40')
    .groupby('city', as_index=False)
    .agg(revenue=('total', 'sum'))
    .sort_values('revenue', ascending=False)
)`,
      hl: [2, 3, 4, 5, 6, 7],
      body: `<p>Every stage in this parenthesized chain returns a new DataFrame without mutating <code>orders</code> or <code>customers</code>. Watch the chain pills below light up from left to right: <code>df → merge/concat → filter/query → groupby → agg → sort_values</code>.</p>`,
    },
  ],
};

// ---------------- Additional focused lessons to round out 20 lessons ----------------

const whereFilter = {
  id: 'where-np',
  title: 'Conditional columns: np.where & np.select',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  cells: true,
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Classify every row without a Python if/else loop',
      tag: 'PATTERN',
      query: {
        from: 'products',
        select: [
          'products.name',
          'products.price',
          {
            as: 'tier',
            case: [
              { id: 'hi', when: (r) => r.get('products.price') >= 75, then: 'Premium' },
              { id: 'mid', when: (r) => r.get('products.price') >= 40, then: 'Mid' },
            ],
            else: 'Budget',
            from: ['products.price'],
            w: 72,
          },
        ],
      },
      sql: `products.assign(
    tier=np.select(
        [products['price'] >= 75, products['price'] >= 40],
        ['Premium', 'Mid'],
        default='Budget',
    )
)`,
      hl: [2, 3, 4, 5],
      body: `<p>Instead of writing a slow <code>.apply(lambda row: ...)</code> with <code>if/elif/else</code>, use <code>np.where()</code> for two branches or <code>np.select()</code> for multiple conditions.</p>`,
    },
  ],
};

const dropDupes = {
  id: 'drop-duplicates',
  title: '.drop_duplicates() & .nunique()',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS } },
  tables: ['products'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'unique.py',
    title: 'Unique Categories',
    subtitle: ready ? `${rows.length} categories` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      icon: CAT_ICON[r.get('products.category')] || 'package',
      tone: 'a',
      title: r.get('products.category'),
      sub: `first seen: ${r.get('products.name')}`,
    })),
    status: ready ? `${rows.length} unique` : '',
  }),
  steps: [
    {
      title: 'Keep the first row per category',
      tag: 'CODE',
      query: {
        from: 'products',
        select: ['products.category'],
        distinct: true,
      },
      sql: `products[['category']].drop_duplicates(keep='first')`,
      hl: [1],
      body: `<p><code>.drop_duplicates()</code> scans top to bottom, keeps the first row for each unique value (or subset of columns), and drops duplicates—preserving the surviving row's Index.</p>`,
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
      avatar: r.get('_idx')[0],
      tone: 'c',
      title: r.get('_idx'),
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
        title: 'sum > $100?',
        token: (r) => `${r.product} ($${r.amount})`,
        value: (g) => `$${g.get('total')}`,
      },
      sql: `(
    sales.groupby('category')
    .agg(n=('amount', 'count'), total=('amount', 'sum'))
    .query('total > 100')
)`,
      hl: [4],
      body: `<p>Filtering before <code>groupby</code> removes individual rows; filtering <i>after</i> <code>.agg()</code> (or using <code>.groupby().filter()</code>) tests the whole group—here dropping <code>Kitchen</code> ($60) and <code>Lighting</code> ($100).</p>`,
    },
  ],
};

const pivotTable = {
  id: 'pivot-table',
  title: '.pivot_table() Cross-Tab',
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
      sql: `sales.pivot_table(
    index='category',
    values='amount',
    aggfunc=['sum', 'mean'],
)`,
      hl: [1, 2, 3, 4],
      body: `<p><code>pd.pivot_table()</code> combines grouping, reshaping, and multi-function aggregation (<code>sum</code>, <code>mean</code>) in a single call.</p>`,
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
      sql: `sales.assign(
    rk=lambda d: d.groupby('category')['amount'].rank(ascending=False)
).query('rk == 1')`,
      hl: [2, 3],
      body: `<p>Each category band ranks its own rows independently. Filtering <code>.query('rk == 1')</code> gives you the single highest-priced item in each category.</p>`,
    },
  ],
};

export const COURSE = [
  {
    n: '01',
    title: 'DataFrames, Series & Indexes',
    lessons: [
      { lesson: appDf },
      { lesson: dfAnatomy },
      { lesson: selectAssign },
      { lesson: locIloc },
    ],
  },
  {
    n: '02',
    title: 'Filtering, Missing Data & Types',
    lessons: [
      { lesson: booleanMasks },
      { lesson: nanNull },
      { lesson: dtypesDates },
      { lesson: whereFilter },
    ],
  },
  {
    n: '03',
    title: 'Index Alignment & Reshaping',
    lessons: [
      { lesson: indexAlignment },
      { lesson: meltPivot },
      { lesson: sortHead },
      { lesson: dropDupes },
    ],
  },
  {
    n: '04',
    title: 'Merging & Concatenating',
    lessons: [
      { lesson: mergeInner },
      { lesson: mergeLeftOuter },
      { lesson: rowExplosion },
      { lesson: concatAxis },
    ],
  },
  {
    n: '05',
    title: 'GroupBy, Aggregation & Windows',
    lessons: [
      { lesson: groupbyAgg },
      { lesson: groupbyFilter },
      { lesson: groupbyTransform },
      { lesson: pivotTable },
      { lesson: windowRolling },
      { lesson: rankTopN },
    ],
  },
  {
    n: '06',
    title: 'Views, Copies & Performance',
    lessons: [
      { lesson: viewsCopies },
      { lesson: vectorization },
      { lesson: methodChaining },
    ],
  },
];

export const LESSONS = COURSE.flatMap((ch) =>
  ch.lessons.map((entry) => ({ ...entry.lesson, chapter: ch }))
);
