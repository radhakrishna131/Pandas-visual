import { PRODUCTS_SCHEMA, PRODUCTS_ROWS, appProducts } from './shared.js';

// ---------------- CHAPTER 1: DataFrames, Series & Indexes (6 lessons) ----------------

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
      sql: `# dashboard.py is open,\n# but it hasn't evaluated products yet`,
      hl: [],
      ui: { status: 'waiting for DataFrame' },
      body: `<p>Your dashboard wants to display the shop catalog. Right now the UI frame is empty.</p>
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
      body: `<p>Running <code>products</code> asks pandas to evaluate the DataFrame. Unlike SQL, pandas executes eagerly in Python the moment the line runs.</p>`,
    },
    {
      title: 'Rows materialize into the result',
      tag: 'RESULT',
      show: { result: true, ui: true, links: ['feed'] },
      timing: { result: 260, ui: 920 },
      packet: { at: 'app', text: '6 rows × 5 cols' },
      body: `<p>The result carries the same Index (<code>0..5</code>) and all 5 columns. Hover any card, result row, or input row to trace its provenance across all three zones.</p>`,
    },
    {
      title: 'The source DataFrame changes underneath',
      tag: 'MUTATION',
      apply: (db) => {
        db.products.rows.find((r) => r.id === 1).price = 35;
        db.products.rows.push({ id: 7, name: 'Vase', category: 'Decor', price: 30, rating: 4.4 });
      },
      run: false,
      sql: `# another cell mutates products:\nproducts.loc[0, 'price'] = 35\nproducts.loc[6] = [7, 'Vase', 'Decor', 30, 4.4]`,
      hl: [2, 3],
      body: `<p>Another cell discounts the Lamp to <code>$35</code> and appends a Vase. Previously captured outputs don't auto-refresh until you re-run the cell.</p>`,
      callouts: [
        { at: 'ui:products:1', text: 'still shows $40', side: 'l', dx: -75, dy: 0, tone: 'warn' },
        { at: 'products:7', text: 'not in last output', side: 'r', dx: 75, dy: 0, tone: 'warn' },
      ],
    },
    {
      title: 'Re-run to pick up the new state',
      tag: 'CODE',
      show: { result: true, ui: true, links: ['feed'] },
      packet: { at: 'db', text: 're-evaluate' },
      timing: { result: 620, ui: 1280 },
      sql: `# re-run the display cell:\nproducts`,
      hl: [2],
      body: `<p>Re-running evaluates <code>products</code> against the live DataFrame: Lamp updates to <code>$35</code> and row <code>6</code> (Vase) appears on the page.</p>`,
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
      sql: `products = pd.DataFrame({...})\n# shape: (6, 5), RangeIndex(0, 6)`,
      hl: [1, 2],
      body: `<p>A <code>DataFrame</code> is a dictionary of 1-D <code>Series</code> columns glued together by a shared <b>Index</b> (<code>0..5</code>).</p>`,
    },
    {
      title: 'Each column has one NumPy-backed dtype',
      tag: 'CONCEPT',
      lanes: '*',
      sql: `products.dtypes\n# id: int64, name: str, price: int64, rating: float64`,
      hl: [1, 2],
      body: `<p>Every column enforces a single <code>dtype</code> stored contiguously in memory so vectorized math runs in compiled C loops.</p>`,
    },
    {
      title: 'Selecting a Series vs a 1-column DataFrame',
      tag: 'CODE',
      lanes: null,
      query: { from: 'products', select: ['products.name', 'products.price'] },
      sql: `products['name']          # Series (1-D)\nproducts[['name', 'price']]  # DataFrame (2-D)`,
      hl: [2],
      focus: { cols: ['products.name', 'products.price'] },
      body: `<p>Single brackets <code>df['col']</code> return a 1-D <code>Series</code>; double brackets <code>df[['name', 'price']]</code> return a 2-D <code>DataFrame</code> while keeping the Index.</p>`,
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
      body: `<p>Pass a list of column names to project a narrower DataFrame without altering <code>cart</code>.</p>`,
    },
    {
      title: 'Compute new columns cleanly with .assign()',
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
      sql: `cart.assign(\n    total=lambda d: d['qty'] * d['price']\n)`,
      hl: [1, 2, 3],
      body: `<p><code>.assign()</code> returns a <b>new</b> DataFrame leaving <code>cart</code> untouched. Using <code>lambda d:</code> references the DataFrame inside a method chain.</p>`,
    },
    {
      title: 'Chain dependent expressions inside one .assign()',
      tag: 'CODE',
      query: {
        from: 'cart',
        select: [
          'cart.product',
          { as: 'total', expr: (r) => r.get('cart.qty') * r.get('cart.price'), from: ['cart.qty', 'cart.price'], w: 64 },
          { as: 'after_tax', expr: (r) => Math.round(r.get('=.total') * 1.1 * 100) / 100, from: ['=.total'], w: 78, fmt: 'dec2' },
        ],
      },
      sql: `cart.assign(\n    total=lambda d: d['qty'] * d['price'],\n    after_tax=lambda d: d['total'] * 1.10,\n)[['product', 'total', 'after_tax']]`,
      hl: [3],
      body: `<p><code>after_tax</code> reads the <code>total</code> column defined right above it in the same <code>.assign()</code> call.</p>`,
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
      sql: `# .loc[start_label:end_label, cols]\nitems.loc['A10':'C30', ['name', 'price']]`,
      hl: [2],
      callouts: [{ at: 'res:items:3', text: 'C30 is included', side: 'r', dx: 68, dy: 0, tone: 'ok' }],
      body: `<p><code>.loc</code> matches <b>Index labels</b> and label slices are <b>inclusive on both ends</b>: <code>'A10':'C30'</code> returns 3 rows.</p>`,
    },
    {
      title: '.iloc selects by integer position (exclusive stop)',
      tag: 'WATCH OUT',
      query: { from: 'items', where: (r) => r.items.id <= 2, select: ['items.name', 'items.price'] },
      sql: `# .iloc[start_pos:stop_pos, col_pos]\nitems.iloc[0:2, [1, 2]]  # stops BEFORE 2`,
      hl: [2],
      body: `<p><code>.iloc</code> uses zero-based integer positions like Python lists, so <code>0:2</code> stops <b>before</b> position <code>2</code> (2 rows).</p>`,
    },
    {
      title: 'Combine boolean mask + column list with .loc',
      tag: 'PATTERN',
      query: { from: 'items', where: (r) => r.get('items.price') >= 50, select: ['items.name', 'items.price'] },
      sql: `items.loc[items['price'] >= 50, ['name', 'price']]`,
      hl: [1],
      body: `<p>Passing a boolean mask + column list inside <code>.loc[...]</code> filters rows and selects columns in one explicit call.</p>`,
    },
  ],
};

