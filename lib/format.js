// Formatting helpers. Pure functions, no DOM access.

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const INR2 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format a number as Indian rupees. Whole rupees by default. */
export function money(value, { paise = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0';
  return paise ? INR2.format(n) : INR.format(Math.round(n));
}

/** Signed money, used for deltas such as "+₹1,100 vs yesterday". */
export function moneyDelta(value) {
  const n = Number(value) || 0;
  const sign = n > 0 ? '+' : n < 0 ? '-' : '';
  return sign + money(Math.abs(n));
}

export function number(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n);
}

/** ISO date string (YYYY-MM-DD) for a Date or timestamp, in local time. */
export function isoDate(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfDay(input = new Date()) {
  const d = input instanceof Date ? new Date(input) : new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(input, days) {
  const d = input instanceof Date ? new Date(input) : new Date(input);
  d.setDate(d.getDate() + days);
  return d;
}

/** Whole days from `from` to `to` (can be negative). */
export function daysBetween(from, to) {
  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime();
  return Math.round((b - a) / 86400000);
}

/** "15 Mar 2027" */
export function shortDate(input) {
  if (!input) return '';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "Today", "Tomorrow", "in 3 days", "5 days ago" — relative to `now`. */
export function relativeDay(input, now = new Date()) {
  if (!input) return '';
  const diff = daysBetween(now, input);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1) return `in ${diff} days`;
  return `${Math.abs(diff)} days ago`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Round to 2 decimals to avoid float noise in money maths. */
export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

/** Digits-only phone number with country code, for wa.me links. */
export function waPhone(phone, defaultCode = '91') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return defaultCode + digits;
  if (digits.startsWith('0') && digits.length === 11) return defaultCode + digits.slice(1);
  // Anything shorter than a full international number would open a broken
  // WhatsApp chat, so treat it as unusable and let the UI disable the button.
  if (digits.length < 11 || digits.length > 15) return '';
  return digits;
}
