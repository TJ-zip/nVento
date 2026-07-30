// Voice / free-text entry parser.
//
// Turns a spoken sentence such as
//   "Twenty Amul Butter, expiring 15 March 2027"
//   "sold 3 Parle G at 10 rupees"
// into a structured draft the user confirms before saving.
//
// Pure functions only — no DOM, no browser APIs — so this is unit tested.

const ONES = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19,
};

const TENS = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9,
  sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
  dec: 12, december: 12,
};

const UNITS = {
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
  l: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  ml: 'ml',
  packet: 'packet', packets: 'packet', pkt: 'packet', pack: 'packet', packs: 'packet',
  box: 'box', boxes: 'box', carton: 'box', cartons: 'box',
  dozen: 'dozen', dozens: 'dozen',
  piece: 'pcs', pieces: 'pcs', pcs: 'pcs', pc: 'pcs', unit: 'pcs', units: 'pcs',
  bottle: 'bottle', bottles: 'bottle',
};

const SALE_WORDS = /\b(sold|sale|sell|selling|bech|becha|bechi|bika)\b/;
const STOCK_WORDS = /\b(add|added|stock|purchase|purchased|bought|buy|aaya|aayi|khareeda|kharida|received)\b/;

const NOISE_WORDS = new Set([
  'add', 'added', 'stock', 'to', 'in', 'the', 'of', 'a', 'an', 'and', 'please',
  'sold', 'sale', 'sell', 'selling', 'purchase', 'purchased', 'bought', 'buy',
  'received', 'today', 'new', 'item', 'items', 'product', 'entry', 'record',
]);

/** "twenty five" -> 25 ; returns null when no number words are present. */
export function wordsToNumber(text) {
  const tokens = String(text).toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let seen = false;

  for (const token of tokens) {
    if (token === 'and') continue;
    if (token in ONES) { current += ONES[token]; seen = true; continue; }
    if (token in TENS) { current += TENS[token]; seen = true; continue; }
    if (token === 'hundred') { current = (current || 1) * 100; seen = true; continue; }
    if (token === 'thousand') { total += (current || 1) * 1000; current = 0; seen = true; continue; }
    return seen ? total + current : null;
  }
  return seen ? total + current : null;
}

const NUMBER_WORD_RE = new RegExp(
  `\\b(?:${[...Object.keys(ONES), ...Object.keys(TENS), 'hundred', 'thousand']
    .sort((a, b) => b.length - a.length)
    .join('|')})` +
  `(?:[\\s-]+(?:${[...Object.keys(ONES), ...Object.keys(TENS), 'hundred', 'thousand', 'and']
    .sort((a, b) => b.length - a.length)
    .join('|')}))*\\b`,
  'gi',
);

/** Replace spelled-out numbers in a sentence with digits. */
export function normalizeNumbers(text) {
  return String(text).replace(NUMBER_WORD_RE, (match) => {
    const value = wordsToNumber(match);
    return value === null ? match : String(value);
  });
}

function twoDigitYear(y) {
  const n = Number(y);
  if (n >= 100) return n;
  return n < 70 ? 2000 + n : 1900 + n;
}

