/* ==========================================================================
   Automation Testing Practice Hub — main.js
   --------------------------------------------------------------------------
   Shared, reusable core used by every page:
     • Icon set (inline SVG, no external icon font → works fully offline)
     • Module registry (drives navbar, sidebar, footer, home cards)
     • Theme (dark / light) persisted in localStorage
     • Navbar / mobile drawer / sidebar / breadcrumb / footer injection
     • Toasts, snackbars, modals (open/close/confirm) with ESC + focus return
     • Automation event log (timestamp, event, element, value, result)
     • Developer panel (live page + storage information)
     • Locator practice panel with "Show Locator Answer"
     • Learning progress + recently visited modules (localStorage)
     • Small helpers: $, $$, el, storage, download, copy, formatters
   Everything is static: no backend, no API, no external requests.
   ========================================================================== */
'use strict';

/* ==========================================================================
   0. Tiny helpers
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Create an element with attributes / html in one call. */
function el(tag, attrs = {}, html = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined) return;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  if (html) node.innerHTML = html;
  return node;
}

/** Promise-based delay (used by the many "delayed element" practice cases). */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Escape a string before putting it into innerHTML. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Safe wrappers around Web Storage (private mode / disabled storage safe). */
const Store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  },
  remove(key) { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } },
  sget(key, fallback = null) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  sset(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  },
  sremove(key) { try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ } }
};

/* Storage keys used across the project (single source of truth). */
const KEYS = {
  theme: 'ath_theme',
  session: 'ath_session',          // sessionStorage — logged in user
  users: 'ath_registered_users',
  progress: 'ath_progress',
  recent: 'ath_recent_modules',
  cart: 'ath_cart',
  wishlist: 'ath_wishlist',
  orders: 'ath_orders',
  formDraft: 'ath_form_draft',
  scenarios: 'ath_scenario_progress',
  loginAttempts: 'ath_login_attempts',
  notifications: 'ath_notifications',
  lastLogin: 'ath_last_login',
  remember: 'ath_remember_me'
};

/* Demo account used for every login practice scenario. */
const DEMO_USER = {
  username: 'testuser',
  email: 'test@example.com',
  password: 'Test@123',
  fullName: 'Test User',
  role: 'QA Automation Engineer'
};

/* ==========================================================================
   1. Icon set — minimal inline SVG (Lucide-style stroke icons)
   ========================================================================== */
const ICON_PATHS = {
  beaker: '<path d="M5 3h14"/><path d="M6 3v11a6 6 0 0 0 12 0V3"/><path d="M6 11h12"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H10v7H4a1 1 0 0 1-1-1z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 11h8M8 15h5"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronUp: '<path d="m18 15-6-6-6 6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  window: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 6.5h.01M9 6.5h.01"/>',
  frame: '<path d="M4 2v20M20 2v20M2 8h20M2 16h20"/>',
  mouse: '<path d="m4 4 7.07 17 2.51-7.39L21 11.07z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
  cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h2.2l2.3 11.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 7H5"/>',
  access: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.5" r="1.4"/><path d="M8 10.5h8M12 10.5V16M12 16l-2.5 3.5M12 16l2.5 3.5"/>',
  listCheck: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="m3 6 2 2 3-3M3 12l2 2 3-3M3 18l2 2 3-3"/>',
  gauge: '<path d="M12 21a9 9 0 1 1 9-9"/><path d="M12 12 16 8"/><circle cx="12" cy="12" r="1.5"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-5"/>',
  alert: '<path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
  eye: '<path d="M1.6 12S5 5.5 12 5.5 22.4 12 22.4 12 19 18.5 12 18.5 1.6 12 1.6 12"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.9 4.7A9.9 9.9 0 0 1 12 4.5c7 0 10.4 6.5 10.4 6.5a18 18 0 0 1-2.4 3.3M6.1 6.2A18 18 0 0 0 1.6 11S5 17.5 12 17.5c1.4 0 2.6-.2 3.7-.6"/><path d="M2 2l20 20"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
  terminal: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="m6 9 3 3-3 3M12 15h5"/>',
  edit: '<path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><path d="M18.4 2.6a2 2 0 0 1 2.8 2.8L12 14.6l-4 1 1-4z"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.6-8.6M16 4.5 20 8.5M13.5 7 17.5 11"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  star: '<path d="m12 2.5 3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 18.1l-6.1 3.2 1.2-6.8L2.2 9.7l6.8-1z"/>',
  heart: '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.5l8.8-8.5a5.2 5.2 0 0 0 0-7.4"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12 3 7"/>',
  grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  dots: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
  box: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  rocket: '<path d="M5 13c-1.5 1.5-2 6-2 6s4.5-.5 6-2c.8-.8.8-2.2 0-3s-2.2-.8-4 0"/><path d="M14.5 15.5 8.5 9.5c2-5 6-8 12-8 0 6-3 10-8 12"/><path d="M9.5 14.5 7 12"/>',
  book: '<path d="M4 4v16a2 2 0 0 0 2 2h14V6a2 2 0 0 0-2-2z"/><path d="M8 4v18"/>'
};

/** Render an inline SVG icon. */
function icon(name, size = 18, cls = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.box;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false">${path}</svg>`;
}

/* ==========================================================================
   2. Module registry — drives navigation, sidebar, home cards, progress
   ========================================================================== */
const MODULES = [
  { id: 'home', title: 'Home', file: 'index.html', icon: 'home', level: 'beginner', nav: true, practice: false, desc: 'Landing page with module catalogue, progress tracking and tool badges.' },
  { id: 'login', title: 'Login', file: 'login.html', icon: 'lock', level: 'beginner', nav: true, desc: 'Positive and negative login flows, validations, account lock and session storage.' },
  { id: 'register', title: 'Registration', file: 'register.html', icon: 'userPlus', level: 'beginner', nav: true, desc: 'Long registration form with 18 fields and every common validation rule.' },
  { id: 'elements', title: 'Basic Elements', file: 'elements.html', icon: 'layout', level: 'beginner', nav: true, desc: 'Text, buttons, links, inputs and selection controls — stable and unstable locators.' },
  { id: 'forms', title: 'Forms', file: 'forms.html', icon: 'clipboard', level: 'beginner', nav: true, desc: 'Six different forms with inline validation, dependent fields and data preview.' },
  { id: 'dropdowns', title: 'Dropdowns', file: 'dropdowns.html', icon: 'chevronDown', level: 'intermediate', nav: true, desc: 'Native selects, searchable custom dropdowns, cascading country/state/city.' },
  { id: 'date-time', title: 'Date & Time', file: 'date-time.html', icon: 'calendar', level: 'intermediate', nav: true, desc: 'Native pickers plus a fully custom calendar, ranges, slots and booking flow.' },
  { id: 'tables', title: 'Tables', file: 'tables.html', icon: 'table', level: 'intermediate', nav: true, desc: '15 table variants, 30+ employee records, sorting, filtering, paging, CSV export.' },
  { id: 'alerts', title: 'Alerts & Popups', file: 'alerts.html', icon: 'bell', level: 'beginner', nav: true, desc: 'JS alert/confirm/prompt, six modal types, toasts, snackbars, delayed popups.' },
  { id: 'windows', title: 'Windows & Tabs', file: 'windows.html', icon: 'window', level: 'intermediate', nav: true, desc: 'New tabs, new windows, child pages that return data, simulated app tabs.' },
  { id: 'frames', title: 'iFrames', file: 'frames.html', icon: 'frame', level: 'intermediate', nav: true, desc: 'Single, multiple, nested and scrolling frames containing forms, buttons, tables.' },
  { id: 'mouse-actions', title: 'Mouse & Keyboard', file: 'mouse-actions.html', icon: 'mouse', level: 'intermediate', nav: true, desc: 'Hover, double click, right click, drag & drop, sliders, canvas, key events.' },
  { id: 'dynamic-elements', title: 'Dynamic Elements', file: 'dynamic-elements.html', icon: 'refresh', level: 'advanced', nav: true, desc: 'Waits, delayed elements, dynamic IDs, stale elements, lazy loading, overlays.' },
  { id: 'upload-download', title: 'Upload & Download', file: 'upload-download.html', icon: 'upload', level: 'intermediate', nav: true, desc: 'Single/multiple/drag-drop upload, validations, progress and generated downloads.' },
  { id: 'ecommerce', title: 'E-commerce', file: 'ecommerce.html', icon: 'cart', level: 'advanced', nav: true, desc: 'End-to-end shop flow: 12 products, filters, cart maths, coupon, checkout, order.' },
  { id: 'shadow-dom', title: 'Shadow DOM', file: 'shadow-dom.html', icon: 'layers', level: 'advanced', nav: false, desc: 'Open shadow-root web components: input, button, checkbox, select, nested form.' },
  { id: 'accessibility', title: 'Accessibility', file: 'accessibility.html', icon: 'access', level: 'advanced', nav: true, desc: 'ARIA patterns, keyboard support plus a "find the issues" broken practice zone.' },
  { id: 'challenges', title: 'Automation Challenges', file: 'challenges.html', icon: 'target', level: 'advanced', nav: false, desc: '20 guided locator and synchronisation challenges with hints and answers.' },
  { id: 'test-scenarios', title: 'Test Scenarios', file: 'test-scenarios.html', icon: 'listCheck', level: 'beginner', nav: true, desc: '82 documented manual and automation scenarios with filters, progress, CSV export.' },
  { id: 'dashboard', title: 'Dashboard', file: 'dashboard.html', icon: 'gauge', level: 'beginner', nav: false, practice: false, desc: 'Post-login dashboard with progress rings, notifications and recent actions.' },
  { id: 'profile', title: 'Profile', file: 'profile.html', icon: 'user', level: 'beginner', nav: false, practice: false, desc: 'Editable profile, change password form and completion percentage.' }
];

