/* ==========================================================================
   shadow-dom.js — custom elements with OPEN shadow roots for shadow-dom.html
     <shadow-input-field>  text field inside a shadow root
     <shadow-click-button> button that dispatches a composed custom event
     <shadow-check-box>    checkbox inside a shadow root
     <shadow-drop-down>    native select inside a shadow root
     <shadow-outer-card>   hosts <shadow-inner-badge> (nested shadow roots)
     <shadow-login-form>   full form with validation inside the shadow root
   Every component styles itself inside its own shadow root, which is why the
   page stylesheet does not leak into them.
   ========================================================================== */
'use strict';

/* Shared styles injected into each shadow root (kept small on purpose). */
const SHADOW_STYLES = `
  :host { display: block; font-family: "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; }
  * { box-sizing: border-box; }
  .wrap { display: flex; flex-direction: column; gap: .4rem; }
  label { font-size: .84rem; font-weight: 700; }
  .hint { font-size: .76rem; color: #6b7280; }
  input[type="text"], input[type="password"], select {
    width: 100%; font: inherit; font-size: .9rem; padding: .55rem .7rem;
    border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; color: #0f172a;
  }
  input:focus, select:focus { outline: 3px solid #7c3aed; outline-offset: 1px; }
  button {
    font: inherit; font-size: .88rem; font-weight: 700; padding: .55rem 1.1rem;
    border: 0; border-radius: 10px; cursor: pointer;
    background: linear-gradient(135deg,#2563eb,#7c3aed); color: #fff;
  }
  button.secondary { background: #e2e8f0; color: #0f172a; }
  button:hover { filter: brightness(1.06); }
  .row { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; }
  .out {
    font-family: Consolas, monospace; font-size: .8rem; padding: .45rem .6rem;
    border-radius: 8px; background: #f1f5f9; border: 1px dashed #cbd5e1; word-break: break-word;
  }
  .out.ok { background: #dcfce7; border-color: #16a34a; color: #15803d; }
  .out.bad { background: #fee2e2; border-color: #dc2626; color: #b91c1c; }
  .err { color: #dc2626; font-size: .78rem; font-weight: 600; min-height: 1rem; }
  .tag { display:inline-block; background:#7c3aed; color:#fff; font-size:.68rem; font-weight:800;
         padding:.1rem .45rem; border-radius:999px; }
`;

/** Helper: create a shadow root with the shared styles already applied. */
function attachStyled(host, html) {
  const root = host.attachShadow({ mode: 'open' });   // OPEN → reachable from tests
  root.innerHTML = `<style>${SHADOW_STYLES}</style>${html}`;
  return root;
}

/** Helper: notify the light DOM with a composed (boundary-crossing) event. */
function emit(host, name, detail) {
  host.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}

/* ------------------------------------------------------- 1 · text field */
class ShadowInputField extends HTMLElement {
  connectedCallback() {
    const label = this.getAttribute('label') || 'Shadow input';
    const placeholder = this.getAttribute('placeholder') || 'Type here';
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">inside shadow root</span>
        <label for="shadow-inner-input">${label}</label>
        <input type="text" id="shadow-inner-input" name="shadowInput" placeholder="${placeholder}"
               data-testid="shadow-inner-input" aria-label="${label}">
        <div class="hint">This input is <strong>not</strong> in the main document — XPath cannot find it.</div>
        <div class="out" id="shadow-input-echo" data-testid="shadow-input-echo">value: (empty)</div>
      </div>`);

    const input = root.getElementById('shadow-inner-input');
    const echo = root.getElementById('shadow-input-echo');
    input.addEventListener('input', () => {
      echo.textContent = `value: ${input.value || '(empty)'}`;
      echo.className = `out ${input.value ? 'ok' : ''}`;
      emit(this, 'shadow-input', { value: input.value });
    });
  }
  /** Public API so tests (and the page) can read the value without piercing. */
  get value() { return this.shadowRoot.getElementById('shadow-inner-input').value; }
}

/* ---------------------------------------------------------- 2 · button */
class ShadowClickButton extends HTMLElement {
  connectedCallback() {
    const label = this.getAttribute('label') || 'Shadow button';
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">inside shadow root</span>
        <div class="row">
          <button type="button" id="shadow-inner-button" data-testid="shadow-inner-button">${label}</button>
          <button type="button" class="secondary" id="shadow-reset-button" data-testid="shadow-reset-button">Reset counter</button>
        </div>
        <div class="out" id="shadow-click-echo" data-testid="shadow-click-echo">clicks: 0</div>
      </div>`);