const atIat = {
  id: 'at-iat',
  title: 'Scalar lookups: .at & .iat',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Fetch or set a single cell fast with .at / .iat',
      tag: 'PERF',
      query: { from: 'products', where: (r) => r.products.id === 2, select: ['products.name', 'products.price'] },
      sql: `# Scalar lookup by label (.at) or integer position (.iat)\nproducts.at[1, 'price']   # 120\nproducts.iat[1, 3]       # 120`,
      hl: [2, 3],
      focus: { rows: ['products:2'], cols: ['products.price'] },
      body: `<p>When you only want one scalar value (not a slice), <code>.at[row_label, col]</code> and <code>.iat[row_pos, col_pos]</code> skip Series construction overhead.</p>`,
    },
    {
      title: 'Update one cell in place cleanly',
      tag: 'MUTATION',
      apply: (db) => {
        db.products.rows[1].price = 110;
      },
      query: { from: 'products' },
      sql: `products.at[1, 'price'] = 110`,
      hl: [1],
      focus: { rows: [], cols: [] },
      body: `<p><code>products.at[1, 'price'] = 110</code> mutates the Desk price directly with zero ambiguity.</p>`,
    },
  ],
};

const setResetIndex = {
  id: 'set-reset-index',
  title: '.set_index() & .reset_index()',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'Promote a column into the Index with .set_index()',
      tag: 'CODE',
      query: { from: 'products', select: ['products.category', 'products.price'], indexLabel: 'name' },
      apply: (db) => {
        db.products.rows.forEach((r) => {
          r._idx = r.name;
        });
      },
      sql: `by_name = products.set_index('name')[['category', 'price']]`,
      hl: [1],
      body: `<p><code>.set_index('name')</code> moves <code>name</code> into the Index gutter so you can look up rows directly by product name (<code>by_name.loc['Desk']</code>).</p>`,
    },
    {
      title: 'Restore a RangeIndex with .reset_index(drop=True)',
      tag: 'PATTERN',
      apply: (db) => {
        db.products.rows.forEach((r, i) => {
          r._idx = i;
        });
      },
      query: { from: 'products', where: (r) => r.get('products.price') >= 40, resetIndex: true },
      sql: `# Without drop=True, the old Index becomes a new column!\nproducts[products['price'] >= 40].reset_index(drop=True)`,
      hl: [2],
      body: `<p>After filtering or sorting, <code>.reset_index(drop=True)</code> renumbers the Index cleanly from <code>0</code> without inserting an unwanted <code>index</code> column.</p>`,
    },
  ],
};

