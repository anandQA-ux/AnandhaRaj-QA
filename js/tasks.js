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

/** Run fn with the element's text each time the page updates it. */
function onText(id, fn) {
  const node = document.getElementById(id);
  new MutationObserver(() => fn(node.textContent.trim()))
    .observe(node, { childList: true, characterData: true, subtree: true });
}

const on = (id, event, fn) => document.getElementById(id).addEventListener(event, fn);

/** Every task has the same three deliverables. */
const deliverables = (page) => [
  'Write the test cases for this requirement (steps and expected results).',
  'Automate them in Selenium, Playwright or Cypress, with an assertion for every criterion.',
  `At the end of the script, assert that the task status on ${page}.html is "PASSED".`
];

/** Number of tasks whose checked criteria are all met. */
const completedTasks = () => Object.entries(TASKS).filter(([page, task]) => {
  const state = AutoHub.Store.get(`ath_task_${page}`, {});
  return task.criteria.every((c) => !c.key || state[c.key]);
}).length;

/** Turn a task's steps into a complete Playwright test. */
const fullSolution = (page, task) => task.solution.startsWith('import') ? task.solution
  : `import { test, expect } from '@playwright/test';

test('${task.id}', async ({ page }) => {
  await page.goto('http://localhost:8080/${page}.html');
${task.solution}

  await expect(page.getByTestId('task-status')).toHaveText('PASSED');
});`;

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
  },

  register: {
    id: 'TASK_REG_01',
    title: 'Register a new user safely',
    story: 'As a new learner, I want the registration form to reject bad input and accept good input, so that only correct accounts are created.',
    criteria: [
      { key: 'empty', text: 'Submitting an empty form is rejected.' },
      { key: 'mismatch', text: 'A confirm password that does not match is rejected.' },
      { key: 'created', text: 'Valid data creates the account.' },
      { text: 'The success dialog shows a user ID and the user appears in the registered users table.' }
    ],
    data: [['Valid data', 'Use the "Auto-fill valid data" button'], ['Wrong confirm password', 'Mismatch@123']],
    hints: ['Fill all fields first, then change only the confirm password.', 'Read registration-result after each submit.'],
    solution: `  await page.getByTestId('registration-submit').click();
  await expect(page.getByTestId('registration-result')).toContainText('Registration failed');

  await page.getByTestId('registration-fill').click();
  await page.getByTestId('register-confirm-password').fill('Mismatch@123');
  await page.getByTestId('registration-submit').click();
  await expect(page.getByTestId('registration-result')).toContainText('Registration failed');

  await page.getByTestId('registration-fill').click();
  await page.getByTestId('registration-submit').click();
  await expect(page.getByTestId('registration-result')).toContainText('Registration successful');`,
    watch(pass) {
      const password = document.getElementById('reg-password');
      const confirm = document.getElementById('reg-confirm-password');
      onText('registration-result', (text) => {
        if (text.startsWith('Registration failed')) {
          if (!password.value) pass('empty');
          else if (confirm.value && confirm.value !== password.value) pass('mismatch');
        } else if (text.startsWith('Registration successful')) pass('created');
      });
    }
  },

  elements: {
    id: 'TASK_ELEMENTS_01',
    title: 'Set up a tester profile with basic controls',
    story: 'As a team lead, I want a tester to pick a tool and topics and use the special buttons, so that I know they can handle basic controls.',
    criteria: [
      { key: 'radio', text: 'The tool "Playwright" is selected.' },
      { key: 'topics', text: 'Exactly two topics are selected: XPath and Waits.' },
      { key: 'double', text: 'The double-click button is double clicked.' },
      { key: 'delayed', text: 'The delayed button is clicked after it becomes enabled.' }
    ],
    data: [['Tool', 'Playwright'], ['Topics', 'XPath, Waits']],
    hints: ['"Waits" is already ticked when the page loads.', 'The delayed button needs about 5 seconds.'],
    solution: `  await page.getByTestId('radio-playwright').check();
  await page.getByTestId('checkbox-xpath').check();
  await expect(page.getByTestId('checkbox-waits')).toBeChecked();
  await page.locator('#double-click-button').dblclick();
  await page.locator('#restart-delayed-buttons').click();
  await expect(page.locator('#enable-after-five')).toBeEnabled({ timeout: 10000 });
  await page.locator('#enable-after-five').click();`,
    watch(pass) {
      onText('radio-result', (text) => { if (text.startsWith('Selected tool: Playwright')) pass('radio'); });
      onText('checkbox-result', (text) => { if (text === '2 selected: XPath, Waits') pass('topics'); });
      onText('button-result', (text) => {
        if (text.startsWith('Double click detected')) pass('double');
        if (text.startsWith('Delayed button clicked')) pass('delayed');
      });
    }
  },

  forms: {
    id: 'TASK_FORMS_01',
    title: 'Send a support message',
    story: 'As a user, I want to send a support message and be told clearly when something is missing, so that my request is not lost.',
    criteria: [
      { key: 'invalid', text: 'Submitting the empty contact form is rejected.' },
      { key: 'sent', text: 'A complete form is sent.' },
      { text: 'The success message shows a reference number.' }
    ],
    data: [['Name', 'Asha Kumar'], ['Email', 'asha@example.com'], ['Phone', '9876543210'], ['Subject', 'Locator help'], ['Message', 'Please help me write a stable locator.'], ['Send me a copy', 'Ticked, if the form asks']],
    hints: ['The message needs at least 20 characters.', 'Read the error summary to find the required fields.'],
    solution: `  await page.getByTestId('contact-submit').click();
  await expect(page.getByTestId('contact-result')).toContainText('Message not sent');

  await page.getByTestId('contact-name').fill('Asha Kumar');
  await page.getByTestId('contact-email').fill('asha@example.com');
  await page.getByTestId('contact-phone').fill('9876543210');
  await page.getByTestId('contact-subject').fill('Locator help');
  await page.getByTestId('contact-message').fill('Please help me write a stable locator.');
  await page.getByTestId('contact-submit').click();
  await expect(page.getByTestId('contact-result')).toContainText('Reference number');`,
    watch(pass) {
      onText('contact-result', (text) => {
        if (text.startsWith('Message not sent')) pass('invalid');
        if (text.startsWith('Message sent successfully')) pass('sent');
      });
    }
  },

  dropdowns: {
    id: 'TASK_DROPDOWNS_01',
    title: 'Choose an office location',
    story: 'As an HR user, I want to choose country, state and city in order, so that the office location is saved correctly.',
    criteria: [
      { key: 'early', text: 'Confirming without a full location is rejected.' },
      { key: 'location', text: 'India, Tamil Nadu, Chennai is confirmed.' },
      { key: 'delayed', text: 'An option is chosen from the delayed dropdown after it is enabled.' }
    ],
    data: [['Country', 'India'], ['State', 'Tamil Nadu'], ['City', 'Chennai']],
    hints: ['State and city stay disabled until the field before them is chosen.', 'The delayed dropdown needs about 4 seconds.'],
    solution: `  await page.locator('#cascade-submit').click();
  await page.locator('#cascade-country').selectOption('India');
  await page.locator('#cascade-state').selectOption('Tamil Nadu');
  await page.locator('#cascade-city').selectOption('Chennai');
  await page.locator('#cascade-submit').click();
  await expect(page.getByTestId('cascade-result')).toContainText('Location confirmed');

  await page.locator('#restart-delayed-select').click();
  await expect(page.locator('#delayed-select')).toBeEnabled({ timeout: 10000 });
  await page.locator('#delayed-select').selectOption({ index: 1 });`,
    watch(pass) {
      onText('cascade-result', (text) => {
        if (text.startsWith('Please select country')) pass('early');
        if (text === 'Location confirmed: Chennai, Tamil Nadu, India') pass('location');
      });
      on('delayed-select', 'change', (ev) => { if (ev.target.value) pass('delayed'); });
    }
  },

  'date-time': {
    id: 'TASK_DATE_01',
    title: 'Book a testing appointment',
    story: 'As a customer, I want to book a weekday appointment, so that I am not offered a day when nobody is available.',
    criteria: [
      { key: 'weekend', text: 'A weekend date is rejected.' },
      { key: 'booked', text: 'A future weekday at 10:00 is booked.' },
      { text: 'The appointment summary shows the chosen date and time.' }
    ],
    data: [['Date', 'Any future Saturday, then any future weekday'], ['Time', '10:00'], ['Name', 'Asha Kumar'], ['Email', 'asha@example.com']],
    hints: ['Calculate the dates in your script so it still works next month.'],
    solution: `  // next date (from tomorrow) whose weekday passes the test
  const next = (ok) => {
    const d = new Date();
    do { d.setDate(d.getDate() + 1); } while (!ok(d.getDay()));
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((n) => String(n).padStart(2, '0')).join('-');
  };
  await page.getByTestId('appointment-date').fill(next((day) => day === 6));
  await page.getByTestId('slot-10-00').click();
  await page.getByTestId('appointment-name').fill('Asha Kumar');
  await page.getByTestId('appointment-email').fill('asha@example.com');
  await page.getByTestId('book-appointment').click();
  await expect(page.getByTestId('appointment-result')).toContainText('weekend');

  await page.getByTestId('appointment-date').fill(next((day) => day > 0 && day < 6));
  await page.getByTestId('book-appointment').click();
  await expect(page.getByTestId('appointment-result')).toContainText('Appointment confirmed');`,
    watch(pass) {
      onText('appointment-result', (text) => {
        if (text.startsWith('Booking failed') && text.includes('weekend')) pass('weekend');
        if (text.startsWith('Appointment confirmed') && text.includes(' at 10:00 ')) pass('booked');
      });
    }
  },

  tables: {
    id: 'TASK_TABLES_01',
    title: 'Clean up an employee record safely',
    story: 'As a QA manager, I want to find my Chennai team and remove a record with a way to undo, so that a mistake can be recovered.',
    criteria: [
      { key: 'filtered', text: 'The table is filtered to department QA and location Chennai.' },
      { key: 'sorted', text: 'The list is sorted by salary, highest first.' },
      { key: 'deleted', text: 'Employee EMP1006 is deleted after confirming.' },
      { key: 'undone', text: 'The deletion is undone and EMP1006 is back.' }
    ],
    data: [['Department', 'QA'], ['Location', 'Chennai'], ['Employee', 'EMP1006 (Arjun Mehta)']],
    hints: ['Click the Salary heading twice for highest first.', 'Undo appears in a snackbar for a few seconds.'],
    solution: `  await page.getByTestId('department-filter').selectOption('QA');
  await page.getByTestId('location-filter').selectOption('Chennai');
  await page.getByTestId('th-salary').click();
  await page.getByTestId('th-salary').click();
  await page.locator('#employee-table-body [data-action="delete"][data-id="EMP1006"]').first().click();
  await page.getByTestId('confirm-ok').click();
  await expect(page.getByTestId('table-result')).toContainText('EMP1006 deleted');
  await page.getByTestId('snackbar-action').click();
  await expect(page.getByTestId('table-result')).toContainText('Undo successful');`,
    watch(pass) {
      const department = document.getElementById('department-filter');
      const location = document.getElementById('location-filter');
      const check = () => { if (department.value === 'QA' && location.value === 'Chennai') pass('filtered'); };
      on('department-filter', 'change', check);
      on('location-filter', 'change', check);
      onText('table-result', (text) => {
        if (text.startsWith('Sorted by "salary" in descending')) pass('sorted');
        if (text.startsWith('Employee EMP1006 deleted')) pass('deleted');
        if (text.startsWith('Undo successful: EMP1006')) pass('undone');
      });
    }
  },

  alerts: {
    id: 'TASK_ALERTS_01',
    title: 'Protect a delete action with confirmations',
    story: 'As a product owner, I want risky actions to ask for confirmation, so that nothing is removed by accident.',
    criteria: [
      { key: 'cancel', text: 'The confirm() dialog is cancelled.' },
      { key: 'prompt', text: 'The prompt() dialog receives "Playwright".' },
      { key: 'delete', text: 'The record is deleted after typing DELETE.' },
      { text: 'The Delete button stays disabled until the word matches exactly.' }
    ],
    data: [['Prompt answer', 'Playwright'], ['Confirmation word', 'DELETE']],
    hints: ['Register the dialog handler before you click.'],
    solution: `  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByTestId('confirm-alert-button').click();
  await expect(page.getByTestId('alert-result')).toContainText('pressed Cancel');

  page.once('dialog', (dialog) => dialog.accept('Playwright'));
  await page.locator('#prompt-alert-button').click();

  await page.getByTestId('open-delete-modal').click();
  await expect(page.getByTestId('delete-modal-confirm')).toBeDisabled();
  await page.locator('#delete-confirm-input').fill('DELETE');
  await page.getByTestId('delete-modal-confirm').click();
  await expect(page.getByTestId('snackbar-message')).toContainText('REC-88213 deleted');`,
    watch(pass) {
      onText('alert-result', (text) => {
        if (text.startsWith('Confirm alert: user pressed Cancel')) pass('cancel');
        if (text === 'Prompt alert: the user entered "Playwright".') pass('prompt');
      });
      // The result line is overwritten when the modal closes, so watch the button.
      on('delete-modal-confirm', 'click', () => pass('delete'));
    }
  },

  windows: {
    id: 'TASK_WINDOWS_01',
    title: 'Receive data from a child window',
    story: 'As a user, I want to send a message from a second window back to the main page, so that I do not have to type it twice.',
    criteria: [
      { key: 'opened', text: 'The data exchange child page is opened.' },
      { key: 'received', text: 'The main page receives the message from the child.' },
      { key: 'closed', text: 'All child windows are closed from the main page.' }
    ],
    data: [['Message', 'Hello from the child window']],
    hints: ['Wait for the new page event, then work on that page.', 'Close the children with the button on the main page.'],
    solution: `  const [child] = await Promise.all([
    page.context().waitForEvent('page'),
    page.getByTestId('open-child-page').click()
  ]);
  await child.locator('#child-message-input').fill('Hello from the child window');
  await child.getByTestId('send-to-parent').click();
  await expect(page.getByTestId('child-message')).toContainText('Hello from the child window');
  await page.getByTestId('close-all-children').click();`,
    watch(pass) {
      on('open-child-page', 'click', () => pass('opened'));
      onText('child-message', (text) => { if (text.startsWith('Received from')) pass('received'); });
      onText('window-result', (text) => { if (/^Closed [1-9]\d* child/.test(text)) pass('closed'); });
    }
  },

  frames: {
    id: 'TASK_FRAMES_01',
    title: 'Work inside and outside iFrames',
    story: 'As a tester, I want to sign in inside a frame, use a nested frame and return to the main page, so that embedded content is fully covered.',
    criteria: [
      { key: 'form', text: 'The frame form is submitted with username "testuser".' },
      { key: 'inner', text: 'The button in the nested inner frame is clicked.' },
      { key: 'main', text: 'After that, the main page button is clicked.' }
    ],
    data: [['Username', 'testuser'], ['Password', 'Test@123']],
    hints: ['The inner frame sits inside the outer frame.', 'Switch back to the main page before the last click.'],
    solution: `  const form = page.frameLocator('#form-frame');
  await form.getByTestId('frame-username').fill('testuser');
  await form.getByTestId('frame-password').fill('Test@123');
  await form.getByTestId('frame-submit').click();
  await expect(form.getByTestId('frame-form-result')).toContainText('Submitted inside the frame');

  await page.frameLocator('#nested-outer-frame').frameLocator('iframe')
    .getByTestId('inner-frame-button').click();
  await expect(page.locator('#frame-messages')).toContainText('inner-frame');
  await page.getByTestId('main-page-button').click();`,
    watch(pass, state) {
      window.addEventListener('message', (ev) => {
        const data = ev.data;
        if (!data || !data.athFrameMessage) return;
        if (data.frame === 'form-frame' && data.value === 'testuser') pass('form');
        if (data.frame === 'inner-frame') pass('inner');
      });
      on('main-page-button', 'click', () => { if (state.form && state.inner) pass('main'); });
    }
  },

  'mouse-actions': {
    id: 'TASK_MOUSE_01',
    title: 'Plan a test run with mouse and keyboard',
    story: 'As a test lead, I want to drag suites into the plan and use shortcuts, so that planning is quick.',
    criteria: [
      { key: 'context', text: 'An item is chosen from the right-click menu.' },
      { key: 'drag', text: 'Smoke suite and Regression suite are in the plan.' },
      { key: 'hold', text: 'The click-and-hold box is held for at least 1 second.' },
      { key: 'save', text: 'The Ctrl + S shortcut is used.' }
    ],
    data: [['Suites for the plan', 'Smoke suite, Regression suite']],
    hints: ['Right click first, then click a menu item.', 'Hold the mouse button for more than 1000 ms.'],
    solution: `  await page.getByTestId('right-click-box').click({ button: 'right' });
  await page.locator('#context-menu button').first().click();
  await page.getByTestId('drag-item-1').dragTo(page.getByTestId('drop-target'));
  await page.getByTestId('drag-item-2').dragTo(page.getByTestId('drop-target'));
  await page.getByTestId('click-hold-box').click({ delay: 1300 });
  await page.keyboard.press('Control+s');`,
    watch(pass) {
      const plan = document.getElementById('drop-target');
      onText('mouse-result', (text) => {
        if (text.startsWith('Context menu item')) pass('context');
        if (text.startsWith('Click-and-hold completed')) pass('hold');
      });
      onText('drag-result', () => {
        if (plan.querySelector('#drag-item-1') && plan.querySelector('#drag-item-2')) pass('drag');
      });
      onText('key-result', (text) => { if (text.startsWith('Shortcut Ctrl + S')) pass('save'); });
    }
  },

  'dynamic-elements': {
    id: 'TASK_DYNAMIC_01',
    title: 'Handle a slow application without sleeps',
    story: 'As a tester, I want my script to wait for the application, so that it passes on slow and fast machines.',
    criteria: [
      { key: 'enabled', text: 'The delayed button is clicked once it is clickable.' },
      { key: 'progress', text: 'The progress bar reaches 100%.' },
      { key: 'blocked', text: 'The blocked button is clicked after the overlay is gone.' },
      { text: 'The script uses explicit waits and no fixed sleep.' }
    ],
    data: [['Longest wait', 'About 15 seconds']],
    hints: ['Wait for a state: enabled, hidden or a text value.'],
    solution: `  await page.locator('#enable-after-delay').click({ timeout: 15000 });
  await page.getByTestId('start-progress').click();
  await expect(page.getByTestId('progress-bar-demo'))
    .toHaveAttribute('data-progress', '100', { timeout: 30000 });
  await page.getByTestId('blocked-button').click({ timeout: 15000 });
  await expect(page.getByTestId('dynamic-result')).toContainText('Blocked button clicked');`,
    watch(pass) {
      onText('dynamic-result', (text) => {
        if (text.startsWith('The delayed button was clicked')) pass('enabled');
        if (text.startsWith('Progress bar reached 100%')) pass('progress');
        if (text.startsWith('Blocked button clicked')) pass('blocked');
      });
    }
  },

  'upload-download': {
    id: 'TASK_FILES_01',
    title: 'Upload evidence and download a report',
    story: 'As a tester, I want to attach a text file and download data as CSV, so that I can share my results.',
    criteria: [
      { key: 'rejected', text: 'A file type that is not allowed is rejected.' },
      { key: 'uploaded', text: 'sample-upload.txt is uploaded.' },
      { key: 'csv', text: 'The CSV file is downloaded.' },
      { text: 'The downloaded file name ends with .csv.' }
    ],
    data: [['Allowed file', 'assets/files/sample-upload.txt'], ['Not allowed', 'Any .exe file (make a small dummy file)']],
    hints: ['Set the file on the input element. Do not open the system file dialog.'],
    solution: `  await page.getByTestId('upload-input').setInputFiles({
    name: 'dummy.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('dummy')
  });
  await expect(page.getByTestId('upload-result')).toContainText('Validation failed');

  await page.getByTestId('upload-input').setInputFiles({
    name: 'sample-upload.txt', mimeType: 'text/plain', buffer: Buffer.from('practice')
  });
  await page.getByTestId('upload-submit').click();
  await expect(page.getByTestId('upload-result'))
    .toContainText('Upload successful', { timeout: 15000 });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('download-csv').click()
  ]);
  expect(download.suggestedFilename()).toMatch(/\\.csv$/);`,
    watch(pass) {
      onText('upload-result', (text) => {
        if (text.startsWith('Validation failed')) pass('rejected');
        if (text.startsWith('Upload successful! sample-upload.txt')) pass('uploaded');
      });
      onText('download-result', (text) => { if (text.includes('.csv file')) pass('csv'); });
    }
  },

  ecommerce: {
    id: 'TASK_SHOP_01',
    title: 'Buy two mice with a coupon',
    story: 'As a shopper, I want to buy 2 Wireless Mouse with my coupon, so that I pay the discounted price.',
    criteria: [
      { key: 'coupon', text: 'Coupon AUTOMATION10 is applied.' },
      { key: 'rejected', text: 'An incomplete checkout form is rejected.' },
      { key: 'ordered', text: 'An order is placed for 2 Wireless Mouse with the coupon.' },
      { text: 'Discount, 8% tax, shipping and total are calculated correctly.' }
    ],
    data: [['Product', 'Wireless Mouse (P001)'], ['Quantity', '2'], ['Coupon', 'AUTOMATION10']],
    hints: ['Submit the checkout form empty once, then use the fill button.'],
    solution: `  await page.getByTestId('product-card-P001').getByTestId('add-to-cart').click();
  await page.getByTestId('qty-inc-P001').click();
  await page.getByTestId('coupon-code').fill('AUTOMATION10');
  await page.getByTestId('apply-coupon').click();
  await page.getByTestId('proceed-to-checkout').click();
  await page.getByTestId('checkout-submit').click();
  await expect(page.getByTestId('checkout-result')).toContainText('Order rejected');
  await page.getByTestId('checkout-fill').click();
  await page.getByTestId('checkout-submit').click();
  await expect(page.getByTestId('order-id')).toHaveText(/ORD-\\d{6}/, { timeout: 15000 });`,
    watch(pass) {
      onText('coupon-success', (text) => { if (text.includes('AUTOMATION10')) pass('coupon'); });
      onText('checkout-result', (text) => {
        if (text.startsWith('Order rejected')) pass('rejected');
        if (!text.startsWith('Order placed')) return;
        const order = (AutoHub.Store.get(AutoHub.KEYS.orders, []))[0];
        if (order && order.coupon === 'AUTOMATION10'
            && order.lines.some((l) => l.id === 'P001' && l.qty === 2)) pass('ordered');
      });
    }
  },

  'shadow-dom': {
    id: 'TASK_SHADOW_01',
    title: 'Sign in through a Shadow DOM component',
    story: 'As a user, I want to sign in through an embedded web component, so that I can use the widget.',
    criteria: [
      { key: 'input', text: 'The text "Practice" is typed in the shadow input.' },
      { key: 'clicks', text: 'The shadow button is clicked 3 times.' },
      { key: 'login', text: 'The shadow login form signs in successfully.' }
    ],
    data: [['Username', 'shadowuser'], ['Password', 'Shadow@123'], ['Role', 'Any'], ['Terms', 'Accepted']],
    hints: ['XPath cannot cross a shadow boundary. Use CSS or test IDs.'],
    solution: `  await page.locator('#shadow-input-host input').fill('Practice');
  for (let i = 0; i < 3; i++) await page.getByTestId('shadow-inner-button').click();
  await page.getByTestId('shadow-username').fill('shadowuser');
  await page.getByTestId('shadow-password').fill('Shadow@123');
  await page.getByTestId('shadow-role').selectOption({ index: 1 });
  await page.getByTestId('shadow-terms').check();
  await page.getByTestId('shadow-submit').click();
  await expect(page.getByTestId('shadow-form-result')).toContainText('Shadow login successful');`,
    watch(pass) {
      onText('shadow-input-result', (text) => { if (text.endsWith('"Practice"')) pass('input'); });
      onText('shadow-button-result', (text) => { if (/count: ([3-9]|\d\d)/.test(text)) pass('clicks'); });
      onText('shadow-form-result', (text) => { if (text.startsWith('Shadow login successful')) pass('login'); });
    }
  },

  accessibility: {
    id: 'TASK_A11Y_01',
    title: 'Use the page without a mouse',
    story: 'As a keyboard user, I want every control to work from the keyboard, so that I can complete my work without a mouse.',
    criteria: [
      { key: 'role', text: 'The custom role="button" is activated with the Enter key.' },
      { key: 'dialog', text: 'Feedback is saved in the accessible dialog.' },
      { key: 'errors', text: 'Saving an empty profile shows errors.' },
      { key: 'saved', text: 'A complete profile is saved.' },
      { text: 'Focus moves to the first invalid field and returns after the dialog closes.' }
    ],
    data: [['Feedback', 'Keyboard works'], ['Name', 'Asha Kumar'], ['Email', 'asha@example.com'], ['Contact time', 'Morning']],
    hints: ['Focus an element, then press keys. Avoid click() for this task.', 'Wait until the dialog input has focus before you type.'],
    solution: `  await page.getByTestId('a11y-role-button').press('Enter');
  await page.getByTestId('open-a11y-modal').press('Enter');
  // the dialog moves focus to its input after a short delay, so wait for it
  await expect(page.getByTestId('a11y-modal-input')).toBeFocused();
  await page.getByTestId('a11y-modal-input').fill('Keyboard works');
  await page.getByTestId('a11y-modal-save').press('Enter');

  await page.getByTestId('a11y-submit').press('Enter');
  await expect(page.getByTestId('a11y-full-name')).toBeFocused();
  await page.getByTestId('a11y-full-name').fill('Asha Kumar');
  await page.getByTestId('a11y-form-email').fill('asha@example.com');
  await page.getByTestId('a11y-time-morning').press('Space');
  await page.getByTestId('a11y-submit').press('Enter');
  await expect(page.getByTestId('a11y-form-result')).toContainText('Profile saved');`,
    watch(pass) {
      onText('a11y-role-result', (text) => { if (text.includes('the Enter key')) pass('role'); });
      // The result line is overwritten when the dialog closes, so watch the button.
      const feedback = document.getElementById('a11y-modal-input');
      on('a11y-modal-save', 'click', () => { if (feedback.value.trim()) pass('dialog'); });
      onText('a11y-form-result', (text) => {
        if (text.startsWith('Validation failed')) pass('errors');
        if (text.startsWith('Profile saved')) pass('saved');
      });
    }
  }
};

/* Home page: overall count next to the learning progress. */
document.addEventListener('ath:ready', (e) => {
  const host = e.detail.page === 'home' && document.getElementById('app-task-summary');
  if (!host) return;
  host.textContent = `Real Tasks completed: ${completedTasks()} of ${Object.keys(TASKS).length}`;
});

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
    <ol>${list(deliverables(e.detail.page))}</ol>
    <p>Task status: <strong class="badge" data-testid="task-status"></strong>
       <span class="text-small text-muted" data-testid="task-progress"></span></p>
    <p class="text-small text-muted" data-testid="tasks-completed"></p>
    <details data-testid="task-hints"><summary>Show hints</summary><ul>${list(task.hints)}</ul></details>
    <details data-testid="task-solution"><summary>Show sample solution (Playwright)</summary>
      <pre style="overflow-x:auto"><code>${escapeHtml(fullSolution(e.detail.page, task))}</code></pre></details>`;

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
    host.querySelector('[data-testid="tasks-completed"]').textContent =
      `Real Tasks completed: ${completedTasks()} of ${Object.keys(TASKS).length}`;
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