    let clicks = 0;
    const echo = root.getElementById('shadow-click-echo');
    root.getElementById('shadow-inner-button').addEventListener('click', () => {
      clicks++;
      echo.textContent = `clicks: ${clicks}`;
      echo.className = 'out ok';
      emit(this, 'shadow-click', { clicks });
    });
    root.getElementById('shadow-reset-button').addEventListener('click', () => {
      clicks = 0;
      echo.textContent = 'clicks: 0';
      echo.className = 'out';
      emit(this, 'shadow-click', { clicks });
    });
  }
}

/* -------------------------------------------------------- 3 · checkbox */
class ShadowCheckBox extends HTMLElement {
  connectedCallback() {
    const label = this.getAttribute('label') || 'Shadow checkbox';
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">inside shadow root</span>
        <label class="row" for="shadow-inner-checkbox" style="font-weight:600">
          <input type="checkbox" id="shadow-inner-checkbox" name="shadowCheckbox"
                 data-testid="shadow-inner-checkbox" style="width:17px;height:17px">
          ${label}
        </label>
        <div class="out" id="shadow-check-echo" data-testid="shadow-check-echo">checked: false</div>
      </div>`);

    const box = root.getElementById('shadow-inner-checkbox');
    const echo = root.getElementById('shadow-check-echo');
    box.addEventListener('change', () => {
      echo.textContent = `checked: ${box.checked}`;
      echo.className = `out ${box.checked ? 'ok' : ''}`;
      emit(this, 'shadow-check', { checked: box.checked });
    });
  }
}

/* -------------------------------------------------------- 4 · dropdown */
class ShadowDropDown extends HTMLElement {
  connectedCallback() {
    const label = this.getAttribute('label') || 'Shadow dropdown';
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">inside shadow root</span>
        <label for="shadow-inner-select">${label}</label>
        <select id="shadow-inner-select" name="shadowSelect" data-testid="shadow-inner-select" aria-label="${label}">
          <option value="">-- Select --</option>
          <option value="dev">Development</option>
          <option value="qa">QA</option>
          <option value="uat">UAT</option>
          <option value="prod">Production</option>
        </select>
        <div class="out" id="shadow-select-echo" data-testid="shadow-select-echo">selected: (none)</div>
      </div>`);

    const select = root.getElementById('shadow-inner-select');
    const echo = root.getElementById('shadow-select-echo');
    select.addEventListener('change', () => {
      const text = select.selectedOptions[0].text;
      echo.textContent = `selected: ${select.value || '(none)'} (${text})`;
      echo.className = `out ${select.value ? 'ok' : ''}`;
      emit(this, 'shadow-select', { value: select.value, text });
    });
  }
}

/* ------------------------------------------- 5 · nested shadow elements */
class ShadowInnerBadge extends HTMLElement {
  connectedCallback() {
    attachStyled(this, `
      <div class="wrap">
        <span class="tag">level 2 shadow root</span>
        <span id="shadow-inner-badge-text" data-testid="shadow-inner-badge-text"
              style="font-weight:800;color:#7c3aed">Nested shadow badge · level 2</span>
      </div>`);
  }
}