// ---------------- CHAPTER 2: Filtering, Missing Data & Types (6 lessons) ----------------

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
      sql: `mask = products['price'] < 60\nproducts[mask]`,
      hl: [1, 2],
      body: `<p><code>products['price'] &lt; 60</code> builds a <code>True/False</code> Series aligned by Index and keeps only <code>True</code> rows.</p>`,
    },
    {
      title: 'Combine masks with & and parentheses',
      tag: 'WATCH OUT',
      query: {
        from: 'products',
        where: (r) => r.get('products.category') === 'Kitchen' && r.get('products.price') < 40,
      },
      sql: `# Must use & (not 'and') + parentheses!\nproducts[(products['category'] == 'Kitchen') & (products['price'] < 40)]`,
      hl: [2],
      body: `<p>Python's <code>and</code>/<code>or</code> raise a <code>ValueError</code> on a Series. Always use bitwise <code>&amp;</code>, <code>|</code>, <code>~</code> and wrap each condition in parentheses.</p>`,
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
      body: `<p><code>.query()</code> supports readable string expressions and plugs cleanly into method chains.</p>`,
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
      sql: `# Ben's age is missing -> whole column becomes float64!\nusers['age'].dtype  # float64`,
      hl: [1, 2],
      focus: { rows: ['users:2'], cols: ['users.age'] },
      callouts: [{ at: 'users:2', text: 'forces float64', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
      body: `<p>NumPy <code>int64</code> has no null sentinel, so one missing age promotes the entire column to <code>float64</code>.</p>`,
    },
    {
      title: 'Why == np.nan fails and .isna() works',
      tag: 'CODE',
      query: { from: 'users', where: (r) => r.get('users.age') == null },
      sql: `# users[users['age'] == np.nan] -> 0 rows!\nusers[users['age'].isna()]`,
      hl: [2],
      focus: { rows: [], cols: [] },
      body: `<p><code>NaN == NaN</code> is <code>False</code>. Always check missingness with <code>.isna()</code> or <code>.notna()</code>.</p>`,
    },
    {
      title: "Use nullable 'Int64' to keep integers intact",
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
      sql: `users.assign(\n    age=users['age'].astype('Int64'),\n    city=users['city'].fillna('Unknown'),\n)`,
      hl: [2, 3],
      body: `<p>pandas' nullable <code>'Int64'</code> stores <code>&lt;NA&gt;</code> without converting integers to floats.</p>`,
    },
  ],
};

const dropnaFillna = {
  id: 'dropna-fillna',
  title: '.dropna(), .fillna() & ffill',
  schema: {
    readings: {
      tone: 'b',
      columns: [
        { name: 'hr', w: 46 },
        { name: 'temp', w: 56 },
        { name: 'note', w: 68 },
      ],
    },
  },
  db: {
    readings: {
      rows: [
        { id: 1, hr: '09:00', temp: 21.5, note: 'ok' },
        { id: 2, hr: '10:00', temp: null, note: null },
        { id: 3, hr: '11:00', temp: 23.0, note: 'ok' },
        { id: 4, hr: '12:00', temp: null, note: 'ok' },
      ],
    },
  },
  tables: ['readings'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'sensors.py',
    title: 'Sensor Log',
    subtitle: ready ? `${rows.length} rows` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('readings.hr'),
      tone: 'b',
      title: r.get('temp_f') != null ? `${r.get('temp_f')}°C` : r.get('readings.temp') != null ? `${r.get('readings.temp')}°C` : 'NaN',
      sub: r.get('readings.note') ?? 'missing note',
    })),
    status: ready ? `${rows.length} readings` : '',
  }),
  steps: [
    {
      title: '.dropna(subset=[...]) drops rows missing key columns',
      tag: 'CODE',
      query: { from: 'readings', where: (r) => r.get('readings.temp') != null },
      sql: `readings.dropna(subset=['temp'])`,
      hl: [1],
      body: `<p>Instead of dropping rows that have <i>any</i> null anywhere, pass <code>subset=['temp']</code> to drop only where temperature is missing.</p>`,
    },
    {
      title: '.ffill() carries the last valid observation forward',
      tag: 'PATTERN',
      query: {
        from: 'readings',
        select: [
          'readings.hr',
          { as: 'temp_f', expr: (r) => (r.readings.id === 2 ? 21.5 : r.readings.id === 4 ? 23.0 : r.get('readings.temp')), from: ['readings.temp'], w: 64 },
          'readings.note',
        ],
      },
      sql: `readings.assign(temp=readings['temp'].ffill())`,
      hl: [1],
      body: `<p>For sensor or price series, <code>.ffill()</code> propagates the previous known value forward into gaps.</p>`,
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
      sql: `# placed has dtype 'str'\norders.sort_values('placed', ascending=False)`,
      hl: [2],
      ui: { wrongFirst: true, subtitle: 'Newest first?' },
      callouts: [{ at: 'res:orders:102', text: "'9' > '1' so Sep beats Nov!", side: 'r', dx: 76, dy: 0, tone: 'warn' }],
      body: `<p>When dates stay strings (<code>'9/1'</code>, <code>'11/20'</code>), <code>.sort_values()</code> sorts lexicographically and puts September above November.</p>`,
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
      sql: `orders = orders.assign(\n    placed=pd.to_datetime(orders['placed'] + '/2026')\n)\norders.sort_values('placed', ascending=False)`,
      hl: [2, 4],
      ui: { wrongFirst: false, subtitle: 'Real chronological order' },
      body: `<p>Converting to <code>datetime64[ns]</code> fixes sorting, date comparisons, and unlocks <code>.dt</code> accessors.</p>`,
    },
  ],
};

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
      title: 'Classify rows without a Python if/else loop',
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
      sql: `products.assign(\n    tier=np.select(\n        [products['price'] >= 75, products['price'] >= 40],\n        ['Premium', 'Mid'],\n        default='Budget',\n    )\n)`,
      hl: [2, 3, 4, 5],
      body: `<p>Use <code>np.where()</code> for two branches or <code>np.select()</code> for multiple branches instead of row-by-row <code>.apply()</code>.</p>`,
    },
  ],
};