const MODULE_MAP = Object.fromEntries(MODULES.map((m) => [m.id, m]));
/** Modules counted towards learning progress (real practice pages). */
const PRACTICE_MODULES = MODULES.filter((m) => m.practice !== false);

/* ==========================================================================
   3. Path helpers (root pages vs. pages/ and frames/ sub-folders)
   ========================================================================== */
const BASE = document.documentElement.getAttribute('data-base') || '.';
const link = (file) => `${BASE}/${file}`.replace(/^\.\//, '');
const CURRENT_PAGE = document.documentElement.getAttribute('data-page') || 'home';
const CURRENT_MODULE = MODULE_MAP[CURRENT_PAGE] || null;

/* ==========================================================================
   4. Theme (dark / light)
   ========================================================================== */
const Theme = {
  get() { return Store.get(KEYS.theme, 'light'); },
  apply(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    Store.set(KEYS.theme, mode);
    $$('[data-testid="theme-toggle"], [data-role="theme-toggle"]').forEach((btn) => {
      btn.innerHTML = icon(mode === 'dark' ? 'sun' : 'moon', 18);
      btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', mode === 'dark' ? 'Light mode' : 'Dark mode');
      btn.setAttribute('aria-pressed', String(mode === 'dark'));
    });
    $$('[data-role="theme-state"]').forEach((n) => { n.textContent = mode; });
    document.dispatchEvent(new CustomEvent('ath:theme', { detail: { mode } }));
  },
  toggle() {
    const next = this.get() === 'dark' ? 'light' : 'dark';
    this.apply(next);
    AutoHub.log({ type: 'theme-change', id: 'theme-toggle', text: 'Theme toggle', value: next, result: 'PASS' });
    toast(`${next === 'dark' ? 'Dark' : 'Light'} mode enabled`, 'info', 'Theme changed');
    return next;
  },
  init() { this.apply(this.get()); }
};
// Apply the stored theme as early as possible to avoid a light/dark flash.
document.documentElement.setAttribute('data-theme', Store.get(KEYS.theme, 'light'));

/* ==========================================================================
   5. Session helpers (sessionStorage based, no real authentication)
   ========================================================================== */
const Session = {
  get() { return Store.sget(KEYS.session, null); },
  isLoggedIn() { return !!this.get(); },
  login(user) {
    const session = {
      username: user.username,
      email: user.email,
      fullName: user.fullName || DEMO_USER.fullName,
      role: user.role || DEMO_USER.role,
      loginTime: new Date().toISOString()
    };
    Store.sset(KEYS.session, session);
    Store.set(KEYS.lastLogin, session.loginTime);
    return session;
  },
  logout() {
    Store.sremove(KEYS.session);
  },
  /** Redirect to login when a protected page is opened without a session. */
  guard() {
    if (this.isLoggedIn()) return true;
    toast('Your session has expired. Please log in again.', 'warning', 'Login required');
    setTimeout(() => { window.location.href = `${link('login.html')}?redirect=${CURRENT_PAGE}`; }, 1200);
    return false;
  }
};

/* ==========================================================================
   6. Toasts & snackbars
   ========================================================================== */
const TOAST_ICONS = { success: 'checkCircle', error: 'xCircle', warning: 'alert', info: 'info' };
const TOAST_TITLES = { success: 'Success', error: 'Error', warning: 'Warning', info: 'Information' };

/**
 * Show a toast notification.
 * @param {string} message body text
 * @param {'success'|'error'|'warning'|'info'} type
 * @param {string} [title]
 * @param {number} [timeout] ms, 0 = sticky
 */
function toast(message, type = 'info', title = '', timeout = 4200) {
  let host = $('#toast-container');
  if (!host) {
    host = el('div', { id: 'toast-container', 'data-testid': 'toast-container', role: 'region', 'aria-live': 'polite', 'aria-label': 'Notifications' });
    document.body.appendChild(host);
  }
  const node = el('div', {
    class: `toast ${type}`,
    role: type === 'error' ? 'alert' : 'status',
    'data-testid': 'toast',
    'data-type': type
  }, `
    <span class="t-ico">${icon(TOAST_ICONS[type] || 'info', 20)}</span>
    <div class="t-body">
      <div class="t-title" data-testid="toast-title">${escapeHtml(title || TOAST_TITLES[type])}</div>
      <div class="t-msg" data-testid="toast-message">${escapeHtml(message)}</div>
    </div>
    <button class="t-close" type="button" aria-label="Close notification" data-testid="toast-close">&times;</button>
  `);
  $('.t-close', node).addEventListener('click', () => removeToast(node));
  host.appendChild(node);
  if (timeout > 0) setTimeout(() => removeToast(node), timeout);
  return node;
}
function removeToast(node) {
  if (!node || !node.parentNode) return;
  node.classList.add('hide');
  setTimeout(() => node.remove(), 200);
}

/** Bottom-centre snackbar with an optional action (used for Undo). */
function snackbar(message, actionLabel = '', onAction = null, timeout = 6000) {
  let host = $('#snackbar-container');
  if (!host) {
    host = el('div', { id: 'snackbar-container', 'data-testid': 'snackbar-container', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  const node = el('div', { class: 'snackbar', 'data-testid': 'snackbar', role: 'status' },
    `<span data-testid="snackbar-message">${escapeHtml(message)}</span>`);
  if (actionLabel) {
    const btn = el('button', { type: 'button', 'data-testid': 'snackbar-action' }, escapeHtml(actionLabel));
    btn.addEventListener('click', () => { if (onAction) onAction(); node.remove(); });
    node.appendChild(btn);
  }
  host.appendChild(node);
  setTimeout(() => node.remove(), timeout);
  return node;
}

/* ==========================================================================
   7. Modals — open / close / confirm, ESC support, focus restore
   ========================================================================== */
const ModalStack = [];

function openModal(idOrNode) {
  const node = typeof idOrNode === 'string' ? document.getElementById(idOrNode) : idOrNode;
  if (!node) return null;
  node.classList.add('open');
  node.setAttribute('aria-hidden', 'false');
  node.dataset.returnFocus = document.activeElement && document.activeElement.id ? document.activeElement.id : '';
  ModalStack.push(node);
  document.body.style.overflow = 'hidden';
  // Move focus into the dialog for keyboard + screen-reader users.
  const focusable = node.querySelector('[autofocus], input, select, textarea, button:not(.modal-close)') || node.querySelector('.modal-close');
  if (focusable) setTimeout(() => focusable.focus(), 60);
  AutoHub.log({ type: 'modal-open', id: node.id, text: (node.querySelector('.modal-header h3, .modal-header h4') || {}).textContent || node.id, value: '', result: 'PASS' });
  return node;
}

function closeModal(idOrNode) {
  const node = typeof idOrNode === 'string' ? document.getElementById(idOrNode) : idOrNode;
  if (!node) return;
  node.classList.remove('open');
  node.setAttribute('aria-hidden', 'true');
  const i = ModalStack.indexOf(node);
  if (i > -1) ModalStack.splice(i, 1);
  if (!ModalStack.length) document.body.style.overflow = '';
  const back = node.dataset.returnFocus && document.getElementById(node.dataset.returnFocus);
  if (back) back.focus();
  AutoHub.log({ type: 'modal-close', id: node.id, text: '', value: '', result: 'PASS' });
}

/** Promise-based confirmation dialog. Resolves true/false. */
function confirmDialog(options = {}) {
  const {
    title = 'Please confirm',
    message = 'Are you sure you want to continue?',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    type = 'warning',
    id = 'confirm-dialog'
  } = options;

  return new Promise((resolve) => {
    $(`#${id}`)?.remove();
    const back = el('div', { class: 'modal-backdrop', id, 'data-testid': 'confirm-dialog', role: 'presentation' }, `
      <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="${id}-title" aria-describedby="${id}-text">
        <div class="modal-header">
          <span class="m-ico ${type}">${icon(type === 'danger' ? 'trash' : 'alert', 20)}</span>
          <h4 id="${id}-title">${escapeHtml(title)}</h4>
          <button class="modal-close" type="button" aria-label="Close dialog" data-testid="confirm-close">&times;</button>
        </div>
        <div class="modal-body"><p id="${id}-text" data-testid="confirm-message">${escapeHtml(message)}</p></div>
        <div class="modal-footer">
          <button class="btn btn-secondary" type="button" data-testid="confirm-cancel" id="${id}-cancel">${escapeHtml(cancelText)}</button>
          <button class="btn ${type === 'danger' ? 'btn-danger' : 'btn-primary'}" type="button" data-testid="confirm-ok" id="${id}-ok">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `);
    document.body.appendChild(back);

    const finish = (value) => {
      closeModal(back);
      setTimeout(() => back.remove(), 220);
      resolve(value);
    };
    $(`#${id}-ok`, back).addEventListener('click', () => finish(true));
    $(`#${id}-cancel`, back).addEventListener('click', () => finish(false));
    $('.modal-close', back).addEventListener('click', () => finish(false));
    back.addEventListener('click', (e) => { if (e.target === back) finish(false); });
    back.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(false); });
    openModal(back);
  });
}

/* Global modal behaviour: ESC closes the top modal, backdrop click closes,
   and every [data-close-modal] button closes its own dialog.            */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ModalStack.length) {
    const top = ModalStack[ModalStack.length - 1];
    if (top.dataset.noEscape !== 'true') closeModal(top);
  }
});
document.addEventListener('click', (e) => {
  const closer = e.target.closest('[data-close-modal]');
  if (closer) {
    const target = closer.getAttribute('data-close-modal');
    closeModal(target && target !== 'true' ? target : closer.closest('.modal-backdrop'));
    return;
  }
  const opener = e.target.closest('[data-open-modal]');
  if (opener) openModal(opener.getAttribute('data-open-modal'));
  if (e.target.classList && e.target.classList.contains('modal-backdrop') && e.target.dataset.staticBackdrop !== 'true') {
    closeModal(e.target);
  }
});

