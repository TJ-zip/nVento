// Application state.
//
// The prototype keeps everything on the device (localStorage) so it can be
// deployed to Vercel as a static app with no database and no secrets. All
// mutations go through the actions below so that a future swap to a hosted
// database only touches this file.

import { round2, isoDate } from './format.js';
import { buildSeed } from './seed.js';

export const STORAGE_KEY = 'nvento.state.v1';
export const SCHEMA_VERSION = 1;

const listeners = new Set();

function hasStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function uid(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

export function emptyState() {
  return {
    version: SCHEMA_VERSION,
    shop: {
      name: 'My Shop',
      owner: '',
      phone: '',
      openingCash: 0,
      lowStockDefault: 5,
      expiryWarnDays: 14,
      voiceLang: 'en-IN',
    },
    products: [],
    sales: [],
    vendors: [],
    purchases: [],
    vendorPayments: [],
    expenses: [],
    waste: [],
  };
}

/** Fill in anything a stored state is missing (forward compatible loads). */
export function normalizeState(input) {
  const base = emptyState();
  const state = { ...base, ...(input || {}) };
  state.version = SCHEMA_VERSION;
  state.shop = { ...base.shop, ...(input?.shop || {}) };
  for (const key of ['products', 'sales', 'vendors', 'purchases', 'vendorPayments', 'expenses', 'waste']) {
    state[key] = Array.isArray(state[key]) ? state[key] : [];
  }
  return state;
}

let state = emptyState();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) fn(state);
}

export function persist() {
  if (!hasStorage()) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('nVento: could not save to this device.', err);
    return false;
  }
}

/** Load from device storage; seeds demo data on first run. */
export function load({ seedIfEmpty = true } = {}) {
  if (hasStorage()) {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        state = normalizeState(JSON.parse(raw));
        notify();
        return state;
      } catch (err) {
        console.warn('nVento: saved data was unreadable, starting fresh.', err);
      }
    }
  }
  state = seedIfEmpty ? normalizeState(buildSeed()) : emptyState();
  persist();
  notify();
  return state;
}

/** Replace the whole state (import, reset, tests). */
export function setState(next, { save = true } = {}) {
  state = normalizeState(next);
  if (save) persist();
  notify();
  return state;
}

function commit(mutator) {
  mutator(state);
  persist();
  notify();
  return state;
}

export function resetToDemo() {
  return setState(buildSeed());
}

export function resetToEmpty() {
  return setState(emptyState());
}

export function exportJson() {
  return JSON.stringify(state, null, 2);
}

export function importJson(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('That file does not look like an nVento backup.');
  return setState(parsed);
}

// ---------------------------------------------------------------- shop

export function updateShop(patch) {
  return commit((s) => {
    s.shop = { ...s.shop, ...patch };
  });
}

// ------------------------------------------------------------- products

export function findProductByName(name, s = state) {
  const needle = String(name || '').trim().toLowerCase();
  if (!needle) return null;
  return (
    s.products.find((p) => p.name.toLowerCase() === needle) ||
    s.products.find((p) => p.name.toLowerCase().includes(needle)) ||
    null
  );
}

export function upsertProduct(input) {
  const id = input.id || uid('prd');
  commit((s) => {
    const index = s.products.findIndex((p) => p.id === id);
    const next = {
      id,
      name: String(input.name || '').trim(),
      unit: input.unit || 'pcs',
      qty: round2(Number(input.qty) || 0),
      cost: round2(Number(input.cost) || 0),
      price: round2(Number(input.price) || 0),
      lowStockAt: input.lowStockAt === '' || input.lowStockAt == null ? null : Number(input.lowStockAt),
      expiry: input.expiry || '',
      vendorId: input.vendorId || '',
      createdAt: index >= 0 ? s.products[index].createdAt : Date.now(),
      updatedAt: Date.now(),
    };
    if (index >= 0) s.products[index] = { ...s.products[index], ...next };
    else s.products.push(next);
  });
  return state.products.find((p) => p.id === id);
}

/** Add stock to an existing product, or create it. Used by voice entry. */
export function addStock({ name, qty, unit, cost, price, expiry, vendorId }) {
  const existing = findProductByName(name);
  if (existing) {
    return upsertProduct({
      ...existing,
      qty: round2(Number(existing.qty || 0) + Number(qty || 0)),
      cost: cost ? Number(cost) : existing.cost,
      price: price ? Number(price) : existing.price,
      expiry: expiry || existing.expiry,
      vendorId: vendorId || existing.vendorId,
      unit: unit || existing.unit,
    });
  }
  return upsertProduct({
    name,
    qty,
    unit: unit || 'pcs',
    cost: cost || 0,
    price: price || cost || 0,
    expiry: expiry || '',
    vendorId: vendorId || '',
  });
}

