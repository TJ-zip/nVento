// Tiny DOM helpers + shared UI pieces. No framework, no build step.

/**
 * el('div', { class: 'card', onclick }, [children])
 * Text children are inserted as text nodes, so nothing is ever parsed as HTML.
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') node.setAttribute('style', value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'html') node.innerHTML = value; // only used for inline <svg> icon markup
    else if (key === 'value') node.value = value;
    else if (key === 'checked' || key === 'disabled' || key === 'selected') node[key] = Boolean(value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }

  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function frag(children = []) {
  const f = document.createDocumentFragment();
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    f.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return f;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

// --------------------------------------------------------------- icons

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  cart: '<circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6L20 8H6"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2"/><path d="M16 5.5a3 3 0 0 1 0 5.6M17.5 14.6c2.1.6 3.5 2.2 3.5 4.4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21M8.5 21h7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M20 12a8 8 0 0 0-.2-1.7l2-1.5-2-3.4-2.3 1a8 8 0 0 0-2.9-1.7L14.2 2H9.8l-.4 2.7a8 8 0 0 0-2.9 1.7l-2.3-1-2 3.4 2 1.5A8 8 0 0 0 4 12c0 .6.1 1.1.2 1.7l-2 1.5 2 3.4 2.3-1a8 8 0 0 0 2.9 1.7l.4 2.7h4.4l.4-2.7a8 8 0 0 0 2.9-1.7l2.3 1 2-3.4-2-1.5c.1-.6.2-1.1.2-1.7z"/>',
  whatsapp: '<path d="M20 11.7a8 8 0 0 1-11.9 7L4 20l1.4-4a8 8 0 1 1 14.6-4.3z"/><path d="M9 9.2c.3-.7.6-.7.9-.7h.6c.2 0 .5 0 .7.6l.7 1.7c.1.3 0 .5-.1.7l-.4.5c-.1.2-.3.4-.1.7a6 6 0 0 0 2.7 2.3c.3.1.5.1.7-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .6-.4 1.5-1.7 1.7-1.2.2-3-.4-4.6-1.9-1.6-1.5-2.5-3.3-2.5-4.5 0-.6.2-1.1.4-1.5z"/>',
  phone: '<path d="M6 3h3l1.6 4-2 1.4a12 12 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.2 2 2 0 0 1 6 3z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-3.6-3.6"/>',
  alert: '<path d="M12 3.5 22 20H2z"/><path d="M12 10v4M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  rupee: '<path d="M7 4h10M7 8.5h10M16 4c0 4-3 6-9 6l8 10"/>',
  trash: '<path d="M4 7h16M10 7V4.5h4V7M6 7l1 13h10l1-13"/>',
  download: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16"/>',
};

/** Inline stroke icon. `title` makes it announced; otherwise it is decorative. */
export function icon(name, { size = 22, title = '' } = {}) {
  const svg = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"
      stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
      ${title ? 'role="img"' : 'aria-hidden="true" focusable="false"'}>
      ${title ? `<title>${title}</title>` : ''}${ICONS[name] || ''}</svg>`;
  const span = el('span', { class: 'icon-wrap', html: svg });
  return span.firstElementChild || span;
}

// ------------------------------------------------------------ feedback

let toastTimer = null;

export function toast(message, { ms = 2600 } = {}) {
  document.querySelectorAll('.toast').forEach((n) => n.remove());
  clearTimeout(toastTimer);
  const node = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }, message);
  document.body.appendChild(node);
  toastTimer = setTimeout(() => node.remove(), ms);
}

// --------------------------------------------------------------- sheet

let openSheet = null;

/**
 * Bottom sheet / modal dialog. Returns { close }.
 * Handles Escape, scrim click, focus trap and focus restore.
 */
export function sheet({ title, body, actions = [], onClose } = {}) {
  if (openSheet) openSheet.close({ silent: true });

  const previouslyFocused = document.activeElement;
  const titleId = `sheet-title-${Math.random().toString(36).slice(2, 7)}`;

  const closeBtn = el(
    'button',
    { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => close() },
    icon('close', { size: 20 }),
  );

  const panel = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId }, [
    el('div', { class: 'sheet-head' }, [el('h2', { id: titleId }, title), closeBtn]),
    body,
    actions.length ? el('div', { class: 'row wrap mt-4', style: 'justify-content:flex-end' }, actions) : null,
  ]);

  const scrim = el('div', {
    class: 'scrim',
    onclick: (e) => {
      if (e.target === scrim) close();
    },
  }, panel);

  function onKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusables = panel.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function close({ silent = false } = {}) {
    document.removeEventListener('keydown', onKeydown, true);
    scrim.remove();
    document.body.style.overflow = '';
    if (openSheet && openSheet.node === scrim) openSheet = null;
    if (!silent && previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    if (!silent && typeof onClose === 'function') onClose();
  }

  document.addEventListener('keydown', onKeydown, true);
  document.body.appendChild(scrim);
  document.body.style.overflow = 'hidden';

  const autofocus = panel.querySelector('[autofocus]') || panel.querySelector('input, select, textarea, button');
  if (autofocus) setTimeout(() => autofocus.focus(), 30);

  openSheet = { node: scrim, close };
  return { close, panel };
}

/** Simple yes/no confirmation. Resolves to boolean. */
export function confirmSheet({ title, message, confirmLabel = 'Yes', danger = false }) {
  return new Promise((resolve) => {
    let decided = false;
    const done = (value) => {
      decided = true;
      handle.close({ silent: true });
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      resolve(value);
    };
    const handle = sheet({
      title,
      body: el('p', { class: 'muted' }, message),
      actions: [
        el('button', { class: 'btn', type: 'button', onclick: () => done(false) }, 'Cancel'),
        el('button', { class: `btn ${danger ? 'danger' : 'primary'}`, type: 'button', onclick: () => done(true) }, confirmLabel),
      ],
      onClose: () => {
        if (!decided) resolve(false);
      },
    });
  });
}

// ------------------------------------------------------- small pieces

export function field(label, input, hint) {
  const id = input.id || `f_${Math.random().toString(36).slice(2, 7)}`;
  input.id = id;
  return el('div', { class: 'field' }, [
    el('label', { for: id }, label),
    input,
    hint ? el('span', { class: 'tiny muted' }, hint) : null,
  ]);
}

export function statCard({ label, value, delta, deltaClass = '' }) {
  return el('div', { class: 'card stat' }, [
    el('div', { class: 'label' }, label),
    el('div', { class: 'value' }, value),
    delta ? el('div', { class: `delta ${deltaClass}` }, delta) : null,
  ]);
}

export function emptyState(titleText, message, action) {
  return el('div', { class: 'card empty' }, [
    el('div', { class: 'big' }, titleText),
    el('p', { class: 'small' }, message),
    action ? el('div', { class: 'mt-4' }, action) : null,
  ]);
}

export function sectionHead(titleText, link) {
  return el('div', { class: 'section-head' }, [el('h2', {}, titleText), link || null]);
}

export function listCard(children) {
  return el('div', { class: 'card pad-0' }, el('ul', { class: 'list' }, [].concat(children).map((c) => el('li', {}, c))));
}
