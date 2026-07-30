// Voice entry: speak a line, confirm what the app heard, save.
//
// Uses the browser's built-in SpeechRecognition (Chrome, Edge, Android
// Chrome, Samsung Internet). Where it is unavailable — notably iOS Safari and
// Firefox — the same sheet falls back to a single typing box that runs
// through the exact same parser, so the feature never dead-ends.

import { el, sheet, field, icon, toast } from './dom.js';
import { parseEntry } from '../lib/parse.js';
import { addStock, findProductByName, recordSale, getState, updateShop, upsertProduct } from '../lib/store.js';
import { money, shortDate } from '../lib/format.js';

export function speechSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/** Thin wrapper around SpeechRecognition. */
function createRecognizer(lang) {
  const Impl = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Impl) return null;
  const recognition = new Impl();
  recognition.lang = lang || 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  return recognition;
}

const LANGS = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिंदी' },
];

const EXAMPLES = {
  stock: '"20 Amul Butter, expiry 15 March 2027"',
  sale: '"Sold 3 Parle-G at 10 rupees"',
};

export function openVoiceEntry({ defaultIntent = 'stock', onSaved } = {}) {
  const state = getState();
  let lang = state.shop.voiceLang || 'en-IN';
  let recognition = null;
  let listening = false;

  const status = el('p', { class: 'small muted', role: 'status', 'aria-live': 'polite' }, '');
  const heard = el('div', { class: 'hidden' });
  const form = el('div', { class: 'hidden stack mt-4' });

  const micButton = el(
    'button',
    {
      type: 'button',
      class: 'voice-card',
      'aria-label': 'Start recording',
      onclick: () => (listening ? stop() : start()),
    },
    [el('span', { class: 'mic big' }, icon('mic', { size: 36 })), el('span', { class: 'small muted' }, 'Tap to speak')],
  );

  const typedInput = el('input', {
    type: 'text',
    placeholder: EXAMPLES[defaultIntent].replace(/"/g, ''),
    'aria-label': 'Type the entry',
    onkeydown: (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleText(typedInput.value);
      }
    },
  });

  const typedBlock = el('div', { class: 'stack mt-4' }, [
    field('Type it instead', typedInput),
    el('button', { class: 'btn block', type: 'button', onclick: () => handleText(typedInput.value) }, 'Read this line'),
  ]);

  const langSelect = el(
    'select',
    {
      'aria-label': 'Speaking language',
      onchange: () => {
        lang = langSelect.value;
        updateShop({ voiceLang: lang });
      },
    },
    LANGS.map((l) => el('option', { value: l.code, selected: l.code === lang }, l.label)),
  );

  const supported = speechSupported();

  const body = el('div', {}, [
    el('p', { class: 'small muted' }, `Say the product, quantity and expiry. Example: ${EXAMPLES[defaultIntent]}.`),
    supported ? el('div', { class: 'mt-4' }, micButton) : null,
    supported ? el('div', { class: 'row mt-2', style: 'justify-content:center' }, [el('span', { class: 'tiny muted' }, 'Language'), langSelect]) : null,
    !supported
      ? el('div', { class: 'notice mt-4' }, 'This browser does not support voice input. Type the line below — it works the same way.')
      : null,
    status,
    heard,
    typedBlock,
    form,
  ]);

  const handle = sheet({
    title: 'Voice entry',
    body,
    onClose: () => stop({ silent: true }),
  });

  function setMicRecording(on) {
    const mic = micButton.querySelector('.mic');
    if (mic) mic.classList.toggle('recording', on);
    micButton.setAttribute('aria-label', on ? 'Stop recording' : 'Start recording');
    const caption = micButton.querySelector('.small');
    if (caption) caption.textContent = on ? 'Recording… tap to stop' : 'Tap to speak';
  }

  function start() {
    recognition = createRecognizer(lang);
    if (!recognition) return;
    listening = true;
    setMicRecording(true);
    status.textContent = 'Listening…';

    recognition.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i += 1) text += event.results[i][0].transcript;
      status.textContent = text;
      if (event.results[event.results.length - 1].isFinal) {
        stop({ silent: true });
        handleText(text);
      }
    };
    recognition.onerror = (event) => {
      listening = false;
      setMicRecording(false);
      status.textContent =
        event.error === 'not-allowed'
          ? 'Microphone permission is blocked. Allow it in the browser, or type the line below.'
          : 'Could not hear that. Try again, or type the line below.';
    };
    recognition.onend = () => {
      listening = false;
      setMicRecording(false);
    };

    try {
      recognition.start();
    } catch {
      listening = false;
      setMicRecording(false);
      status.textContent = 'Could not start the microphone. Type the line below.';
    }
  }

  function stop({ silent = false } = {}) {
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        /* already stopped */
      }
    }
    listening = false;
    setMicRecording(false);
    if (!silent) status.textContent = '';
  }

  function handleText(text) {
    const value = String(text || '').trim();
    if (!value) {
      status.textContent = 'Nothing to read yet.';
      return;
    }
    const draft = parseEntry(value, { defaultIntent });
    renderConfirm(draft);
  }

  function renderConfirm(draft) {
    heard.className = 'card flat mt-4';
    heard.replaceChildren(
      el('div', { class: 'tiny muted', style: 'letter-spacing:.09em;text-transform:uppercase' }, 'Heard'),
      el('p', { style: 'font-family:var(--serif);margin-top:4px' }, `“${draft.transcript}”`),
    );

    const nameInput = el('input', { type: 'text', value: draft.name, 'aria-label': 'Product name' });
    const qtyInput = el('input', { type: 'number', inputmode: 'decimal', min: '0', step: '0.01', value: draft.qty ?? '', 'aria-label': 'Quantity' });
    const priceInput = el('input', { type: 'number', inputmode: 'decimal', min: '0', step: '0.01', value: draft.price ?? '', 'aria-label': 'Price' });
    const expiryInput = el('input', { type: 'date', value: draft.expiry || '', 'aria-label': 'Expiry date' });

    let intent = draft.intent;
    const intentButtons = [
      { key: 'stock', label: 'Add stock' },
      { key: 'sale', label: 'Record sale' },
    ].map((option) =>
      el(
        'button',
        {
          type: 'button',
          'aria-pressed': String(option.key === intent),
          onclick: () => {
            intent = option.key;
            for (const b of intentButtons) b.setAttribute('aria-pressed', String(b.dataset.key === intent));
            priceLabel.textContent = intent === 'sale' ? 'Selling price (₹ per unit)' : 'Cost price (₹ per unit)';
            expiryField.classList.toggle('hidden', intent === 'sale');
          },
          dataset: { key: option.key },
        },
        option.label,
      ),
    );

    const priceField = field(intent === 'sale' ? 'Selling price (₹ per unit)' : 'Cost price (₹ per unit)', priceInput, 'Optional');
    const priceLabel = priceField.querySelector('label');
    const expiryField = field('Expiry date', expiryInput, 'Optional');
    expiryField.classList.toggle('hidden', intent === 'sale');

    const existing = findProductByName(draft.name);
    const matchNote = existing
      ? el('p', { class: 'tiny muted' }, `Matches existing item: ${existing.name} (${existing.qty} ${existing.unit} in stock)`)
      : el('p', { class: 'tiny muted' }, 'This will be added as a new item.');

    form.className = 'stack mt-4';
    form.replaceChildren(
      el('div', { class: 'seg' }, intentButtons),
      field('Product', nameInput),
      el('div', { class: 'grid-2' }, [field('Quantity', qtyInput), priceField]),
      expiryField,
      matchNote,
      el('div', { class: 'row wrap', style: 'justify-content:flex-end' }, [
        el('button', { class: 'btn', type: 'button', onclick: () => resetToListening() }, 'Record again'),
        el(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: () => save({ intent, nameInput, qtyInput, priceInput, expiryInput }),
          },
          [icon('check', { size: 18 }), intent === 'sale' ? 'Save sale' : 'Save to inventory'],
        ),
      ]),
    );
    typedBlock.classList.add('hidden');
  }

  function resetToListening() {
    form.className = 'hidden';
    heard.className = 'hidden';
    typedBlock.classList.remove('hidden');
    typedInput.value = '';
    status.textContent = '';
    if (speechSupported()) start();
  }

  function save({ intent, nameInput, qtyInput, priceInput, expiryInput }) {
    const name = nameInput.value.trim();
    const qty = Number(qtyInput.value);
    const price = priceInput.value === '' ? null : Number(priceInput.value);
    const expiry = expiryInput.value || '';

    if (!name) {
      toast('Please enter the product name.');
      nameInput.focus();
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      toast('Please enter a quantity greater than zero.');
      qtyInput.focus();
      return;
    }

    if (intent === 'sale') {
      let product = findProductByName(name);
      if (!product) {
        product = upsertProduct({ name, qty, cost: 0, price: price || 0, unit: 'pcs' });
      }
      const sale = recordSale({
        items: [{ productId: product.id, qty, price: price != null ? price : product.price }],
        payMode: 'cash',
      });
      if (!sale) {
        toast('Could not save that sale. Please try again.');
        return;
      }
      toast(`Sale saved — ${money(sale.total)}`);
    } else {
      addStock({ name, qty, price: price || undefined, cost: price || undefined, expiry });
      toast(expiry ? `${name} added — expiry ${shortDate(new Date(`${expiry}T00:00:00`))}` : `${name} added to stock`);
    }

    handle.close({ silent: true });
    if (typeof onSaved === 'function') onSaved();
  }

  if (supported) setTimeout(start, 250);
  return handle;
}
