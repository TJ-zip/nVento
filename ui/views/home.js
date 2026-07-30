import { el, icon, statCard, sectionHead, listCard, emptyState } from '../dom.js';
import { openVoiceEntry } from '../voice.js';
import { getState } from '../../lib/store.js';
import { dashboard, vendorDues } from '../../lib/reports.js';
import { money, moneyDelta, greeting, relativeDay, shortDate } from '../../lib/format.js';
import { openSellSheet } from './sell.js';

export function renderHome({ navigate, refresh }) {
  const state = getState();
  const data = dashboard(state);
  const dues = vendorDues(state);
  const totalDue = dues.reduce((sum, v) => sum + v.due, 0);

  const head = el('header', { class: 'page-head' }, [
    el('div', {}, [
      el('h1', {}, `${greeting()}, ${state.shop.owner || 'ji'}`),
      el('p', { class: 'sub' }, state.shop.name),
    ]),
    el(
      'a',
      { class: 'icon-btn', href: '#/more', 'aria-label': 'Settings and data' },
      icon('gear', { size: 22 }),
    ),
  ]);

  const stats = el('div', { class: 'grid-2' }, [
    statCard({
      label: "Today's sale",
      value: money(data.today.total),
      delta: `${moneyDelta(data.today.vsYesterday)} vs yesterday`,
      deltaClass: data.today.vsYesterday >= 0 ? 'up' : 'down',
    }),
    statCard({
      label: 'Cash in hand',
      value: money(data.cash.balance),
      delta: `${data.today.billCount} bill${data.today.billCount === 1 ? '' : 's'} today`,
    }),
  ]);

  const voice = el(
    'button',
    {
      class: 'voice-card mt-4',
      type: 'button',
      onclick: () => openVoiceEntry({ defaultIntent: 'stock', onSaved: refresh }),
    },
    [
      el('span', { class: 'mic' }, icon('mic', { size: 26 })),
      el('span', { class: 'title' }, 'Bolo, likh dete hain'),
      el('span', { class: 'small muted' }, 'Say “20 Amul Butter, expiry March 2027”'),
    ],
  );

  const quick = el('div', { class: 'row wrap mt-4' }, [
    el(
      'button',
      { class: 'btn primary grow', type: 'button', onclick: () => openSellSheet({ onSaved: refresh }) },
      [icon('cart', { size: 18 }), 'New sale'],
    ),
    el('a', { class: 'btn grow', href: '#/stock' }, [icon('box', { size: 18 }), 'Stock']),
  ]);

  // ----------------------------------------------------- alerts strip
  const alerts = [];
  for (const p of data.expiring.slice(0, 6)) {
    const expired = p.daysLeft < 0;
    alerts.push(
      el('button', { class: 'alert-card', type: 'button', onclick: () => navigate('#/stock') }, [
        el('span', { class: `chip ${expired ? 'danger' : 'warn'}` }, [
          icon('clock', { size: 13 }),
          expired ? 'Expired' : 'Expires',
        ]),
        el('span', { class: 'name truncate' }, p.name),
        el('span', { class: 'tiny muted' }, relativeDay(new Date(`${p.expiry}T00:00:00`))),
      ]),
    );
  }
  for (const p of data.lowStock.slice(0, 6)) {
    alerts.push(
      el('button', { class: 'alert-card', type: 'button', onclick: () => navigate('#/stock') }, [
        el('span', { class: 'chip warn' }, [icon('alert', { size: 13 }), 'Low stock']),
        el('span', { class: 'name truncate' }, p.name),
        el('span', { class: 'tiny muted' }, `${p.qty} ${p.unit || ''} left`),
      ]),
    );
  }

  const alertSection = el('section', { class: 'section' }, [
    sectionHead('Needs attention'),
    alerts.length
      ? el('div', { class: 'alert-scroll' }, alerts)
      : el('div', { class: 'card flat small muted' }, 'Nothing urgent. Stock levels and expiry dates look fine.'),
  ]);

  // ----------------------------------------------------- money to pay
  const owed = dues.filter((v) => v.due > 0).slice(0, 3);
  const duesSection = el('section', { class: 'section' }, [
    sectionHead(
      'Money to pay',
      el('a', { class: 'link', href: '#/vendors' }, 'All vendors →'),
    ),
    owed.length
      ? listCard(
          owed.map((v) =>
            el('a', { class: 'item', href: `#/vendors/${v.id}` }, [
              el('span', { class: 'grow' }, [
                el('div', { class: 'title truncate' }, v.name),
                el('div', { class: 'meta' }, v.oldestDueDate ? `Due ${relativeDay(new Date(`${v.oldestDueDate}T00:00:00`))}` : `${v.purchaseCount} purchases`),
              ]),
              el('span', { class: 'strong' }, money(v.due)),
              el('span', { class: 'chev' }, '›'),
            ]),
          ),
        )
      : el('div', { class: 'card flat small muted' }, 'All vendor payments are settled.'),
    totalDue > 0
      ? el('p', { class: 'tiny muted mt-2' }, `Total outstanding to vendors: ${money(totalDue)}`)
      : null,
  ]);

  // ------------------------------------------------------ today's sales
  const todaysSales = [...state.sales]
    .filter((s) => new Date(s.ts).toDateString() === new Date().toDateString())
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 4);

  const salesSection = el('section', { class: 'section' }, [
    sectionHead('Today so far', el('a', { class: 'link', href: '#/reports' }, 'Reports →')),
    todaysSales.length
      ? listCard(
          todaysSales.map((s) =>
            el('div', { class: 'item' }, [
              el('span', { class: 'grow' }, [
                el('div', { class: 'title truncate' }, (s.items || []).map((i) => `${i.qty} × ${i.name}`).join(', ')),
                el('div', { class: 'meta' }, `${new Date(s.ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · ${s.payMode.toUpperCase()}`),
              ]),
              el('span', { class: 'strong' }, money(s.total)),
            ]),
          ),
        )
      : emptyState(
          'No sales yet today',
          'Record the first bill of the day — it takes two taps.',
          el('button', { class: 'btn primary', type: 'button', onclick: () => openSellSheet({ onSaved: refresh }) }, 'New sale'),
        ),
  ]);

  const best = data.bestSellers.length
    ? el('section', { class: 'section' }, [
        sectionHead('Selling fast this week'),
        listCard(
          data.bestSellers.map((b) =>
            el('div', { class: 'item' }, [
              el('span', { class: 'grow truncate' }, b.name),
              el('span', { class: 'small muted' }, `${b.qty} sold`),
              el('span', { class: 'strong' }, money(b.revenue)),
            ]),
          ),
        ),
      ])
    : null;

  const footNote = el(
    'p',
    { class: 'tiny muted mt-4', style: 'text-align:center' },
    `Data saved on this device · ${shortDate(new Date())}`,
  );

  return el('div', {}, [head, stats, voice, quick, alertSection, duesSection, salesSection, best, footNote]);
}
