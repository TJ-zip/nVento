import { el, icon, sheet, field, toast, listCard, emptyState, sectionHead, statCard, confirmSheet } from '../dom.js';
import { getState, recordSale, settleCreditSale, deleteSale } from '../../lib/store.js';
import { dailySummary, saleTotal, avgPaymentReceivingDays } from '../../lib/reports.js';
import { money, isoDate, round2, relativeDay } from '../../lib/format.js';
import { customerReminderText, waLink } from '../../lib/whatsapp.js';

/** Quick billing sheet: search, tap to add, set payment mode, save. */
export function openSellSheet({ onSaved } = {}) {
  const state = getState();
  const lines = new Map(); // productId -> { product, qty, price }
  let payMode = 'cash';

  const searchInput = el('input', {
    type: 'search',
    placeholder: 'Search item…',
    'aria-label': 'Search items to add to the bill',
    autofocus: true,
    oninput: () => renderResults(),
  });

  const results = el('div', { class: 'card pad-0 mt-2', style: 'max-height:34vh;overflow-y:auto' });
  const basket = el('div', { class: 'stack mt-4' });
  const totalRow = el('div', { class: 'kv total' }, [el('span', { class: 'k' }, 'Total'), el('span', { class: 'v' }, money(0))]);

  const customerName = el('input', { type: 'text', placeholder: 'Customer name', 'aria-label': 'Customer name' });
  const customerPhone = el('input', { type: 'tel', inputmode: 'numeric', placeholder: '10-digit number', 'aria-label': 'Customer WhatsApp number' });
  const customerBlock = el('div', { class: 'grid-2 hidden' }, [
    field('Khata name', customerName),
    field('WhatsApp number', customerPhone, 'For payment reminders'),
  ]);

  const payButtons = [
    { key: 'cash', label: 'Cash' },
    { key: 'upi', label: 'UPI' },
    { key: 'credit', label: 'Khata' },
  ].map((option) =>
    el(
      'button',
      {
        type: 'button',
        dataset: { key: option.key },
        'aria-pressed': String(option.key === payMode),
        onclick: () => {
          payMode = option.key;
          for (const b of payButtons) b.setAttribute('aria-pressed', String(b.dataset.key === payMode));
          customerBlock.classList.toggle('hidden', payMode !== 'credit');
        },
      },
      option.label,
    ),
  );

  function renderResults() {
    const needle = searchInput.value.trim().toLowerCase();
    const items = state.products
      .filter((p) => (needle ? p.name.toLowerCase().includes(needle) : true))
      .sort((a, b) => (b.lastSoldAt || 0) - (a.lastSoldAt || 0))
      .slice(0, needle ? 20 : 8);

    results.replaceChildren(
      items.length
        ? el(
            'ul',
            { class: 'list' },
            items.map((p) =>
              el(
                'li',
                {},
                el('button', { class: 'item', type: 'button', onclick: () => addLine(p) }, [
                  el('span', { class: 'grow' }, [
                    el('div', { class: 'title truncate' }, p.name),
                    el('div', { class: 'meta' }, `${p.qty} ${p.unit || ''} in stock`),
                  ]),
                  el('span', { class: 'strong' }, money(p.price)),
                  el('span', { class: 'chev' }, '+'),
                ]),
              ),
            ),
          )
        : el('p', { class: 'empty small' }, 'No item matches that name.'),
    );
  }

  function addLine(product) {
    const existing = lines.get(product.id);
    if (existing) existing.qty = round2(existing.qty + 1);
    else lines.set(product.id, { product, qty: 1, price: Number(product.price || 0) });
    searchInput.value = '';
    renderResults();
    renderBasket();
  }

  function renderBasket() {
    if (!lines.size) {
      basket.replaceChildren(el('p', { class: 'small muted' }, 'Tap an item above to start the bill.'));
      totalRow.querySelector('.v').textContent = money(0);
      saveButton.disabled = true;
      return;
    }
    saveButton.disabled = false;

    const rows = [...lines.values()].map(({ product, qty, price }) =>
      el('div', { class: 'row', style: 'padding:8px 0' }, [
        el('span', { class: 'grow' }, [
          el('div', { class: 'truncate strong' }, product.name),
          el('div', { class: 'tiny muted' }, `${money(price)} × ${qty} ${product.unit || ''}`),
        ]),
        el('button', {
          class: 'qty-btn',
          type: 'button',
          'aria-label': `Reduce ${product.name}`,
          onclick: () => {
            const line = lines.get(product.id);
            line.qty = round2(line.qty - 1);
            if (line.qty <= 0) lines.delete(product.id);
            renderBasket();
          },
        }, '−'),
        el('span', { style: 'min-width:28px;text-align:center', 'aria-live': 'polite' }, String(qty)),
        el('button', {
          class: 'qty-btn',
          type: 'button',
          'aria-label': `Add one more ${product.name}`,
          onclick: () => {
            lines.get(product.id).qty = round2(qty + 1);
            renderBasket();
          },
        }, '+'),
      ]),
    );

    basket.replaceChildren(...rows);
    const total = round2([...lines.values()].reduce((sum, l) => sum + l.price * l.qty, 0));
    totalRow.querySelector('.v').textContent = money(total);
  }

  const saveButton = el(
    'button',
    {
      class: 'btn primary',
      type: 'button',
      disabled: true,
      onclick: () => {
        if (payMode === 'credit' && !customerName.value.trim()) {
          toast('Add a name for the khata entry.');
          customerName.focus();
          return;
        }
        const sale = recordSale({
          items: [...lines.values()].map((l) => ({ productId: l.product.id, qty: l.qty, price: l.price })),
          payMode,
          customerName: customerName.value,
          customerPhone: customerPhone.value,
        });
        if (!sale) {
          toast('Could not save the bill. Please try again.');
          return;
        }
        handle.close({ silent: true });
        toast(`Bill saved — ${money(sale.total)}`);
        if (typeof onSaved === 'function') onSaved();
      },
    },
    [icon('check', { size: 18 }), 'Save bill'],
  );

  const handle = sheet({
    title: 'New sale',
    body: el('div', {}, [
      searchInput,
      results,
      basket,
      el('div', { class: 'mt-4' }, totalRow),
      el('div', { class: 'mt-4' }, el('div', { class: 'seg' }, payButtons)),
      customerBlock,
    ]),
    actions: [saveButton],
  });

  renderResults();
  renderBasket();
  return handle;
}