const dfWhereMask = {
  id: 'df-where-mask',
  title: '.where() vs .mask() (shape-preserving)',
  schema: PRODUCTS_SCHEMA,
  db: { products: { rows: PRODUCTS_ROWS.slice(0, 4) } },
  tables: ['products'],
  copy: true,
  app: appProducts,
  steps: [
    {
      title: 'df.where() keeps rows that fail the condition as NaN',
      tag: 'CONCEPT',
      query: {
        from: 'products',
        select: [
          'products.name',
          { as: 'high_price', expr: (r) => (r.get('products.price') >= 50 ? r.get('products.price') : null), from: ['products.price'], w: 80 },
        ],
      },
      sql: `# Unlike df[cond], df['price'].where(cond) keeps the same length!\nproducts['price'].where(products['price'] >= 50)`,
      hl: [2],
      body: `<p><code>s.where(cond)</code> preserves the original shape and Index: positions where <code>cond</code> is <code>True</code> keep their value; <code>False</code> positions become <code>NaN</code> (or a fallback value). <code>.mask(cond)</code> is the exact opposite.</p>`,
    },
  ],
};

// ---------------- CHAPTER 3: Index Alignment & Reshaping (5 lessons) ----------------

const indexAlignment = {
  id: 'index-alignment',
  title: 'Index alignment magic (and traps)',
  schema: {
    jan: { tone: 'a', columns: [{ name: 'item', w: 58 }, { name: 'units', w: 52 }] },
    feb: { tone: 'b', columns: [{ name: 'item', w: 58 }, { name: 'units', w: 52 }] },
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
      title: r.get('_idx_lbl') || r.get('_idx'),
      value: r.get('total_units') ?? 0,
      meta: r.get('total_units') == null ? 'NaN!' : `${r.get('total_units')}`,
      tone: r.get('total_units') == null ? 'c' : 'b',
      warn: r.get('total_units') == null,
    })),
    status: ready ? `${rows.length} items aligned` : '',
  }),
  steps: [
    {
      title: 'Arithmetic aligns by Index label, not position',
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
      sql: `# Lamp & Desk are at different row positions!\njan['units'] + feb['units']`,
      hl: [2],
      show: { links: ['match'] },
      callouts: [{ at: 'res:jan:3+feb:∅', text: '15 + NaN = NaN', side: 'r', dx: 64, dy: 0, tone: 'warn' }],
      body: `<p>pandas matches <code>Lamp</code> to <code>Lamp</code> and <code>Desk</code> to <code>Desk</code> by Index label. Unmatched labels (<code>Mug</code>, <code>Rug</code>) become <code>NaN</code>.</p>`,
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
          { as: 'total_units', expr: (r) => (r.get('jan.units') ?? 0) + (r.get('feb.units') ?? 0), from: ['jan.units', 'feb.units'], w: 76 },
        ],
        showIndex: false,
      },
      sql: `jan['units'].add(feb['units'], fill_value=0)`,
      hl: [1],
      body: `<p><code>.add(..., fill_value=0)</code> substitutes <code>0</code> wherever an Index label is missing on one side.</p>`,
    },
  ],
};

