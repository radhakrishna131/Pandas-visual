export const CAT_ICON = {
  Lighting: 'lamp',
  Furniture: 'chair',
  Kitchen: 'cup',
  Decor: 'package',
};

export const PRODUCTS_SCHEMA = {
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

export const PRODUCTS_ROWS = [
  { id: 1, name: 'Lamp', category: 'Lighting', price: 40, rating: 4.5 },
  { id: 2, name: 'Desk', category: 'Furniture', price: 120, rating: 4.7 },
  { id: 3, name: 'Chair', category: 'Furniture', price: 75, rating: 4.1 },
  { id: 4, name: 'Mug', category: 'Kitchen', price: 12, rating: 4.8 },
  { id: 5, name: 'Rug', category: 'Decor', price: 60, rating: 4.3 },
  { id: 6, name: 'Kettle', category: 'Kitchen', price: 45, rating: 4.6 },
];

export const CUSTOMERS_SCHEMA = {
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

export const CUSTOMERS_ROWS = [
  { id: 1, name: 'Ava', city: 'Paris' },
  { id: 2, name: 'Ben', city: 'Oslo' },
  { id: 3, name: 'Cleo', city: 'Paris' },
  { id: 4, name: 'Dan', city: 'Lima' },
];

export const ORDERS_ROWS = [
  { id: 101, customer_id: 1, total: 40 },
  { id: 102, customer_id: 2, total: 120 },
  { id: 103, customer_id: 1, total: 75 },
  { id: 104, customer_id: 9, total: 25 },
  { id: 105, customer_id: 3, total: 60 },
];

export const SALES_SCHEMA = {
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

export const SALES_ROWS = [
  { id: 1, category: 'Furniture', product: 'Desk', amount: 120 },
  { id: 2, category: 'Lighting', product: 'Lamp', amount: 40 },
  { id: 3, category: 'Furniture', product: 'Chair', amount: 80 },
  { id: 4, category: 'Kitchen', product: 'Mug', amount: 12 },
  { id: 5, category: 'Lighting', product: 'Sconce', amount: 60 },
  { id: 6, category: 'Kitchen', product: 'Kettle', amount: 48 },
];

export const appProducts = ({ rows, ready, opts }) => ({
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