class ShadowOuterCard extends HTMLElement {
  connectedCallback() {
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">level 1 shadow root</span>
        <strong id="shadow-outer-title" data-testid="shadow-outer-title">Outer shadow card</strong>
        <div class="hint">The purple element below lives in a <em>second</em> shadow root nested inside this one.</div>
        <div style="border:2px dashed #7c3aed;border-radius:12px;padding:.7rem;background:#faf5ff">
          <shadow-inner-badge id="shadow-inner-host" data-testid="shadow-inner-host"></shadow-inner-badge>
        </div>
        <button type="button" id="shadow-nested-button" data-testid="shadow-nested-button">Change the nested text</button>
        <div class="out" id="shadow-nested-echo" data-testid="shadow-nested-echo">nested text unchanged</div>
      </div>`);

    let count = 0;
    root.getElementById('shadow-nested-button').addEventListener('click', () => {
      count++;
      const badge = root.getElementById('shadow-inner-host');
      const span = badge.shadowRoot.getElementById('shadow-inner-badge-text');
      span.textContent = `Nested text updated ${count} time(s)`;
      const echo = root.getElementById('shadow-nested-echo');
      echo.textContent = `nested text = "${span.textContent}"`;
      echo.className = 'out ok';
      emit(this, 'shadow-nested', { text: span.textContent, count });
    });
  }
}

/* ------------------------------------------------------------ 6 · form */
class ShadowLoginForm extends HTMLElement {
  connectedCallback() {
    const root = attachStyled(this, `
      <div class="wrap">
        <span class="tag">inside shadow root</span>
        <strong>Shadow login form</strong>
        <div class="hint">Valid credentials: <code>shadowuser</code> / <code>Shadow@123</code></div>

        <label for="shadow-username">Username *</label>
        <input type="text" id="shadow-username" name="shadowUsername" placeholder="shadowuser"
               data-testid="shadow-username" aria-label="Shadow username">
        <div class="err" id="shadow-username-error" data-testid="shadow-username-error"></div>

        <label for="shadow-password">Password *</label>
        <input type="password" id="shadow-password" name="shadowPassword" placeholder="Shadow@123"
               data-testid="shadow-password" aria-label="Shadow password">
        <div class="err" id="shadow-password-error" data-testid="shadow-password-error"></div>

        <label for="shadow-role">Role</label>
        <select id="shadow-role" name="shadowRole" data-testid="shadow-role" aria-label="Shadow role">
          <option value="qa">QA Engineer</option>
          <option value="sdet">SDET</option>
          <option value="lead">QA Lead</option>
        </select>

        <label class="row" for="shadow-terms" style="font-weight:600">
          <input type="checkbox" id="shadow-terms" data-testid="shadow-terms" style="width:17px;height:17px">
          I accept the shadow terms *
        </label>
        <div class="err" id="shadow-terms-error" data-testid="shadow-terms-error"></div>

        <div class="row">
          <button type="button" id="shadow-submit" data-testid="shadow-submit">Login inside shadow DOM</button>
          <button type="button" class="secondary" id="shadow-form-reset" data-testid="shadow-form-reset">Reset</button>
        </div>
        <div class="out" id="shadow-form-echo" data-testid="shadow-form-echo">not submitted yet</div>
      </div>`);

    const echo = root.getElementById('shadow-form-echo');
    const setErr = (id, msg) => { root.getElementById(`${id}-error`).textContent = msg; };

    root.getElementById('shadow-submit').addEventListener('click', () => {
      const user = root.getElementById('shadow-username');
      const pass = root.getElementById('shadow-password');
      const terms = root.getElementById('shadow-terms');
      const errors = [];

      setErr('shadow-username', user.value.trim() ? '' : 'Username is required');
      if (!user.value.trim()) errors.push('Username is required');
      setErr('shadow-password', pass.value ? '' : 'Password is required');
      if (!pass.value) errors.push('Password is required');
      setErr('shadow-terms', terms.checked ? '' : 'You must accept the shadow terms');
      if (!terms.checked) errors.push('Terms not accepted');

      if (errors.length) {
        echo.textContent = `validation failed: ${errors.join('; ')}`;
        echo.className = 'out bad';
        emit(this, 'shadow-form', { ok: false, message: errors.join('; ') });
        return;
      }

      const ok = user.value.trim() === 'shadowuser' && pass.value === 'Shadow@123';
      const role = root.getElementById('shadow-role');
      if (ok) {
        echo.textContent = `Shadow login successful for "${user.value.trim()}" as ${role.selectedOptions[0].text}`;
        echo.className = 'out ok';
      } else {
        echo.textContent = 'Shadow login failed: invalid username or password';
        echo.className = 'out bad';
      }
      emit(this, 'shadow-form', {
        ok,
        username: user.value.trim(),
        role: role.value,
        message: ok ? 'Shadow login successful' : 'Shadow login failed: invalid username or password'
      });
    });

    root.getElementById('shadow-form-reset').addEventListener('click', () => {
      root.getElementById('shadow-username').value = '';
      root.getElementById('shadow-password').value = '';
      root.getElementById('shadow-terms').checked = false;
      ['shadow-username', 'shadow-password', 'shadow-terms'].forEach((id) => setErr(id, ''));
      echo.textContent = 'form reset';
      echo.className = 'out';
      emit(this, 'shadow-form', { ok: false, message: 'form reset' });
    });
  }
}

/* Register the custom elements (guarded so a double-load cannot throw). */
[['shadow-input-field', ShadowInputField],
 ['shadow-click-button', ShadowClickButton],
 ['shadow-check-box', ShadowCheckBox],
 ['shadow-drop-down', ShadowDropDown],
 ['shadow-inner-badge', ShadowInnerBadge],
 ['shadow-outer-card', ShadowOuterCard],
 ['shadow-login-form', ShadowLoginForm]
].forEach(([name, ctor]) => {
  if (!customElements.get(name)) customElements.define(name, ctor);
});

/* ==========================================================================
   Page wiring — listens to the composed events coming out of the components
   ========================================================================== */
document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'shadow-dom') return;
  const { showResult, toast, log } = AutoHub;
  const g = (id) => document.getElementById(id);

  g('shadow-input-host').addEventListener('shadow-input', (ev) => {
    showResult('shadow-input-result',
      `Shadow input value (received in the light DOM): "${ev.detail.value}"`, ev.detail.value ? 'success' : 'info');
  });

  g('read-shadow-input').addEventListener('click', () => {
    const host = g('shadow-input-host');
    const viaShadowRoot = host.shadowRoot.querySelector('#shadow-inner-input').value;
    showResult('shadow-input-result',
      `Read through host.shadowRoot.querySelector('#shadow-inner-input').value → "${viaShadowRoot || '(empty)'}"`,
      'success');
    toast('Value read by piercing the shadow root.', 'success', 'Shadow DOM');
    log({ type: 'shadow-read', id: 'shadow-input-host', text: 'Shadow input', value: viaShadowRoot, result: 'PASS' });
  });

  g('shadow-button-host').addEventListener('shadow-click', (ev) => {
    showResult('shadow-button-result',
      `Shadow button click count: ${ev.detail.clicks} (event crossed the boundary with composed: true).`,
      ev.detail.clicks ? 'success' : 'info');
    if (ev.detail.clicks) log({ type: 'shadow-click', id: 'shadow-button-host', text: 'Shadow button', value: `clicks=${ev.detail.clicks}`, result: 'PASS' });
  });

  g('shadow-checkbox-host').addEventListener('shadow-check', (ev) => {
    showResult('shadow-controls-result',
      `Shadow checkbox checked = ${ev.detail.checked}`, ev.detail.checked ? 'success' : 'info');
  });

  g('shadow-dropdown-host').addEventListener('shadow-select', (ev) => {
    showResult('shadow-controls-result',
      `Shadow dropdown selected value="${ev.detail.value}" text="${ev.detail.text}"`, 'success');
  });

  g('shadow-outer-host').addEventListener('shadow-nested', (ev) => {
    showResult('nested-shadow-result',
      `Nested shadow text is now "${ev.detail.text}" (changed ${ev.detail.count} time(s)).`, 'success');
  });

  g('read-nested-shadow').addEventListener('click', () => {
    const text = g('shadow-outer-host')
      .shadowRoot.querySelector('shadow-inner-badge')
      .shadowRoot.querySelector('#shadow-inner-badge-text').textContent;
    showResult('nested-shadow-result',
      `Read two shadow levels deep → "${text}"`, 'success');
    toast('Nested shadow value read successfully.', 'success', 'Shadow DOM');
    log({ type: 'shadow-read', id: 'shadow-outer-host', text: 'Nested badge', value: text, result: 'PASS' });
  });

  g('shadow-form-host').addEventListener('shadow-form', (ev) => {
    const ok = ev.detail.ok;
    showResult('shadow-form-result',
      ok ? `${ev.detail.message} — username "${ev.detail.username}", role "${ev.detail.role}".` : ev.detail.message,
      ok ? 'success' : 'error');
    if (ok) toast('Shadow DOM login successful.', 'success', 'Shadow form');
    log({ type: 'shadow-form', id: 'shadow-form-host', text: 'Shadow login form', value: ev.detail.message, result: ok ? 'PASS' : 'FAIL' });
  });
});
