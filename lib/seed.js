// Demo data for the prototype.
//
// Generated relative to "today" so every report has something meaningful to
// show the first time a shopkeeper opens the app. Reset from More > Data.

import { round2, isoDate, addDays } from './format.js';

const DAY = 86400000;

function at(daysAgo, hour = 11, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

export function buildSeed() {
  const rand = seededRandom(20260730);

  const vendors = [
    { id: 'ven_sharma', name: 'Sharma Traders', phone: '9876543210', note: 'Grocery wholesale, Azadpur', createdAt: at(120) },
    { id: 'ven_dairy', name: 'Gokul Dairy Supply', phone: '9812345678', note: 'Milk, paneer, butter — daily 6am', createdAt: at(110) },
    { id: 'ven_snacks', name: 'Balaji Snacks Distributor', phone: '9900112233', note: 'Chips and namkeen, weekly', createdAt: at(90) },
    { id: 'ven_home', name: 'Deepak Home Care', phone: '9765432109', note: 'Soaps, detergent', createdAt: at(60) },
  ];

  const products = [
    { id: 'prd_atta', name: 'Aashirvaad Atta 5kg', unit: 'packet', qty: 14, cost: 235, price: 265, lowStockAt: 5, expiry: isoDate(addDays(new Date(), 210)), vendorId: 'ven_sharma' },
    { id: 'prd_rice', name: 'India Gate Basmati 1kg', unit: 'packet', qty: 22, cost: 118, price: 140, lowStockAt: 6, expiry: '', vendorId: 'ven_sharma' },
    { id: 'prd_salt', name: 'Tata Salt 1kg', unit: 'packet', qty: 5, cost: 22, price: 28, lowStockAt: 10, expiry: '', vendorId: 'ven_sharma' },
    { id: 'prd_sugar', name: 'Sugar (loose)', unit: 'kg', qty: 31, cost: 42, price: 50, lowStockAt: 10, expiry: '', vendorId: 'ven_sharma' },
    { id: 'prd_butter', name: 'Amul Butter 500g', unit: 'packet', qty: 20, cost: 255, price: 285, lowStockAt: 6, expiry: isoDate(addDays(new Date(), 25)), vendorId: 'ven_dairy' },
    { id: 'prd_milk', name: 'Mother Dairy Milk 1L', unit: 'packet', qty: 18, cost: 62, price: 68, lowStockAt: 12, expiry: isoDate(addDays(new Date(), 1)), vendorId: 'ven_dairy' },
    { id: 'prd_curd', name: 'Mother Dairy Curd 400g', unit: 'packet', qty: 9, cost: 38, price: 45, lowStockAt: 8, expiry: isoDate(addDays(new Date(), -1)), vendorId: 'ven_dairy' },
    { id: 'prd_bread', name: 'Britannia Bread', unit: 'packet', qty: 11, cost: 32, price: 40, lowStockAt: 6, expiry: isoDate(addDays(new Date(), 2)), vendorId: 'ven_dairy' },
    { id: 'prd_parleg', name: 'Parle-G Biscuit', unit: 'packet', qty: 64, cost: 8, price: 10, lowStockAt: 20, expiry: isoDate(addDays(new Date(), 150)), vendorId: 'ven_snacks' },
    { id: 'prd_lays', name: 'Lays Magic Masala', unit: 'packet', qty: 40, cost: 14, price: 20, lowStockAt: 15, expiry: isoDate(addDays(new Date(), 70)), vendorId: 'ven_snacks' },
    { id: 'prd_maggi', name: 'Maggi Noodles 70g', unit: 'packet', qty: 52, cost: 11, price: 14, lowStockAt: 20, expiry: isoDate(addDays(new Date(), 180)), vendorId: 'ven_snacks' },
    { id: 'prd_soap', name: 'Lifebuoy Soap', unit: 'pcs', qty: 26, cost: 26, price: 34, lowStockAt: 10, expiry: '', vendorId: 'ven_home' },
    { id: 'prd_surf', name: 'Surf Excel 1kg', unit: 'packet', qty: 12, cost: 118, price: 140, lowStockAt: 5, expiry: '', vendorId: 'ven_home' },
    { id: 'prd_phenyl', name: 'Floor Cleaner 500ml', unit: 'bottle', qty: 7, cost: 78, price: 99, lowStockAt: 4, expiry: '', vendorId: 'ven_home' },
    { id: 'prd_agarbatti', name: 'Cycle Agarbatti', unit: 'packet', qty: 18, cost: 30, price: 40, lowStockAt: 6, expiry: '', vendorId: 'ven_sharma' },
    { id: 'prd_pickle', name: 'Mango Pickle 1kg', unit: 'packet', qty: 6, cost: 145, price: 180, lowStockAt: 3, expiry: isoDate(addDays(new Date(), 320)), vendorId: 'ven_sharma' },
  ].map((p) => ({ ...p, createdAt: at(100), updatedAt: at(1) }));

  // Fast movers sell most days; slow movers rarely. Two products never sell,
  // so the dead-stock report has real entries.
  const salesPlan = [
    { id: 'prd_milk', chance: 0.95, min: 3, max: 9 },
    { id: 'prd_bread', chance: 0.8, min: 1, max: 5 },
    { id: 'prd_parleg', chance: 0.9, min: 4, max: 14 },
    { id: 'prd_maggi', chance: 0.75, min: 2, max: 8 },
    { id: 'prd_lays', chance: 0.7, min: 2, max: 7 },
    { id: 'prd_atta', chance: 0.45, min: 1, max: 3, monthStartBoost: true },
    { id: 'prd_rice', chance: 0.4, min: 1, max: 3, monthStartBoost: true },
    { id: 'prd_sugar', chance: 0.5, min: 1, max: 4, monthStartBoost: true },
    { id: 'prd_butter', chance: 0.35, min: 1, max: 2 },
    { id: 'prd_curd', chance: 0.4, min: 1, max: 3 },
    { id: 'prd_soap', chance: 0.3, min: 1, max: 3 },
    { id: 'prd_surf', chance: 0.25, min: 1, max: 2, monthStartBoost: true },
    { id: 'prd_salt', chance: 0.3, min: 1, max: 2 },
    { id: 'prd_agarbatti', chance: 0.12, min: 1, max: 2 },
  ];

  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  const sales = [];

  for (let daysAgo = 89; daysAgo >= 0; daysAgo -= 1) {
    const day = new Date(at(daysAgo));
    const dom = day.getDate();
    const monthStart = dom <= 10;
    const bills = 2 + Math.floor(rand() * (monthStart ? 4 : 3));

    for (let b = 0; b < bills; b += 1) {
      const lines = [];
      for (const plan of salesPlan) {
        const chance = plan.monthStartBoost && monthStart ? plan.chance * 1.8 : plan.chance;
        if (rand() > chance / bills) continue;
        const product = byId[plan.id];
        const qty = plan.min + Math.floor(rand() * (plan.max - plan.min + 1));
        lines.push({
          productId: product.id,
          name: product.name,
          unit: product.unit,
          qty,
          price: product.price,
          cost: product.cost,
        });
      }
      if (!lines.length) continue;

      const roll = rand();
      const payMode = roll > 0.88 ? 'credit' : roll > 0.5 ? 'upi' : 'cash';
      const ts = at(daysAgo, 9 + Math.floor(rand() * 11), Math.floor(rand() * 60));
      const total = round2(lines.reduce((sum, l) => sum + l.price * l.qty, 0));

      // Most khata (credit) bills get settled after a few days.
      let settledAt = ts;
      if (payMode === 'credit') {
        const settleAfter = 2 + Math.floor(rand() * 12);
        const settledTs = ts + settleAfter * DAY;
        settledAt = settledTs <= Date.now() && rand() > 0.25 ? settledTs : null;
      }

      const creditNames = ['Ramesh ji', 'Sunita Devi', 'Anil Kumar', 'Mehta Sahab', 'Pooja'];
      const creditPhones = ['9811100011', '9822200022', '9833300033', '9844400044', '9855500055'];
      const nameIndex = Math.floor(rand() * creditNames.length);

      sales.push({
        id: `sal_${daysAgo}_${b}`,
        ts,
        items: lines,
        total,
        payMode,
        customerName: payMode === 'credit' ? creditNames[nameIndex] : '',
        customerPhone: payMode === 'credit' ? creditPhones[nameIndex] : '',
        settledAt,
      });
    }
  }

  const purchases = [
    { id: 'pur_1', vendorId: 'ven_sharma', ts: at(28), amount: 18400, paid: 18400, dueDate: '', note: 'Monthly grocery lot' },
    { id: 'pur_2', vendorId: 'ven_sharma', ts: at(9), amount: 16250, paid: 6000, dueDate: isoDate(addDays(new Date(), -2)), note: 'Atta, rice, sugar' },
    { id: 'pur_3', vendorId: 'ven_dairy', ts: at(6), amount: 7400, paid: 7400, dueDate: '', note: 'Weekly dairy' },
    { id: 'pur_4', vendorId: 'ven_dairy', ts: at(2), amount: 6980, paid: 2000, dueDate: isoDate(addDays(new Date(), 3)), note: 'Butter + curd + milk' },
    { id: 'pur_5', vendorId: 'ven_snacks', ts: at(12), amount: 9300, paid: 9300, dueDate: '', note: 'Chips and namkeen' },
    { id: 'pur_6', vendorId: 'ven_snacks', ts: at(4), amount: 8100, paid: 0, dueDate: isoDate(addDays(new Date(), 6)), note: 'Festival stock' },
    { id: 'pur_7', vendorId: 'ven_home', ts: at(16), amount: 5400, paid: 5400, dueDate: '', note: 'Soap, detergent' },
  ];

  const vendorPayments = [
    { id: 'vpy_1', vendorId: 'ven_sharma', ts: at(5), amount: 4000, note: 'UPI part payment' },
    { id: 'vpy_2', vendorId: 'ven_home', ts: at(10), amount: 0, note: '' },
  ].filter((p) => p.amount > 0);

  const expenses = [
    { id: 'exp_rent', ts: at(29), label: 'Shop rent', amount: 12000, recurring: true },
    { id: 'exp_rent2', ts: at(59), label: 'Shop rent', amount: 12000, recurring: true },
    { id: 'exp_power', ts: at(24), label: 'Electricity', amount: 2450, recurring: true },
    { id: 'exp_power2', ts: at(54), label: 'Electricity', amount: 2180, recurring: true },
    { id: 'exp_staff', ts: at(29), label: 'Helper salary', amount: 8000, recurring: true },
    { id: 'exp_staff2', ts: at(59), label: 'Helper salary', amount: 8000, recurring: true },
    { id: 'exp_net', ts: at(20), label: 'Internet', amount: 700, recurring: true },
    { id: 'exp_misc1', ts: at(7), label: 'Delivery auto fare', amount: 350, recurring: false },
    { id: 'exp_misc2', ts: at(2), label: 'Packing covers', amount: 480, recurring: false },
  ];

  const waste = [
    { id: 'wst_1', ts: at(11), productId: 'prd_milk', name: 'Mother Dairy Milk 1L', qty: 4, reason: 'expired', value: 248 },
    { id: 'wst_2', ts: at(6), productId: 'prd_bread', name: 'Britannia Bread', qty: 3, reason: 'expired', value: 96 },
    { id: 'wst_3', ts: at(3), productId: 'prd_lays', name: 'Lays Magic Masala', qty: 5, reason: 'damaged', value: 70 },
    { id: 'wst_4', ts: at(1), productId: 'prd_curd', name: 'Mother Dairy Curd 400g', qty: 2, reason: 'expired', value: 76 },
  ];

  return {
    version: 1,
    shop: {
      name: 'Sri Balaji Kirana Store',
      owner: 'Ramesh',
      phone: '9876500000',
      openingCash: 5000,
      lowStockDefault: 5,
      expiryWarnDays: 14,
      voiceLang: 'en-IN',
    },
    products,
    sales,
    vendors,
    purchases,
    vendorPayments,
    expenses,
    waste,
  };
}