/* ==========================================================================
   8. Automation event log
   ========================================================================== */
const EventLog = {
  rows: [],
  max: 200,
  /** Add a row to the log. Password values are never stored. */
  add(entry) {
    const row = {
      time: new Date(),
      type: entry.type || 'event',
      id: entry.id || '-',
      text: (entry.text || '').toString().trim().slice(0, 80) || '-',
      value: entry.value === undefined || entry.value === null || entry.value === '' ? '-' : String(entry.value).slice(0, 80),
      result: entry.result || 'INFO'
    };
    this.rows.unshift(row);
    if (this.rows.length > this.max) this.rows.length = this.max;
    this.render();
    return row;
  },
  clear() {
    this.rows = [];
    this.render();
  },
  toText() {
    if (!this.rows.length) return 'No events recorded.';
    const head = ['Timestamp', 'Event Type', 'Element ID', 'Element Text', 'Value', 'Result'].join(' | ');
    const body = this.rows.map((r) => [fmtTime(r.time), r.type, r.id, r.text, r.value, r.result].join(' | '));
    return [head, '-'.repeat(head.length), ...body].join('\n');
  },
  render() {
    const body = $('#event-log-body');
    if (!body) return;
    const count = $('#event-log-count');
    if (count) count.textContent = String(this.rows.length);
    if (!this.rows.length) {
      body.innerHTML = `<tr><td colspan="6" class="log-empty" data-testid="event-log-empty">No events logged yet — interact with the page and the log will fill up.</td></tr>`;
      return;
    }
    body.innerHTML = this.rows.slice(0, 60).map((r) => {
      const cls = r.result === 'PASS' ? 'r-pass' : r.result === 'FAIL' ? 'r-fail' : r.result === 'WARN' ? 'r-warn' : '';
      return `<tr data-testid="event-log-row">
        <td>${fmtTime(r.time)}</td>
        <td>${escapeHtml(r.type)}</td>
        <td>${escapeHtml(r.id)}</td>
        <td>${escapeHtml(r.text)}</td>
        <td>${escapeHtml(r.value)}</td>
        <td class="${cls}">${escapeHtml(r.result)}</td>
      </tr>`;
    }).join('');
  }
};

function fmtTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleTimeString('en-GB', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}

/** True when a value must never be logged (password fields). */
function isSensitive(node) {
  if (!node) return false;
  if (node.type === 'password') return true;
  const hay = `${node.id || ''} ${node.name || ''} ${node.getAttribute?.('data-testid') || ''}`.toLowerCase();
  return /pass|pwd|secret|cvv|card-number/.test(hay);
}

/* ==========================================================================
   9. Developer panel
   ========================================================================== */
const DevPanel = {
  lastClickedId: '-',
  lastInteraction: '-',
  mount(host) {
    host.classList.add('util-panel');
    host.innerHTML = `
      <div class="up-head">
        <h3>${icon('terminal', 18)} Developer Panel</h3>
        <div class="up-actions">
          <button class="btn btn-sm btn-secondary" type="button" id="dev-refresh" data-testid="dev-refresh">${icon('refresh', 14)} Refresh</button>
          <button class="btn btn-sm btn-danger" type="button" id="dev-clear-storage" data-testid="clear-storage-button">${icon('trash', 14)} Clear Storage</button>
        </div>
      </div>
      <div class="up-body">
        <div class="dev-grid" id="dev-grid" data-testid="developer-panel-grid"></div>
        <div class="divider-label" style="padding-inline:1.1rem;">localStorage</div>
        <pre class="storage-view" id="dev-localstorage" data-testid="dev-localstorage"></pre>
        <div class="divider-label" style="padding-inline:1.1rem;">sessionStorage</div>
        <pre class="storage-view" id="dev-sessionstorage" data-testid="dev-sessionstorage"></pre>
      </div>`;
    $('#dev-refresh', host).addEventListener('click', () => { this.update(); toast('Developer panel refreshed.', 'info'); });
    $('#dev-clear-storage', host).addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Clear browser storage?',
        message: 'This removes every localStorage and sessionStorage value created by this practice site (progress, cart, session, drafts).',
        confirmText: 'Clear storage',
        type: 'danger'
      });
      if (!ok) { toast('Clear storage cancelled.', 'info'); return; }
      try { localStorage.clear(); sessionStorage.clear(); } catch (e) { /* ignore */ }
      this.update();
      toast('localStorage and sessionStorage cleared.', 'success', 'Storage cleared');
      AutoHub.log({ type: 'click', id: 'dev-clear-storage', text: 'Clear Storage', value: '', result: 'PASS' });
    });
    this.update();
    setInterval(() => this.update(), 2000);
    window.addEventListener('resize', () => this.update());
  },
  update() {
    const grid = $('#dev-grid');
    if (!grid) return;
    const items = [
      ['Page Title', document.title],
      ['Page ID', CURRENT_PAGE],
      ['Current URL', window.location.href],
      ['Viewport Width', `${window.innerWidth} px`],
      ['Viewport Height', `${window.innerHeight} px`],
      ['Device Pixel Ratio', String(window.devicePixelRatio)],
      ['Browser Language', navigator.language],
      ['Dark Mode', document.documentElement.getAttribute('data-theme') === 'dark' ? 'ON' : 'OFF'],
      ['Session User', (Session.get() || {}).username || 'not logged in'],
      ['Last Clicked Element', this.lastClickedId],
      ['Last Interaction Time', this.lastInteraction],
      ['Logged Events', String(EventLog.rows.length)]
    ];
    grid.innerHTML = items.map(([k, v], i) => `
      <div class="dev-item" data-testid="dev-item-${i}">
        <div class="k">${escapeHtml(k)}</div>
        <div class="v" data-testid="dev-value-${k.toLowerCase().replace(/[^a-z]+/g, '-')}">${escapeHtml(v)}</div>
      </div>`).join('');
    $('#dev-localstorage').textContent = dumpStorage(localStorage);
    $('#dev-sessionstorage').textContent = dumpStorage(sessionStorage);
  }
};

function dumpStorage(storage) {
  try {
    if (!storage.length) return '(empty)';
    return Object.keys(storage)
      .sort()
      .map((k) => {
        let v = storage.getItem(k) || '';
        if (v.length > 320) v = `${v.slice(0, 320)}… (${v.length} chars)`;
        return `${k} = ${v}`;
      })
      .join('\n');
  } catch (e) {
    return '(storage not accessible)';
  }
}

/* ==========================================================================
   10. Locator practice data + panel
   ========================================================================== */
const LOCATOR_TYPES = [
  'ID', 'Name', 'Class name', 'Tag name', 'Link text', 'Partial link text', 'CSS selector',
  'Basic XPath', 'Relative XPath', 'XPath text()', 'XPath contains()', 'XPath starts-with()',
  'XPath normalize-space()', 'Parent → child XPath', 'following-sibling', 'preceding-sibling',
  'ancestor', 'descendant', 'XPath AND', 'XPath OR', 'XPath position()', 'XPath last()'
];

