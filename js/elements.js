/* ==========================================================================
   elements.js — behaviour for elements.html (Basic Web Elements)
     • dynamic text rotation + live clock
     • delayed / changing / double-click-only buttons
     • scroll-revealed button
     • dynamically generated links
     • input readers, colour + max-length echoes, delay-enabled input
     • selection element reporters
     • unstable-locator helpers (dynamic ID, changing attributes)
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'elements') return;
  const { showResult, toast, log, escapeHtml } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ================= 1. TEXT ELEMENTS ================= */
  const STATUSES = ['Queued', 'Running', 'Passed', 'Failed', 'Skipped'];
  let statusIndex = 0;
  let rotationTimer = null;

  g('start-dynamic-text').addEventListener('click', () => {
    if (rotationTimer) { toast('Text rotation is already running.', 'warning'); return; }
    rotationTimer = setInterval(() => {
      statusIndex = (statusIndex + 1) % STATUSES.length;
      g('dynamic-text').textContent = STATUSES[statusIndex];
      g('dynamic-text').setAttribute('data-status', STATUSES[statusIndex].toLowerCase());
    }, 2000);
    g('dynamic-text').textContent = STATUSES[0];
    toast('Text rotation started — the status changes every 2 seconds.', 'success', 'Rotation started');
    log({ type: 'dynamic-text', id: 'dynamic-text', text: 'Status text', value: 'rotation started', result: 'PASS' });
  });

  g('stop-dynamic-text').addEventListener('click', () => {
    if (!rotationTimer) { toast('Text rotation is not running.', 'warning'); return; }
    clearInterval(rotationTimer);
    rotationTimer = null;
    g('dynamic-text').textContent = `Stopped at: ${STATUSES[statusIndex]}`;
    toast('Text rotation stopped.', 'info', 'Rotation stopped');
  });

  // Live clock — always-changing text for "text keeps changing" assertions
  setInterval(() => {
    g('live-clock').textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
  }, 1000);

  g('reveal-hidden-text').addEventListener('click', () => {
    const hidden = g('hidden-text');
    const vis = g('visibility-hidden-text');
    hidden.classList.toggle('hidden');
    vis.style.visibility = vis.style.visibility === 'visible' ? 'hidden' : 'visible';
    const shown = !hidden.classList.contains('hidden');
    toast(shown ? 'Hidden paragraphs are now visible.' : 'Paragraphs hidden again.', 'info', 'Visibility toggled');
    log({ type: 'visibility-toggle', id: 'hidden-text', text: 'Hidden paragraph', value: shown ? 'visible' : 'hidden', result: 'PASS' });
  });

  /* ================= 2. BUTTONS ================= */
  g('primary-button').addEventListener('click', () => showResult('button-result', 'Primary button clicked successfully.', 'success'));
  g('secondary-button').addEventListener('click', () => showResult('button-result', 'Secondary button clicked successfully.', 'info'));
  g('icon-button').addEventListener('click', () => showResult('button-result', 'Icon button clicked — it has no visible text, only an aria-label.', 'success'));
  g('disabled-button').addEventListener('click', () => showResult('button-result', 'This should never appear: the disabled button cannot fire a click.', 'error'));

  g('button-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    showResult('button-result', `Submit button clicked. Field value: "${g('button-form-input').value || '(empty)'}"`, 'success');
    toast('Form submitted (prevented — static page).', 'success', 'Submit clicked');
  });
  g('button-form').addEventListener('reset', () => {
    setTimeout(() => showResult('button-result', 'Reset button clicked — the form field is cleared.', 'warning'), 0);
  });

  // Duplicate-text buttons
  document.querySelectorAll('#duplicate-buttons button').forEach((btn) => {
    btn.addEventListener('click', () => {
      showResult('duplicate-result',
        `Clicked the "Save" button with id="${btn.id}" and data-testid="${btn.getAttribute('data-testid')}".`, 'success');
    });
  });

  // Button enabled after five seconds
  function startFiveSecondTimer() {
    const btn = g('enable-after-five');
    btn.disabled = true;
    let left = 5;
    btn.textContent = `Enabled in ${left}s…`;
    const t = setInterval(() => {
      left--;
      if (left > 0) {
        btn.textContent = `Enabled in ${left}s…`;
      } else {
        clearInterval(t);
        btn.disabled = false;
        btn.textContent = 'I am enabled now — click me';
        btn.setAttribute('data-enabled-at', new Date().toISOString());
        showResult('button-result', 'The delayed button became enabled after 5 seconds.', 'success');
        toast('Delayed button is now enabled.', 'success', 'Element ready');
        log({ type: 'element-enabled', id: 'enable-after-five', text: 'Delayed button', value: 'enabled after 5000ms', result: 'PASS' });
      }
    }, 1000);
  }
  g('enable-after-five').addEventListener('click', () => {
    showResult('button-result', 'Delayed button clicked successfully after the wait.', 'success');
  });
  g('restart-delayed-buttons').addEventListener('click', () => {
    startFiveSecondTimer();
    toast('Delayed button timer restarted (5 seconds).', 'info', 'Test restarted');
  });
  startFiveSecondTimer();

  // Button that changes its own label
  const LABELS = ['Click to change my label', 'Label changed once', 'Label changed twice', 'Label changed three times'];
  let labelIndex = 0;
  g('changing-label-button').addEventListener('click', (ev) => {
    labelIndex = (labelIndex + 1) % LABELS.length;
    ev.target.textContent = LABELS[labelIndex];
    ev.target.setAttribute('data-click-count', String(labelIndex));
    showResult('button-result', `Button label is now "${LABELS[labelIndex]}".`, 'info');
  });

  // Double-click only button
  const dbl = g('double-click-button');
  dbl.addEventListener('click', () => {
    showResult('button-result', 'Single click detected — this button only responds to a DOUBLE click.', 'warning');
  });
  dbl.addEventListener('dblclick', () => {
    showResult('button-result', 'Double click detected successfully!', 'success');
    toast('Double click registered.', 'success', 'Double click');
    log({ type: 'double-click', id: 'double-click-button', text: 'Double-click me only', value: 'dblclick', result: 'PASS' });
  });

  // Deeply nested button
  g('deep-nested-button').addEventListener('click', () => {
    showResult('nested-result', 'Nested button clicked — it sits 6 levels deep inside #nested-wrapper.', 'success');
  });

  // Button that appears only after scrolling
  const sentinel = g('scroll-sentinel');
  const slot = g('scroll-button-slot');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !slot.children.length) {
        slot.innerHTML = `<button class="btn btn-sm btn-success anim-bounce" type="button" id="scroll-revealed-button"
          data-testid="scroll-revealed-button" aria-label="Button revealed after scrolling">I appeared after scrolling</button>`;
        g('scroll-revealed-button').addEventListener('click', () => {
          toast('Scroll-revealed button clicked.', 'success', 'Scroll target');
          showResult('button-result', 'The scroll-revealed button was clicked successfully.', 'success');
        });
        toast('A new button appeared after scrolling.', 'info', 'Element rendered');
        log({ type: 'scroll-reveal', id: 'scroll-revealed-button', text: 'I appeared after scrolling', value: 'rendered', result: 'PASS' });
      }
    });
  }, { root: g('scroll-container'), threshold: 0.1 });
  observer.observe(sentinel);

  /* ================= 3. LINKS ================= */
  document.querySelectorAll('#links-section a').forEach((a) => {
    a.addEventListener('click', () => {
      showResult('link-result',
        `Link clicked → text: "${a.textContent.trim()}" · href: "${a.getAttribute('href')}" · target: "${a.getAttribute('target') || '_self'}"`, 'info');
    });
  });

  let generatedCount = 0;
  g('generate-link').addEventListener('click', () => {
    generatedCount++;
    const id = `generated-link-${generatedCount}`;
    const wrap = document.createElement('p');
    wrap.className = 'mb-1 anim-fade';
    wrap.innerHTML = `<a href="index.html" id="${id}" data-testid="${id}"
      title="Generated at ${new Date().toLocaleTimeString()}">Generated link #${generatedCount}</a>
      <span class="text-small text-muted"> — id: <code class="inline-code">${id}</code></span>`;
    g('generated-links').appendChild(wrap);
    wrap.querySelector('a').addEventListener('click', (ev) => {
      ev.preventDefault();
      showResult('link-result', `Generated link #${generatedCount} clicked (navigation prevented).`, 'success');
    });
    toast(`Link "${id}" generated dynamically.`, 'success', 'Link created');
    log({ type: 'dynamic-link', id, text: `Generated link #${generatedCount}`, value: 'created', result: 'PASS' });
  });
  g('clear-generated-links').addEventListener('click', () => {
    g('generated-links').innerHTML = '';
    generatedCount = 0;
    toast('Generated links removed.', 'info');
  });

  /* ================= 4. INPUTS ================= */
  g('color-input').addEventListener('input', (ev) => {
    g('color-value').textContent = ev.target.value;
  });

  g('maxlength-input').addEventListener('input', (ev) => {
    g('maxlength-count').textContent = `${ev.target.value.length} / 10 characters used`;
    if (ev.target.value.length === 10) toast('Maximum length reached — extra characters are ignored.', 'warning', 'Max length');
  });

  function startDelayedInput() {
    const input = g('delayed-input');
    input.disabled = true;
    input.placeholder = 'Wait for me…';
    setTimeout(() => {
      input.disabled = false;
      input.placeholder = 'I am enabled now — type here';
      input.setAttribute('data-enabled', 'true');
      toast('Delayed input is now enabled (after 4 seconds).', 'success', 'Element ready');
      log({ type: 'element-enabled', id: 'delayed-input', text: 'Delayed input', value: 'enabled after 4000ms', result: 'PASS' });
    }, 4000);
  }
  g('restart-delayed-input').addEventListener('click', () => {
    startDelayedInput();
    toast('4-second input timer restarted.', 'info', 'Test restarted');
  });
  startDelayedInput();

  g('read-input-values').addEventListener('click', () => {
    const ids = ['text-input', 'email-input', 'number-input', 'search-input', 'tel-input', 'url-input',
      'color-input', 'range-input', 'readonly-input', 'default-value-input', 'maxlength-input',
      'delayed-input', 'textarea-input', 'hidden-input'];
    const parts = ids.map((id) => `${id}="${g(id).value}"`);
    parts.push('password-input="******** (never shown)"');
    showResult('input-result', parts.join(' | '), 'success');
    toast('All input values read (password masked).', 'success', 'Values read');
    log({ type: 'read-values', id: 'read-input-values', text: 'Read all input values', value: `${ids.length + 1} fields`, result: 'PASS' });
  });

  g('clear-input-values').addEventListener('click', () => {
    document.querySelectorAll('#inputs-form input:not([type="hidden"]):not([readonly]):not([disabled]), #inputs-form textarea')
      .forEach((i) => {
        if (i.type === 'range') i.value = 50;
        else if (i.type === 'color') i.value = '#2563eb';
        else i.value = '';
      });
    AutoHub.initRangeOutputs(document);
    g('color-value').textContent = '#2563eb';
    g('maxlength-count').textContent = '0 / 10 characters used';
    showResult('input-result', 'All editable inputs cleared. Read-only and disabled fields keep their values.', 'info');
  });

  /* ================= 5. SELECTION ELEMENTS ================= */
  document.querySelectorAll('#radio-group input[type="radio"]').forEach((r) => {
    r.addEventListener('change', () => {
      showResult('radio-result', `Selected tool: ${r.value} (id="${r.id}")`, 'success');
    });
  });

  function reportCheckboxes() {
    const checked = Array.from(document.querySelectorAll('#checkbox-group input[type="checkbox"]:checked')).map((c) => c.value);
    showResult('checkbox-result',
      checked.length ? `${checked.length} selected: ${checked.join(', ')}` : 'No checkbox selected.',
      checked.length ? 'success' : 'info');
  }
  document.querySelectorAll('#checkbox-group input[type="checkbox"]').forEach((c) => c.addEventListener('change', reportCheckboxes));
  g('check-all').addEventListener('click', () => {
    document.querySelectorAll('#checkbox-group input[type="checkbox"]:not([disabled])').forEach((c) => { c.checked = true; });
    reportCheckboxes();
    toast('All enabled checkboxes selected.', 'success');
  });
  g('uncheck-all').addEventListener('click', () => {
    document.querySelectorAll('#checkbox-group input[type="checkbox"]').forEach((c) => { c.checked = false; });
    reportCheckboxes();
    toast('All checkboxes cleared.', 'info');
  });
  reportCheckboxes();

  g('toggle-switch').addEventListener('change', (ev) => {
    ev.target.setAttribute('aria-checked', String(ev.target.checked));
    showResult('toggle-result', `Toggle is ${ev.target.checked ? 'ON' : 'OFF'}.`, ev.target.checked ? 'success' : 'info');
  });

  function reportSelects() {
    const single = g('single-select');
    const multi = Array.from(g('multi-select').selectedOptions).map((o) => o.text);
    showResult('select-result',
      `Single select: "${single.value || '(none)'}" (${single.selectedOptions[0]?.text || '-'}) · Multi select: ${multi.length ? multi.join(', ') : '(none)'}`,
      'success');
  }
  g('single-select').addEventListener('change', reportSelects);
  g('multi-select').addEventListener('change', reportSelects);

  /* ================= 6. UNSTABLE LOCATORS ================= */
  const randomId = () => `dynamic-btn-${Math.floor(Math.random() * 900000 + 100000)}`;
  function regenerateId() {
    const btn = document.querySelector('[data-testid="dynamic-id-button"]');
    const newId = randomId();
    btn.id = newId;
    g('dynamic-id-display').textContent = newId;
    log({ type: 'dynamic-id', id: newId, text: 'Button with dynamic ID', value: 'id regenerated', result: 'PASS' });
  }
  g('regenerate-id').addEventListener('click', () => {
    regenerateId();
    toast('The button ID changed — locate it by prefix or data-testid instead.', 'warning', 'Dynamic ID');
  });
  regenerateId(); // randomise on every page load

  document.querySelector('[data-testid="dynamic-id-button"]').addEventListener('click', (ev) => {
    toast(`Clicked the dynamic-ID button (current id: ${ev.currentTarget.id}).`, 'success');
  });

  const STATES = ['idle', 'loading', 'ready', 'error'];
  let stateIndex = 0;
  g('changing-attributes-button').addEventListener('click', (ev) => {
    stateIndex = (stateIndex + 1) % STATES.length;
    const state = STATES[stateIndex];
    const btn = ev.currentTarget;
    btn.setAttribute('data-state', state);
    btn.setAttribute('title', `state: ${state}`);
    btn.className = `btn btn-sm ${state === 'error' ? 'btn-danger' : state === 'ready' ? 'btn-success' : state === 'loading' ? 'btn-warning' : 'btn-primary'}`;
    btn.textContent = `State: ${state}`;
    showResult('attribute-result',
      `data-state="${state}" · title="state: ${state}" · class="${btn.className}"`, 'info');
  });

  document.querySelectorAll('#duplicate-class-wrap .list-item').forEach((item, i) => {
    item.addEventListener('click', () => {
      toast(`Clicked list item ${i + 1}: "${item.textContent.trim()}" (no id available).`, 'info', 'Duplicate class');
    });
  });

  document.querySelector('#no-id-section button').addEventListener('click', () => {
    toast('Clicked the button that has no id, name or data-testid.', 'success', 'No-ID element');
  });
});
