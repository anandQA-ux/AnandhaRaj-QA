/* ==========================================================================
   accessibility.js — behaviour for accessibility.html
     • keyboard-enabled role="button"
     • accessible listbox dropdown (full keyboard support)
     • accessible modal result reporting
     • accessible form validation (aria-invalid + role="alert" + focus move)
     • tab-order logger
     • "Find the accessibility issues" checklist + a small built-in audit
   ========================================================================== */
'use strict';

/* The intentionally broken click-only div calls this global. */
window.athBadClick = function () {
  AutoHub.toast('This div reacted to a mouse click but cannot be reached with the keyboard — that is the bug.',
    'warning', 'Accessibility issue');
};

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'accessibility') return;
  const { showResult, toast, log, escapeHtml, Validate, setFieldError, setFormSummary } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ---------- role="button" with keyboard support ---------- */
  const roleButton = document.querySelector('[data-testid="a11y-role-button"]');
  const activateRoleButton = (how) => {
    showResult('a11y-role-result',
      `The custom role="button" element was activated with ${how}. A real <button> would do this for free.`, 'success');
    g('a11y-status').textContent = `role="status" updated at ${new Date().toLocaleTimeString()}`;
  };
  roleButton.addEventListener('click', () => activateRoleButton('a mouse click'));
  roleButton.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      activateRoleButton(ev.key === ' ' ? 'the Space key' : 'the Enter key');
    }
  });

  /* ---------- accessible listbox dropdown ---------- */
  const TOOLS = ['Selenium WebDriver', 'Playwright', 'Cypress', 'FireFlink', 'WebdriverIO'];
  const ddRoot = g('a11y-dropdown');
  const ddToggle = g('a11y-dropdown-toggle');
  const ddList = g('a11y-dropdown-options');
  const ddValue = g('a11y-dropdown-value');
  let ddIndex = -1;
  let ddSelected = '';

  ddList.innerHTML = TOOLS.map((t, i) => `<li role="option" id="a11y-option-${i}" data-value="${escapeHtml(t)}"
    aria-selected="false" data-testid="a11y-option-${i}">${escapeHtml(t)}</li>`).join('');

  function openDropdown(open) {
    ddRoot.classList.toggle('open', open);
    ddToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      ddIndex = Math.max(0, TOOLS.indexOf(ddSelected));
      highlightOption(ddIndex);
    }
  }
  function highlightOption(index) {
    Array.from(ddList.children).forEach((li, i) => {
      li.classList.toggle('highlighted', i === index);
      if (i === index) {
        ddToggle.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      }
    });
  }
  function selectOption(index) {
    const li = ddList.children[index];
    if (!li) return;
    ddSelected = li.getAttribute('data-value');
    Array.from(ddList.children).forEach((o, i) => o.setAttribute('aria-selected', String(i === index)));
    ddValue.textContent = ddSelected;
    openDropdown(false);
    ddToggle.focus();
    showResult('a11y-dropdown-result',
      `Selected "${ddSelected}" — the accessible name of the toggle is now "Preferred testing tool ${ddSelected}".`, 'success');
    log({ type: 'a11y-select', id: 'a11y-dropdown', text: 'Preferred testing tool', value: ddSelected, result: 'PASS' });
  }

  ddToggle.addEventListener('click', () => openDropdown(!ddRoot.classList.contains('open')));
  ddToggle.addEventListener('keydown', (ev) => {
    const open = ddRoot.classList.contains('open');
    if (['ArrowDown', 'ArrowUp'].includes(ev.key)) {
      ev.preventDefault();
      if (!open) { openDropdown(true); return; }
      ddIndex = ev.key === 'ArrowDown'
        ? (ddIndex + 1) % TOOLS.length
        : (ddIndex - 1 + TOOLS.length) % TOOLS.length;
      highlightOption(ddIndex);
    } else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      if (!open) openDropdown(true);
      else selectOption(ddIndex);
    } else if (ev.key === 'Escape') {
      openDropdown(false);
    } else if (ev.key === 'Home' && open) {
      ddIndex = 0; highlightOption(0);
    } else if (ev.key === 'End' && open) {
      ddIndex = TOOLS.length - 1; highlightOption(ddIndex);
    }
  });
  ddList.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-value]');
    if (li) selectOption(Array.from(ddList.children).indexOf(li));
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#a11y-dropdown')) openDropdown(false);
  });

  /* ---------- accessible modal reporting + focus trap ---------- */
  const modal = g('a11y-modal');
  new MutationObserver(() => {
    const open = modal.classList.contains('open');
    showResult('a11y-modal-result',
      open ? 'Dialog is open: role="dialog", aria-modal="true", focus moved inside, ESC will close it.'
        : 'Dialog closed and focus returned to the trigger button.', open ? 'info' : 'success');
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });

  // Keep Tab inside the dialog while it is open (simple focus trap).
  modal.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Tab') return;
    const focusable = Array.from(modal.querySelectorAll('button, input, select, textarea, a[href]'))
      .filter((n) => !n.disabled && n.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  g('a11y-modal-save').addEventListener('click', () => {
    const value = g('a11y-modal-input').value.trim();
    AutoHub.closeModal('a11y-modal');
    showResult('a11y-modal-result',
      value ? `Feedback saved: "${value}".` : 'Dialog closed with an empty feedback field.', value ? 'success' : 'warning');
    toast(value ? 'Feedback saved from the accessible dialog.' : 'Dialog closed without feedback.',
      value ? 'success' : 'warning');
  });

  /* ---------- accessible form validation ---------- */
  g('a11y-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = g('a11y-full-name');
    const email = g('a11y-form-email');
    const time = g('a11y-form').querySelector('input[name="contactTime"]:checked');
    const errors = [];
    let firstInvalid = null;

    if (!name.value.trim()) {
      setFieldError(name, 'Full name is required');
      errors.push('Full name is required');
      firstInvalid = firstInvalid || name;
    } else setFieldError(name, '');

    if (!email.value.trim()) {
      setFieldError(email, 'Email is required');
      errors.push('Email is required');
      firstInvalid = firstInvalid || email;
    } else if (!Validate.email(email.value)) {
      setFieldError(email, 'Enter a valid email address such as name@example.com');
      errors.push('Email format is invalid');
      firstInvalid = firstInvalid || email;
    } else setFieldError(email, '');

    const timeError = g('a11y-contact-time-error');
    if (!time) {
      timeError.textContent = 'Select a preferred contact time';
      timeError.setAttribute('role', 'alert');
      errors.push('Preferred contact time is required');
      firstInvalid = firstInvalid || g('a11y-form').querySelector('input[name="contactTime"]');
    } else timeError.textContent = '';

    if (errors.length) {
      setFormSummary(g('a11y-form-summary'), errors, 'The profile could not be saved');
      showResult('a11y-form-result',
        `Validation failed with ${errors.length} error(s). Each invalid field now has aria-invalid="true" and focus moved to the first one.`,
        'error');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    setFormSummary(g('a11y-form-summary'), []);
    showResult('a11y-form-result',
      `Profile saved for ${name.value.trim()} (${email.value.trim()}), preferred contact time: ${time.value}.`, 'success');
    toast('Profile saved — announced through the live region.', 'success', 'Saved');
    log({ type: 'a11y-form', id: 'a11y-submit', text: 'Save profile', value: name.value.trim(), result: 'PASS' });
  });

  g('a11y-form').addEventListener('reset', () => setTimeout(() => {
    ['a11y-full-name', 'a11y-form-email'].forEach((id) => setFieldError(g(id), ''));
    g('a11y-contact-time-error').textContent = '';
    setFormSummary(g('a11y-form-summary'), []);
    showResult('a11y-form-result', 'Accessible form reset.', 'info');
  }, 0));

  /* ---------- tab-order logger ---------- */
  const focusOrder = [];
  ['focus-1', 'focus-2', 'focus-3', 'focus-4', 'focus-5'].forEach((id) => {
    const node = document.querySelector(`[data-testid="${id}"]`);
    if (!node) return;
    node.addEventListener('focus', () => {
      focusOrder.push(id);
      g('focus-order-result').textContent = `Tab order recorded here: ${focusOrder.join(' → ')}`;
    });
  });
  g('clear-focus-order').addEventListener('click', () => {
    focusOrder.length = 0;
    g('focus-order-result').textContent = 'Tab order recorded here: (nothing yet)';
  });

  /* ---------- issue checklist ---------- */
  const ISSUES = [
    {
      title: 'Image without alt text',
      selector: '[data-testid="bad-image-no-alt"]',
      answer: 'The <img> has no alt attribute, so screen readers announce the file name (or nothing). '
        + 'Fix: add alt="27 inch QHD monitor" — or alt="" plus role="presentation" if it is decorative.',
      wcag: 'WCAG 1.1.1 Non-text Content (A)'
    },
    {
      title: 'Input with no label',
      selector: '[data-testid="bad-input-no-label"]',
      answer: 'The field relies on a placeholder only. Placeholders disappear when typing and are not a label. '
        + 'Fix: add a <label for>, or aria-label="Full name".',
      wcag: 'WCAG 1.3.1 / 3.3.2 Labels or Instructions (A)'
    },
    {
      title: 'Low colour contrast',
      selector: '[data-testid="bad-low-contrast"]',
      answer: 'Text #c9cfd6 on background #e6eaee gives a contrast ratio of about 1.3:1. '
        + 'Fix: use at least 4.5:1 for normal text (for example #334155 on #e6eaee).',
      wcag: 'WCAG 1.4.3 Contrast Minimum (AA)'
    },
    {
      title: 'Incorrect heading order',
      selector: '[data-testid="bad-heading-order"]',
      answer: 'The heading jumps from h2 straight to h5, breaking the document outline. '
        + 'Fix: use the next level down (h3) or restructure the section.',
      wcag: 'WCAG 1.3.1 Info and Relationships (A)'
    },
    {
      title: 'Empty button with no accessible name',
      selector: '[data-testid="bad-empty-button"]',
      answer: 'The <button> has no text, no aria-label and no title, so it is announced simply as "button". '
        + 'Fix: add visible text, an aria-label, or an icon plus sr-only text.',
      wcag: 'WCAG 4.1.2 Name, Role, Value (A)'
    },
    {
      title: 'Clickable div that keyboard users cannot reach',
      selector: '[data-testid="bad-fake-button"]',
      answer: 'A <div> with an onclick handler has no role, no tabindex and no key handler, so it is invisible to '
        + 'keyboard and screen-reader users. Fix: use a real <button>, or add role="button", tabindex="0" and '
        + 'Enter/Space handling.',
      wcag: 'WCAG 2.1.1 Keyboard (A) + 4.1.2'
    },
    {
      title: 'Data table without header cells',
      selector: '[data-testid="bad-table-no-headers"]',
      answer: 'The table uses only <td> elements, so no column relationships are exposed. '
        + 'Fix: add a <thead> with <th scope="col"> cells (and a <caption>).',
      wcag: 'WCAG 1.3.1 Info and Relationships (A)'
    },
    {
      title: 'Link text without context',
      selector: '[data-testid="bad-link-text"]',
      answer: '"Click here" gives no information when links are listed out of context. '
        + 'Fix: describe the destination, e.g. "Read the accessibility checklist".',
      wcag: 'WCAG 2.4.4 Link Purpose (A)'
    }
  ];

  g('issue-list').innerHTML = ISSUES.map((issue, i) => `
    <div class="accordion" data-testid="issue-${i + 1}">
      <button class="accordion-head" type="button" data-testid="issue-toggle-${i + 1}">
        <span class="badge badge-danger">${i + 1}</span> ${escapeHtml(issue.title)}
      </button>
      <div class="accordion-body">
        <p class="text-small mb-1"><strong>Where:</strong>
          <code class="inline-code">${escapeHtml(issue.selector)}</code></p>
        <p class="text-small mb-1"><strong>Why it fails:</strong> ${escapeHtml(issue.answer)}</p>
        <p class="text-small mb-0"><strong>Reference:</strong> ${escapeHtml(issue.wcag)}</p>
      </div>
    </div>`).join('');
  AutoHub.initAccordions(document);

  g('reveal-all-issues').addEventListener('click', () => {
    document.querySelectorAll('#issue-list .accordion').forEach((a) => {
      a.classList.add('open');
      a.querySelector('.accordion-head').setAttribute('aria-expanded', 'true');
    });
    toast(`All ${ISSUES.length} accessibility answers revealed.`, 'info', 'Answers revealed');
  });
  g('hide-all-issues').addEventListener('click', () => {
    document.querySelectorAll('#issue-list .accordion').forEach((a) => {
      a.classList.remove('open');
      a.querySelector('.accordion-head').setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- tiny built-in audit (a teaching aid, not a real scanner) ---------- */
  g('run-basic-audit').addEventListener('click', () => {
    const findings = [];
    document.querySelectorAll('img:not([alt])').forEach((img) => {
      findings.push(`Image without alt: ${img.getAttribute('src')}`);
    });
    document.querySelectorAll('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"])').forEach((input) => {
      const labelled = input.labels?.length || input.getAttribute('aria-label') || input.getAttribute('aria-labelledby');
      if (!labelled) findings.push(`Input without an accessible name: ${input.outerHTML.slice(0, 60)}…`);
    });
    document.querySelectorAll('button').forEach((btn) => {
      const name = btn.textContent.trim() || btn.getAttribute('aria-label') || btn.getAttribute('title');
      if (!name) findings.push('Button without an accessible name found');
    });
    document.querySelectorAll('table').forEach((table) => {
      if (!table.querySelector('th')) findings.push('Table without any header cell found');
    });
    document.querySelectorAll('[onclick]').forEach((node) => {
      if (!['BUTTON', 'A', 'INPUT'].includes(node.tagName)
        && !node.getAttribute('role') && node.getAttribute('tabindex') === null) {
        findings.push('Click handler on a non-interactive element without role/tabindex found');
      }
    });

    const note = '\n\nThis built-in audit only runs five simple DOM checks (missing alt, unlabelled input, '
      + 'nameless button, table without headers, click handler on a non-interactive element). '
      + 'Colour contrast and heading order are NOT checked here — run axe DevTools, Lighthouse or WAVE '
      + 'to find those two remaining defects in the bad zone.';
    showResult('audit-result',
      findings.length
        ? `Built-in audit found ${findings.length} issue(s):\n• ${findings.join('\n• ')}${note}`
        : `Built-in audit found no issues with these basic checks.${note}`,
      findings.length ? 'warning' : 'success');
    g('audit-result').style.whiteSpace = 'pre-wrap';
    toast(`Basic audit complete — ${findings.length} finding(s).`, findings.length ? 'warning' : 'success', 'Audit finished');
    log({ type: 'a11y-audit', id: 'run-basic-audit', text: 'Basic audit', value: `${findings.length} findings`, result: findings.length ? 'WARN' : 'PASS' });
  });
});