/** Per-page sample answers revealed by "Show Locator Answer". */
const LOCATOR_ANSWERS = {
  login: [
    { target: 'Username field', css: '#login-username, input[data-testid="login-username"]', xpath: '//input[@id="login-username"]' },
    { target: 'Password field by name', css: 'input[name="password"]', xpath: '//input[@name="password"]' },
    { target: 'Login button by text', css: 'button[data-testid="login-button"]', xpath: '//button[normalize-space(text())="Login"]' },
    { target: 'Forgot password link (partial text)', css: 'a#forgot-password-link', xpath: '//a[contains(text(),"Forgot")]' },
    { target: 'Error message following the username input', css: '#login-username + .error-msg, #username-error', xpath: '//input[@id="login-username"]/following-sibling::span[@id="username-error"]' },
    { target: 'Remember-me checkbox parent label', css: 'label.check:has(#remember-me)', xpath: '//input[@id="remember-me"]/parent::label' }
  ],
  register: [
    { target: 'First name (starts-with on a dynamic id)', css: 'input[id^="reg-first"]', xpath: '//input[starts-with(@id,"reg-first")]' },
    { target: 'Gender radio — Female', css: 'input[name="gender"][value="female"]', xpath: '//input[@name="gender" and @value="female"]' },
    { target: 'Skills checkbox group', css: 'input[name="skills"]', xpath: '//input[@name="skills"]' },
    { target: 'Country dropdown option India', css: '#reg-country option[value="India"]', xpath: '//select[@id="reg-country"]/option[text()="India"]' },
    { target: 'Submit button (AND condition)', css: 'button#registration-submit[type="submit"]', xpath: '//button[@id="registration-submit" and @type="submit"]' },
    { target: 'Terms error message', css: '#terms-error', xpath: '//input[@id="reg-terms"]/ancestor::div[contains(@class,"field")]//span[contains(@class,"error-msg")]' }
  ],
  elements: [
    { target: 'Third button inside the button group', css: '#button-group .btn:nth-of-type(3)', xpath: '(//div[@id="button-group"]//button)[3]' },
    { target: 'Last button in the group', css: '#button-group .btn:last-of-type', xpath: '(//div[@id="button-group"]//button)[last()]' },
    { target: 'Text with extra spaces', css: '#spaced-text', xpath: '//p[normalize-space(text())="Automation Testing Practice Hub"]' },
    { target: 'Duplicate text — second occurrence', css: '[data-testid="duplicate-text"]:nth-of-type(2)', xpath: '(//span[text()="Duplicate Label"])[2]' },
    { target: 'Element with no ID (via parent heading)', css: '#no-id-section p', xpath: '//h4[text()="Element Without ID"]/following-sibling::p' },
    { target: 'Dynamic ID button (contains)', css: 'button[id*="dynamic-btn"]', xpath: '//button[contains(@id,"dynamic-btn")]' },
    { target: 'Read-only input (OR condition)', css: 'input[readonly], input[disabled]', xpath: '//input[@readonly or @disabled]' },
    { target: 'Nested deep button', css: '#nested-wrapper div div div button', xpath: '//div[@id="nested-wrapper"]//descendant::button' }
  ],
  forms: [
    { target: 'Contact form submit', css: 'form#contact-form button[type="submit"]', xpath: '//form[@id="contact-form"]//button[@type="submit"]' },
    { target: 'Employee form department select', css: '#employee-department', xpath: '//select[@id="employee-department"]' },
    { target: 'Feedback rating stars', css: '#feedback-rating input[type="radio"]', xpath: '//div[@id="feedback-rating"]//input[@type="radio"]' },
    { target: 'Conditional "Other" field', css: '#dependent-other-wrap:not(.hidden) input', xpath: '//div[@id="dependent-other-wrap"][not(contains(@class,"hidden"))]//input' },
    { target: 'Character counter next to textarea', css: '#contact-message ~ .char-counter', xpath: '//textarea[@id="contact-message"]/following-sibling::div[contains(@class,"char-counter")]' }
  ],
  dropdowns: [
    { target: 'Native single select', css: '#standard-select', xpath: '//select[@id="standard-select"]' },
    { target: 'Option by visible text', css: '#standard-select option[value="qa"]', xpath: '//select[@id="standard-select"]/option[normalize-space()="QA Engineer"]' },
    { target: 'Custom dropdown toggle', css: '#searchable-dropdown .cs-toggle', xpath: '//div[@id="searchable-dropdown"]//button[contains(@class,"cs-toggle")]' },
    { target: 'Custom dropdown option Chennai', css: '#searchable-dropdown .cs-options li[data-value="Chennai"]', xpath: '//ul[contains(@class,"cs-options")]/li[text()="Chennai"]' },
    { target: 'Grouped option under Asia', css: '#grouped-select optgroup[label="Asia"] option', xpath: '//optgroup[@label="Asia"]/option' },
    { target: 'Cascading city select after state', css: '#cascade-state + .field #cascade-city, #cascade-city', xpath: '//select[@id="cascade-state"]/following::select[@id="cascade-city"]' }
  ],
  'date-time': [
    { target: 'Native date input', css: '#native-date', xpath: '//input[@id="native-date"]' },
    { target: 'Custom calendar next-month button', css: '#custom-calendar [data-role="next-month"]', xpath: '//div[@id="custom-calendar"]//button[@data-role="next-month"]' },
    { target: 'Day cell 15', css: '#custom-calendar .cal-day[data-day="15"]', xpath: '//div[@id="custom-calendar"]//button[normalize-space(text())="15"]' },
    { target: 'Enabled time slot', css: '#time-slots .slot:not(:disabled)', xpath: '//div[@id="time-slots"]//button[not(@disabled)]' },
    { target: 'Today button', css: '[data-testid="calendar-today"]', xpath: '//button[normalize-space()="Today"]' }
  ],
  tables: [
    { target: 'Employee table', css: 'table#employee-table', xpath: '//table[@id="employee-table"]' },
    { target: 'All data rows', css: '#employee-table tbody tr', xpath: '//table[@id="employee-table"]/tbody/tr' },
    { target: 'Last row', css: '#employee-table tbody tr:last-child', xpath: '(//table[@id="employee-table"]/tbody/tr)[last()]' },
    { target: 'Row by employee name', css: '#employee-table tbody tr[data-name="Priya Sharma"]', xpath: '//td[normalize-space(text())="Priya Sharma"]/parent::tr' },
    { target: 'Salary of a named employee (following-sibling)', css: '#employee-table tbody tr[data-name="Priya Sharma"] td:nth-child(7)', xpath: '//td[text()="Priya Sharma"]/following-sibling::td[4]' },
    { target: 'Delete button of a named row', css: '#employee-table tbody tr[data-name="Priya Sharma"] [data-action="delete"]', xpath: '//td[text()="Priya Sharma"]/ancestor::tr//button[@data-action="delete"]' },
    { target: 'Header cell Department', css: '#employee-table thead th[data-sort="department"]', xpath: '//table[@id="employee-table"]//th[normalize-space()="Department"]' },
    { target: 'Third column of second row', css: '#employee-table tbody tr:nth-child(2) td:nth-child(3)', xpath: '//table[@id="employee-table"]/tbody/tr[2]/td[3]' }
  ],
  alerts: [
    { target: 'Simple alert trigger', css: '#simple-alert-button', xpath: '//button[@id="simple-alert-button"]' },
    { target: 'Confirm alert trigger', css: '[data-testid="confirm-alert-button"]', xpath: '//button[@data-testid="confirm-alert-button"]' },
    { target: 'Result output', css: '#alert-result', xpath: '//div[@id="alert-result"]' },
    { target: 'Modal OK button', css: '#success-modal [data-testid="success-modal-ok"]', xpath: '//div[@id="success-modal"]//button[normalize-space()="OK"]' },
    { target: 'Nested modal close', css: '#nested-modal-2 .modal-close', xpath: '//div[@id="nested-modal-2"]//button[contains(@class,"modal-close")]' }
  ],
  windows: [
    { target: 'Open new tab button', css: '#open-new-tab', xpath: '//button[@id="open-new-tab"]' },
    { target: 'Child window message output', css: '#child-message', xpath: '//div[@id="child-message"]' },
    { target: 'Simulated app tab 2', css: '.tab-btn[data-tab="app-tab-2"]', xpath: '//button[@data-tab="app-tab-2"]' }
  ],
  frames: [
    { target: 'Form frame', css: 'iframe#form-frame', xpath: '//iframe[@id="form-frame"]' },
    { target: 'Frame by name', css: 'iframe[name="tableFrame"]', xpath: '//iframe[@name="tableFrame"]' },
    { target: 'Field inside the frame (after switching)', css: '#frame-username', xpath: '//input[@id="frame-username"]' },
    { target: 'Nested inner frame', css: 'iframe#nested-outer-frame', xpath: '//iframe[@id="nested-outer-frame"]' }
  ],
  'mouse-actions': [
    { target: 'Double click target', css: '#double-click-box', xpath: '//div[@id="double-click-box"]' },
    { target: 'Right click target', css: '[data-testid="right-click-box"]', xpath: '//div[@data-testid="right-click-box"]' },
    { target: 'Hover menu item', css: '#hover-menu .hover-item:nth-child(2)', xpath: '(//div[@id="hover-menu"]//a)[2]' },
    { target: 'Drag source / drop target', css: '#drag-source, #drop-target', xpath: '//div[@id="drag-source"] | //div[@id="drop-target"]' },
    { target: 'Slider input', css: '#action-slider', xpath: '//input[@id="action-slider"]' }
  ],
  'dynamic-elements': [
    { target: 'Element appearing after 3s', css: '#delayed-element', xpath: '//div[@id="delayed-element"]' },
    { target: 'Button enabled after 4s', css: '#enable-after-delay:not([disabled])', xpath: '//button[@id="enable-after-delay" and not(@disabled)]' },
    { target: 'Dynamic id button', css: 'button[id^="dyn-"]', xpath: '//button[starts-with(@id,"dyn-")]' },
    { target: 'Progress bar value', css: '#progress-bar-demo .progress-bar', xpath: '//div[@id="progress-bar-demo"]//div[contains(@class,"progress-bar")]' },
    { target: 'Lazy card 7', css: '#lazy-container .card:nth-child(7)', xpath: '(//div[@id="lazy-container"]//div[contains(@class,"card")])[7]' },
    { target: 'Blocking overlay (must disappear)', css: '#overlay-demo .overlay-block', xpath: '//div[@id="overlay-demo"]//div[contains(@class,"overlay-block")]' }
  ],
  'upload-download': [
    { target: 'Single file input', css: 'input#upload-input', xpath: '//input[@id="upload-input"]' },
    { target: 'Multiple file input', css: 'input#multi-upload-input[multiple]', xpath: '//input[@id="multi-upload-input" and @multiple]' },
    { target: 'Drop zone', css: '#drag-drop-zone', xpath: '//div[@id="drag-drop-zone"]' },
    { target: 'Remove first uploaded file', css: '#upload-file-list .file-item:first-child [data-action="remove"]', xpath: '(//ul[@id="upload-file-list"]/li)[1]//button[@data-action="remove"]' },
    { target: 'CSV download link', css: '[data-testid="download-csv"]', xpath: '//button[@data-testid="download-csv"]' }
  ],
  ecommerce: [
    { target: 'Product card by name', css: '.product-card[data-name="Wireless Mouse"]', xpath: '//h3[text()="Wireless Mouse"]/ancestor::div[contains(@class,"product-card")]' },
    { target: 'Add-to-cart of a named product', css: '.product-card[data-name="Wireless Mouse"] [data-testid="add-to-cart"]', xpath: '//h3[text()="Wireless Mouse"]/ancestor::div[contains(@class,"product-card")]//button[@data-testid="add-to-cart"]' },
    { target: 'Price of the third product', css: '#product-grid .product-card:nth-child(3) .p-price', xpath: '(//div[@id="product-grid"]//div[contains(@class,"product-card")])[3]//div[contains(@class,"p-price")]' },
    { target: 'Coupon input and apply', css: '#coupon-code, [data-testid="apply-coupon"]', xpath: '//input[@id="coupon-code"] | //button[@data-testid="apply-coupon"]' },
    { target: 'Cart total', css: '[data-testid="cart-total"]', xpath: '//span[@data-testid="cart-total"]' },
    { target: 'Place order button', css: '#checkout-submit', xpath: '//button[@id="checkout-submit"]' }
  ],
  'shadow-dom': [
    { target: 'Shadow host', css: 'shadow-input-field#shadow-input-host', xpath: '//shadow-input-field[@id="shadow-input-host"] (host only — XPath cannot cross the shadow boundary)' },
    { target: 'Input inside shadow root', css: 'shadow-input-field#shadow-input-host >> input (Playwright) / JS: host.shadowRoot.querySelector("input")', xpath: 'Not reachable with XPath — use shadowRoot / piercing selectors' },
    { target: 'Nested shadow component', css: 'shadow-outer-card >> shadow-inner-badge >> span', xpath: 'Not reachable with XPath' }
  ],
  accessibility: [
    { target: 'Input by aria-label', css: 'input[aria-label="Search practice modules"]', xpath: '//input[@aria-label="Search practice modules"]' },
    { target: 'Field described by hint', css: 'input[aria-describedby="a11y-email-hint"]', xpath: '//input[@aria-describedby="a11y-email-hint"]' },
    { target: 'Custom role=button', css: '[role="button"][data-testid="a11y-role-button"]', xpath: '//*[@role="button" and @data-testid="a11y-role-button"]' },
    { target: 'Image missing alt (bad zone)', css: '.bad-zone img:not([alt])', xpath: '//div[contains(@class,"bad-zone")]//img[not(@alt)]' },
    { target: 'Empty button (bad zone)', css: '.bad-zone button:empty', xpath: '//div[contains(@class,"bad-zone")]//button[not(normalize-space())]' }
  ],
  challenges: [
    { target: 'Challenge 3 — third button', css: '#challenge-3 button:nth-of-type(3)', xpath: '(//div[@id="challenge-3"]//button)[3]' },
    { target: 'Challenge 4 — last table row', css: '#challenge-table tbody tr:last-child', xpath: '(//table[@id="challenge-table"]//tbody/tr)[last()]' },
    { target: 'Challenge 6 — button by parent heading', css: '#challenge-6 h4 + div button', xpath: '//h4[text()="Reports Section"]/following-sibling::div//button' },
    { target: 'Challenge 16 — following sibling', css: '#challenge-16 .target + .sibling', xpath: '//span[@class="target"]/following-sibling::span[@class="sibling"]' },
    { target: 'Challenge 17 — parent element', css: '#challenge-17 .child', xpath: '//span[@id="challenge-child"]/parent::div' }
  ],
  'test-scenarios': [
    { target: 'Scenario table rows', css: '#scenario-table tbody tr', xpath: '//table[@id="scenario-table"]/tbody/tr' },
    { target: 'Row by scenario ID', css: 'tr[data-scenario-id="TS_LOGIN_01"]', xpath: '//td[text()="TS_LOGIN_01"]/parent::tr' },
    { target: 'High priority rows', css: 'tr[data-priority="High"]', xpath: '//tr[td[normalize-space()="High"]]' },
    { target: 'Completed checkbox of a scenario', css: 'tr[data-scenario-id="TS_LOGIN_01"] input[type="checkbox"]', xpath: '//td[text()="TS_LOGIN_01"]/ancestor::tr//input[@type="checkbox"]' }
  ]
};

