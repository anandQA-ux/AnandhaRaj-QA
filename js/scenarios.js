/* ==========================================================================
   scenarios.js — the documented test suite for test-scenarios.html
   73 manual / automation scenarios grouped into 13 modules. Every scenario
   carries: id, module, description, preconditions, steps, test data,
   expected result, priority, test type and automation suitability.
   ========================================================================== */
'use strict';

/** Compact factory so the data below stays readable. */
const S = (id, module, description, preconditions, steps, testData, expected, priority, type, automation) =>
  ({ id, module, description, preconditions, steps, testData, expected, priority, type, automation });

const SCENARIOS = [
  /* ------------------------------------------------ LOGIN (8) */
  S('TS_LOGIN_01', 'Login', 'Successful login with valid username, email and password',
    'login.html is open and the account is not locked',
    ['Enter "testuser" in the Username field', 'Enter "test@example.com" in the Email field',
      'Enter "Test@123" in the Password field', 'Click the Login button', 'Wait for the redirect'],
    'testuser / test@example.com / Test@123',
    'A success toast "Login successful! Redirecting to your dashboard…" appears, ath_session is written to sessionStorage and the browser lands on dashboard.html',
    'High', 'Functional / Positive', 'High — stable ids and a deterministic redirect'),

  S('TS_LOGIN_02', 'Login', 'Login fails with an incorrect username',
    'login.html is open, failed-attempt counter is 0',
    ['Enter "wronguser" as the username', 'Enter the valid email and password', 'Click Login'],
    'wronguser / test@example.com / Test@123',
    'Inline error "Invalid username — no practice account found with that username" plus a red toast; the attempt counter increases to 1',
    'High', 'Functional / Negative', 'High'),

  S('TS_LOGIN_03', 'Login', 'Login fails when the email does not match the username',
    'login.html is open',
    ['Enter the valid username', 'Enter "wrong@example.com"', 'Enter the valid password', 'Click Login'],
    'testuser / wrong@example.com / Test@123',
    'Inline error "Invalid email address for this username" on the email field and the attempt counter increases',
    'High', 'Functional / Negative', 'High'),

  S('TS_LOGIN_04', 'Login', 'Login fails with an incorrect password',
    'login.html is open',
    ['Enter the valid username and email', 'Enter "Wrong@123"', 'Click Login'],
    'testuser / test@example.com / Wrong@123',
    'Inline error "Incorrect password" is displayed and the remaining-attempt count is shown in the result box',
    'High', 'Functional / Negative', 'High'),

  S('TS_LOGIN_05', 'Login', 'Empty-field validation on the login form',
    'login.html is open with all fields empty',
    ['Leave username, email and password empty', 'Click Login', 'Observe the summary block and inline messages'],
    '(no data)',
    'A summary block "Login failed — please fix these fields (3)" lists three errors: Username is required, Email is required, Password is required',
    'High', 'Validation / Negative', 'High'),

  S('TS_LOGIN_06', 'Login', 'Invalid email-format validation',
    'login.html is open',
    ['Enter the valid username', 'Enter "test.example.com" (no @)', 'Enter the valid password', 'Click Login'],
    'testuser / test.example.com / Test@123',
    'Inline error "Enter a valid email address (example: test@example.com)" and the request is not processed',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_LOGIN_07', 'Login', 'Account is locked after three failed login attempts',
    'login.html is open and the counter is reset (press Unlock account first)',
    ['Submit wrong credentials three times', 'Observe the counter after each attempt', 'Observe the Login button state'],
    'testuser / test@example.com / Wrong@123 (×3)',
    'The red banner "Account locked" appears, the Login button becomes disabled and ath_login_attempts equals 3 in localStorage',
    'High', 'Security / Negative', 'High — deterministic counter in localStorage'),

  S('TS_LOGIN_08', 'Login', 'Logout clears the session and returns to the login page',
    'A user is logged in and the dashboard is open',
    ['Click the logout icon in the navbar', 'Confirm the dialog', 'Observe the redirect'],
    'Logged-in demo user',
    'ath_session is removed from sessionStorage, a success toast appears and login.html is loaded',
    'High', 'Functional / Positive', 'High'),

  /* ----------------------------------------- REGISTRATION (7) */
  S('TS_REG_01', 'Registration', 'Successful registration with all mandatory fields',
    'register.html is open',
    ['Press "Auto-fill valid data" or fill every mandatory field manually', 'Accept the Terms checkbox',
      'Click Submit registration', 'Wait for the success modal'],
    'Valid 18-field data set (see the Auto-fill button)',
    'A success modal shows the generated user ID (USRxxxx), the record is appended to ath_registered_users and the password is shown only as ********',
    'High', 'Functional / Positive', 'High'),

  S('TS_REG_02', 'Registration', 'All required-field validations fire on an empty submit',
    'register.html is open with an empty form',
    ['Click Submit registration without filling anything', 'Read the summary block at the top'],
    '(no data)',
    'The summary block lists at least 10 errors and every mandatory field shows its own inline message',
    'High', 'Validation / Negative', 'High'),

  S('TS_REG_03', 'Registration', 'Weak password is rejected',
    'register.html is open',
    ['Enter "12345" in the Password field', 'Move focus away from the field'],
    'Password: 12345',
    'Inline error "Password must be at least 8 characters" and the strength meter shows "Weak"',
    'High', 'Validation / Negative', 'High'),

  S('TS_REG_04', 'Registration', 'Password and confirm password mismatch is rejected',
    'register.html is open',
    ['Enter "Practice@2026" as password', 'Enter "Practice@2027" as confirm password', 'Submit the form'],
    'Practice@2026 / Practice@2027',
    'Inline error "Password and confirm password do not match" appears on the confirm field',
    'High', 'Validation / Negative', 'High'),

  S('TS_REG_05', 'Registration', 'Invalid phone number is rejected',
    'register.html is open',
    ['Enter "12345" in the phone field', 'Move focus away'],
    'Phone: 12345',
    'Inline error "Phone number must be exactly 10 digits" is displayed',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_REG_06', 'Registration', 'Invalid profile-picture type and oversized file are rejected',
    'register.html is open and a .txt file plus a >1 MB image are available',
    ['Upload a .txt file to the profile picture input', 'Observe the error', 'Upload an image larger than 1 MB'],
    'sample-upload.txt, any image > 1 MB',
    'First: "Invalid file type … only JPG, JPEG and PNG images are allowed". Second: "File is too large … Maximum allowed size is 1 MB". The input is cleared both times',
    'Medium', 'Validation / Negative', 'Medium — needs local fixture files'),

  S('TS_REG_07', 'Registration', 'Reset confirmation keeps the data when cancelled',
    'register.html has partially filled data',
    ['Fill a few fields', 'Click Reset', 'Press "No, keep my data" in the dialog'],
    'Any partial data',
    'The dialog closes, the field values are unchanged and the result box shows "Reset cancelled — your data is unchanged."',
    'Low', 'Usability / Positive', 'High'),

  /* ------------------------------------ FORM VALIDATION (6) */
  S('TS_FORM_01', 'Form validation', 'Contact form rejects a message shorter than 20 characters',
    'forms.html → Contact form tab is active',
    ['Fill name, email and subject', 'Enter a 5-character message', 'Click Send message'],
    'Message: "short"',
    'Inline error "Message must be at least 20 characters (currently 5)" and the form is not submitted',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_FORM_02', 'Form validation', 'Contact-form draft is restored from localStorage after a reload',
    'forms.html is open',
    ['Type into the contact name and message fields', 'Reload the page', 'Open the Contact form tab'],
    'Any text',
    'The previously typed values are restored and the result box states that a saved draft was restored',
    'Medium', 'Persistence / Positive', 'High'),

  S('TS_FORM_03', 'Form validation', 'Employee form shows a confirmation modal before saving',
    'forms.html → Employee form tab is active',
    ['Fill every mandatory field with valid data', 'Click Save employee', 'Read the confirmation table',
      'Click "Confirm & save"'],
    'EMP1001 / Priya Sharma / QA / salary 92000',
    'The modal lists all entered values; after confirming, a success message with the employee ID appears and the form resets',
    'High', 'Functional / Positive', 'High'),

  S('TS_FORM_04', 'Form validation', 'Employee ID format validation (EMP + 4 digits)',
    'forms.html → Employee form tab is active',
    ['Enter "12345" as the employee ID', 'Move focus away'],
    'Employee ID: 12345',
    'Inline error "Employee ID must match the format EMP1001"',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_FORM_05', 'Form validation', 'Feedback form shows a conditional field for low ratings',
    'forms.html → Feedback form tab is active',
    ['Select the 1-star rating', 'Observe the new field', 'Submit without filling it'],
    'Rating: 1',
    'The "What went wrong?" textarea appears and submitting shows "Please tell us what went wrong (required for ratings 1–2)"',
    'Medium', 'Functional / Negative', 'High'),

  S('TS_FORM_06', 'Form validation', 'Payment demo form only accepts the fictional test card',
    'forms.html → Payment demo tab is active',
    ['Select the Demo card method', 'Enter card number 5555 5555 5555 4444', 'Fill name, expiry and CVV',
      'Accept the simulation checkbox', 'Click Pay (simulated)'],
    'Card 5555555555554444, 12/29, CVV 123',
    'Error "Card declined — only the fictional test card 4111 1111 1111 1111 is accepted" and no receipt is generated',
    'Medium', 'Validation / Negative', 'High'),

  /* ---------------------------------------------- DROPDOWNS (5) */
  S('TS_DD_01', 'Dropdowns', 'Select an option from the native single select by visible text',
    'dropdowns.html is open',
    ['Locate #standard-select', 'Select the option "QA Engineer"', 'Read the result box'],
    'QA Engineer',
    'The result box shows: Selected role: "QA Engineer" (value="qa", index=1)',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_DD_02', 'Dropdowns', 'Cascading country → state → city populates correctly',
    'dropdowns.html is open',
    ['Select country "India"', 'Assert the state dropdown becomes enabled', 'Select state "Tamil Nadu"',
      'Assert the city list', 'Select "Chennai"', 'Click Confirm location'],
    'India → Tamil Nadu → Chennai',
    'State loads 4 states, the city dropdown loads exactly Chennai, Coimbatore, Madurai, Trichy, and the result box shows "Location confirmed: Chennai, Tamil Nadu, India"',
    'High', 'Functional / Positive', 'High'),

  S('TS_DD_03', 'Dropdowns', 'Custom searchable dropdown filters and selects an option',
    'dropdowns.html is open',
    ['Click the custom dropdown toggle', 'Type "mad" in the search box', 'Click the "Madurai" option'],
    'Search term: mad',
    'Only matching options remain, and after the click the toggle label reads "Madurai"',
    'High', 'Functional / Positive', 'Medium — needs waits for the panel'),

  S('TS_DD_04', 'Dropdowns', 'Dropdown with duplicate option text must be selected by value',
    'dropdowns.html is open',
    ['Locate #duplicate-select', 'Select by visible text "QA" and note the value', 'Select by value "qa-2"'],
    'Options qa-1 and qa-2 both display "QA"',
    'Selecting by text always hits the first "QA" (qa-1); selecting by value reliably hits qa-2',
    'Medium', 'Functional / Negative', 'High'),

  S('TS_DD_05', 'Dropdowns', 'Dropdown becomes enabled and populated only after a delay',
    'dropdowns.html is freshly loaded',
    ['Assert #delayed-select is disabled', 'Wait for it to be enabled (about 4 s)', 'Assert it has 5 options'],
    '(none)',
    'The select is disabled initially and, after roughly 4 seconds, is enabled with 4 browser options plus a placeholder',
    'High', 'Synchronisation / Positive', 'High — ideal explicit-wait exercise'),

  /* -------------------------------------------- DATE PICKER (5) */
  S('TS_DATE_01', 'Date picker', 'Set a value in the native date input',
    'date-time.html is open',
    ['Locate #native-date', 'Send the value 2026-03-15', 'Press "Read all values"'],
    '2026-03-15',
    'The read-out shows native-date="2026-03-15"',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_DATE_02', 'Date picker', 'Pick a date in the custom calendar using month navigation',
    'date-time.html is open',
    ['Click the appointment date field to open the calendar', 'Click the next-month arrow twice',
      'Click day 18', 'Read the result box'],
    'Two months ahead, day 18',
    'The input shows the formatted date and the result box lists the ISO value, display value and weekday',
    'High', 'Functional / Positive', 'Medium — click-by-click calendar'),

  S('TS_DATE_03', 'Date picker', 'Disabled dates cannot be selected in the custom calendar',
    'date-time.html is open with the calendar visible',
    ['Locate the day cell for the 10th', 'Assert it is disabled', 'Attempt to click it'],
    'Day 10 of any month',
    'The 10th and 20th are rendered with the disabled attribute and strike-through styling; clicking changes nothing',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_DATE_04', 'Date picker', 'Date-range selection highlights the days in between',
    'date-time.html is open',
    ['Click a start day in the range calendar', 'Click a day five days later', 'Read the result box'],
    'Any start date + 5 days',
    'Both inputs are filled and the result box reports the range with an inclusive day count of 6',
    'Medium', 'Functional / Positive', 'Medium'),

  S('TS_DATE_05', 'Date picker', 'Appointment booking rejects weekends and unavailable slots',
    'date-time.html is open',
    ['Select a Saturday in the appointment date field', 'Choose a slot', 'Fill name and email',
      'Click Book appointment', 'Assert the lunch slots 13:00 and 13:30 are disabled'],
    'A Saturday date',
    'Error "Weekend appointments are not available — choose Monday to Friday"; the lunch-break slots remain disabled',
    'High', 'Validation / Negative', 'High'),

  /* ------------------------------------------------- TABLES (7) */
  S('TS_TBL_01', 'Tables', 'Search the employee table by name',
    'tables.html is open with the original 32 records',
    ['Type "priya" into the employee search field', 'Read the row counter'],
    'Search: priya',
    'Only the Priya Sharma row remains and the counter reads "Showing 1–1 of 1 employees (32 total records)"',
    'High', 'Functional / Positive', 'High'),

  S('TS_TBL_02', 'Tables', 'Sort the table ascending and descending by salary',
    'tables.html is open',
    ['Click the Salary header once', 'Capture the first row value', 'Click it again', 'Capture the first row value'],
    '(none)',
    'First click sorts ascending (lowest salary first), the second click sorts descending; aria-sort switches between ascending and descending',
    'High', 'Functional / Positive', 'High'),

  S('TS_TBL_03', 'Tables', 'Filter by department and location together',
    'tables.html is open',
    ['Select department "QA"', 'Select location "Chennai"', 'Read the row counter'],
    'QA + Chennai',
    'Only QA employees located in Chennai are listed and the counter reflects the filtered total',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_TBL_04', 'Tables', 'Change the page size and navigate the pagination',
    'tables.html is open',
    ['Set rows per page to 5', 'Click page 3', 'Click the last-page button'],
    'Page size 5',
    'Each page shows at most 5 rows, the active page button is highlighted and the last page shows the remaining rows',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_TBL_05', 'Tables', 'Read a specific cell for a named employee',
    'tables.html is open',
    ['Locate the row containing "Priya Sharma"', 'Read the Salary cell in that row'],
    'Employee: Priya Sharma',
    'The salary cell reads $92,000.00 formatted as currency (use following-sibling or a scoped CSS chain)',
    'High', 'Functional / Positive', 'High — classic XPath exercise'),

  S('TS_TBL_06', 'Tables', 'Delete a row, confirm and then undo the delete',
    'tables.html is open',
    ['Click the delete icon of EMP1003', 'Confirm in the dialog', 'Assert the row disappeared and a toast appeared',
      'Click Undo in the snackbar'],
    'Employee: EMP1003',
    'The row is removed, a success toast appears, and Undo restores the row at its original position within 6 seconds',
    'High', 'Functional / Positive', 'Medium — the Undo window is time-boxed'),

  S('TS_TBL_07', 'Tables', 'Select multiple rows and export them as CSV',
    'tables.html is open and the browser download directory is configured',
    ['Tick the checkboxes of three rows', 'Assert the selected counter', 'Click "Export selected as CSV"',
      'Verify the downloaded file'],
    'Any three rows',
    'The counter reads "3 rows selected" and a CSV file named selected-employees-<timestamp>.csv is downloaded with 3 data rows plus a header',
    'Medium', 'Functional / Positive', 'Medium — needs download verification'),

  /* ------------------------------------------------- ALERTS (4) */
  S('TS_ALERT_01', 'Alerts', 'Accept a native JavaScript alert',
    'alerts.html is open',
    ['Click "Show alert()"', 'Switch to the alert', 'Read its text', 'Accept it'],
    '(none)',
    'The alert text is "This is a simple JavaScript alert from the Automation Testing Practice Hub." and after accepting, the result box confirms it',
    'High', 'Functional / Positive', 'High'),

  S('TS_ALERT_02', 'Alerts', 'Accept and dismiss a confirm dialog',
    'alerts.html is open',
    ['Click "Show confirm()" and accept', 'Read the result box', 'Repeat and dismiss', 'Read the result box again'],
    '(none)',
    'Accepting shows "user pressed OK (true)" and dismissing shows "user pressed Cancel (false)"',
    'High', 'Functional / Positive', 'High'),

  S('TS_ALERT_03', 'Alerts', 'Send text to a prompt dialog',
    'alerts.html is open',
    ['Click "Show prompt()"', 'Send the text "Playwright"', 'Accept the dialog'],
    'Playwright',
    'The result box shows: Prompt alert: the user entered "Playwright".',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_ALERT_04', 'Alerts', 'Delete-confirmation modal only enables the action after typing DELETE',
    'alerts.html is open',
    ['Open the delete confirmation modal', 'Assert the Delete button is disabled', 'Type "delete" (lower case)',
      'Assert the button is still disabled', 'Type "DELETE"', 'Click the Delete button'],
    'DELETE',
    'The button is enabled only for the exact upper-case text; after the click a success toast plus an Undo snackbar appear',
    'Medium', 'Validation / Negative', 'High'),

  /* --------------------------------------- WINDOWS & FRAMES (5) */
  S('TS_WIN_01', 'Windows and frames', 'Switch to a new tab, assert its title and return',
    'windows.html is open',
    ['Store the parent window handle', 'Click "Open a new tab"', 'Switch to the new handle',
      'Assert the title contains "Child Window One"', 'Close the child', 'Switch back to the parent'],
    '(none)',
    'Two window handles exist, the child title is "Child Window One | Practice Hub" and after closing, the parent is active again',
    'High', 'Functional / Positive', 'High'),

  S('TS_WIN_02', 'Windows and frames', 'Return data from a child window to the parent page',
    'windows.html is open',
    ['Click "Open child page (data exchange)"', 'Switch to the child window',
      'Type "Order ORD-7781 created" in the message field', 'Click "Send to parent"',
      'Switch back and read the child-message box'],
    'Order ORD-7781 created',
    'The parent page shows "Received from child-window-1 … Order ORD-7781 created"',
    'Medium', 'Integration / Positive', 'Medium'),

  S('TS_WIN_03', 'Windows and frames', 'Enter text inside an iFrame and switch back',
    'frames.html is open',
    ['Switch to the frame with id "form-frame"', 'Fill username and password', 'Click "Submit inside frame"',
      'Switch back to the default content', 'Type into the main-page input'],
    'testuser / Test@123',
    'The in-frame result shows the submitted username, and the main-page input only accepts text after switching back to the default content',
    'High', 'Functional / Positive', 'High'),

  S('TS_WIN_04', 'Windows and frames', 'Interact with an element inside a nested iFrame',
    'frames.html is open',
    ['Switch to #nested-outer-frame', 'Switch to #inner-frame', 'Click the inner frame button',
      'Assert the inner result text', 'Switch back to the default content'],
    '(none)',
    'The inner frame result reads "Inner frame button clicked — you are two frame levels deep."',
    'High', 'Functional / Positive', 'Medium'),

  S('TS_WIN_05', 'Windows and frames', 'Element inside a frame is not found from the main document',
    'frames.html is open, no frame switch performed',
    ['Without switching, try to locate #frame-username', 'Observe the failure', 'Switch to the frame and retry'],
    '(none)',
    'The first lookup fails with NoSuchElementException (or a Playwright timeout); after switching, the element is found',
    'Medium', 'Negative / Learning', 'High'),

  /* -------------------------------------------- MOUSE ACTIONS (4) */
  S('TS_MOUSE_01', 'Mouse actions', 'Double click is handled separately from a single click',
    'mouse-actions.html is open',
    ['Single click #double-click-box and read the result', 'Double click it and read the result'],
    '(none)',
    'A single click reports "Single click detected — this button only responds to a DOUBLE click"; the double click reports success',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_MOUSE_02', 'Mouse actions', 'Right click opens the custom context menu and an item can be clicked',
    'mouse-actions.html is open',
    ['Context-click the right-click box', 'Assert the custom menu is visible',
      'Click "Copy element text"'],
    '(none)',
    'The menu (#context-menu) becomes visible with 4 items and the result box reports the clicked action',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_MOUSE_03', 'Mouse actions', 'Drag and drop moves an item between zones',
    'mouse-actions.html is open',
    ['Drag "Regression suite" from the source zone to the execution-plan zone',
      'Read the counters in the result box'],
    'Item: Regression suite',
    'The item is now a child of #drop-target and the counters show source 3 · plan 1 · archive 0',
    'High', 'Functional / Positive', 'Medium — HTML5 drag needs special handling in Selenium'),

  S('TS_MOUSE_04', 'Mouse actions', 'Hover reveals a menu and its item can be clicked',
    'mouse-actions.html is open',
    ['Move the mouse over the hover trigger', 'Wait for the menu', 'Click the "Settings" item'],
    '(none)',
    'The hover menu becomes visible and the result box shows the clicked item text and href',
    'Medium', 'Functional / Positive', 'High'),

  /* --------------------------------------------------- FILES (5) */
  S('TS_FILE_01', 'File upload and download', 'Upload a valid text file',
    'upload-download.html is open and sample-upload.txt exists locally',
    ['Send the absolute path of sample-upload.txt to #upload-input', 'Assert the file row appears',
      'Click "Upload file"', 'Wait for the progress bar to reach 100%'],
    'assets/files/sample-upload.txt',
    'The file row shows name, size and type with a green "Ready" badge, and after upload the result box shows "Upload successful!" with a UPL- reference',
    'High', 'Functional / Positive', 'High'),

  S('TS_FILE_02', 'File upload and download', 'Invalid file type is rejected on upload',
    'upload-download.html is open',
    ['Send an .svg file path to #upload-input', 'Read the inline error'],
    'assets/images/product-1.svg',
    'Inline error "Invalid file type \'.svg\' — allowed types are .txt, .csv, .json, .pdf, .png, .jpg, .jpeg" and the Upload button stays disabled',
    'High', 'Validation / Negative', 'High'),

  S('TS_FILE_03', 'File upload and download', 'Multiple files upload with a per-file result',
    'upload-download.html is open',
    ['Send three file paths to #multi-upload-input', 'Assert the file count and total size',
      'Click "Upload all files"'],
    'sample-upload.txt, sample-data.csv, sample-data.json',
    'The counter reads 3, each row shows a Ready badge, and the result box confirms all three were uploaded',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_FILE_04', 'File upload and download', 'Remove a selected file before uploading',
    'A file is already selected in section 1',
    ['Click the Remove button on the file row', 'Assert the list is empty'],
    '(any valid file)',
    'The row disappears, the Upload button becomes disabled and the result box reads "File removed from the selection."',
    'Low', 'Functional / Positive', 'High'),

  S('TS_FILE_05', 'File upload and download', 'Generated CSV download produces a real file',
    'upload-download.html is open with a configured download directory',
    ['Click "Generate & download .csv"', 'Wait for the file to appear on disk', 'Open it and count the rows'],
    '(none)',
    'A file named practice-employees-<timestamp>.csv is downloaded containing a header row plus 4 data rows',
    'Medium', 'Functional / Positive', 'Medium — file-system verification required'),

  /* --------------------------------------- DYNAMIC ELEMENTS (5) */
  S('TS_DYN_01', 'Dynamic elements', 'Wait for an element that appears after three seconds',
    'dynamic-elements.html is open',
    ['Click "Restart test" in section 1', 'Wait for the visibility of #delayed-element',
      'Assert its text'],
    '(none)',
    'After about 3 seconds the green alert "I appeared after 3 seconds!" is visible; no fixed sleep is required',
    'High', 'Synchronisation / Positive', 'High'),

  S('TS_DYN_02', 'Dynamic elements', 'Wait for an element to disappear',
    'dynamic-elements.html is open',
    ['Restart the disappear test', 'Wait for the invisibility of #disappearing-element'],
    '(none)',
    'The element is removed from the DOM after 5 seconds and the note "The element is gone — assert invisibility" is displayed',
    'High', 'Synchronisation / Positive', 'High'),

  S('TS_DYN_03', 'Dynamic elements', 'Handle a button whose id changes on every load',
    'dynamic-elements.html is open',
    ['Locate the button with a starts-with id locator', 'Click Regenerate ID', 'Click the button again with the same locator'],
    'id prefix "dyn-"',
    'Both clicks succeed because the locator uses starts-with(@id,"dyn-") instead of the full id',
    'High', 'Locator strategy / Positive', 'High'),

  S('TS_DYN_04', 'Dynamic elements', 'Blocking overlay must disappear before a click succeeds',
    'dynamic-elements.html is open',
    ['Restart the overlay test', 'Immediately try to click #blocked-button', 'Then wait for the overlay to vanish and click again'],
    '(none)',
    'The early click fails with ElementClickInterceptedException; after the overlay is gone (about 4 s) the click succeeds',
    'High', 'Synchronisation / Negative', 'High'),

  S('TS_DYN_05', 'Dynamic elements', 'Stale element reference after the DOM is rebuilt',
    'dynamic-elements.html is open',
    ['Locate and store #stale-button', 'Click "Rebuild DOM"', 'Click the stored reference',
      'Re-locate the element and click again'],
    '(none)',
    'The stored reference throws StaleElementReferenceException; re-locating the element makes the click work and the label shows a new generation number',
    'High', 'Synchronisation / Negative', 'High'),

  /* ---------------------------------------------- E-COMMERCE (8) */
  S('TS_ECOM_01', 'E-commerce', 'Search and filter the product catalogue',
    'ecommerce.html is open',
    ['Type "mouse" in the product search', 'Select category "Electronics"', 'Read the product counter'],
    'Search: mouse',
    'Only the Wireless Mouse card remains and the counter reads "Showing 1 of 1 matching products (12 in the catalogue)"',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_ECOM_02', 'E-commerce', 'Sort products by price, low to high',
    'ecommerce.html is open with no filters',
    ['Select "Price: low to high"', 'Read the first and last visible prices'],
    '(none)',
    'The first card is the cheapest item ($12.99 cable organiser set) and prices increase across the page',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_ECOM_03', 'E-commerce', 'Out-of-stock product cannot be added to the cart',
    'ecommerce.html is open',
    ['Filter availability to "Out of Stock"', 'Assert the Add to Cart button is disabled on that card'],
    'USB-C Docking Station',
    'The Add to Cart button carries the disabled attribute and the stock badge reads "Out of Stock"',
    'High', 'Validation / Negative', 'High'),

  S('TS_ECOM_04', 'E-commerce', 'Add products to the cart and update quantities',
    'ecommerce.html is open with an empty cart',
    ['Add "Wireless Mouse" to the cart', 'Add "Laptop Stand"', 'Set the mouse quantity to 3',
      'Read the subtotal'],
    'Mouse ×3 ($24.99), Laptop Stand ×1 ($39.00)',
    'Cart shows 4 items and the subtotal is $113.97 (3 × 24.99 + 39.00)',
    'High', 'Functional / Positive', 'High'),

  S('TS_ECOM_05', 'E-commerce', 'Apply the demo coupon and verify the 10% discount',
    'The cart contains at least one product',
    ['Enter AUTOMATION10 in the coupon field', 'Click Apply', 'Read the discount and total lines'],
    'Coupon: AUTOMATION10',
    'A discount line appears showing 10% of the subtotal, and the total equals (subtotal − discount) + 8% tax + shipping',
    'High', 'Functional / Positive', 'High'),

  S('TS_ECOM_06', 'E-commerce', 'Invalid coupon code is rejected',
    'The cart contains at least one product',
    ['Enter "FAKE50" in the coupon field', 'Click Apply'],
    'Coupon: FAKE50',
    'Inline error "Invalid coupon code \'FAKE50\'. Try AUTOMATION10." and no discount line is displayed',
    'Medium', 'Validation / Negative', 'High'),

  S('TS_ECOM_07', 'E-commerce', 'Cart contents survive a page reload',
    'The cart contains two products',
    ['Note the item count', 'Reload the page', 'Re-read the cart panel'],
    '(none)',
    'The same items and quantities are restored from localStorage key ath_cart',
    'Medium', 'Persistence / Positive', 'High'),

  S('TS_ECOM_08', 'E-commerce', 'Place an order and verify the confirmation',
    'The cart contains at least one product',
    ['Click Proceed to checkout', 'Press "Auto-fill valid data" or fill all fields manually',
      'Select a payment method and accept the terms', 'Click Place order', 'Wait for the confirmation block'],
    'Valid checkout data set',
    'A spinner runs for about 2 seconds, then the order-success block shows an ID matching ORD-\\d{6}, the full order summary and Print / Continue shopping buttons; the cart is emptied',
    'High', 'End to end / Positive', 'High'),

  /* ------------------------------------------- ACCESSIBILITY (4) */
  S('TS_A11Y_01', 'Accessibility', 'Every interactive control is reachable with the keyboard',
    'accessibility.html is open',
    ['Focus the first control', 'Press Tab repeatedly through section 5', 'Watch the focus ring and the tab-order log'],
    '(none)',
    'All five controls receive focus in order, each shows a visible focus ring and the log lists focus-1 → focus-5',
    'High', 'Accessibility / Positive', 'Medium — visual focus needs care in automation'),

  S('TS_A11Y_02', 'Accessibility', 'Accessible form validation exposes aria-invalid and role=alert',
    'accessibility.html is open',
    ['Submit the accessible form empty', 'Inspect the invalid fields', 'Check where focus landed'],
    '(no data)',
    'Each invalid field has aria-invalid="true", the error text has role="alert" and focus moves to the first invalid field',
    'High', 'Accessibility / Negative', 'High'),

  S('TS_A11Y_03', 'Accessibility', 'Accessible dropdown supports full keyboard operation',
    'accessibility.html is open',
    ['Focus the dropdown toggle', 'Press Enter to open', 'Use the arrow keys', 'Press Enter to select',
      'Re-open and press Escape'],
    'Tool: Playwright',
    'aria-expanded toggles correctly, aria-activedescendant follows the highlighted option, the selection is applied and Escape closes the listbox',
    'High', 'Accessibility / Positive', 'High'),

  S('TS_A11Y_04', 'Accessibility', 'Broken zone reports the expected accessibility violations',
    'accessibility.html is open with an accessibility scanner available',
    ['Run axe / Lighthouse scoped to the bad zone', 'Compare the findings with the checklist',
      'Press "Run a basic built-in audit"'],
    '(none)',
    'At least six violations are reported: missing alt text, unlabelled input, low contrast, wrong heading order, empty button and a non-keyboard-accessible click handler',
    'Medium', 'Accessibility / Negative', 'High'),

  /* ----------------------------- SHADOW DOM & CHALLENGES (5) */
  S('TS_SHADOW_01', 'Shadow DOM', 'Enter text into an input inside an open shadow root',
    'shadow-dom.html is open',
    ['Locate the host shadow-input-field', 'Access its shadowRoot', 'Fill the inner input with "Playwright"',
      'Press "Read the shadow value from the main page"'],
    'Playwright',
    'The echo inside the component and the light-DOM result box both show the typed value',
    'High', 'Functional / Positive', 'Medium — requires shadow piercing'),

  S('TS_SHADOW_02', 'Shadow DOM', 'Submit the form inside the shadow root with valid credentials',
    'shadow-dom.html is open',
    ['Pierce the shadow root of shadow-login-form', 'Fill shadowuser / Shadow@123', 'Tick the terms checkbox',
      'Click the shadow submit button'],
    'shadowuser / Shadow@123',
    'The component shows "Shadow login successful …" and the page result box mirrors the same message',
    'High', 'Functional / Positive', 'Medium'),

  S('TS_SHADOW_03', 'Shadow DOM', 'Read a value two shadow levels deep',
    'shadow-dom.html is open',
    ['Access shadow-outer-card.shadowRoot', 'Find shadow-inner-badge inside it',
      'Access its shadowRoot and read the span text'],
    '(none)',
    'The nested text "Nested shadow badge · level 2" is returned; an XPath attempt fails at the boundary',
    'Medium', 'Functional / Positive', 'Medium'),

  S('TS_CHAL_01', 'Automation challenges', 'Solve the “third button in a group” challenge',
    'challenges.html is open',
    ['Locate the third button inside #challenge-3', 'Click it', 'Read the challenge result line'],
    '(none)',
    'The result line reads "Correct — third button clicked."; clicking any other button reports the wrong index',
    'Medium', 'Locator strategy / Positive', 'High'),

  S('TS_CHAL_02', 'Automation challenges', 'Solve the “select row by employee name” challenge',
    'challenges.html is open',
    ['Locate the row containing "Sara Ali" in challenge 5', 'Tick its checkbox without using a row index'],
    'Employee: Sara Ali',
    'The result line reads "Correct — the row for Sara Ali is selected."',
    'High', 'Locator strategy / Positive', 'High'),

  /* ------------------------------------ CROSS-CUTTING (4) */
  S('TS_GEN_01', 'General', 'Dark mode toggle persists across pages',
    'Any page is open in light mode',
    ['Click the theme toggle in the navbar', 'Assert data-theme="dark" on the html element',
      'Navigate to another module', 'Assert the theme is still dark'],
    '(none)',
    'The theme switches immediately, ath_theme is stored in localStorage and the dark theme survives navigation and reloads',
    'Medium', 'Functional / Positive', 'High'),

  S('TS_GEN_02', 'General', 'Responsive layout on a mobile viewport',
    'Any page is open',
    ['Resize the viewport to 375 × 812', 'Open the hamburger menu', 'Navigate to a module',
      'Check that no horizontal scrollbar appears'],
    'Viewport 375 × 812',
    'The desktop nav is replaced by the hamburger drawer, the sidebar collapses behind "Show module list" and content reflows to a single column',
    'Medium', 'Responsive / Positive', 'High'),

  S('TS_GEN_03', 'General', 'Event log never records password values',
    'login.html is open',
    ['Type a password into the password field', 'Blur the field', 'Inspect the automation event log'],
    'Password: Test@123',
    'The log row for the password field shows ******** instead of the typed value',
    'High', 'Security / Positive', 'High'),

  S('TS_GEN_04', 'General', 'Developer panel reports live page information',
    'Any practice page is open',
    ['Scroll to the developer panel', 'Note the viewport width', 'Resize the window',
      'Confirm the values update', 'Press "Clear Storage" and confirm'],
    '(none)',
    'Viewport, URL, theme and storage values refresh automatically; clearing storage empties both storage dumps and shows a success toast',
    'Low', 'Functional / Positive', 'High')
];

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'test-scenarios') return;
  const { Store, KEYS, showResult, toast, confirmDialog, log, escapeHtml, downloadFile, toCSV, stamp } = AutoHub;
  const g = (id) => document.getElementById(id);

  let selected = new Set();

  const modules = [...new Set(SCENARIOS.map((s) => s.module))];
  const types = [...new Set(SCENARIOS.map((s) => s.type))].sort();
  g('scenario-module-filter').innerHTML = '<option value="">All modules</option>'
    + modules.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
  g('scenario-type-filter').innerHTML = '<option value="">All types</option>'
    + types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

  const progress = () => Store.get(KEYS.scenarios, {});
  const isDone = (id) => !!progress()[id];

  function filtered() {
    const term = g('scenario-search').value.trim().toLowerCase();
    const mod = g('scenario-module-filter').value;
    const priority = g('scenario-priority-filter').value;
    const type = g('scenario-type-filter').value;
    const status = g('scenario-status-filter').value;
    const done = progress();

    return SCENARIOS.filter((s) => {
      if (term && !`${s.id} ${s.module} ${s.description} ${s.expected} ${s.testData}`.toLowerCase().includes(term)) return false;
      if (mod && s.module !== mod) return false;
      if (priority && s.priority !== priority) return false;
      if (type && s.type !== type) return false;
      if (status === 'completed' && !done[s.id]) return false;
      if (status === 'pending' && done[s.id]) return false;
      return true;
    });
  }

  const priorityBadge = (p) => `badge-${p === 'High' ? 'danger' : p === 'Medium' ? 'warning' : 'info'}`;

  function render() {
    const rows = filtered();
    const done = progress();

    g('scenario-body').innerHTML = rows.length ? rows.map((s) => `
      <tr data-scenario-id="${s.id}" data-priority="${s.priority}" data-module="${escapeHtml(s.module)}"
          data-testid="scenario-row-${s.id}" class="${done[s.id] ? 'selected' : ''}">
        <td><input type="checkbox" class="scenario-check" value="${s.id}"
                   data-testid="scenario-check-${s.id}" aria-label="Select ${s.id}"
                   ${selected.has(s.id) ? 'checked' : ''}></td>
        <td><input type="checkbox" class="scenario-done" value="${s.id}"
                   data-testid="scenario-done-${s.id}" aria-label="Mark ${s.id} as completed"
                   ${done[s.id] ? 'checked' : ''}></td>
        <td><strong>${s.id}</strong></td>
        <td>${escapeHtml(s.module)}</td>
        <td style="min-width:320px">
          <button class="btn-link" type="button" data-expand="${s.id}" data-testid="scenario-expand-${s.id}"
                  aria-expanded="false" style="text-align:left">${escapeHtml(s.description)}</button>
        </td>
        <td><span class="badge ${priorityBadge(s.priority)}">${s.priority}</span></td>
        <td class="text-small">${escapeHtml(s.type)}</td>
        <td class="text-small">${escapeHtml(s.automation)}</td>
      </tr>
      <tr class="scenario-detail hidden" data-detail="${s.id}" data-testid="scenario-detail-${s.id}">
        <td colspan="8">
          <div class="subsection" style="margin:0">
            <div class="grid grid-2">
              <div>
                <h5>Preconditions</h5>
                <p class="text-small">${escapeHtml(s.preconditions)}</p>
                <h5>Test steps</h5>
                <ol class="text-small" style="padding-left:1.2rem">
                  ${s.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
                </ol>
              </div>
              <div>
                <h5>Test data</h5>
                <p class="text-small text-mono">${escapeHtml(s.testData)}</p>
                <h5>Expected result</h5>
                <p class="text-small">${escapeHtml(s.expected)}</p>
                <h5>Classification</h5>
                <p class="text-small mb-0">
                  Priority: <strong>${s.priority}</strong> ·
                  Type: <strong>${escapeHtml(s.type)}</strong> ·
                  Automation suitability: <strong>${escapeHtml(s.automation)}</strong>
                </p>
              </div>
            </div>
          </div>
        </td>
      </tr>`).join('')
      : `<tr><td colspan="8" class="text-center text-muted" style="padding:1.6rem"
             data-testid="scenario-empty">No scenario matches the current filters.</td></tr>`;

    const doneCount = SCENARIOS.filter((s) => done[s.id]).length;
    const percent = Math.round((doneCount / SCENARIOS.length) * 100);
    g('scenario-count').textContent =
      `Showing ${rows.length} of ${SCENARIOS.length} scenarios · ${doneCount} completed · ${SCENARIOS.length - doneCount} pending`;
    g('scenario-progress-bar').style.width = `${percent}%`;
    g('scenario-progress-label').textContent = `${doneCount} of ${SCENARIOS.length} (${percent}%)`;
    g('scenario-progress-meter').setAttribute('aria-valuenow', String(percent));
    g('scenario-selected-count').textContent = `${selected.size} selected`;

    const byPriority = (p) => SCENARIOS.filter((s) => s.priority === p).length;
    g('scenario-stats').innerHTML = [
      { label: 'Total scenarios', value: String(SCENARIOS.length), testid: 'stat-total' },
      { label: 'Modules covered', value: String(modules.length), testid: 'stat-modules' },
      { label: 'High priority', value: String(byPriority('High')), testid: 'stat-high' },
      { label: 'Completed', value: `${doneCount} (${percent}%)`, testid: 'stat-done' }
    ].map((t) => `<div class="stat-tile" data-testid="${t.testid}">
        <div class="value">${escapeHtml(t.value)}</div>
        <div class="label">${escapeHtml(t.label)}</div></div>`).join('');
  }

  ['scenario-search', 'scenario-module-filter', 'scenario-priority-filter', 'scenario-type-filter', 'scenario-status-filter']
    .forEach((id) => {
      g(id).addEventListener('input', render);
      g(id).addEventListener('change', render);
    });

  g('clear-scenario-filters').addEventListener('click', () => {
    ['scenario-search', 'scenario-module-filter', 'scenario-priority-filter', 'scenario-type-filter', 'scenario-status-filter']
      .forEach((id) => { g(id).value = ''; });
    render();
    toast('Scenario filters cleared.', 'info');
  });

  g('scenario-body').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-expand]');
    if (!btn) return;
    const id = btn.getAttribute('data-expand');
    const detail = g('scenario-body').querySelector(`[data-detail="${id}"]`);
    const open = detail.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', String(open));
    if (open) showResult('scenario-result', `Expanded ${id}: ${btn.textContent.trim()}`, 'info');
  });

  g('scenario-body').addEventListener('change', (ev) => {
    const check = ev.target.closest('.scenario-check');
    if (check) {
      if (check.checked) selected.add(check.value); else selected.delete(check.value);
      g('scenario-selected-count').textContent = `${selected.size} selected`;
      showResult('scenario-result', `${selected.size} scenario(s) selected for export.`, 'info');
      return;
    }
    const doneBox = ev.target.closest('.scenario-done');
    if (doneBox) {
      const data = progress();
      if (doneBox.checked) data[doneBox.value] = new Date().toISOString();
      else delete data[doneBox.value];
      Store.set(KEYS.scenarios, data);
      render();
      showResult('scenario-result',
        `${doneBox.value} marked as ${doneBox.checked ? 'completed' : 'pending'}.`, doneBox.checked ? 'success' : 'info');
      log({ type: 'scenario-progress', id: doneBox.value, text: 'Scenario completion', value: doneBox.checked ? 'completed' : 'pending', result: 'PASS' });
    }
  });

  g('select-all-scenarios').addEventListener('change', (ev) => {
    const rows = filtered();
    rows.forEach((s) => { if (ev.target.checked) selected.add(s.id); else selected.delete(s.id); });
    render();
    showResult('scenario-result',
      `${ev.target.checked ? 'Selected' : 'Cleared'} ${rows.length} visible scenario(s). Total selected: ${selected.size}.`, 'info');
  });

  g('mark-all-visible').addEventListener('click', () => {
    const rows = filtered();
    const data = progress();
    rows.forEach((s) => { data[s.id] = new Date().toISOString(); });
    Store.set(KEYS.scenarios, data);
    render();
    toast(`${rows.length} visible scenario(s) marked as completed.`, 'success', 'Progress updated');
  });

  g('reset-scenario-progress').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset scenario progress?',
      message: 'Every scenario will be marked as pending. The scenario list itself is not affected.',
      confirmText: 'Reset progress',
      type: 'danger'
    });
    if (!ok) { toast('Reset cancelled.', 'info'); return; }
    Store.remove(KEYS.scenarios);
    render();
    toast('Scenario progress reset.', 'success', 'Progress reset');
  });

  g('expand-all-scenarios').addEventListener('click', () => {
    g('scenario-body').querySelectorAll('.scenario-detail').forEach((d) => d.classList.remove('hidden'));
    g('scenario-body').querySelectorAll('[data-expand]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  });
  g('collapse-all-scenarios').addEventListener('click', () => {
    g('scenario-body').querySelectorAll('.scenario-detail').forEach((d) => d.classList.add('hidden'));
    g('scenario-body').querySelectorAll('[data-expand]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });

  function exportScenarios(list, filename) {
    if (!list.length) {
      toast('No scenarios to export.', 'warning', 'Nothing selected');
      return;
    }
    const done = progress();
    const rows = list.map((s) => ({
      'Test Scenario ID': s.id,
      Module: s.module,
      'Scenario Description': s.description,
      Preconditions: s.preconditions,
      'Test Steps': s.steps.map((st, i) => `${i + 1}. ${st}`).join(' | '),
      'Test Data': s.testData,
      'Expected Result': s.expected,
      Priority: s.priority,
      'Test Type': s.type,
      'Automation Suitability': s.automation,
      Status: done[s.id] ? 'Completed' : 'Pending'
    }));
    downloadFile(filename, toCSV(rows), 'text/csv');
    showResult('scenario-result', `Exported ${rows.length} scenario(s) to ${filename}.`, 'success');
    toast(`${rows.length} scenario(s) exported as CSV.`, 'success', 'Export complete');
  }

  g('export-selected-scenarios').addEventListener('click', () => {
    exportScenarios(SCENARIOS.filter((s) => selected.has(s.id)), `selected-test-scenarios-${stamp()}.csv`);
  });
  g('export-all-scenarios').addEventListener('click', () => {
    exportScenarios(SCENARIOS, `all-test-scenarios-${stamp()}.csv`);
  });

  render();
});
