/* ==========================================================================
   challenges.js — 20 automation challenges for challenges.html
   Each challenge object provides:
     n        challenge number
     title    short task title
     task     what the learner has to automate
     hint     nudge without giving away the locator
     css      sample CSS selector answer
     xpath    sample XPath answer
     html     the practice widget markup (rendered into the card)
     init     optional wiring function, receives the card element
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'challenges') return;
  const { Store, showResult, toast, log, escapeHtml, icon, delay, Fmt } = AutoHub;
  const PROGRESS_KEY = 'ath_challenge_progress';
  const g = (id) => document.getElementById(id);

  /** Small helper: write into the challenge result line. */
  const say = (card, message, type = 'success') => {
    const box = card.querySelector('.result-box');
    box.className = `result-box ${type}`;
    box.textContent = message;
  };

  const CHALLENGES = [
    {
      n: 1,
      title: 'Locate an element without an ID',
      task: 'Click the button below. It has no id, no name and no data-testid — you must use its structure or text.',
      hint: 'Use the heading text as an anchor and walk to the button, or use a class-based CSS chain.',
      css: '#challenge-1 .challenge-box button',
      xpath: '//h4[normalize-space()="Reports without identifiers"]/following-sibling::div//button',
      html: `<div class="challenge-box subsection">
               <h4>Reports without identifiers</h4>
               <div><button class="btn btn-sm btn-primary">Generate report</button></div>
             </div>`,
      init(card) {
        card.querySelector('.challenge-box button').addEventListener('click', () => {
          say(card, 'Correct — you clicked the button that has no identifying attributes.');
        });
      }
    },
    {
      n: 2,
      title: 'Locate an element with duplicate text',
      task: 'Click the SECOND button labelled “Approve”.',
      hint: 'Index the node set: XPath uses (…)[2]; CSS uses nth-of-type.',
      css: '#challenge-2 .btn-group .btn:nth-of-type(2)',
      xpath: '(//div[@id="challenge-2"]//button[normalize-space()="Approve"])[2]',
      html: `<div class="btn-group">
               <button class="btn btn-sm btn-secondary" data-pos="1">Approve</button>
               <button class="btn btn-sm btn-secondary" data-pos="2">Approve</button>
               <button class="btn btn-sm btn-secondary" data-pos="3">Approve</button>
             </div>`,
      init(card) {
        card.querySelectorAll('button[data-pos]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pos = btn.getAttribute('data-pos');
            if (pos === '2') say(card, 'Correct — that is the second “Approve” button.');
            else say(card, `That was button ${pos}. The challenge asks for the SECOND one.`, 'error');
          });
        });
      }
    },
    {
      n: 3,
      title: 'Locate the third button in a group',
      task: 'Click the third button in the group (labels are all different, positions matter).',
      hint: 'Both nth-of-type(3) and (…)[3] work here.',
      css: '#challenge-3 .btn-group button:nth-of-type(3)',
      xpath: '(//div[@id="challenge-3"]//button)[3]',
      html: `<div class="btn-group">
               <button class="btn btn-sm btn-secondary" data-index="1">First</button>
               <button class="btn btn-sm btn-secondary" data-index="2">Second</button>
               <button class="btn btn-sm btn-secondary" data-index="3">Third</button>
               <button class="btn btn-sm btn-secondary" data-index="4">Fourth</button>
             </div>`,
      init(card) {
        card.querySelectorAll('button[data-index]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = btn.getAttribute('data-index');
            if (i === '3') say(card, 'Correct — third button clicked.');
            else say(card, `You clicked button number ${i}. Target the third one.`, 'error');
          });
        });
      }
    },
    {
      n: 4,
      title: 'Locate the last row of a table',
      task: 'Read the employee name in the LAST row of the table and press “Check answer”.',
      hint: 'XPath has last(); CSS has :last-child.',
      css: '#challenge-table tbody tr:last-child td:nth-child(2)',
      xpath: '(//table[@id="challenge-table"]/tbody/tr)[last()]/td[2]',
      html: `<div class="table-wrap">
               <table class="data-table striped" id="challenge-table">
                 <thead><tr><th>ID</th><th>Name</th><th>Department</th></tr></thead>
                 <tbody>
                   <tr><td>EMP1001</td><td>Priya Sharma</td><td>QA</td></tr>
                   <tr><td>EMP1002</td><td>Rahul Verma</td><td>QA</td></tr>
                   <tr><td>EMP1003</td><td>Sara Ali</td><td>Engineering</td></tr>
                   <tr><td>EMP1004</td><td>Vikram Nair</td><td>Engineering</td></tr>
                 </tbody>
               </table>
             </div>
             <div class="flex mt-2" style="gap:.4rem;flex-wrap:wrap">
               <input type="text" class="form-control" style="max-width:220px" placeholder="Name in the last row"
                      data-testid="challenge-4-input" aria-label="Name in the last row">
               <button class="btn btn-sm btn-primary" data-role="check">Check answer</button>
             </div>`,
      init(card) {
        card.querySelector('[data-role="check"]').addEventListener('click', () => {
          const value = card.querySelector('input').value.trim().toLowerCase();
          if (value === 'vikram nair') say(card, 'Correct — the last row contains Vikram Nair.');
          else say(card, `"${value || '(empty)'}" is not the last row value. Look again at the final <tr>.`, 'error');
        });
      }
    },
    {
      n: 5,
      title: 'Select a row based on an employee name',
      task: 'Tick the checkbox that belongs to the row for “Sara Ali” — without using the row index.',
      hint: 'Find the cell with the text, then move to its ancestor row and down into the checkbox.',
      css: '#challenge-5 tr[data-name="Sara Ali"] input[type="checkbox"]',
      xpath: '//td[normalize-space()="Sara Ali"]/ancestor::tr//input[@type="checkbox"]',
      html: `<div class="table-wrap">
               <table class="data-table striped">
                 <thead><tr><th>Select</th><th>Name</th><th>Role</th></tr></thead>
                 <tbody>
                   <tr data-name="Priya Sharma"><td><input type="checkbox" aria-label="Select Priya Sharma"></td><td>Priya Sharma</td><td>QA Lead</td></tr>
                   <tr data-name="Sara Ali"><td><input type="checkbox" aria-label="Select Sara Ali"></td><td>Sara Ali</td><td>Tech Lead</td></tr>
                   <tr data-name="Arun Kumar"><td><input type="checkbox" aria-label="Select Arun Kumar"></td><td>Arun Kumar</td><td>Finance Head</td></tr>
                 </tbody>
               </table>
             </div>`,
      init(card) {
        card.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const name = cb.closest('tr').getAttribute('data-name');
            if (name === 'Sara Ali' && cb.checked) say(card, 'Correct — the row for Sara Ali is selected.');
            else if (cb.checked) say(card, `You selected ${name}. The target row is Sara Ali.`, 'error');
          });
        });
      }
    },
    {
      n: 6,
      title: 'Find a button using its parent heading',
      task: 'Click the “Export” button that belongs to the “Reports Section” heading (not the one under Settings).',
      hint: 'Anchor on the heading text, then use following-sibling or a scoped CSS chain.',
      css: '#challenge-6 [data-section="reports"] button',
      xpath: '//h4[normalize-space()="Reports Section"]/following-sibling::div//button',
      html: `<div class="grid grid-2">
               <div class="subsection" data-section="reports">
                 <h4>Reports Section</h4>
                 <div><button class="btn btn-sm btn-primary" data-which="reports">Export</button></div>
               </div>
               <div class="subsection" data-section="settings">
                 <h4>Settings Section</h4>
                 <div><button class="btn btn-sm btn-secondary" data-which="settings">Export</button></div>
               </div>
             </div>`,
      init(card) {
        card.querySelectorAll('button[data-which]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (btn.getAttribute('data-which') === 'reports') say(card, 'Correct — you used the Reports heading as the anchor.');
            else say(card, 'That is the Export button in the Settings section. Anchor on “Reports Section”.', 'error');
          });
        });
      }
    },
    {
      n: 7,
      title: 'Handle a dynamically changing ID',
      task: 'Click the button whose id changes every 3 seconds.',
      hint: 'Only the prefix is stable — use starts-with() or a CSS prefix match.',
      css: 'button[id^="challenge7-btn-"]',
      xpath: '//button[starts-with(@id,"challenge7-btn-")]',
      html: `<button class="btn btn-sm btn-primary" id="challenge7-btn-000000" data-role="dynamic">Click me (changing id)</button>
             <p class="text-small mt-1">Current id: <code class="inline-code" data-role="id-display">challenge7-btn-000000</code></p>`,
      init(card) {
        const btn = card.querySelector('[data-role="dynamic"]');
        const display = card.querySelector('[data-role="id-display"]');
        const rotate = () => {
          btn.id = `challenge7-btn-${Math.floor(Math.random() * 900000 + 100000)}`;
          display.textContent = btn.id;
        };
        rotate();
        setInterval(rotate, 3000);
        btn.addEventListener('click', () => say(card, `Correct — clicked while the id was "${btn.id}".`));
      }
    },
    {
      n: 8,
      title: 'Wait for a delayed button',
      task: 'Click the button that becomes enabled 5 seconds after you press “Start”.',
      hint: 'Use an explicit wait for elementToBeClickable — never a fixed sleep.',
      css: '#challenge-8 button[data-role="delayed"]:not([disabled])',
      xpath: '//div[@id="challenge-8"]//button[@data-role="delayed" and not(@disabled)]',
      html: `<div class="btn-group">
               <button class="btn btn-sm btn-secondary" data-role="start">Start 5s timer</button>
               <button class="btn btn-sm btn-primary" data-role="delayed" disabled>Waiting…</button>
             </div>`,
      init(card) {
        const start = card.querySelector('[data-role="start"]');
        const delayed = card.querySelector('[data-role="delayed"]');
        start.addEventListener('click', async () => {
          delayed.disabled = true;
          let left = 5;
          delayed.textContent = `Enabled in ${left}s…`;
          const t = setInterval(() => {
            left--;
            if (left > 0) delayed.textContent = `Enabled in ${left}s…`;
            else {
              clearInterval(t);
              delayed.disabled = false;
              delayed.textContent = 'Click me now';
              say(card, 'The button is now clickable — your wait should have released here.', 'info');
            }
          }, 1000);
        });
        delayed.addEventListener('click', () => say(card, 'Correct — you clicked the button after the wait.'));
      }
    },
    {
      n: 9,
      title: 'Switch to an iFrame and enter text',
      task: 'Type “automation” into the field inside the frame below, then press the frame button.',
      hint: 'switchTo().frame("challenge9Frame") first; remember to switch back afterwards.',
      css: 'iframe#challenge-9-frame → then #frame-username inside it',
      xpath: '//iframe[@id="challenge-9-frame"] (switch) then //input[@id="frame-username"]',
      html: `<iframe id="challenge-9-frame" name="challenge9Frame" title="Challenge frame with a form"
                     src="frames/frame-form.html"
                     style="width:100%;height:330px;border:1px solid var(--border);border-radius:12px;background:var(--surface)"></iframe>`,
      init(card) {
        window.addEventListener('message', (ev) => {
          if (ev.data && ev.data.athFrameMessage && ev.data.frame === 'form-frame') {
            say(card, `Message received from inside the frame: ${ev.data.text}`);
          }
        });
      }
    },
    {
      n: 10,
      title: 'Switch to a new tab',
      task: 'Open the child page in a new tab, assert its title is “Child Window One | Practice Hub”, then come back.',
      hint: 'Store the parent handle, iterate handles, switch, assert, close, switch back.',
      css: '#challenge-10 button[data-role="open-tab"]',
      xpath: '//div[@id="challenge-10"]//button[@data-role="open-tab"]',
      html: `<div class="btn-group">
               <button class="btn btn-sm btn-primary" data-role="open-tab">Open child page in a new tab</button>
               <button class="btn btn-sm btn-secondary" data-role="close-tab">Close it again</button>
             </div>`,
      init(card) {
        let win = null;
        card.querySelector('[data-role="open-tab"]').addEventListener('click', () => {
          win = window.open('pages/child-window-1.html', '_blank');
          say(card, win ? 'A new tab was opened — two window handles now exist.' : 'The browser blocked the popup.',
            win ? 'success' : 'error');
        });
        card.querySelector('[data-role="close-tab"]').addEventListener('click', () => {
          if (win && !win.closed) { win.close(); say(card, 'Child tab closed — switch back to the parent handle.'); }
          else say(card, 'There is no open child tab to close.', 'warning');
        });
      }
    },
    {
      n: 11,
      title: 'Handle an alert',
      task: 'Trigger the confirm dialog and ACCEPT it (dismissing shows a failure message).',
      hint: 'Selenium: driver.switchTo().alert().accept(). Playwright/Cypress need a dialog handler registered first.',
      css: '#challenge-11 button[data-role="alert"]',
      xpath: '//div[@id="challenge-11"]//button[@data-role="alert"]',
      html: `<button class="btn btn-sm btn-warning" data-role="alert">Show confirm dialog</button>`,
      init(card) {
        card.querySelector('[data-role="alert"]').addEventListener('click', () => {
          const ok = window.confirm('Accept this dialog to complete the challenge. Do you accept?');
          if (ok) say(card, 'Correct — the alert was accepted (returned true).');
          else say(card, 'The alert was dismissed (returned false). Accept it to pass this challenge.', 'error');
        });
      }
    },
    {
      n: 12,
      title: 'Upload a file',
      task: 'Upload any .txt file — try assets/files/sample-upload.txt shipped with this project.',
      hint: 'Send the absolute file path to the input element; never automate the OS file dialog.',
      css: '#challenge-12 input[type="file"]',
      xpath: '//div[@id="challenge-12"]//input[@type="file"]',
      html: `<div class="field" style="max-width:420px">
               <label for="challenge-12-upload">Choose a .txt file</label>
               <input type="file" id="challenge-12-upload" class="form-control" accept=".txt"
                      aria-label="Challenge file upload">
             </div>`,
      init(card) {
        card.querySelector('input[type="file"]').addEventListener('change', (ev) => {
          const file = ev.target.files[0];
          if (!file) { say(card, 'No file selected.', 'warning'); return; }
          if (!/\.txt$/i.test(file.name)) {
            say(card, `"${file.name}" is not a .txt file — this challenge expects a text file.`, 'error');
            return;
          }
          say(card, `Correct — uploaded "${file.name}" (${Fmt.bytes(file.size)}).`);
        });
      }
    },
    {
      n: 13,
      title: 'Drag and drop an item',
      task: 'Drag the “Regression suite” card into the target zone.',
      hint: 'Selenium may need a JS/HTML5 drag helper; Playwright’s dragTo() works natively.',
      css: '#challenge-13 [data-role="drag"] → #challenge-13 [data-role="drop"]',
      xpath: '//div[@id="challenge-13"]//div[@data-role="drag"]',
      html: `<div class="dnd-grid">
               <div class="drop-zone"><h5>Source</h5>
                 <div class="drag-item" draggable="true" data-role="drag">Regression suite</div></div>
               <div class="drop-zone" data-role="drop"><h5>Drop here</h5></div>
             </div>`,
      init(card) {
        const item = card.querySelector('[data-role="drag"]');
        const zone = card.querySelector('[data-role="drop"]');
        item.addEventListener('dragstart', (ev) => {
          ev.dataTransfer.setData('text/plain', 'challenge-13');
          item.classList.add('dragging');
        });
        item.addEventListener('dragend', () => item.classList.remove('dragging'));
        zone.addEventListener('dragover', (ev) => { ev.preventDefault(); zone.classList.add('over'); });
        zone.addEventListener('dragleave', () => zone.classList.remove('over'));
        zone.addEventListener('drop', (ev) => {
          ev.preventDefault();
          zone.classList.remove('over');
          zone.appendChild(item);
          say(card, 'Correct — the item was dropped into the target zone.');
        });
      }
    },
    {
      n: 14,
      title: 'Select a date from a custom calendar',
      task: 'Open the calendar and select the 15th of the current month.',
      hint: 'Each day is a button carrying data-date="YYYY-MM-DD" — click that, not the input.',
      css: '#challenge-14 .cal-day[data-day="15"]',
      xpath: '//div[@id="challenge-14"]//button[normalize-space(text())="15"]',
      html: `<div class="field" style="max-width:260px">
               <label for="challenge-14-input">Selected date</label>
               <input type="text" id="challenge-14-input" class="form-control" readonly
                      placeholder="Click to open the calendar" aria-label="Challenge date">
             </div>
             <div class="calendar hidden mt-1" data-role="calendar">
               <div class="calendar-head">
                 <button type="button" data-role="prev">‹</button>
                 <span class="cal-title" data-role="title"></span>
                 <button type="button" data-role="next">›</button>
               </div>
               <div class="calendar-grid" data-role="grid"></div>
             </div>`,
      init(card) {
        const input = card.querySelector('input');
        const cal = card.querySelector('[data-role="calendar"]');
        const grid = card.querySelector('[data-role="grid"]');
        const title = card.querySelector('[data-role="title"]');
        const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
          'August', 'September', 'October', 'November', 'December'];
        const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        let view = new Date();
        view.setDate(1);

        function render() {
          title.textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
          const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
          const lead = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
          let html = DOW.map((d) => `<div class="dow">${d}</div>`).join('');
          html += Array.from({ length: lead }, () => '<button class="cal-day empty" tabindex="-1"></button>').join('');
          for (let d = 1; d <= days; d++) {
            const iso = AutoHub.Fmt.iso(new Date(view.getFullYear(), view.getMonth(), d));
            html += `<button type="button" class="cal-day" data-day="${d}" data-date="${iso}"
              aria-label="${iso}">${d}</button>`;
          }
          grid.innerHTML = html;
        }
        render();

        input.addEventListener('click', () => { cal.classList.toggle('hidden'); render(); });
        card.querySelector('[data-role="prev"]').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); render(); });
        card.querySelector('[data-role="next"]').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); render(); });
        grid.addEventListener('click', (ev) => {
          const day = ev.target.closest('.cal-day[data-day]');
          if (!day) return;
          input.value = day.getAttribute('data-date');
          cal.classList.add('hidden');
          if (day.getAttribute('data-day') === '15') say(card, `Correct — you selected the 15th (${input.value}).`);
          else say(card, `You selected day ${day.getAttribute('data-day')}. The challenge asks for the 15th.`, 'error');
        });
      }
    },
    {
      n: 15,
      title: 'Find an element using normalize-space()',
      task: 'Locate the paragraph whose visible text has extra leading/trailing spaces and click it.',
      hint: 'text()="…" fails because of the padding — normalize-space() trims and collapses whitespace.',
      css: '#challenge-15 p[data-role="spaced"]',
      xpath: '//p[normalize-space(text())="Click this padded text"]',
      html: `<p class="action-box" data-role="spaced" style="cursor:pointer">     Click this padded text     </p>`,
      init(card) {
        card.querySelector('[data-role="spaced"]').addEventListener('click', () => {
          say(card, 'Correct — normalize-space() is the reliable way to match this text.');
        });
      }
    },
    {
      n: 16,
      title: 'Locate a following sibling',
      task: 'Click the “Sibling target” span that comes immediately after the “Anchor” span.',
      hint: 'XPath following-sibling:: or the CSS adjacent sibling combinator (+).',
      css: '#challenge-16 .anchor + .sibling',
      xpath: '//span[@class="anchor"]/following-sibling::span[@class="sibling"]',
      html: `<div class="subsection">
               <span class="anchor badge badge-primary">Anchor</span>
               <span class="sibling badge badge-purple" style="cursor:pointer">Sibling target</span>
               <span class="other badge">Unrelated span</span>
             </div>`,
      init(card) {
        card.querySelector('.sibling').addEventListener('click', () => {
          say(card, 'Correct — you located the following sibling of the anchor.');
        });
        card.querySelector('.other').addEventListener('click', () => {
          say(card, 'That is the unrelated span. Target the span directly after the anchor.', 'error');
        });
      }
    },
    {
      n: 17,
      title: 'Locate a parent element',
      task: 'Read the data-role value of the PARENT of the highlighted child span and check your answer.',
      hint: 'XPath parent:: (or ..); CSS has no parent selector, so use :has() or go through the DOM API.',
      css: '#challenge-17 div:has(> #challenge-child)',
      xpath: '//span[@id="challenge-child"]/parent::div',
      html: `<div class="subsection" data-role="parent-container">
               <span id="challenge-child" class="child badge badge-purple">I am the child span</span>
             </div>
             <div class="flex mt-2" style="gap:.4rem;flex-wrap:wrap">
               <input type="text" class="form-control" style="max-width:240px"
                      placeholder="Parent data-role value" aria-label="Parent data role value">
               <button class="btn btn-sm btn-primary" data-role="check">Check answer</button>
             </div>`,
      init(card) {
        card.querySelector('[data-role="check"]').addEventListener('click', () => {
          const value = card.querySelector('input').value.trim();
          if (value === 'parent-container') say(card, 'Correct — the parent div has data-role="parent-container".');
          else say(card, `"${value || '(empty)'}" is not correct. Inspect the parent of #challenge-child.`, 'error');
        });
      }
    },
    {
      n: 18,
      title: 'Handle a hidden element',
      task: 'The message below is hidden with display:none. Read its text, then reveal it and click it.',
      hint: 'getText() returns "" for hidden elements — read textContent through JS, or reveal it first.',
      css: '#challenge-18 [data-role="hidden-message"]',
      xpath: '//div[@id="challenge-18"]//p[@data-role="hidden-message"]',
      html: `<p class="hidden" data-role="hidden-message" style="cursor:pointer">
               Hidden practice message: SECRET-4417
             </p>
             <div class="btn-group">
               <button class="btn btn-sm btn-secondary" data-role="reveal">Reveal the hidden element</button>
               <button class="btn btn-sm btn-ghost" data-role="read">Read it with JavaScript</button>
             </div>`,
      init(card) {
        const msg = card.querySelector('[data-role="hidden-message"]');
        card.querySelector('[data-role="reveal"]').addEventListener('click', () => {
          msg.classList.remove('hidden');
          say(card, 'The element is visible now — a standard click will work.', 'info');
        });
        card.querySelector('[data-role="read"]').addEventListener('click', () => {
          say(card, `textContent read while hidden: "${msg.textContent.trim()}" (getText() would return an empty string).`);
        });
        msg.addEventListener('click', () => say(card, 'Correct — you clicked the previously hidden element.'));
      }
    },
    {
      n: 19,
      title: 'Handle a disabled element',
      task: 'Assert that the “Submit claim” button is disabled, then enable it with the toggle and click it.',
      hint: 'Check isEnabled() / toBeDisabled() before and after the toggle.',
      css: '#challenge-19 button[data-role="target"][disabled]',
      xpath: '//div[@id="challenge-19"]//button[@data-role="target" and @disabled]',
      html: `<div class="btn-group">
               <button class="btn btn-sm btn-primary" data-role="target" disabled>Submit claim</button>
               <button class="btn btn-sm btn-secondary" data-role="toggle">Toggle enabled state</button>
             </div>
             <p class="text-small mt-1">Current state:
               <strong data-role="state">disabled</strong></p>`,
      init(card) {
        const target = card.querySelector('[data-role="target"]');
        const state = card.querySelector('[data-role="state"]');
        card.querySelector('[data-role="toggle"]').addEventListener('click', () => {
          target.disabled = !target.disabled;
          state.textContent = target.disabled ? 'disabled' : 'enabled';
          say(card, `The target button is now ${state.textContent}.`, 'info');
        });
        target.addEventListener('click', () => say(card, 'Correct — you clicked it only after it became enabled.'));
      }
    },
    {
      n: 20,
      title: 'Interact with an open Shadow DOM element',
      task: 'Type your name into the field inside the shadow root below and press the shadow button.',
      hint: 'host.shadowRoot.querySelector("input") — or use Playwright/Cypress shadow piercing. XPath cannot enter.',
      css: 'challenge-shadow-box → shadowRoot → input#challenge-shadow-input',
      xpath: 'Not possible — XPath stops at the shadow boundary',
      html: `<div class="shadow-host-wrap">
               <challenge-shadow-box data-testid="challenge-shadow-host"></challenge-shadow-box>
             </div>
             <p class="text-small mt-1">
               Console helper:
               <code class="inline-code">document.querySelector('challenge-shadow-box').shadowRoot.querySelector('input').value = 'Anand'</code>
             </p>`,
      init(card) {
        if (!customElements.get('challenge-shadow-box')) {
          customElements.define('challenge-shadow-box', class extends HTMLElement {
            connectedCallback() {
              const root = this.attachShadow({ mode: 'open' });
              root.innerHTML = `
                <style>
                  :host{display:block;font-family:"Segoe UI",Arial,sans-serif}
                  input{font:inherit;padding:.5rem .6rem;border:1px solid #cbd5e1;border-radius:9px;width:100%;max-width:260px}
                  button{font:inherit;font-weight:700;padding:.5rem 1rem;border:0;border-radius:9px;margin-top:.5rem;
                         background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;cursor:pointer}
                  .out{margin-top:.5rem;font-family:Consolas,monospace;font-size:.8rem}
                </style>
                <label for="challenge-shadow-input" style="font-size:.84rem;font-weight:700">
                  Your name (inside the shadow root)</label><br>
                <input type="text" id="challenge-shadow-input" placeholder="Type inside the shadow DOM"
                       aria-label="Name inside the shadow root"><br>
                <button type="button" id="challenge-shadow-button">Submit from shadow DOM</button>
                <div class="out" id="challenge-shadow-out">nothing submitted yet</div>`;
              root.getElementById('challenge-shadow-button').addEventListener('click', () => {
                const value = root.getElementById('challenge-shadow-input').value.trim();
                root.getElementById('challenge-shadow-out').textContent = value
                  ? `submitted: ${value}` : 'the field is empty';
                this.dispatchEvent(new CustomEvent('challenge-shadow-submit', {
                  detail: { value }, bubbles: true, composed: true
                }));
              });
            }
          });
        }
        card.querySelector('challenge-shadow-box').addEventListener('challenge-shadow-submit', (ev) => {
          if (ev.detail.value) say(card, `Correct — "${ev.detail.value}" was submitted from inside the shadow DOM.`);
          else say(card, 'The shadow field was empty — type a value first.', 'error');
        });
      }
    }
  ];

  /* ------------------------------------------------------------- render */
  const host = g('challenge-list');
  host.innerHTML = CHALLENGES.map((c) => `
    <section class="section" id="challenge-${c.n}" data-testid="challenge-${c.n}">
      <div class="section-head">
        <div>
          <h3 style="display:flex;align-items:center;gap:.5rem">
            <span class="c-num" style="width:28px;height:28px;border-radius:50%;background:var(--brand-gradient);
                  color:#fff;display:grid;place-items:center;font-size:.8rem">${c.n}</span>
            ${escapeHtml(c.title)}
          </h3>
          <p class="mb-0"><strong>Task:</strong> ${escapeHtml(c.task)}</p>
        </div>
        <label class="check" style="white-space:nowrap">
          <input type="checkbox" data-solved="${c.n}" data-testid="challenge-solved-${c.n}"
                 aria-label="Mark challenge ${c.n} as solved"> Mark as solved
        </label>
      </div>

      <div class="challenge-widget">${c.html}</div>

      <div class="result-box mt-2" data-testid="challenge-result-${c.n}">Not attempted yet.</div>

      <div class="accordion mt-2">
        <button class="accordion-head" type="button" data-testid="challenge-hint-toggle-${c.n}">
          ${icon('info', 16)} Hint (no locator given away)
        </button>
        <div class="accordion-body"><p class="text-small mb-0">${escapeHtml(c.hint)}</p></div>
      </div>

      <div class="btn-group mt-2">
        <button class="btn btn-sm btn-primary" type="button" data-answer="${c.n}"
                data-testid="challenge-show-answer-${c.n}">${icon('eye', 14)} Show answer</button>
      </div>
      <div class="locator-answer" data-answer-box="${c.n}" data-testid="challenge-answer-${c.n}">
        <table>
          <tr><th>CSS</th><td><code>${escapeHtml(c.css)}</code></td></tr>
          <tr><th>XPath</th><td><code>${escapeHtml(c.xpath)}</code></td></tr>
        </table>
      </div>
    </section>`).join('');

  AutoHub.initAccordions(host);

  // Wire each challenge's own behaviour
  CHALLENGES.forEach((c) => {
    if (typeof c.init === 'function') {
      try { c.init(g(`challenge-${c.n}`)); }
      catch (err) { console.error(`Challenge ${c.n} failed to initialise`, err); }
    }
  });

  // Show answer buttons
  host.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-answer]');
    if (!btn) return;
    const n = btn.getAttribute('data-answer');
    const box = host.querySelector(`[data-answer-box="${n}"]`);
    const revealed = box.classList.toggle('revealed');
    btn.innerHTML = revealed ? `${icon('eyeOff', 14)} Hide answer` : `${icon('eye', 14)} Show answer`;
    if (revealed) log({ type: 'challenge-answer', id: `challenge-${n}`, text: `Challenge ${n}`, value: 'answer revealed', result: 'PASS' });
  });

  /* ----------------------------------------------------------- progress */
  function progress() { return Store.get(PROGRESS_KEY, {}); }
  function renderProgress() {
    const data = progress();
    const solved = CHALLENGES.filter((c) => data[c.n]).length;
    const percent = Math.round((solved / CHALLENGES.length) * 100);
    g('challenge-progress-bar').style.width = `${percent}%`;
    g('challenge-progress-label').textContent = `${solved} of ${CHALLENGES.length} (${percent}%)`;
    g('challenge-progress-meter').setAttribute('aria-valuenow', String(percent));
    CHALLENGES.forEach((c) => {
      const cb = host.querySelector(`[data-solved="${c.n}"]`);
      if (cb) cb.checked = !!data[c.n];
    });
  }

  host.addEventListener('change', (ev) => {
    const cb = ev.target.closest('[data-solved]');
    if (!cb) return;
    const data = progress();
    const n = cb.getAttribute('data-solved');
    if (cb.checked) data[n] = new Date().toISOString();
    else delete data[n];
    Store.set(PROGRESS_KEY, data);
    renderProgress();
    toast(cb.checked ? `Challenge ${n} marked as solved.` : `Challenge ${n} unmarked.`,
      cb.checked ? 'success' : 'info', 'Progress updated');
  });

  g('reset-challenges').addEventListener('click', async () => {
    const ok = await AutoHub.confirmDialog({
      title: 'Reset challenge progress?',
      message: 'All 20 challenges will be marked as unsolved.',
      confirmText: 'Reset progress',
      type: 'danger'
    });
    if (!ok) { toast('Reset cancelled.', 'info'); return; }
    Store.remove(PROGRESS_KEY);
    renderProgress();
    toast('Challenge progress reset.', 'success', 'Progress reset');
  });

  g('reveal-all-answers').addEventListener('click', () => {
    host.querySelectorAll('[data-answer-box]').forEach((b) => b.classList.add('revealed'));
    host.querySelectorAll('[data-answer]').forEach((b) => { b.innerHTML = `${icon('eyeOff', 14)} Hide answer`; });
    toast('All 20 answers revealed.', 'info', 'Answers revealed');
  });

  renderProgress();
});