const LocatorPanel = {
  mount(host) {
    const answers = LOCATOR_ANSWERS[CURRENT_PAGE] || [];
    host.classList.add('locator-panel');
    host.innerHTML = `
      <button class="lp-head" type="button" id="locator-panel-toggle" data-testid="locator-panel-toggle"
              aria-expanded="false" aria-controls="locator-panel-body">
        ${icon('code', 18)} Locator Practice Information
        <span class="badge badge-purple" style="margin-left:auto">${answers.length} sample locators</span>
      </button>
      <div class="lp-body" id="locator-panel-body">
        <p class="text-small">Try to build the locators yourself first. The list below shows <strong>which locator strategies are
        worth practising on this page</strong> — the actual selectors stay hidden until you press
        <em>Show Locator Answer</em>.</p>
        <div class="locator-types">${LOCATOR_TYPES.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}</div>
        <button class="btn btn-sm btn-primary" type="button" id="show-locator-answer" data-testid="show-locator-answer">
          ${icon('eye', 14)} Show Locator Answer
        </button>
        <button class="btn btn-sm btn-secondary hidden" type="button" id="hide-locator-answer" data-testid="hide-locator-answer">
          ${icon('eyeOff', 14)} Hide Answer
        </button>
        <div class="locator-answer" id="locator-answer" data-testid="locator-answer">
          ${answers.length ? `<table>
            <thead><tr><th>Target element</th><th>CSS selector</th><th>XPath</th></tr></thead>
            <tbody>${answers.map((a) => `<tr>
              <td>${escapeHtml(a.target)}</td>
              <td><code>${escapeHtml(a.css)}</code></td>
              <td><code>${escapeHtml(a.xpath)}</code></td>
            </tr>`).join('')}</tbody>
          </table>` : '<p class="text-muted">No sample locators registered for this page.</p>'}
        </div>
      </div>`;

    const toggle = $('#locator-panel-toggle', host);
    toggle.addEventListener('click', () => {
      const open = host.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      AutoHub.log({ type: 'click', id: 'locator-panel-toggle', text: 'Locator Practice Information', value: open ? 'expanded' : 'collapsed', result: 'PASS' });
    });
    $('#show-locator-answer', host).addEventListener('click', () => {
      $('#locator-answer', host).classList.add('revealed');
      $('#show-locator-answer', host).classList.add('hidden');
      $('#hide-locator-answer', host).classList.remove('hidden');
      toast('Sample CSS and XPath locators revealed.', 'info', 'Locator answers');
      AutoHub.log({ type: 'click', id: 'show-locator-answer', text: 'Show Locator Answer', value: 'revealed', result: 'PASS' });
    });
    $('#hide-locator-answer', host).addEventListener('click', () => {
      $('#locator-answer', host).classList.remove('revealed');
      $('#hide-locator-answer', host).classList.add('hidden');
      $('#show-locator-answer', host).classList.remove('hidden');
    });
  }
};

/* ==========================================================================
   11. Learning progress & recently visited modules
   ========================================================================== */
const Progress = {
  all() { return Store.get(KEYS.progress, {}); },
  markVisited(moduleId) {
    if (!moduleId || !MODULE_MAP[moduleId]) return;
    const data = this.all();
    data[moduleId] = { visits: (data[moduleId]?.visits || 0) + 1, last: new Date().toISOString() };
    Store.set(KEYS.progress, data);
    this.pushRecent(moduleId);
  },
  pushRecent(moduleId) {
    const mod = MODULE_MAP[moduleId];
    if (!mod || mod.practice === false) return;
    let list = Store.get(KEYS.recent, []).filter((r) => r.id !== moduleId);
    list.unshift({ id: moduleId, title: mod.title, time: new Date().toISOString() });
    list = list.slice(0, 6);
    Store.set(KEYS.recent, list);
  },
  recent() { return Store.get(KEYS.recent, []); },
  stats() {
    const data = this.all();
    const visited = PRACTICE_MODULES.filter((m) => data[m.id]).length;
    const total = PRACTICE_MODULES.length;
    return { visited, total, percent: total ? Math.round((visited / total) * 100) : 0 };
  },
  reset() {
    Store.remove(KEYS.progress);
    Store.remove(KEYS.recent);
  }
};

/* ==========================================================================
   12. Layout injection: navbar, drawer, sidebar, breadcrumb, footer
   ========================================================================== */
const PRIMARY_NAV = ['home', 'login', 'register', 'elements', 'forms'];
const MENU_NAV = MODULES.filter((m) => m.nav && !PRIMARY_NAV.includes(m.id));

