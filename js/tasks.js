/* ==========================================================================
   tasks.js — "Real Task" shown after a practice page
   One entry per page in TASKS. A page opts in with
   <section id="app-real-task"></section> and a <script> tag for this file.
     story     the requirement, written like a work ticket
     criteria  acceptance criteria; those with a `key` are checked by the page,
               the others must be asserted by the learner's own script
     watch     detects the checked criteria; call pass(key) when one is met
   ========================================================================== */
'use strict';

const TASKS = {
  login: {
    id: 'TASK_LOGIN_01',
    title: 'Lock the account after three wrong passwords',
    story: 'As the security team, we want an account to lock after 3 wrong passwords, so that nobody can guess a password. The user must be able to unlock it and sign in again.',
    criteria: [
      { key: 'wrong', text: 'A wrong password shows the message "Incorrect password".' },
      { key: 'locked', text: 'The 3rd wrong password locks the account.' },
      { text: 'While locked, the locked banner is visible and the Login button is disabled.' },
      { key: 'unlocked', text: 'The Unlock account link removes the lock.' },
      { key: 'login', text: 'After unlocking, the correct password logs the user in.' },
      { text: 'After login, the dashboard opens and shows the username.' }
    ],
    data: [
      ['Username', 'testuser'],
      ['Email', 'test@example.com'],
      ['Correct password', 'Test@123'],
      ['Wrong password', 'Wrong@123']
    ],
    deliverables: [
      'Write the test cases for this requirement (steps and expected results).',
      'Automate them in Selenium, Playwright or Cypress, with an assertion for every criterion.',
      'At the end of the script, return to login.html and assert that the task status is "PASSED".'
    ],
    hints: [
      'Login takes about 1.6 seconds. Wait for the result message instead of sleeping.',
      'The attempt counter has data-testid="attempt-count".',
      'The task status has data-testid="task-status".'
    ],
    solution: `import { test, expect } from '@playwright/test';

test('account locks after 3 wrong passwords', async ({ page }) => {
  await page.goto('http://localhost:8080/login.html');
  await page.getByTestId('login-username').fill('testuser');
  await page.getByTestId('login-email').fill('test@example.com');

  for (const attempt of [1, 2, 3]) {
    await page.getByTestId('login-password').fill('Wrong@123');
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('attempt-count')).toHaveText(String(attempt));
    await expect(page.getByTestId('login-result')).toContainText('Incorrect password');
  }

  await expect(page.getByTestId('account-locked-banner')).toBeVisible();
  await expect(page.getByTestId('login-button')).toBeDisabled();

  await page.getByTestId('unlock-account-button').click();
  await expect(page.getByTestId('login-button')).toBeEnabled();

  await page.getByTestId('login-password').fill('Test@123');
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/dashboard\\.html/);
  await expect(page.getByTestId('welcome-name')).toHaveText('testuser');

  await page.goto('http://localhost:8080/login.html');
  await expect(page.getByTestId('task-status')).toHaveText('PASSED');
});`,
    watch(pass, state) {
      const result = document.getElementById('login-result');
      let wrong = 0;
      new MutationObserver(() => {
        const text = result.textContent;
        if (text.startsWith('Incorrect password')) {
          wrong += 1;
          pass('wrong');
          if (wrong >= 3 && text.includes('now locked')) pass('locked');
        } else if (text.startsWith('Login successful')) {
          wrong = 0;
          if (state.unlocked) pass('login');
        }
      }).observe(result, { childList: true, characterData: true, subtree: true });

      document.getElementById('unlock-account').addEventListener('click', () => {
        wrong = 0;
        if (state.locked) pass('unlocked');
      });
    }
  }
};

document.addEventListener('ath:ready', (e) => {
  const task = TASKS[e.detail.page];
  const host = document.getElementById('app-real-task');
  if (!task || !host) return;

  const { Store, escapeHtml, toast, log } = AutoHub;
  const storeKey = `ath_task_${e.detail.page}`;
  const checked = task.criteria.filter((c) => c.key);
  const state = Store.get(storeKey, {});
  const list = (items) => items.map((i) => `<li>${escapeHtml(i)}</li>`).join('');

  host.className = 'section mt-3';
  host.dataset.testid = 'real-task';
  host.setAttribute('aria-labelledby', 'real-task-heading');
  host.innerHTML = `
    <div class="section-head">
      <div>
        <h2 id="real-task-heading">Real Task: ${escapeHtml(task.title)}</h2>
        <p>${escapeHtml(task.id)} · Use what you practised on this page.</p>
      </div>
      <button class="btn btn-sm btn-secondary" type="button" id="reset-task" data-testid="reset-task">Reset task</button>
    </div>
    <p><strong>Requirement:</strong> ${escapeHtml(task.story)}</p>
    <h3>Acceptance criteria</h3>
    <ol data-testid="task-criteria">${task.criteria.map((c) => `
      <li ${c.key ? `data-key="${c.key}"` : ''}>${escapeHtml(c.text)}
        <span class="badge"></span></li>`).join('')}
    </ol>
    <p class="text-small text-muted">The page checks your actions. It cannot see your assertions, so
       criteria marked "Assert in your script" are yours to verify.</p>
    <h3>Test data</h3>
    <div class="table-wrap"><table class="data-table">
      <tbody>${task.data.map(([k, v]) => `<tr><th scope="row">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('')}</tbody>
    </table></div>
    <h3 class="mt-2">Your deliverable</h3>
    <ol>${list(task.deliverables)}</ol>
    <p>Task status: <strong class="badge" data-testid="task-status"></strong>
       <span class="text-small text-muted" data-testid="task-progress"></span></p>
    <details data-testid="task-hints"><summary>Show hints</summary><ul>${list(task.hints)}</ul></details>
    <details data-testid="task-solution"><summary>Show sample solution (Playwright)</summary>
      <pre style="overflow-x:auto"><code>${escapeHtml(task.solution)}</code></pre></details>`;

  const render = () => {
    host.querySelectorAll('[data-testid="task-criteria"] li').forEach((li) => {
      const badge = li.querySelector('.badge');
      const key = li.dataset.key;
      const done = Boolean(key && state[key]);
      badge.textContent = !key ? 'Assert in your script' : done ? 'Pass' : 'Not done';
      badge.className = `badge ${!key ? 'badge-info' : done ? 'badge-success' : 'badge-warning'}`;
    });
    const count = checked.filter((c) => state[c.key]).length;
    const status = host.querySelector('[data-testid="task-status"]');
    status.textContent = count === checked.length ? 'PASSED' : 'IN PROGRESS';
    status.className = `badge ${count === checked.length ? 'badge-success' : 'badge-warning'}`;
    host.querySelector('[data-testid="task-progress"]').textContent =
      `${count} of ${checked.length} checked criteria met`;
  };

  const pass = (key) => {
    if (state[key]) return;
    state[key] = true;
    Store.set(storeKey, state);
    render();
    if (checked.every((c) => state[c.key])) {
      toast(`${task.id} passed.`, 'success', 'Real Task complete');
      log({ type: 'task', id: task.id, text: task.title, value: 'PASSED', result: 'PASS' });
    }
  };

  host.querySelector('#reset-task').addEventListener('click', () => {
    Store.remove(storeKey);
    // A full reload also clears anything watch() is counting.
    window.location.reload();
  });

  render();
  task.watch(pass, state);
});
