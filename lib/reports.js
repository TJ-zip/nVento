// Reporting layer. Every function takes the whole state object and returns
// plain data — no DOM, no formatting — so these are unit tested directly.

import { round2, isoDate, startOfDay, addDays, daysBetween } from './format.js';

const DAY = 86400000;

function ts(value) {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function within(when, from, to) {
  const t = ts(when);
  return t >= ts(from) && t <= ts(to);
}

/** Inclusive day range covering the last `days` days, ending today. */
export function lastDays(days, now = new Date()) {
  const to = new Date(startOfDay(now).getTime() + DAY - 1);
  const from = startOfDay(addDays(now, -(days - 1)));
  return { from, to };
}

export function dayRange(dateIso) {
  const from = startOfDay(new Date(`${dateIso}T00:00:00`));
  return { from, to: new Date(from.getTime() + DAY - 1) };
}

export function saleCost(sale) {
  return round2((sale.items || []).reduce((sum, i) => sum + (Number(i.cost) || 0) * Number(i.qty || 0), 0));
}

export function saleTotal(sale) {
  if (sale.total != null) return round2(Number(sale.total));
  return round2((sale.items || []).reduce((sum, i) => sum + Number(i.price || 0) * Number(i.qty || 0), 0));
}

export function saleProfit(sale) {
  return round2(saleTotal(sale) - saleCost(sale));
}

/** Sales summary for one calendar day, with a comparison to the previous day. */
export function dailySummary(state, dateIso = isoDate(), _now = new Date()) {
  const { from, to } = dayRange(dateIso);
  const prev = dayRange(isoDate(addDays(from, -1)));

  const todays = (state.sales || []).filter((s) => within(s.ts, from, to));
  const yesterdays = (state.sales || []).filter((s) => within(s.ts, prev.from, prev.to));

  const total = round2(todays.reduce((sum, s) => sum + saleTotal(s), 0));
  const prevTotal = round2(yesterdays.reduce((sum, s) => sum + saleTotal(s), 0));
  const profit = round2(todays.reduce((sum, s) => sum + saleProfit(s), 0));
  const items = todays.reduce(
    (sum, s) => sum + (s.items || []).reduce((n, i) => n + Number(i.qty || 0), 0),
    0,
  );
  const credit = round2(
    todays.filter((s) => s.payMode === 'credit').reduce((sum, s) => sum + saleTotal(s), 0),
  );
  const expenses = round2(
    (state.expenses || []).filter((e) => within(e.ts, from, to)).reduce((sum, e) => sum + Number(e.amount || 0), 0),
  );

  return {
    date: dateIso,
    total,
    profit,
    billCount: todays.length,
    itemCount: round2(items),
    credit,
    cashCollected: round2(total - credit),
    expenses,
    vsYesterday: round2(total - prevTotal),
    prevTotal,
  };
}

/** Best selling products by quantity (ties broken by revenue). */
export function bestSellers(state, { from, to, limit = 5 } = {}) {
  const range = from && to ? { from, to } : lastDays(30);
  const map = new Map();

  for (const sale of state.sales || []) {
    if (!within(sale.ts, range.from, range.to)) continue;
    for (const item of sale.items || []) {
      const key = item.productId || item.name;
      const row = map.get(key) || { productId: item.productId, name: item.name, qty: 0, revenue: 0, profit: 0 };
      row.qty = round2(row.qty + Number(item.qty || 0));
      row.revenue = round2(row.revenue + Number(item.price || 0) * Number(item.qty || 0));
      row.profit = round2(row.profit + (Number(item.price || 0) - Number(item.cost || 0)) * Number(item.qty || 0));
      map.set(key, row);
    }
  }

  return [...map.values()]
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, limit);
}

/** Products with stock on hand that have not sold within `days`. */
export function deadStock(state, { days = 30, now = new Date() } = {}) {
  const since = startOfDay(addDays(now, -days)).getTime();
  const lastSold = new Map();

  for (const sale of state.sales || []) {
    for (const item of sale.items || []) {
      const key = item.productId || item.name;
      const t = ts(sale.ts);
      if (!lastSold.has(key) || lastSold.get(key) < t) lastSold.set(key, t);
    }
  }

  return (state.products || [])
    .filter((p) => Number(p.qty || 0) > 0)
    .map((p) => {
      const last = lastSold.get(p.id) ?? null;
      return {
        id: p.id,
        name: p.name,
        qty: Number(p.qty || 0),
        unit: p.unit || '',
        lockedValue: round2(Number(p.qty || 0) * Number(p.cost || 0)),
        lastSoldAt: last,
        daysIdle: last ? daysBetween(last, now) : null,
      };
    })
    .filter((row) => row.lastSoldAt === null || row.lastSoldAt < since)
    .sort((a, b) => b.lockedValue - a.lockedValue);
}