export function adjustQty(productId, delta) {
  return commit((s) => {
    const p = s.products.find((x) => x.id === productId);
    if (p) p.qty = round2(Math.max(0, Number(p.qty || 0) + Number(delta || 0)));
  });
}

export function deleteProduct(productId) {
  return commit((s) => {
    s.products = s.products.filter((p) => p.id !== productId);
  });
}

// ---------------------------------------------------------------- sales

/**
 * Record a sale and decrement stock.
 * items: [{ productId, qty, price? }]
 */
export function recordSale({ items, payMode = 'cash', customerName = '', customerPhone = '', ts = Date.now() }) {
  const id = uid('sal');
  commit((s) => {
    const lines = (items || [])
      .map((line) => {
        const product = s.products.find((p) => p.id === line.productId);
        const qty = round2(Number(line.qty) || 0);
        if (!product || qty <= 0) return null;
        const price = round2(line.price != null ? Number(line.price) : Number(product.price || 0));
        product.qty = round2(Math.max(0, Number(product.qty || 0) - qty));
        product.lastSoldAt = ts;
        return {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          qty,
          price,
          cost: round2(Number(product.cost || 0)),
        };
      })
      .filter(Boolean);

    if (!lines.length) return;

    const total = round2(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
    s.sales.push({
      id,
      ts,
      items: lines,
      total,
      payMode,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      settledAt: payMode === 'credit' ? null : ts,
    });
  });
  return state.sales.find((s) => s.id === id) || null;
}

export function settleCreditSale(saleId, when = Date.now()) {
  return commit((s) => {
    const sale = s.sales.find((x) => x.id === saleId);
    if (sale) sale.settledAt = when;
  });
}

export function deleteSale(saleId, { restoreStock = true } = {}) {
  return commit((s) => {
    const sale = s.sales.find((x) => x.id === saleId);
    if (!sale) return;
    if (restoreStock) {
      for (const line of sale.items || []) {
        const p = s.products.find((x) => x.id === line.productId);
        if (p) p.qty = round2(Number(p.qty || 0) + Number(line.qty || 0));
      }
    }
    s.sales = s.sales.filter((x) => x.id !== saleId);
  });
}

// -------------------------------------------------------------- vendors

export function upsertVendor(input) {
  const id = input.id || uid('ven');
  commit((s) => {
    const index = s.vendors.findIndex((v) => v.id === id);
    const next = {
      id,
      name: String(input.name || '').trim(),
      phone: String(input.phone || '').trim(),
      note: input.note || '',
      createdAt: index >= 0 ? s.vendors[index].createdAt : Date.now(),
    };
    if (index >= 0) s.vendors[index] = { ...s.vendors[index], ...next };
    else s.vendors.push(next);
  });
  return state.vendors.find((v) => v.id === id);
}

export function deleteVendor(vendorId) {
  return commit((s) => {
    s.vendors = s.vendors.filter((v) => v.id !== vendorId);
  });
}

export function recordPurchase({ vendorId, amount, paid = 0, dueDate = '', note = '', ts = Date.now() }) {
  const id = uid('pur');
  commit((s) => {
    s.purchases.push({
      id,
      vendorId,
      ts,
      amount: round2(Number(amount) || 0),
      paid: round2(Number(paid) || 0),
      dueDate: dueDate || '',
      note,
    });
  });
  return state.purchases.find((p) => p.id === id);
}

export function recordVendorPayment({ vendorId, amount, note = '', ts = Date.now() }) {
  const id = uid('vpy');
  commit((s) => {
    s.vendorPayments.push({ id, vendorId, ts, amount: round2(Number(amount) || 0), note });
  });
  return state.vendorPayments.find((p) => p.id === id);
}

// ------------------------------------------------- expenses & wastage

export function recordExpense({ label, amount, recurring = false, ts = Date.now() }) {
  const id = uid('exp');
  commit((s) => {
    s.expenses.push({
      id,
      ts,
      label: String(label || 'Expense').trim(),
      amount: round2(Number(amount) || 0),
      recurring: Boolean(recurring),
    });
  });
  return state.expenses.find((e) => e.id === id);
}

export function deleteExpense(expenseId) {
  return commit((s) => {
    s.expenses = s.expenses.filter((e) => e.id !== expenseId);
  });
}

/** Log damaged / expired goods and remove them from stock. */
export function recordWaste({ productId, qty, reason = 'damaged', ts = Date.now() }) {
  const id = uid('wst');
  commit((s) => {
    const product = s.products.find((p) => p.id === productId);
    if (!product) return;
    const amount = round2(Math.min(Number(qty) || 0, Number(product.qty) || 0));
    product.qty = round2(Number(product.qty || 0) - amount);
    s.waste.push({
      id,
      ts,
      productId,
      name: product.name,
      qty: amount,
      reason,
      value: round2(amount * Number(product.cost || 0)),
    });
  });
  return state.waste.find((w) => w.id === id);
}

export { isoDate };