/** The "Sell" tab: today's bills and pending khata. */
export function renderSell({ refresh }) {
  const state = getState();
  const today = dailySummary(state, isoDate());
  const credit = avgPaymentReceivingDays(state);

  const head = el('header', { class: 'page-head' }, [
    el('div', {}, [el('h1', {}, 'Sales'), el('p', { class: 'sub' }, 'Today’s billing and khata')]),
  ]);

  const stats = el('div', { class: 'grid-2' }, [
    statCard({ label: 'Today', value: money(today.total), delta: `${today.billCount} bills · ${today.itemCount} items` }),
    statCard({ label: 'Profit today', value: money(today.profit), delta: today.credit ? `${money(today.credit)} on khata` : 'All settled' }),
  ]);

  const newSale = el(
    'button',
    { class: 'btn primary block mt-4', type: 'button', onclick: () => openSellSheet({ onSaved: refresh }) },
    [icon('cart', { size: 18 }), 'New sale'],
  );

  const todaysBills = state.sales
    .filter((s) => new Date(s.ts).toDateString() === new Date().toDateString())
    .sort((a, b) => b.ts - a.ts);

  const billsSection = el('section', { class: 'section' }, [
    sectionHead('Today’s bills'),
    todaysBills.length
      ? listCard(
          todaysBills.map((s) =>
            el('div', { class: 'item' }, [
              el('span', { class: 'grow' }, [
                el('div', { class: 'title truncate' }, (s.items || []).map((i) => `${i.qty} × ${i.name}`).join(', ')),
                el('div', { class: 'meta' }, `${new Date(s.ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · ${s.payMode === 'credit' ? `Khata — ${s.customerName || 'unnamed'}` : s.payMode.toUpperCase()}`),
              ]),
              el('span', { class: 'strong' }, money(saleTotal(s))),
              el('button', {
                class: 'icon-btn',
                type: 'button',
                'aria-label': `Delete bill of ${money(saleTotal(s))}`,
                onclick: async () => {
                  const ok = await confirmSheet({
                    title: 'Delete this bill?',
                    message: 'The items will go back into stock.',
                    confirmLabel: 'Delete',
                    danger: true,
                  });
                  if (ok) {
                    deleteSale(s.id);
                    toast('Bill deleted, stock restored.');
                    refresh();
                  }
                },
              }, icon('trash', { size: 18 })),
            ]),
          ),
        )
      : emptyState('No bills yet today', 'Every sale you record here updates stock and reports automatically.'),
  ]);

  const pending = state.sales
    .filter((s) => s.payMode === 'credit' && !s.settledAt)
    .sort((a, b) => a.ts - b.ts);

  const khataSection = el('section', { class: 'section' }, [
    sectionHead('Khata pending'),
    credit.avgDays != null
      ? el('p', { class: 'tiny muted', style: 'margin-bottom:8px' }, `Customers usually pay in ${credit.avgDays} days. ${money(credit.pendingAmount)} is still outstanding.`)
      : null,
    pending.length
      ? listCard(
          pending.map((s) => {
            const amount = saleTotal(s);
            const days = Math.max(0, Math.round((Date.now() - s.ts) / 86400000));
            const link = waLink(
              s.customerPhone,
              customerReminderText({
                shopName: state.shop.name,
                customerName: s.customerName,
                amount,
                sinceDays: days,
              }),
            );
            return el('div', { class: 'item' }, [
              el('span', { class: 'grow' }, [
                el('div', { class: 'title truncate' }, s.customerName || 'Unnamed khata'),
                el('div', { class: 'meta' }, `${money(amount)} · ${relativeDay(s.ts)}`),
              ]),
              link
                ? el('a', { class: 'btn sm', href: link, target: '_blank', rel: 'noopener', 'aria-label': `Send WhatsApp reminder to ${s.customerName || 'customer'}` }, [
                    icon('whatsapp', { size: 16 }),
                    'Remind',
                  ])
                : el('span', { class: 'tiny muted' }, 'No number'),
              el('button', {
                class: 'btn sm primary',
                type: 'button',
                onclick: () => {
                  settleCreditSale(s.id);
                  toast('Marked as received.');
                  refresh();
                },
              }, 'Paid'),
            ]);
          }),
        )
      : el('div', { class: 'card flat small muted' }, 'No pending khata. Everything is collected.'),
  ]);

  return el('div', {}, [head, stats, newSale, billsSection, khataSection]);
}