function buildNavbar(host) {
  const session = Session.get();
  host.className = 'navbar';
  host.setAttribute('data-testid', 'app-navbar');
  host.innerHTML = `
    <div class="container navbar-inner">
      <a class="brand" href="${link('index.html')}" data-testid="brand-link" aria-label="Automation Testing Practice Hub home">
        <span class="brand-mark">${icon('beaker', 21)}</span>
        <span>Automation Testing Practice Hub<small>Practice UI automation safely</small></span>
      </a>

      <ul class="nav-links" id="primary-nav" data-testid="primary-nav">
        ${PRIMARY_NAV.map((id) => navItem(MODULE_MAP[id])).join('')}
        <li class="nav-dropdown" id="modules-dropdown">
          <button class="nav-link" type="button" id="modules-menu-button" data-testid="modules-menu-button"
                  aria-expanded="false" aria-haspopup="true" aria-controls="modules-menu-panel">
            ${icon('layers', 16)} Practice Modules ${icon('chevronDown', 14)}
          </button>
          <div class="nav-panel" id="modules-menu-panel" role="menu" aria-labelledby="modules-menu-button">
            <div class="nav-panel-title">All practice modules</div>
            ${MENU_NAV.map((m) => `<a role="menuitem" href="${link(m.file)}" data-testid="nav-${m.id}"
                class="${CURRENT_PAGE === m.id ? 'active' : ''}">${icon(m.icon, 16)} ${escapeHtml(m.title)}
                <span class="badge badge-${m.level}" style="margin-left:auto">${m.level}</span></a>`).join('')}
            <div class="nav-panel-title">Extras</div>
            <a role="menuitem" href="${link('shadow-dom.html')}" data-testid="nav-shadow-dom" class="${CURRENT_PAGE === 'shadow-dom' ? 'active' : ''}">${icon('layers', 16)} Shadow DOM</a>
            <a role="menuitem" href="${link('challenges.html')}" data-testid="nav-challenges" class="${CURRENT_PAGE === 'challenges' ? 'active' : ''}">${icon('target', 16)} Automation Challenges</a>
            <a role="menuitem" href="${link('dashboard.html')}" data-testid="nav-dashboard" class="${CURRENT_PAGE === 'dashboard' ? 'active' : ''}">${icon('gauge', 16)} Dashboard</a>
            <a role="menuitem" href="${link('profile.html')}" data-testid="nav-profile" class="${CURRENT_PAGE === 'profile' ? 'active' : ''}">${icon('user', 16)} Profile</a>
          </div>
        </li>
      </ul>

      <div class="nav-actions">
        ${session ? `<a class="session-chip" href="${link('dashboard.html')}" data-testid="nav-session-chip" title="Open dashboard">
            <span class="avatar-xs">${escapeHtml(session.username.slice(0, 2).toUpperCase())}</span>${escapeHtml(session.username)}
          </a>
          <button class="icon-btn" type="button" id="nav-logout" data-testid="nav-logout-button" title="Logout" aria-label="Logout">${icon('logout', 18)}</button>`
    : `<a class="btn btn-sm btn-primary" href="${link('login.html')}" data-testid="nav-login-button">${icon('lock', 15)} Login</a>`}
        <button class="icon-btn" type="button" data-testid="theme-toggle" data-role="theme-toggle"
                id="theme-toggle" aria-label="Toggle dark mode" title="Toggle theme">${icon('moon', 18)}</button>
        <button class="icon-btn nav-toggle" type="button" id="mobile-nav-toggle" data-testid="mobile-nav-toggle"
                aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-drawer">${icon('menu', 18)}</button>
      </div>
    </div>`;

  // Modules dropdown
  const dd = $('#modules-dropdown', host);
  const ddBtn = $('#modules-menu-button', host);
  ddBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dd.classList.toggle('open');
    ddBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!dd.contains(e.target)) { dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded', 'false'); }
  });

  // Theme + logout + mobile drawer
  $('#theme-toggle', host).addEventListener('click', () => Theme.toggle());
  $('#nav-logout', host)?.addEventListener('click', () => AutoHub.doLogout());

  const drawer = buildMobileDrawer();
  const mobBtn = $('#mobile-nav-toggle', host);
  mobBtn.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    mobBtn.innerHTML = icon(open ? 'close' : 'menu', 18);
    mobBtn.setAttribute('aria-expanded', String(open));
  });
}

function navItem(mod) {
  if (!mod) return '';
  return `<li><a class="nav-link ${CURRENT_PAGE === mod.id ? 'active' : ''}" href="${link(mod.file)}"
    data-testid="nav-${mod.id}">${icon(mod.icon, 16)} ${escapeHtml(mod.title)}</a></li>`;
}

function buildMobileDrawer() {
  let drawer = $('#mobile-drawer');
  if (drawer) return drawer;
  drawer = el('div', { id: 'mobile-drawer', class: 'mobile-drawer', 'data-testid': 'mobile-drawer' }, `
    <p class="text-muted text-small text-bold" style="letter-spacing:.06em;text-transform:uppercase">Navigation</p>
    ${MODULES.filter((m) => m.nav).map((m) => `<a href="${link(m.file)}" class="${CURRENT_PAGE === m.id ? 'active' : ''}"
        data-testid="mnav-${m.id}">${icon(m.icon, 18)} ${escapeHtml(m.title)}
        <span class="badge badge-${m.level}" style="margin-left:auto">${m.level}</span></a>`).join('')}
    <a href="${link('shadow-dom.html')}" data-testid="mnav-shadow-dom">${icon('layers', 18)} Shadow DOM</a>
    <a href="${link('challenges.html')}" data-testid="mnav-challenges">${icon('target', 18)} Automation Challenges</a>
    <a href="${link('dashboard.html')}" data-testid="mnav-dashboard">${icon('gauge', 18)} Dashboard</a>
    <a href="${link('profile.html')}" data-testid="mnav-profile">${icon('user', 18)} Profile</a>
  `);
  document.body.appendChild(drawer);
  return drawer;
}

function buildSidebar(host) {
  host.className = 'sidebar';
  host.setAttribute('data-testid', 'app-sidebar');
  host.setAttribute('aria-label', 'Practice module navigation');
  const groups = [
    { label: 'Getting started', ids: ['home', 'login', 'register', 'test-scenarios'] },
    { label: 'Core elements', ids: ['elements', 'forms', 'dropdowns', 'date-time', 'tables'] },
    { label: 'Browser interactions', ids: ['alerts', 'windows', 'frames', 'mouse-actions', 'upload-download'] },
    { label: 'Advanced', ids: ['dynamic-elements', 'shadow-dom', 'ecommerce', 'accessibility', 'challenges'] },
    { label: 'Account', ids: ['dashboard', 'profile'] }
  ];
  host.innerHTML = groups.map((g) => `
    <h6>${escapeHtml(g.label)}</h6>
    ${g.ids.map((id) => {
    const m = MODULE_MAP[id];
    if (!m) return '';
    return `<a class="sidebar-link ${CURRENT_PAGE === id ? 'active' : ''}" href="${link(m.file)}"
        data-testid="side-${id}" ${CURRENT_PAGE === id ? 'aria-current="page"' : ''}>
        ${icon(m.icon, 17)} <span>${escapeHtml(m.title)}</span>
        <span class="level-dot ${m.level}" title="${m.level}"></span></a>`;
  }).join('')}`).join('');
}

function buildBreadcrumb(host) {
  const mod = CURRENT_MODULE;
  host.className = 'breadcrumb';
  host.setAttribute('data-testid', 'breadcrumb');
  host.setAttribute('aria-label', 'Breadcrumb');
  host.innerHTML = `
    <li><a href="${link('index.html')}" data-testid="breadcrumb-home">${icon('home', 14)} Home</a></li>
    <li class="sep">${icon('chevronRight', 13)}</li>
    <li><a href="${link('index.html')}#modules" data-testid="breadcrumb-modules">Practice Modules</a></li>
    <li class="sep">${icon('chevronRight', 13)}</li>
    <li class="current" aria-current="page" data-testid="breadcrumb-current">${escapeHtml(mod ? mod.title : document.title)}</li>`;
}

function buildPageHeader(host) {
  const mod = CURRENT_MODULE;
  if (!mod) return;
  const subtitle = host.getAttribute('data-subtitle') || mod.desc;
  host.className = 'page-header';
  host.setAttribute('data-testid', 'page-header');
  host.innerHTML = `
    <div class="flex-center" style="align-items:flex-start;gap:.9rem">
      <span class="page-icon">${icon(mod.icon, 24)}</span>
      <div style="min-width:0">
        <div class="flex-center flex-wrap" style="gap:.45rem;margin-bottom:.3rem">
          <span class="badge badge-${mod.level}" data-testid="page-level">${mod.level}</span>
          <span class="badge badge-primary">module: ${escapeHtml(mod.id)}</span>
        </div>
        <h1 data-testid="page-title">${escapeHtml(mod.title)}</h1>
        <p>${escapeHtml(subtitle)}</p>
      </div>
    </div>`;
}

