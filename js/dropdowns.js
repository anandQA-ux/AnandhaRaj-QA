/* ==========================================================================
   dropdowns.js — behaviour for dropdowns.html
     • native selects (single, multi, duplicate text, grouped, long list)
     • custom searchable dropdown with keyboard support
     • custom icon dropdown
     • pill based multi-select
     • cascading country → state → city
     • delayed + dynamically populated selects
     • auto-suggestion input
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'dropdowns') return;
  const { showResult, toast, log, escapeHtml, GEO, delay } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ================= 1. STANDARD SELECT ================= */
  g('standard-select').addEventListener('change', (ev) => {
    const opt = ev.target.selectedOptions[0];
    showResult('standard-select-result',
      opt.value ? `Selected role: "${opt.text}" (value="${opt.value}", index=${ev.target.selectedIndex})`
        : 'No role selected.', opt.value ? 'success' : 'info');
  });

  /* ================= 2. CUSTOM SEARCHABLE DROPDOWN ================= */
  const CITIES = ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Bengaluru', 'Mysuru', 'Kochi',
    'Mumbai', 'Pune', 'Hyderabad', 'Delhi', 'Kolkata', 'Ahmedabad', 'Jaipur'];

  const csRoot = g('searchable-dropdown');
  const csToggle = g('searchable-toggle');
  const csSearch = g('searchable-search');
  const csOptions = g('searchable-options');
  let csHighlight = -1;
  let csSelected = '';

  function renderCsOptions() {
    const term = csSearch.value.trim().toLowerCase();
    const matches = CITIES.filter((c) => c.toLowerCase().includes(term));
    csOptions.innerHTML = matches.length
      ? matches.map((c) => `<li role="option" data-value="${escapeHtml(c)}"
          aria-selected="${c === csSelected}" data-testid="city-option-${escapeHtml(c.toLowerCase())}">${escapeHtml(c)}</li>`).join('')
      : `<li class="empty" data-testid="city-option-empty">No city matches "${escapeHtml(csSearch.value)}"</li>`;
    csHighlight = -1;
  }

  function openCs(open) {
    csRoot.classList.toggle('open', open);
    csToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      renderCsOptions();
      setTimeout(() => csSearch.focus(), 50);
    }
  }

  csToggle.addEventListener('click', () => openCs(!csRoot.classList.contains('open')));
  csSearch.addEventListener('input', renderCsOptions);

  csOptions.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-value]');
    if (!li) return;
    csSelected = li.getAttribute('data-value');
    g('searchable-label').textContent = csSelected;
    openCs(false);
    csSearch.value = '';
    showResult('searchable-result', `Custom dropdown selection: "${csSelected}"`, 'success');
    toast(`City "${csSelected}" selected from the custom dropdown.`, 'success', 'Selection made');
    log({ type: 'custom-select', id: 'searchable-dropdown', text: 'City dropdown', value: csSelected, result: 'PASS' });
  });

  csSearch.addEventListener('keydown', (ev) => {
    const items = Array.from(csOptions.querySelectorAll('li[data-value]'));
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!items.length) return;
      csHighlight = ev.key === 'ArrowDown'
        ? (csHighlight + 1) % items.length
        : (csHighlight - 1 + items.length) % items.length;
      items.forEach((it, i) => it.classList.toggle('highlighted', i === csHighlight));
      items[csHighlight].scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      if (csHighlight > -1) items[csHighlight].click();
      else if (items.length === 1) items[0].click();
    } else if (ev.key === 'Escape') {
      openCs(false);
      csToggle.focus();
    }
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#searchable-dropdown')) openCs(false);
    if (!ev.target.closest('#icon-dropdown')) {
      g('icon-dropdown').classList.remove('open');
      g('icon-dropdown-toggle').setAttribute('aria-expanded', 'false');
    }
  });

  /* ================= 3 & 4. SINGLE / MULTI ================= */
  function reportSingleMulti() {
    const single = g('single-selection');
    const multi = Array.from(g('multi-selection').selectedOptions).map((o) => o.value);
    const pills = Array.from(g('pill-multi').querySelectorAll('.pill')).map((p) => p.getAttribute('data-value'));
    showResult('single-multi-result',
      `Single: "${single.value}" · Native multi (${multi.length}): ${multi.join(', ') || '(none)'} · Pills (${pills.length}): ${pills.join(', ') || '(none)'}`,
      'success');
  }
  g('single-selection').addEventListener('change', reportSingleMulti);
  g('multi-selection').addEventListener('change', reportSingleMulti);

  g('select-all-multi').addEventListener('click', () => {
    Array.from(g('multi-selection').options).forEach((o) => { o.selected = true; });
    reportSingleMulti();
    toast('All 5 options selected in the multi-select.', 'success');
  });
  g('deselect-all-multi').addEventListener('click', () => {
    Array.from(g('multi-selection').options).forEach((o) => { o.selected = false; });
    reportSingleMulti();
    toast('Multi-select cleared.', 'info');
  });

  // Pill based multi-select
  const pillBox = g('pill-multi');
  g('pill-source').addEventListener('change', (ev) => {
    const value = ev.target.value;
    if (!value) return;
    if (pillBox.querySelector(`.pill[data-value="${value}"]`)) {
      toast(`"${value}" is already added.`, 'warning', 'Duplicate skill');
      ev.target.value = '';
      return;
    }
    g('pill-empty')?.remove();
    const pill = document.createElement('span');
    pill.className = 'pill';
    pill.setAttribute('data-value', value);
    pill.setAttribute('data-testid', `pill-${value.toLowerCase().replace(/[^a-z]+/g, '-')}`);
    pill.innerHTML = `${escapeHtml(value)}<button type="button" aria-label="Remove ${escapeHtml(value)}">×</button>`;
    pill.querySelector('button').addEventListener('click', () => {
      pill.remove();
      if (!pillBox.querySelector('.pill')) {
        pillBox.innerHTML = '<span class="text-muted text-small" id="pill-empty">No skill added yet</span>';
      }
      reportSingleMulti();
      toast(`"${value}" removed.`, 'info');
    });
    pillBox.appendChild(pill);
    ev.target.value = '';
    reportSingleMulti();
    toast(`"${value}" added as a pill.`, 'success');
  });

  reportSingleMulti();

  /* ================= 5 & 6. CASCADING ================= */
  AutoHub.initCascade('cascade-country', 'cascade-state', 'cascade-city', (levelName, value) => {
    const country = g('cascade-country').value;
    const state = g('cascade-state').value;
    if (levelName === 'country') {
      const states = Object.keys(GEO[country] || {});
      showResult('cascade-result',
        value ? `Country "${value}" selected → ${states.length} state(s) loaded: ${states.join(', ')}`
          : 'Country cleared — state and city are disabled again.', 'info');
    } else if (levelName === 'state') {
      const cities = (GEO[country] || {})[state] || [];
      showResult('cascade-result',
        value ? `State "${value}" selected → ${cities.length} city/cities loaded: ${cities.join(', ')}`
          : 'State cleared — city is disabled again.', 'info');
    } else {
      showResult('cascade-result', `City "${value}" selected.`, 'success');
    }
  });

  g('cascade-submit').addEventListener('click', () => {
    const country = g('cascade-country').value;
    const state = g('cascade-state').value;
    const city = g('cascade-city').value;
    if (!country || !state || !city) {
      showResult('cascade-result', 'Please select country, state and city before confirming.', 'error');
      toast('Location incomplete — all three dropdowns are required.', 'error', 'Validation failed');
      return;
    }
    showResult('cascade-result', `Location confirmed: ${city}, ${state}, ${country}`, 'success');
    toast(`Location confirmed: ${city}, ${state}, ${country}.`, 'success', 'Location saved');
    log({ type: 'cascade-submit', id: 'cascade-submit', text: 'Confirm location', value: `${city}|${state}|${country}`, result: 'PASS' });
  });

  g('cascade-reset').addEventListener('click', () => {
    g('cascade-country').value = '';
    g('cascade-state').innerHTML = '<option value="">-- Select country first --</option>';
    g('cascade-state').disabled = true;
    g('cascade-city').innerHTML = '<option value="">-- Select state first --</option>';
    g('cascade-city').disabled = true;
    showResult('cascade-result', 'Cascade reset — state and city are disabled again.', 'info');
    toast('Cascading dropdowns reset.', 'info');
  });

  /* ================= 7 – 13. TRICKY SELECTS ================= */
  g('duplicate-select').addEventListener('change', (ev) => {
    const o = ev.target.selectedOptions[0];
    showResult('tricky-result',
      `Duplicate-text dropdown: text="${o.text}", value="${o.value}", index=${ev.target.selectedIndex}. ` +
      'Two options share the text "QA" — always select by value or index here.', 'success');
  });

  // 9 · delayed select
  function startDelayedSelect() {
    const sel = g('delayed-select');
    sel.disabled = true;
    sel.innerHTML = '<option value="">-- Waiting… --</option>';
    setTimeout(() => {
      sel.disabled = false;
      sel.innerHTML = '<option value="">-- Now select --</option>'
        + ['Chrome', 'Edge', 'Firefox', 'Safari'].map((b) => `<option value="${b}">${b}</option>`).join('');
      showResult('tricky-result', 'The delayed dropdown became enabled after 4 seconds and now has 4 options.', 'success');
      toast('Delayed dropdown enabled.', 'success', 'Element ready');
      log({ type: 'element-enabled', id: 'delayed-select', text: 'Delayed dropdown', value: 'enabled after 4000ms', result: 'PASS' });
    }, 4000);
  }
  g('restart-delayed-select').addEventListener('click', () => {
    startDelayedSelect();
    toast('Delayed dropdown timer restarted (4 seconds).', 'info', 'Test restarted');
  });
  startDelayedSelect();

  // 10 · dynamically populated select
  g('load-options').addEventListener('click', async (ev) => {
    const sel = g('dynamic-select');
    sel.innerHTML = '<option value="">-- Loading… --</option>';
    sel.disabled = true;
    ev.target.disabled = true;
    await delay(2000);
    const items = ['Sprint 41', 'Sprint 42', 'Sprint 43', 'Sprint 44', 'Sprint 45'];
    sel.innerHTML = '<option value="">-- Select a sprint --</option>'
      + items.map((i) => `<option value="${i.replace(/\s/g, '-').toLowerCase()}">${i}</option>`).join('');
    sel.disabled = false;
    ev.target.disabled = false;
    showResult('tricky-result', `Dynamic dropdown populated with ${items.length} options after a 2 second delay.`, 'success');
    toast(`${items.length} options loaded dynamically.`, 'success', 'Options loaded');
    log({ type: 'dynamic-options', id: 'dynamic-select', text: 'Dynamic dropdown', value: `${items.length} options`, result: 'PASS' });
  });
  g('clear-options').addEventListener('click', () => {
    g('dynamic-select').innerHTML = '<option value="">-- Press Load options --</option>';
    showResult('tricky-result', 'Dynamic dropdown options cleared.', 'info');
  });

  // 11 · grouped select
  g('grouped-select').addEventListener('change', (ev) => {
    const o = ev.target.selectedOptions[0];
    const group = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '(no group)';
    showResult('tricky-result', `Grouped dropdown: "${o.text}" selected from the "${group}" group.`, 'success');
  });

  // 12 · keyboard select
  g('keyboard-select').addEventListener('change', (ev) => {
    showResult('tricky-result', `Keyboard dropdown value: "${ev.target.value}" (index ${ev.target.selectedIndex}).`, 'success');
  });
  g('keyboard-select').addEventListener('keydown', (ev) => {
    log({ type: 'keyboard', id: 'keyboard-select', text: 'Keyboard dropdown', value: ev.key, result: 'PASS' });
  });

  // 13 · long select (100 options)
  const longSel = g('long-select');
  longSel.innerHTML = '<option value="">-- Select a test case --</option>'
    + Array.from({ length: 100 }, (_, i) => {
      const n = String(i + 1).padStart(3, '0');
      return `<option value="TC_${n}">TC_${n} — Practice test case ${i + 1}</option>`;
    }).join('');
  longSel.addEventListener('change', (ev) => {
    showResult('tricky-result',
      `Long dropdown: "${ev.target.value}" selected (option ${ev.target.selectedIndex} of ${ev.target.options.length - 1}).`, 'success');
  });

  /* ================= 14. ICON DROPDOWN ================= */
  const TEST_TYPES = [
    { value: 'smoke', label: 'Smoke Test', desc: 'Quick build verification', icon: 'rocket' },
    { value: 'sanity', label: 'Sanity Test', desc: 'Narrow and deep checks', icon: 'shield' },
    { value: 'regression', label: 'Regression Test', desc: 'Full suite after changes', icon: 'refresh' },
    { value: 'e2e', label: 'End-to-End Test', desc: 'Complete business flow', icon: 'target' },
    { value: 'a11y', label: 'Accessibility Test', desc: 'WCAG and ARIA checks', icon: 'access' }
  ];
  const iconRoot = g('icon-dropdown');
  const iconToggle = g('icon-dropdown-toggle');
  const iconOptions = g('icon-dropdown-options');

  iconOptions.innerHTML = TEST_TYPES.map((t) => `
    <li role="option" data-value="${t.value}" aria-selected="false" data-testid="test-type-${t.value}">
      ${AutoHub.icon(t.icon, 18)}
      <span><strong>${escapeHtml(t.label)}</strong><br><span class="text-small text-muted">${escapeHtml(t.desc)}</span></span>
    </li>`).join('');

  iconToggle.addEventListener('click', () => {
    const open = iconRoot.classList.toggle('open');
    iconToggle.setAttribute('aria-expanded', String(open));
  });
  iconOptions.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-value]');
    if (!li) return;
    const item = TEST_TYPES.find((t) => t.value === li.getAttribute('data-value'));
    iconOptions.querySelectorAll('li').forEach((l) => l.setAttribute('aria-selected', String(l === li)));
    iconToggle.querySelector('[data-testid="icon-dropdown-value"]').textContent = item.label;
    iconRoot.classList.remove('open');
    iconToggle.setAttribute('aria-expanded', 'false');
    showResult('icon-dropdown-result', `Test type selected: "${item.label}" (value="${item.value}") — ${item.desc}.`, 'success');
    toast(`${item.label} selected.`, 'success', 'Selection made');
  });

  /* ================= 15. AUTO-SUGGESTION ================= */
  const COUNTRIES = ['India', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'United States', 'United Kingdom',
    'United Arab Emirates', 'Australia', 'Austria', 'Canada', 'Germany', 'France', 'Japan', 'Singapore',
    'South Africa', 'Sweden', 'Switzerland', 'Spain', 'Brazil'];

  const asInput = g('autosuggest-input');
  const asList = g('autosuggest-list');
  let asHighlight = -1;

  function renderAutosuggest() {
    const term = asInput.value.trim().toLowerCase();
    if (!term) { closeAutosuggest(); return; }
    const matches = COUNTRIES.filter((c) => c.toLowerCase().includes(term)).slice(0, 8);
    asList.innerHTML = matches.length
      ? matches.map((m, i) => `<li role="option" data-value="${escapeHtml(m)}" data-index="${i}"
          data-testid="autosuggest-option-${i}">${escapeHtml(m)}</li>`).join('')
      : `<li class="text-muted" style="cursor:default" data-testid="autosuggest-no-match">No country matches "${escapeHtml(asInput.value)}"</li>`;
    asList.classList.add('open');
    asInput.setAttribute('aria-expanded', 'true');
    asHighlight = -1;
  }
  function closeAutosuggest() {
    asList.classList.remove('open');
    asInput.setAttribute('aria-expanded', 'false');
  }

  asInput.addEventListener('input', renderAutosuggest);
  asList.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-value]');
    if (!li) return;
    asInput.value = li.getAttribute('data-value');
    closeAutosuggest();
    showResult('autosuggest-result', `Suggestion selected: "${asInput.value}"`, 'success');
    toast(`"${asInput.value}" selected from the suggestions.`, 'success', 'Suggestion selected');
    log({ type: 'autosuggest-select', id: 'autosuggest-input', text: 'Country search', value: asInput.value, result: 'PASS' });
  });
  asInput.addEventListener('keydown', (ev) => {
    const items = Array.from(asList.querySelectorAll('li[data-value]'));
    if (!items.length) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      asHighlight = ev.key === 'ArrowDown'
        ? (asHighlight + 1) % items.length
        : (asHighlight - 1 + items.length) % items.length;
      items.forEach((it, i) => it.classList.toggle('highlighted', i === asHighlight));
    } else if (ev.key === 'Enter' && asHighlight > -1) {
      ev.preventDefault();
      items[asHighlight].click();
    } else if (ev.key === 'Escape') closeAutosuggest();
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#country-autosuggest')) closeAutosuggest();
  });
});