const reindexDiff = {
  id: 'reindex-diff',
  title: '.reindex() & .compare()',
  schema: {
    actual: { tone: 'a', columns: [{ name: 'day', w: 50 }, { name: 'sales', w: 56 }] },
  },
  db: {
    actual: {
      indexCol: 'day',
      rows: [
        { id: 1, _idx: 'Mon', day: 'Mon', sales: 100 },
        { id: 2, _idx: 'Wed', day: 'Wed', sales: 140 },
      ],
    },
  },
  tables: ['actual'],
  copy: true,
  app: ({ rows, ready }) => ({
    url: 'reindex.py',
    title: 'Complete Week',
    subtitle: ready ? `${rows.length} days` : '',
    chips: [],
    ready,
    items: rows.map((r) => ({
      key: r.key,
      avatar: r.get('actual.day'),
      tone: 'a',
      title: `$${r.get('actual.sales')}`,
      sub: r.get('actual.sales') === 0 ? 'filled missing day' : 'recorded',
    })),
    status: ready ? `${rows.length} days` : '',
  }),
  steps: [
    {
      title: 'Conform a DataFrame to an expected Index with .reindex()',
      tag: 'PATTERN',
      apply: (db) => {
        db.actual.rows.splice(1, 0, { id: 9, _idx: 'Tue', day: 'Tue', sales: 0 });
      },
      query: { from: 'actual' },
      sql: `actual.reindex(['Mon', 'Tue', 'Wed'], fill_value=0)`,
      hl: [1],
      body: `<p><code>.reindex(['Mon', 'Tue', 'Wed'], fill_value=0)</code> inserts missing labels (<code>Tue</code>) in the exact order you specify, filling gaps cleanly.</p>`,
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
      sql: `# Columns 'jan', 'feb', 'mar' are values of 'month'\nwide`,
      hl: [2],
      body: `<p>Wide tables are convenient for spreadsheets, but hard to <code>.groupby('month')</code> or plot.</p>`,
    },
    {
      title: 'Unpivot wide → long with .melt()',
      tag: 'PATTERN',
      query: {
        from: 'wide',
        melt: { idVars: ['product'], valueVars: ['jan', 'feb', 'mar'], varName: 'month', valueName: 'sales' },
      },
      sql: `long = wide.melt(\n    id_vars=['product'],\n    value_vars=['jan', 'feb', 'mar'],\n    var_name='month',\n    value_name='sales',\n)`,
      hl: [1, 2, 3, 4, 5],
      body: `<p>Cells fly from the <code>jan</code>, <code>feb</code>, and <code>mar</code> columns into 6 stacked rows. To reverse it later, call <code>long.pivot(index='product', columns='month', values='sales')</code>.</p>`,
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
      sql: `products[['name', 'category', 'price']]\n    .sort_values('price', ascending=False)\n    .head(3)`,
      hl: [2, 3],
      body: `<p><code>.sort_values('price', ascending=False)</code> reorders rows while keeping their original Index labels, then <code>.head(3)</code> slices the first 3.</p>`,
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
      body: `<p><code>.nlargest(3, 'price')</code> finds the top <i>k</i> without sorting the entire DataFrame.</p>`,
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
      query: { from: 'products', select: ['products.category'], distinct: true },
      sql: `products[['category']].drop_duplicates(keep='first')`,
      hl: [1],
      body: `<p><code>.drop_duplicates()</code> scans top to bottom, keeps the first row for each unique value, and drops duplicates while keeping the surviving Index.</p>`,
    },
  ],
};

export const CHAPTERS_1_3 = [
  {
    n: '01',
    title: 'DataFrames, Series & Indexes',
    lessons: [
      { lesson: appDf },
      { lesson: dfAnatomy },
      { lesson: selectAssign },
      { lesson: locIloc },
      { lesson: atIat },
      { lesson: setResetIndex },
    ],
  },
  {
    n: '02',
    title: 'Filtering, Missing Data & Types',
    lessons: [
      { lesson: booleanMasks },
      { lesson: nanNull },
      { lesson: dropnaFillna },
      { lesson: dtypesDates },
      { lesson: whereFilter },
      { lesson: dfWhereMask },
    ],
  },
  {
    n: '03',
    title: 'Index Alignment & Reshaping',
    lessons: [
      { lesson: indexAlignment },
      { lesson: reindexDiff },
      { lesson: meltPivot },
      { lesson: sortHead },
      { lesson: dropDupes },
    ],
  },
];