function buildFooter(host) {
  host.className = 'site-footer';
  host.setAttribute('data-testid', 'app-footer');
  const col = (title, ids, extra = '') => `
    <div>
      <h5>${escapeHtml(title)}</h5>
      <ul>
        ${ids.map((id) => {
    const m = MODULE_MAP[id];
    return m ? `<li><a href="${link(m.file)}" data-testid="footer-${id}">${escapeHtml(m.title)}</a></li>` : '';
  }).join('')}
        ${extra}
      </ul>
    </div>`;
  host.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="brand" style="margin-bottom:.6rem">
            <span class="brand-mark">${icon('beaker', 21)}</span>
            <span>Automation Testing Practice Hub<small>100% static · offline friendly</small></span>
          </div>
          <p class="text-small">A safe, fully static playground for practising Selenium, Playwright, Cypress and FireFlink
          automation: locators, waits, forms, tables, frames, alerts, uploads, shadow DOM and more.
          No backend, no API calls, no tracking.</p>
          <div class="tool-badges">
            ${['selenium', 'playwright', 'cypress', 'fireflink'].map((t) => `<span class="tool-badge" data-tool="${t}"><span class="dot"></span>${t.charAt(0).toUpperCase() + t.slice(1)}</span>`).join('')}
          </div>
        </div>
        ${col('Practice basics', ['login', 'register', 'elements', 'forms', 'dropdowns'])}
        ${col('Practice advanced', ['tables', 'date-time', 'dynamic-elements', 'ecommerce', 'accessibility'])}
        ${col('Browser & extras', ['alerts', 'windows', 'frames', 'mouse-actions', 'upload-download'],
    `<li><a href="${link('shadow-dom.html')}" data-testid="footer-shadow-dom">Shadow DOM</a></li>
         <li><a href="${link('challenges.html')}" data-testid="footer-challenges">Automation Challenges</a></li>
         <li><a href="${link('test-scenarios.html')}" data-testid="footer-test-scenarios">Test Scenarios</a></li>`)}
      </div>
      <div class="footer-bottom">
        <span>© <span data-role="year"></span> Automation Testing Practice Hub · Sample data is fictional and for training only.</span>
        <span class="flex-center" style="gap:.75rem">
          <a href="${link('index.html')}" data-testid="footer-home">Home</a>
          <a href="${link('test-scenarios.html')}" data-testid="footer-scenarios-link">Test Scenarios</a>
          <a href="${link('accessibility.html')}" data-testid="footer-a11y-link">Accessibility</a>
          <button class="btn-link" type="button" data-testid="footer-back-to-top" id="back-to-top">Back to top ↑</button>
        </span>
      </div>
    </div>`;
  $$('[data-role="year"]', host).forEach((n) => { n.textContent = String(new Date().getFullYear()); });
  $('#back-to-top', host).addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

function buildEventLog(host) {
  host.classList.add('util-panel');
  host.setAttribute('data-testid', 'event-log-panel');
  host.innerHTML = `
    <div class="up-head">
      <h3>${icon('listCheck', 18)} Automation Event Log
        <span class="badge badge-purple" id="event-log-count" data-testid="event-log-count">0</span></h3>
      <div class="up-actions">
        <button class="btn btn-sm btn-secondary" type="button" id="log-clear" data-testid="clear-log-button">${icon('trash', 14)} Clear Log</button>
        <button class="btn btn-sm btn-secondary" type="button" id="log-copy" data-testid="copy-log-button">${icon('copy', 14)} Copy Log</button>
        <button class="btn btn-sm btn-primary" type="button" id="log-download" data-testid="download-log-button">${icon('download', 14)} Download Log</button>
      </div>
    </div>
    <div class="up-body">
      <p class="text-small text-muted" style="padding:.7rem 1.1rem 0;margin:0">
        Every click, input, selection and validation on this page is recorded below.
        <strong>Password values are never logged</strong> — they always appear as <code class="inline-code">********</code>.
      </p>
      <div class="log-table-wrap">
        <table class="log-table" id="event-log-table" data-testid="event-log-table">
          <thead><tr>
            <th>Timestamp</th><th>Event Type</th><th>Element ID</th><th>Element Text</th><th>Value</th><th>Result</th>
          </tr></thead>
          <tbody id="event-log-body"></tbody>
        </table>
      </div>
    </div>`;
  $('#log-clear', host).addEventListener('click', () => {
    EventLog.clear();
    toast('Event log cleared.', 'info', 'Log cleared');
  });
  $('#log-copy', host).addEventListener('click', async () => {
    const ok = await copyText(EventLog.toText());
    toast(ok ? 'Event log copied to the clipboard.' : 'Clipboard blocked by the browser — use Download Log instead.', ok ? 'success' : 'warning');
  });
  $('#log-download', host).addEventListener('click', () => {
    downloadFile(`event-log-${CURRENT_PAGE}-${stamp()}.txt`, EventLog.toText(), 'text/plain');
    toast('Event log downloaded as a .txt file.', 'success', 'Download started');
  });
  EventLog.render();
}

/* ==========================================================================
   13. File download / clipboard helpers
   ========================================================================== */
/** Trigger a client-side file download from a string or Blob. */
function downloadFile(filename, content, mime = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename, style: 'display:none' });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 400);
  AutoHub.log({ type: 'download', id: 'generated-file', text: filename, value: `${(blob.size / 1024).toFixed(2)} KB`, result: 'PASS' });
}

/** Convert an array of objects to CSV text. */
function toCSV(rows, headers) {
  if (!rows.length) return '';
  const cols = headers || Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  return [cols.map(esc).join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n');
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

/* ==========================================================================
   13b. Shared cascading location data (registration, forms, dropdowns, checkout)
        Country → State → City. Used by every cascading dropdown practice.
   ========================================================================== */
const GEO = {
  India: {
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Trichy'],
    Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
    Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'],
    Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik']
  },
  'United States': {
    California: ['San Francisco', 'Los Angeles', 'San Diego', 'San Jose'],
    Texas: ['Austin', 'Dallas', 'Houston', 'San Antonio'],
    'New York': ['New York City', 'Buffalo', 'Rochester', 'Albany'],
    Washington: ['Seattle', 'Spokane', 'Tacoma', 'Bellevue']
  },
  Australia: {
    'New South Wales': ['Sydney', 'Newcastle', 'Wollongong'],
    Victoria: ['Melbourne', 'Geelong', 'Ballarat'],
    Queensland: ['Brisbane', 'Gold Coast', 'Cairns'],
    'Western Australia': ['Perth', 'Fremantle', 'Bunbury']
  }
};

/**
 * Wire a country → state → city cascade onto three <select> elements.
 * Each step is disabled until its parent has a value (classic practice case).
 */
function initCascade(countryId, stateId, cityId, onChange) {
  const country = document.getElementById(countryId);
  const state = document.getElementById(stateId);
  const city = document.getElementById(cityId);
  if (!country || !state || !city) return;

  const fill = (select, items, placeholder) => {
    select.innerHTML = `<option value="">${placeholder}</option>`
      + items.map((i) => `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`).join('');
  };

  country.addEventListener('change', () => {
    const states = Object.keys(GEO[country.value] || {});
    if (states.length) {
      fill(state, states, '-- Select state --');
      state.disabled = false;
    } else {
      fill(state, [], '-- Select country first --');
      state.disabled = true;
    }
    fill(city, [], '-- Select state first --');
    city.disabled = true;
    if (onChange) onChange('country', country.value);
  });

  state.addEventListener('change', () => {
    const cities = (GEO[country.value] || {})[state.value] || [];
    if (cities.length) {
      fill(city, cities, '-- Select city --');
      city.disabled = false;
    } else {
      fill(city, [], '-- Select state first --');
      city.disabled = true;
    }
    if (onChange) onChange('state', state.value);
  });

  city.addEventListener('change', () => { if (onChange) onChange('city', city.value); });
}

/* ==========================================================================
   14. Formatters & validators (reused by every form on the site)
   ========================================================================== */
const Fmt = {
  money(n) {
    return `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  },
  inr(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; },
  date(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return '-';
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  },
  dateTime(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return '-';
    return `${Fmt.date(dt)} ${dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  },
  iso(d) {
    const dt = d instanceof Date ? d : new Date(d);
    const p = (n) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
  },
  bytes(b) {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(2)} MB`;
  },
  stars(rating) {
    const full = Math.round(rating);
    return `<span class="stars" aria-label="${rating} out of 5">${'★'.repeat(full)}<span class="muted">${'★'.repeat(5 - full)}</span></span>`;
  }
};

const Validate = {
  required(v) { return String(v ?? '').trim().length > 0; },
  email(v) { return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(String(v).trim()); },
  phone(v) { return /^[6-9]\d{9}$/.test(String(v).replace(/[\s-]/g, '')); },
  phoneLoose(v) { return /^\+?[\d\s-]{8,15}$/.test(String(v).trim()); },
  username(v) { return /^[a-zA-Z0-9_]{4,20}$/.test(String(v).trim()); },
  /** Strong password: 8+ chars, upper, lower, digit, special. */
  password(v) { return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(String(v)); },
  strength(v) {
    const s = String(v || '');
    let score = 0;
    if (s.length >= 8) score++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) score++;
    if (/\d/.test(s)) score++;
    if (/[^A-Za-z0-9]/.test(s)) score++;
    if (s.length >= 12) score++;
    if (!s) return { level: '', label: 'Enter a password' };
    if (score <= 2) return { level: 'weak', label: 'Weak — add upper/lower case, a number and a symbol' };
    if (score <= 3) return { level: 'medium', label: 'Medium — make it longer for a strong password' };
    return { level: 'strong', label: 'Strong password' };
  },
  pincode(v) { return /^\d{5,6}$/.test(String(v).trim()); },
  url(v) { return /^https?:\/\/[^\s.]+\.[^\s]{2,}$/.test(String(v).trim()); },
  minAge(dob, min = 18) {
    if (!dob) return false;
    const d = new Date(dob);
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= min;
  }
};

/**
 * Show / clear an inline field error.
 * Convention: <input id="x"> + <span class="error-msg" id="x-error">
 */
function setFieldError(input, message) {
  if (!input) return false;
  const holder = document.getElementById(`${input.id}-error`)
    || input.parentElement?.querySelector('.error-msg')
    || input.closest('.field')?.querySelector('.error-msg');
  if (message) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    input.setAttribute('aria-invalid', 'true');
    if (holder) { holder.textContent = message; holder.setAttribute('role', 'alert'); }
    return false;
  }
  input.classList.remove('is-invalid');
  if (String(input.value || '').trim()) input.classList.add('is-valid');
  input.setAttribute('aria-invalid', 'false');
  if (holder) holder.textContent = '';
  return true;
}