export function lowStockItems(state) {
  const fallback = Number(state.shop?.lowStockDefault ?? 5);
  return (state.products || [])
    .map((p) => ({ ...p, threshold: Number(p.lowStockAt ?? fallback) }))
    .filter((p) => Number(p.qty || 0) <= p.threshold)
    .sort((a, b) => Number(a.qty) - Number(b.qty));
}

/** Items already expired or expiring within `days`. */
export function expiringItems(state, { days, now = new Date() } = {}) {
  const window = Number(days ?? state.shop?.expiryWarnDays ?? 14);
  return (state.products || [])
    .filter((p) => p.expiry)
    .map((p) => ({ ...p, daysLeft: daysBetween(now, new Date(`${p.expiry}T00:00:00`)) }))
    .filter((p) => p.daysLeft <= window)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Profit & loss for a period. */
export function profitAndLoss(state, { from, to } = {}) {
  const range = from && to ? { from, to } : lastDays(30);

  const sales = (state.sales || []).filter((s) => within(s.ts, range.from, range.to));
  const revenue = round2(sales.reduce((sum, s) => sum + saleTotal(s), 0));
  const cogs = round2(sales.reduce((sum, s) => sum + saleCost(s), 0));
  const grossProfit = round2(revenue - cogs);

  const expenses = round2(
    (state.expenses || []).filter((e) => within(e.ts, range.from, range.to)).reduce((sum, e) => sum + Number(e.amount || 0), 0),
  );
  const wasteValue = round2(
    (state.waste || []).filter((w) => within(w.ts, range.from, range.to)).reduce((sum, w) => sum + Number(w.value || 0), 0),
  );
  const netProfit = round2(grossProfit - expenses - wasteValue);

  return {
    from: ts(range.from),
    to: ts(range.to),
    revenue,
    cogs,
    grossProfit,
    expenses,
    wasteValue,
    netProfit,
    margin: revenue ? round2((netProfit / revenue) * 100) : 0,
    billCount: sales.length,
  };
}

/**
 * Average time taken to receive money on credit ("khata") sales.
 * Only settled credit sales count towards the average; unsettled ones are
 * reported separately so the shopkeeper sees what is still outstanding.
 */
export function avgPaymentReceivingDays(state, { now = new Date() } = {}) {
  const credit = (state.sales || []).filter((s) => s.payMode === 'credit');
  const settled = credit.filter((s) => s.settledAt);

  const totalDays = settled.reduce((sum, s) => sum + Math.max(0, (ts(s.settledAt) - ts(s.ts)) / DAY), 0);
  const pending = credit.filter((s) => !s.settledAt);

  return {
    avgDays: settled.length ? round2(totalDays / settled.length) : null,
    settledCount: settled.length,
    pendingCount: pending.length,
    pendingAmount: round2(pending.reduce((sum, s) => sum + saleTotal(s), 0)),
    oldestPendingDays: pending.length
      ? Math.max(...pending.map((s) => daysBetween(s.ts, now)))
      : 0,
  };
}

export function wasteSummary(state, { from, to } = {}) {
  const range = from && to ? { from, to } : lastDays(30);
  const rows = (state.waste || []).filter((w) => within(w.ts, range.from, range.to));
  const byReason = new Map();

  for (const w of rows) {
    const key = w.reason || 'other';
    const row = byReason.get(key) || { reason: key, qty: 0, value: 0, count: 0 };
    row.qty = round2(row.qty + Number(w.qty || 0));
    row.value = round2(row.value + Number(w.value || 0));
    row.count += 1;
    byReason.set(key, row);
  }

  return {
    totalValue: round2(rows.reduce((sum, w) => sum + Number(w.value || 0), 0)),
    entries: rows.length,
    byReason: [...byReason.values()].sort((a, b) => b.value - a.value),
    recent: [...rows].sort((a, b) => ts(b.ts) - ts(a.ts)).slice(0, 10),
  };
}

export function recurringExpenses(state) {
  const rows = (state.expenses || []).filter((e) => e.recurring);
  const byLabel = new Map();

  for (const e of rows) {
    const key = e.label || 'Other';
    const row = byLabel.get(key) || { label: key, monthly: 0, count: 0, lastTs: 0 };
    row.monthly = round2(row.monthly + Number(e.amount || 0));
    row.count += 1;
    row.lastTs = Math.max(row.lastTs, ts(e.ts));
    byLabel.set(key, row);
  }

  const list = [...byLabel.values()]
    .map((r) => ({ ...r, monthly: round2(r.monthly / Math.max(1, r.count)) }))
    .sort((a, b) => b.monthly - a.monthly);

  return { list, monthlyTotal: round2(list.reduce((sum, r) => sum + r.monthly, 0)) };
}

/**
 * Which part of the month sells more — "people buy groceries at the start of
 * the month". Buckets: days 1-10, 11-20, 21-end.
 */
export function monthPartTrend(state, { months = 3, now = new Date() } = {}) {
  const from = startOfDay(new Date(now.getFullYear(), now.getMonth() - (months - 1), 1));
  const buckets = [
    { key: 'start', label: 'Days 1–10', revenue: 0, bills: 0, days: new Set() },
    { key: 'mid', label: 'Days 11–20', revenue: 0, bills: 0, days: new Set() },
    { key: 'end', label: 'Days 21–end', revenue: 0, bills: 0, days: new Set() },
  ];

  for (const sale of state.sales || []) {
    const d = new Date(ts(sale.ts));
    if (d < from) continue;
    const dom = d.getDate();
    const bucket = dom <= 10 ? buckets[0] : dom <= 20 ? buckets[1] : buckets[2];
    bucket.revenue = round2(bucket.revenue + saleTotal(sale));
    bucket.bills += 1;
    bucket.days.add(isoDate(d));
  }

  const result = buckets.map((b) => ({
    key: b.key,
    label: b.label,
    revenue: b.revenue,
    bills: b.bills,
    activeDays: b.days.size,
    avgPerDay: b.days.size ? round2(b.revenue / b.days.size) : 0,
  }));

  const peak = result.reduce((best, b) => (b.avgPerDay > (best?.avgPerDay ?? -1) ? b : best), null);
  return { buckets: result, peak, months };
}

/** Money owed to each vendor, oldest-first. */
export function vendorDues(state) {
  return (state.vendors || [])
    .map((v) => {
      const purchases = (state.purchases || []).filter((p) => p.vendorId === v.id);
      const payments = (state.vendorPayments || []).filter((p) => p.vendorId === v.id);
      const billed = round2(purchases.reduce((sum, p) => sum + Number(p.amount || 0), 0));
      const paid = round2(
        purchases.reduce((sum, p) => sum + Number(p.paid || 0), 0) +
          payments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
      );
      const due = round2(Math.max(0, billed - paid));
      const overdue = purchases
        .filter((p) => p.dueDate && round2(Number(p.amount || 0) - Number(p.paid || 0)) > 0)
        .map((p) => p.dueDate)
        .sort();

      return {
        ...v,
        billed,
        paid,
        due,
        purchaseCount: purchases.length,
        oldestDueDate: overdue[0] || null,
        lastPurchaseTs: purchases.length ? Math.max(...purchases.map((p) => ts(p.ts))) : null,
      };
    })
    .sort((a, b) => b.due - a.due);
}

/** Full ledger for one vendor: purchases and payments merged, newest first. */
export function vendorLedger(state, vendorId) {
  const purchases = (state.purchases || [])
    .filter((p) => p.vendorId === vendorId)
    .map((p) => ({
      type: 'purchase',
      id: p.id,
      ts: ts(p.ts),
      amount: Number(p.amount || 0),
      paid: Number(p.paid || 0),
      dueDate: p.dueDate || null,
      note: p.note || '',
    }));

  const payments = (state.vendorPayments || [])
    .filter((p) => p.vendorId === vendorId)
    .map((p) => ({ type: 'payment', id: p.id, ts: ts(p.ts), amount: Number(p.amount || 0), note: p.note || '' }));

  return [...purchases, ...payments].sort((a, b) => b.ts - a.ts);
}

/** Cash position: opening float + money received - money paid out. */
export function cashInHand(state, { now = new Date() } = {}) {
  const opening = Number(state.shop?.openingCash || 0);

  const received = round2(
    (state.sales || []).reduce((sum, s) => {
      if (s.payMode === 'credit') return sum + (s.settledAt ? saleTotal(s) : 0);
      return sum + saleTotal(s);
    }, 0),
  );
  const paidVendors = round2(
    (state.purchases || []).reduce((sum, p) => sum + Number(p.paid || 0), 0) +
      (state.vendorPayments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0),
  );
  const expenses = round2((state.expenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0));

  const today = dailySummary(state, isoDate(now));
  return {
    balance: round2(opening + received - paidVendors - expenses),
    received,
    paidVendors,
    expenses,
    todayChange: round2(today.cashCollected - today.expenses),
  };
}

/** Everything the dashboard needs, in one pass. */
export function dashboard(state, { now = new Date() } = {}) {
  const today = dailySummary(state, isoDate(now), now);
  const low = lowStockItems(state);
  const expiring = expiringItems(state, { now });
  return {
    today,
    cash: cashInHand(state, { now }),
    lowStock: low,
    expiring,
    expired: expiring.filter((p) => p.daysLeft < 0),
    alertCount: low.length + expiring.length,
    bestSellers: bestSellers(state, { ...lastDays(7, now), limit: 3 }),
  };
}