function buildIso(year, month, day) {
  if (!year || !month || !day) return '';
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

/**
 * Find a date inside a phrase. Supports:
 *   "15 March 2027", "March 2027", "15/03/2027", "15-3-27", "2027-03-15", "in 20 days"
 * Returns { iso, matchedText } or null.
 */
export function extractDate(text, now = new Date()) {
  const s = String(text);

  const ymd = s.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (ymd) {
    return { iso: buildIso(Number(ymd[1]), Number(ymd[2]), Number(ymd[3])), matchedText: ymd[0] };
  }

  const dmy = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (dmy) {
    return {
      iso: buildIso(twoDigitYear(dmy[3]), Number(dmy[2]), Number(dmy[1])),
      matchedText: dmy[0],
    };
  }

  const monthNames = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

  const dMonY = s.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})\\.?\\s*,?\\s*(\\d{2,4})?\\b`, 'i'));
  if (dMonY) {
    const month = MONTHS[dMonY[2].toLowerCase()];
    const year = dMonY[3] ? twoDigitYear(dMonY[3]) : now.getFullYear();
    return { iso: buildIso(year, month, Number(dMonY[1])), matchedText: dMonY[0] };
  }

  // "March 2027" -> last day of that month is the safe expiry assumption.
  // Checked before "March 15 2027" so a bare 4-digit year is never read as a day.
  const monY = s.match(new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{4})\\b`, 'i'));
  if (monY) {
    const month = MONTHS[monY[1].toLowerCase()];
    const year = Number(monY[2]);
    const lastDay = new Date(year, month, 0).getDate();
    return { iso: buildIso(year, month, lastDay), matchedText: monY[0] };
  }

  const monDY = s.match(new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?\\s*,?\\s*(\\d{2,4})?\\b`, 'i'));
  if (monDY) {
    const month = MONTHS[monDY[1].toLowerCase()];
    const year = monDY[3] ? twoDigitYear(monDY[3]) : now.getFullYear();
    return { iso: buildIso(year, month, Number(monDY[2])), matchedText: monDY[0] };
  }

  const inDays = s.match(/\bin\s+(\d{1,3})\s+days?\b/i);
  if (inDays) {
    const d = new Date(now);
    d.setDate(d.getDate() + Number(inDays[1]));
    return { iso: buildIso(d.getFullYear(), d.getMonth() + 1, d.getDate()), matchedText: inDays[0] };
  }

  return null;
}

function titleCase(text) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length <= 2 && w === w.toLowerCase() ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

/**
 * Parse an utterance into a draft entry.
 *
 * @returns {{
 *   ok: boolean, intent: 'stock'|'sale', transcript: string,
 *   name: string, qty: number|null, unit: string, price: number|null,
 *   expiry: string, missing: string[]
 * }}
 */
export function parseEntry(rawText, { now = new Date(), defaultIntent = 'stock' } = {}) {
  const transcript = String(rawText || '').trim();
  if (!transcript) {
    return {
      ok: false, intent: defaultIntent, transcript, name: '', qty: null,
      unit: '', price: null, expiry: '', missing: ['name', 'qty'],
    };
  }

  let text = normalizeNumbers(
    transcript
      .replace(/[₹]/g, ' rs ')
      .replace(/\brupees?\b/gi, ' rs ')
      .replace(/\s+/g, ' '),
  );

  const lower = text.toLowerCase();
  let intent = defaultIntent;
  if (SALE_WORDS.test(lower)) intent = 'sale';
  else if (STOCK_WORDS.test(lower)) intent = 'stock';

  // Expiry — pull the date out before quantity parsing so its digits are ignored.
  let expiry = '';
  const expiryPhrase = text.match(/\b(?:expiry|expiring|expires|expire|best before|bb)\b[^,;]*/i);
  if (expiryPhrase) {
    const found = extractDate(expiryPhrase[0], now);
    if (found) {
      expiry = found.iso;
      text = text.replace(expiryPhrase[0], ' ');
    } else {
      text = text.replace(/\b(?:expiry|expiring|expires|expire|best before|bb)\b/i, ' ');
    }
  }

  // Price — "at 10 rs", "for 45", "rs 45", "45 rs", "@ 12.5", "price 30"
  let price = null;
  const pricePatterns = [
    /\b(?:at|for|@|price|rate|mrp)\s*rs?\s*(\d+(?:\.\d+)?)/i,
    /\brs\s*(\d+(?:\.\d+)?)/i,
    /\b(\d+(?:\.\d+)?)\s*rs\b/i,
  ];
  for (const pattern of pricePatterns) {
    const m = text.match(pattern);
    if (m) {
      price = Number(m[1]);
      text = text.replace(m[0], ' ');
      break;
    }
  }
  text = text.replace(/\brs\b/gi, ' ');

  // Quantity + optional unit.
  let qty = null;
  let unit = '';
  const unitNames = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
  const qtyMatch =
    text.match(new RegExp(`\\b(\\d+(?:\\.\\d+)?)\\s*(${unitNames})\\b`, 'i')) ||
    text.match(/\b(\d+(?:\.\d+)?)\b/);
  if (qtyMatch) {
    qty = Number(qtyMatch[1]);
    if (qtyMatch[2]) unit = UNITS[qtyMatch[2].toLowerCase()] || '';
    text = text.replace(qtyMatch[0], ' ');
  }

  // Whatever is left is the product name.
  const name = titleCase(
    text
      .replace(/[.,;:!?]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !NOISE_WORDS.has(w.toLowerCase()))
      .join(' ')
      .trim(),
  );

  const missing = [];
  if (!name) missing.push('name');
  if (qty === null || Number.isNaN(qty)) missing.push('qty');

  return {
    ok: missing.length === 0,
    intent,
    transcript,
    name,
    qty: qty === null || Number.isNaN(qty) ? null : qty,
    unit,
    price,
    expiry,
    missing,
  };
}