/** Render (or clear) the summary error block at the top of a form. */
function setFormSummary(host, errors, title = 'Please correct the following errors') {
  if (!host) return;
  if (!errors || !errors.length) {
    host.classList.add('hidden');
    host.innerHTML = '';
    return;
  }
  host.classList.remove('hidden');
  host.className = 'error-summary';
  host.setAttribute('role', 'alert');
  host.setAttribute('tabindex', '-1');
  host.innerHTML = `<h4>${icon('alert', 16)} ${escapeHtml(title)} (${errors.length})</h4>
    <ul data-testid="error-summary-list">${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'center' });
  host.focus({ preventScroll: true });
}

/** Put a message in a `.result-box`. */
function showResult(target, message, type = 'info') {
  const box = typeof target === 'string' ? document.getElementById(target) : target;
  if (!box) return;
  box.className = `result-box ${type}`;
  box.textContent = message;
  box.setAttribute('data-result-type', type);
}

/**
 * Reset a form safely.
 * A control named "reset" (or "submit") shadows the matching HTMLFormElement
 * method through the form's named-property access, so calling form.reset()
 * directly can throw "form.reset is not a function". Going through the
 * prototype always works — and it is a nice real-world gotcha to know about.
 */
function resetForm(form) {
  if (!form) return;
  HTMLFormElement.prototype.reset.call(form);
}

/** Run a button through a "processing" state (disabled + spinner). */
async function withButtonLoading(button, ms, labelWhileLoading = 'Processing') {
  if (!button) return;
  const original = button.innerHTML;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.innerHTML = `<span class="spinner"></span> ${escapeHtml(labelWhileLoading)}`;
  await delay(ms);
  button.disabled = false;
  button.removeAttribute('aria-busy');
  button.innerHTML = original;
}

/* ==========================================================================
   15. Global auto-logging (clicks, inputs, selections)
   ========================================================================== */
function elementLabel(node) {
  if (!node) return '-';
  const aria = node.getAttribute?.('aria-label');
  const text = (node.textContent || '').trim().replace(/\s+/g, ' ');
  return (aria || text || node.getAttribute?.('placeholder') || node.getAttribute?.('name') || node.tagName || '-').slice(0, 60);
}
function elementKey(node) {
  return node.id || node.getAttribute?.('data-testid') || node.getAttribute?.('name') || `<${(node.tagName || '?').toLowerCase()}>`;
}

function initAutoLogging() {
  document.addEventListener('click', (e) => {
    const node = e.target.closest('button, a, input[type="checkbox"], input[type="radio"], .action-box, [data-log-click]');
    DevPanel.lastInteraction = fmtTime(new Date());
    if (e.target.id) DevPanel.lastClickedId = e.target.id;
    else if (node && node.id) DevPanel.lastClickedId = node.id;
    else if (e.target.getAttribute?.('data-testid')) DevPanel.lastClickedId = `[data-testid=${e.target.getAttribute('data-testid')}]`;
    if (!node || node.dataset.noLog === 'true') return;
    if (node.closest('.util-panel')) return;                 // don't log the log's own buttons
    let value = '';
    if (node.type === 'checkbox' || node.type === 'radio') value = node.checked ? `checked (${node.value})` : 'unchecked';
    AutoHub.log({
      type: node.tagName === 'A' ? 'link-click' : 'click',
      id: elementKey(node),
      text: elementLabel(node),
      value,
      result: node.disabled ? 'WARN' : 'PASS'
    });
  }, true);

  document.addEventListener('change', (e) => {
    const node = e.target;
    if (!node.matches?.('input, select, textarea')) return;
    if (node.closest('.util-panel')) return;
    if (node.type === 'file') {
      const names = Array.from(node.files || []).map((f) => f.name).join(', ');
      AutoHub.log({ type: 'file-select', id: elementKey(node), text: elementLabel(node), value: names || '(cleared)', result: 'PASS' });
      return;
    }
    let value = node.type === 'checkbox' ? String(node.checked) : node.value;
    if (node.multiple && node.tagName === 'SELECT') value = Array.from(node.selectedOptions).map((o) => o.text).join(', ');
    if (isSensitive(node)) value = '********';
    AutoHub.log({
      type: node.tagName === 'SELECT' ? 'select' : 'input-change',
      id: elementKey(node),
      text: elementLabel(node.labels?.[0] || node),
      value,
      result: 'PASS'
    });
  }, true);
}

/* ==========================================================================
   16. Reusable UI behaviours found on many pages
   ========================================================================== */
function initAccordions(root = document) {
  $$('.accordion > .accordion-head', root).forEach((head) => {
    if (head.dataset.bound === 'true') return;
    head.dataset.bound = 'true';
    if (!$('.caret', head)) head.insertAdjacentHTML('beforeend', `<span class="caret">${icon('chevronDown', 16)}</span>`);
    head.setAttribute('aria-expanded', String(head.parentElement.classList.contains('open')));
    head.addEventListener('click', () => {
      const open = head.parentElement.classList.toggle('open');
      head.setAttribute('aria-expanded', String(open));
    });
  });
}

function initTabs(root = document) {
  $$('[data-tabs]', root).forEach((group) => {
    if (group.dataset.bound === 'true') return;
    group.dataset.bound = 'true';
    const buttons = $$('.tab-btn', group);
    buttons.forEach((btn) => {
      btn.setAttribute('role', 'tab');
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        buttons.forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        const scope = group.getAttribute('data-tabs-scope');
        const panelRoot = scope ? document.getElementById(scope) : group.parentElement;
        $$('.tab-panel', panelRoot || document).forEach((p) => p.classList.toggle('active', p.id === target));
        AutoHub.log({ type: 'tab-switch', id: btn.id || `[data-tab=${target}]`, text: btn.textContent.trim(), value: target, result: 'PASS' });
      });
    });
  });
}

/** Password show/hide buttons: <button data-toggle-password="input-id"> */
function initPasswordToggles(root = document) {
  $$('[data-toggle-password]', root).forEach((btn) => {
    if (btn.dataset.bound === 'true') return;
    btn.dataset.bound = 'true';
    btn.innerHTML = icon('eye', 17);
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('data-toggle-password'));
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = icon(show ? 'eyeOff' : 'eye', 17);
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.setAttribute('aria-pressed', String(show));
      AutoHub.log({ type: 'click', id: btn.id || 'toggle-password', text: show ? 'Show password' : 'Hide password', value: show ? 'visible' : 'masked', result: 'PASS' });
    });
  });
}

/** Character counters: <textarea data-counter="max"> + <div class="char-counter"> */
function initCharCounters(root = document) {
  $$('[data-counter]', root).forEach((field) => {
    if (field.dataset.bound === 'true') return;
    field.dataset.bound = 'true';
    const max = parseInt(field.getAttribute('data-counter'), 10) || 200;
    let out = field.parentElement.querySelector('.char-counter');
    if (!out) {
      out = el('div', { class: 'char-counter', 'data-testid': `${field.id}-counter` });
      field.insertAdjacentElement('afterend', out);
    }
    const update = () => {
      const len = field.value.length;
      out.textContent = `${len} / ${max} characters`;
      out.classList.toggle('warn', len > max * 0.8 && len <= max);
      out.classList.toggle('over', len > max);
    };
    field.addEventListener('input', update);
    update();
  });
}

/** Range sliders that echo their value into [data-range-output="id"]. */
function initRangeOutputs(root = document) {
  $$('input[type="range"][data-output]', root).forEach((input) => {
    if (input.dataset.bound === 'true') return;
    input.dataset.bound = 'true';
    const out = document.getElementById(input.getAttribute('data-output'));
    const update = () => { if (out) out.textContent = input.value; };
    input.addEventListener('input', update);
    update();
  });
}

/* ==========================================================================
   17. Public API + bootstrap
   ========================================================================== */
const AutoHub = {
  // helpers
  $, $$, el, icon, delay, escapeHtml, Store, KEYS, Fmt, Validate,
  // data
  MODULES, MODULE_MAP, PRACTICE_MODULES, DEMO_USER, LOCATOR_ANSWERS, link, BASE, CURRENT_PAGE,
  GEO, initCascade,
  // features
  Theme, Session, Progress, EventLog, DevPanel,
  toast, snackbar, openModal, closeModal, confirmDialog,
  downloadFile, toCSV, copyText, stamp,
  setFieldError, setFormSummary, showResult, withButtonLoading, resetForm,
  initAccordions, initTabs, initPasswordToggles, initCharCounters, initRangeOutputs,
  isSensitive, elementLabel, elementKey, fmtTime,

  /** Log an automation event (password values are masked by callers). */
  log(entry) { return EventLog.add(entry); },

  /** Shared logout used by navbar, dashboard and profile. */
  async doLogout(skipConfirm = false) {
    const ok = skipConfirm || await confirmDialog({
      title: 'Log out of the practice account?',
      message: 'Your session information will be removed from sessionStorage. Learning progress in localStorage is kept.',
      confirmText: 'Logout',
      type: 'warning'
    });
    if (!ok) { toast('Logout cancelled.', 'info'); return false; }
    Session.logout();
    toast('You have been logged out successfully.', 'success', 'Logged out');
    AutoHub.log({ type: 'logout', id: 'nav-logout', text: 'Logout', value: '', result: 'PASS' });
    setTimeout(() => { window.location.href = link('login.html'); }, 900);
    return true;
  },

  /** Build the shared chrome (navbar, sidebar, panels, footer) for a page. */
  buildShell() {
    const navHost = $('#app-navbar');
    if (navHost) buildNavbar(navHost);

    const sideHost = $('#app-sidebar');
    if (sideHost) buildSidebar(sideHost);

    const crumbHost = $('#app-breadcrumb');
    if (crumbHost) buildBreadcrumb(crumbHost);

    const headerHost = $('#app-page-header');
    if (headerHost) buildPageHeader(headerHost);

    const locatorHost = $('#app-locator-panel');
    if (locatorHost) LocatorPanel.mount(locatorHost);

    const devHost = $('#app-dev-panel');
    if (devHost) DevPanel.mount(devHost);

    const logHost = $('#app-event-log');
    if (logHost) buildEventLog(logHost);

    const footHost = $('#app-footer');
    if (footHost) buildFooter(footHost);

    // Mobile "Show modules" button for the sidebar
    const sideBtn = $('#sidebar-mobile-btn');
    if (sideBtn && sideHost) {
      sideBtn.addEventListener('click', () => {
        const shown = sideHost.classList.toggle('show-mobile');
        sideBtn.textContent = shown ? 'Hide module list' : 'Show module list';
      });
    }
  },

  /** Called by every page on DOMContentLoaded. */
  init() {
    Theme.init();
    this.buildShell();
    initAutoLogging();
    initAccordions();
    initTabs();
    initPasswordToggles();
    initCharCounters();
    initRangeOutputs();
    Progress.markVisited(CURRENT_PAGE);
    AutoHub.log({ type: 'page-load', id: CURRENT_PAGE, text: document.title, value: `${window.innerWidth}x${window.innerHeight}`, result: 'PASS' });
    document.dispatchEvent(new CustomEvent('ath:ready', { detail: { page: CURRENT_PAGE } }));
  }
};

// Expose for page scripts and for automation exercises in the browser console.
window.AutoHub = AutoHub;
window.$ath = { $, $$, log: AutoHub.log, toast, Store };

document.addEventListener('DOMContentLoaded', () => AutoHub.init());
