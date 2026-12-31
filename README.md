# Automation Testing Practice Hub

A completely **static, offline-friendly practice website** for learning and teaching web UI automation
testing. Every control really works: forms validate, tables sort and paginate, alerts pop, frames load,
files upload and download, the cart calculates totals and the Shadow DOM components need real piercing
selectors.

Built with **HTML5 + CSS3 + vanilla JavaScript** only. No backend, no database, no API calls, no CDN,
no CAPTCHA, no tracking, no external redirects — once you have the folder, it works forever without
an internet connection.

---

## 1. Project purpose

| Goal | How this project does it |
| --- | --- |
| Practise locators safely | Clean `id` / `name` / `data-testid` elements **and** a deliberate "hard mode" area with dynamic IDs, duplicate text and no-ID elements |
| Practise synchronisation | 19 delayed / appearing / disappearing / stale / overlay scenarios, each with a **Restart** button |
| Practise real flows | Login → dashboard, registration, employee table CRUD, end-to-end checkout |
| Learn by comparing | A collapsible **Locator Practice Information** panel on every module with a *Show Locator Answer* button |
| See what your script did | An **Automation Event Log** at the bottom of every practice page (passwords are never logged) |
| Inspect state | A live **Developer Panel** showing URL, viewport, theme, localStorage and sessionStorage |
| Have a ready test suite | **82 documented test scenarios** with steps, data, expected results, priority and CSV export |

---

## 2. Features

### Practice coverage
- XPath and CSS selector practice (stable **and** intentionally unstable elements)
- ID, name, class, tag name, link text and partial link text locators
- Forms: 6 different forms, inline + summary validation, dependent and dynamic fields
- Mouse actions: click, double click, right click (custom context menu), hover, click-and-hold,
  drag & drop, sortable list, resizable box, slider, canvas drawing
- Keyboard actions: Enter submit, Tab order (deliberately shuffled with `tabindex`), Escape,
  arrow-key navigation, Ctrl+A / Ctrl+C / Ctrl+V, shortcut handling, key-press logger
- Dropdowns: native selects, multi-select, grouped options, duplicate option text, disabled,
  delay-enabled, dynamically populated, custom searchable dropdown, icon dropdown, auto-suggest
- Date and time: native inputs, min/max limits, a fully custom calendar, range picker, month/year
  pickers, time slots, appointment booking flow, time-zone clock
- Tables: 15 variants, 32 employee records, sorting, searching, filtering, paging, inline editing,
  row selection, action menus, nested tables, merged cells, scrolling, loading and error states,
  delete with confirmation → toast → **Undo**
- Alerts and popups: `alert` / `confirm` / `prompt`, delayed alert, 9 modal types (success, warning,
  error, info, delete confirmation, session expired, form modal, nested modal, auto-closing modal),
  toasts, snackbars
- Windows and tabs: new tab, new window, 3 tabs at once, child pages that **send data back** to the
  parent, close child windows, simulated in-app tabs
- iFrames: single, multiple, scrolling and nested frames containing a form, buttons and a table
- Dynamic elements and waits: appear / disappear / enable after delay, changing text, dynamic IDs,
  rotating classes, progress bar, spinner, skeleton loader, delayed dropdown and table, lazy loading,
  auto-refreshing status, stale element, blocking overlay, element moving container, jumping button
- File handling: single / multiple / drag-and-drop upload, type + size validation, image preview,
  remove file, progress simulation, failure simulation, and real downloads (txt, csv, json, pdf,
  generated HTML report)
- E-commerce: 12 products, search, category / rating / price / availability filters, 6 sort modes,
  pagination, quick-view modal, wishlist, cart maths (subtotal → coupon → 8% tax → shipping → total),
  `AUTOMATION10` coupon, checkout validation, order ID generation, printable summary, invoice download
- Shadow DOM: 6 open-shadow-root custom elements including a nested shadow root and a full form
- Accessibility: correct semantic/ARIA patterns **plus** a clearly marked broken zone with 8 defects
  and a reveal-the-answer checklist
- A **Real Task** on 16 practice pages: a requirement with acceptance criteria and automatic Pass/Fail
- 20 **Automation Challenges** with hints, answers and per-challenge progress tracking

### Application features
- Professional blue / purple / white theme with a gradient hero
- Dark mode and light mode toggle (persisted in `localStorage`)
- Responsive navigation bar, mobile drawer, sidebar navigation on practice pages, breadcrumbs, footer
- Modern cards, rounded corners, soft shadows, hover effects, smooth animations, icons on every module
- Toast notifications, snackbars, loading spinners, skeleton loaders
- Instruction cards and expected-result callouts on every module
- Learning progress and recently visited modules stored in `localStorage`
- Fully keyboard accessible with visible focus indicators and a skip link

---

## 3. Folder structure

```
automation-testing-practice-hub/
│
├── index.html                  Home: hero, module catalogue, difficulty filters, progress
├── login.html                  Login practice (positive, negative, account lock, session)
├── register.html               18-field registration form with full validation
├── profile.html                Editable profile + change password (requires a session)
├── dashboard.html              Post-login dashboard (requires a session)
├── forms.html                  6 practice forms (contact, employee, feedback, address, payment, dependent)
├── elements.html               Basic web elements + unstable-locator "hard mode" area
├── dropdowns.html              15 dropdown practice cases
├── date-time.html              Native pickers, custom calendar, range picker, booking flow
├── tables.html                 15 table variants, 32 employee records, CSV export
├── alerts.html                 Native dialogs, 9 modal types, toasts, snackbars
├── windows.html                Tabs, windows, child-page data exchange, simulated app tabs
├── frames.html                 Single / multiple / scrolling / nested iFrames
├── mouse-actions.html          Mouse + keyboard actions, drag & drop, canvas, event list
├── dynamic-elements.html       19 synchronisation scenarios with Restart buttons
├── upload-download.html        Upload validations + real generated downloads
├── ecommerce.html              End-to-end shopping and checkout flow
├── shadow-dom.html             Open Shadow DOM components
├── accessibility.html          ARIA patterns + "Find the Accessibility Issues" zone
├── challenges.html             20 automation challenges
├── test-scenarios.html         82 documented test scenarios with filters and CSV export
│
├── css/
│   └── styles.css              Single stylesheet (design tokens, components, dark mode, responsive)
│
├── js/
│   ├── main.js                 Shared core: navbar, sidebar, footer, theme, toasts, modals,
│   │                           event log, developer panel, locator panel, progress, validators
│   ├── home.js                 index.html
│   ├── forms.js                login.html, register.html, forms.html
│   ├── elements.js             elements.html
│   ├── dropdowns.js            dropdowns.html
│   ├── date-time.js            date-time.html
│   ├── tables.js               tables.html (also exposes window.EMPLOYEES)
│   ├── dynamic.js              alerts.html, windows.html, mouse-actions.html, dynamic-elements.html
│   ├── upload-download.js      upload-download.html
│   ├── ecommerce.js            ecommerce.html (also exposes window.PRODUCTS)
│   ├── shadow-dom.js           shadow-dom.html custom elements
│   ├── accessibility.js        accessibility.html
│   ├── challenges.js           challenges.html (all 20 challenge definitions)
│   ├── tasks.js                "Real Task" on 16 practice pages: requirement, checks, sample solution
│   ├── scenarios.js            test-scenarios.html (the 82-scenario data set)
│   └── dashboard.js            dashboard.html + profile.html
│
├── pages/                      Child pages opened in new tabs / windows
│   ├── child-window-1.html     Sends data back to the parent window
│   ├── child-window-2.html     Login form + counter
│   ├── child-window-3.html     Order table + dialogs
│   └── error-page.html         Controlled 404-style page for broken-link tests
│
├── frames/                     Documents loaded inside iFrames
│   ├── frame-form.html         Login form inside a frame
│   ├── frame-button.html       Buttons, checkbox, delayed button inside a frame
│   ├── frame-table.html        Selectable table inside a frame
│   ├── frame-scroll.html       Scrollable frame with a bottom button
│   ├── frame-nested-outer.html Outer frame (level 1)
│   └── frame-nested-inner.html Inner frame (level 2)
│
├── assets/
│   ├── images/                 favicon.svg, avatar-placeholder.svg, product-1..12.svg
│   └── files/                  sample-text.txt, sample-upload.txt, sample-data.csv,
│                               sample-data.json, sample-document.pdf, invalid-type.exe.txt
│
└── README.md
```

> **Note:** the brief listed five JavaScript files. The five required files (`main.js`, `forms.js`,
> `tables.js`, `dynamic.js`, `ecommerce.js`) all exist and carry the bulk of the logic; the remaining
> page scripts were split out so that each file stays readable instead of growing to thousands of lines.

---

## 4. Setup instructions

There is nothing to install and nothing to build.

1. Download or copy the `automation-testing-practice-hub` folder.
2. Keep the folder structure intact (the pages reference `css/`, `js/`, `assets/`, `pages/`, `frames/`
   with relative paths).
3. Open it one of the two ways described below.

**Requirements:** any modern browser (Chrome, Edge or Firefox). No Node.js, Python, web server,
database or internet connection is required.

---

## 5. How to run the website

### Option A — just open the file (fastest)

Double-click `index.html`, or open it from the browser (`Ctrl+O`). The URL looks like
`file:///C:/.../automation-testing-practice-hub/index.html`.

Everything works this way, with two browser-imposed caveats:

- Clipboard copy buttons may be blocked on `file://` (the pages fall back to a visible result box or a
  download).
- Child-window → parent messaging uses `postMessage` **and** a `localStorage` fallback, so it works on
  `file://` too — but if your browser is very strict, prefer Option B.

### Option B — a simple local server (recommended)

Any static server works. Pick whichever tool you already have:

```bash
npx serve .
```

```bash
python -m http.server 8080
```

```bash
npx http-server . -p 8080
```

Then browse to `http://localhost:8080/index.html` (or the port your tool prints). Nothing else
changes — the site never calls a backend.

---

## 6. Test login credentials

| Field | Value |
| --- | --- |
| Username | `testuser` |
| Email | `test@example.com` |
| Password | `Test@123` |

Extra credentials used by specific modules:

| Where | Username | Password |
| --- | --- | --- |
| `pages/child-window-2.html` | `child` | `Child@123` |
| Shadow DOM form (`shadow-dom.html`) | `shadowuser` | `Shadow@123` |
| Change password form (`profile.html`) | current password | `Test@123` |

Login behaviour to practise:

- Wrong username / wrong email / wrong password each produce a **different** message.
- The account **locks after 3 failed attempts** (state in `localStorage → ath_login_attempts`);
  press **Unlock account** to reset it.
- The Login button is disabled and shows a spinner for ~1.6 s, then redirects to `dashboard.html`.
- Session state lives in `sessionStorage → ath_session`; **Logout** removes it.
- Accounts you create on `register.html` can also be used to log in.

## 7. Demo coupon

| Coupon | Discount |
| --- | --- |
| `AUTOMATION10` | **10 %** off the cart subtotal |
| `PRACTICE5` | 5 % off (bonus code) |

Cart maths: `total = (subtotal − discount) + 8 % tax + shipping`.
Shipping is free for standard delivery, `$9.99` express, `$19.99` overnight.

---

## 8. Practice modules at a glance

| Module | File | Level | Highlights |
| --- | --- | --- | --- |
| Home | `index.html` | Beginner | Module catalogue, difficulty filters, progress, recently visited |
| Login | `login.html` | Beginner | 7-row login data matrix, account lock, session storage |
| Registration | `register.html` | Beginner | 18 fields, file validation, reset confirmation, user list |
| Basic Elements | `elements.html` | Beginner | Text, buttons, links, inputs, selections + unstable locators |
| Forms | `forms.html` | Beginner | 6 forms, confirmation modal, data preview, localStorage draft |
| Dropdowns | `dropdowns.html` | Intermediate | 15 cases incl. cascading India → Tamil Nadu → Chennai |
| Date & Time | `date-time.html` | Intermediate | Custom calendar, ranges, slots, booking flow, time zones |
| Tables | `tables.html` | Intermediate | 32 records, sort/filter/page/edit/select/export/undo |
| Alerts & Popups | `alerts.html` | Beginner | Native dialogs + 9 modal types + toasts + snackbars |
| Windows & Tabs | `windows.html` | Intermediate | New tab/window, child data exchange, app tabs |
| iFrames | `frames.html` | Intermediate | Single, multiple, scrolling, nested frames |
| Mouse & Keyboard | `mouse-actions.html` | Intermediate | Full Actions API coverage + key logger |
| Dynamic Elements | `dynamic-elements.html` | Advanced | 19 wait scenarios, all restartable |
| Upload & Download | `upload-download.html` | Intermediate | Validations, progress, generated files |
| E-commerce | `ecommerce.html` | Advanced | Complete shop-to-order flow |
| Shadow DOM | `shadow-dom.html` | Advanced | Open shadow roots, nested components |
| Accessibility | `accessibility.html` | Advanced | Correct ARIA + 8 intentional defects |
| Challenges | `challenges.html` | Advanced | 20 guided locator/sync challenges |
| Test Scenarios | `test-scenarios.html` | Beginner | 82 scenarios, filters, CSV export |
| Dashboard / Profile | `dashboard.html`, `profile.html` | Beginner | Session-protected pages, profile completion |

---

## 9. Recommended automation tools

| Tool | Why it fits this site |
| --- | --- |
| **Selenium WebDriver** (Java, Python, C#, JS) | Practise `WebDriverWait`, `Select`, `Actions`, window handles, `switchTo().frame()`, `getShadowRoot()` |
| **Playwright** (TS, Python, Java, .NET) | Auto-waiting, `getByTestId`, `frameLocator`, native shadow piercing, `setInputFiles`, popups |
| **Cypress** | `cy.get`, `cy.shadow()`, `cy.selectFile`, stubbed dialogs, retry-ability |
| **FireFlink** | Low-code element capture — the stable `data-testid` attributes make the element repository clean |
| **axe DevTools / Lighthouse / WAVE** | Use them on `accessibility.html`: sections 1–5 pass, section 6 fails on purpose |

---

## 10. Sample Selenium test scenario (Java)

```java
import org.openqa.selenium.*;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.support.ui.*;
import java.time.Duration;

public class LoginTest {
    public static void main(String[] args) {
        WebDriver driver = new ChromeDriver();
        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));
        try {
            driver.get("http://localhost:8080/login.html");   // or the file:/// path

            // ---------- positive login ----------
            driver.findElement(By.id("login-username")).sendKeys("testuser");
            driver.findElement(By.name("email")).sendKeys("test@example.com");
            driver.findElement(By.cssSelector("[data-testid='login-password']")).sendKeys("Test@123");
            driver.findElement(By.xpath("//button[@id='login-button']")).click();

            // the button is disabled while processing, then the page redirects
            wait.until(ExpectedConditions.urlContains("dashboard.html"));
            String user = wait.until(ExpectedConditions
                    .visibilityOfElementLocated(By.cssSelector("[data-testid='welcome-name']"))).getText();
            assert user.equals("testuser") : "Unexpected user on the dashboard: " + user;

            // ---------- session assertion ----------
            String session = (String) ((JavascriptExecutor) driver)
                    .executeScript("return sessionStorage.getItem('ath_session');");
            assert session != null && session.contains("testuser");

            // ---------- employee table: read a salary by employee name ----------
            driver.get("http://localhost:8080/tables.html");
            driver.findElement(By.id("employee-search")).sendKeys("Priya");
            WebElement salary = wait.until(ExpectedConditions.visibilityOfElementLocated(
                    By.xpath("//td[normalize-space(text())='Priya Sharma']/following-sibling::td[4]")));
            System.out.println("Salary of Priya Sharma = " + salary.getText());   // $92,000.00

            // ---------- explicit wait practice ----------
            driver.get("http://localhost:8080/dynamic-elements.html");
            wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("delayed-element")));
            wait.until(ExpectedConditions.elementToBeClickable(By.id("enable-after-delay"))).click();

            // ---------- iframe ----------
            driver.get("http://localhost:8080/frames.html");
            driver.switchTo().frame("formFrame");
            driver.findElement(By.id("frame-username")).sendKeys("testuser");
            driver.findElement(By.id("frame-password")).sendKeys("Test@123");
            driver.findElement(By.id("frame-submit")).click();
            driver.switchTo().defaultContent();          // always switch back!
            driver.findElement(By.id("main-page-input")).sendKeys("back on the main page");

            // ---------- new tab ----------
            driver.get("http://localhost:8080/windows.html");
            String parent = driver.getWindowHandle();
            driver.findElement(By.id("open-new-tab")).click();
            for (String handle : driver.getWindowHandles()) {
                if (!handle.equals(parent)) { driver.switchTo().window(handle); break; }
            }
            assert driver.getTitle().contains("Child Window One");
            driver.close();
            driver.switchTo().window(parent);

            // ---------- alert ----------
            driver.get("http://localhost:8080/alerts.html");
            driver.findElement(By.id("confirm-alert-button")).click();
            Alert alert = wait.until(ExpectedConditions.alertIsPresent());
            System.out.println("Alert text: " + alert.getText());
            alert.accept();

            // ---------- shadow DOM (Selenium 4) ----------
            driver.get("http://localhost:8080/shadow-dom.html");
            WebElement host = driver.findElement(By.cssSelector("shadow-input-field#shadow-input-host"));
            host.getShadowRoot().findElement(By.cssSelector("input")).sendKeys("Selenium");

            System.out.println("All Selenium checks passed.");
        } finally {
            driver.quit();
        }
    }
}
```

---

## 11. Sample Playwright test scenario (TypeScript)

```ts
import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:8080';   // or file:///.../automation-testing-practice-hub

test('login, then complete an order end to end', async ({ page }) => {
  // ---------- login ----------
  await page.goto(`${BASE}/login.html`);
  await page.getByTestId('login-username').fill('testuser');
  await page.getByTestId('login-email').fill('test@example.com');
  await page.getByTestId('login-password').fill('Test@123');
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/dashboard\.html/);
  await expect(page.getByTestId('welcome-name')).toHaveText('testuser');

  // ---------- shop ----------
  await page.goto(`${BASE}/ecommerce.html`);
  await page.getByTestId('product-search').fill('mouse');
  await expect(page.getByTestId('product-card-P001')).toBeVisible();
  await page.getByTestId('product-card-P001').getByTestId('add-to-cart').click();
  await expect(page.getByTestId('cart-count')).toHaveText('1 item');

  // ---------- coupon ----------
  await page.getByTestId('coupon-code').fill('AUTOMATION10');
  await page.getByTestId('apply-coupon').click();
  await expect(page.getByTestId('coupon-success')).toContainText('10% off');

  // ---------- checkout ----------
  await page.getByTestId('proceed-to-checkout').click();
  await page.getByTestId('checkout-fill').click();          // helper that fills valid data
  await page.getByTestId('checkout-submit').click();
  await expect(page.getByTestId('order-id')).toHaveText(/ORD-\d{6}/);
});

test('waits, frames and shadow DOM', async ({ page }) => {
  await page.goto(`${BASE}/dynamic-elements.html`);
  await expect(page.getByTestId('delayed-element')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('disappearing-element')).toBeHidden({ timeout: 10000 });

  await page.goto(`${BASE}/frames.html`);
  const frame = page.frameLocator('#form-frame');
  await frame.getByTestId('frame-username').fill('testuser');
  await frame.getByTestId('frame-password').fill('Test@123');
  await frame.getByTestId('frame-submit').click();
  await expect(frame.getByTestId('frame-form-result')).toContainText('Submitted inside the frame');

  await page.goto(`${BASE}/shadow-dom.html`);
  await page.locator('shadow-input-field#shadow-input-host input').fill('Playwright');  // pierces shadow DOM
  await expect(page.getByTestId('shadow-input-result')).toContainText('Playwright');
});

test('handle a native dialog and a new tab', async ({ page, context }) => {
  await page.goto(`${BASE}/alerts.html`);
  page.once('dialog', (dialog) => dialog.accept());        // register BEFORE the click
  await page.getByTestId('confirm-alert-button').click();
  await expect(page.getByTestId('alert-result')).toContainText('pressed OK (true)');

  await page.goto(`${BASE}/windows.html`);
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('open-new-tab').click()
  ]);
  await expect(popup).toHaveTitle(/Child Window One/);
  await popup.close();
});
```

---

## 12. Sample Cypress test scenario (JavaScript)

```js
describe('Automation Testing Practice Hub', () => {
  it('logs in with valid credentials', () => {
    cy.visit('/login.html');
    cy.get('[data-testid="login-username"]').type('testuser');
    cy.get('[data-testid="login-email"]').type('test@example.com');
    cy.get('[data-testid="login-password"]').type('Test@123');
    cy.get('#login-button').click();
    cy.url().should('include', 'dashboard.html');
    cy.get('[data-testid="welcome-name"]').should('have.text', 'testuser');
  });

  it('locks the account after three failed attempts', () => {
    cy.visit('/login.html');
    cy.get('[data-testid="unlock-account-button"]').click();
    for (let i = 0; i < 3; i++) {
      cy.get('[data-testid="login-username"]').clear().type('testuser');
      cy.get('[data-testid="login-email"]').clear().type('test@example.com');
      cy.get('[data-testid="login-password"]').clear().type('Wrong@123');
      cy.get('#login-button').click();
      cy.get('[data-testid="login-result"]').should('contain', 'Incorrect password');
    }
    cy.get('[data-testid="account-locked-banner"]').should('be.visible');
    cy.get('#login-button').should('be.disabled');
  });

  it('sorts and filters the employee table', () => {
    cy.visit('/tables.html');
    cy.get('[data-testid="department-filter"]').select('QA');
    cy.get('[data-testid="th-salary"]').click();                       // ascending
    cy.get('#employee-table tbody tr').first().should('contain', 'EMP');
    cy.get('[data-testid="employee-search"]').type('Priya');
    cy.get('#employee-table tbody tr').should('have.length', 1);
    cy.contains('td', 'Priya Sharma').parent('tr').find('[data-action="view"]').click();
    cy.get('[data-testid="employee-view-modal"]').should('be.visible');
  });

  it('handles alerts, uploads and shadow DOM', () => {
    cy.visit('/alerts.html');
    cy.on('window:confirm', () => true);                               // auto-accept
    cy.get('[data-testid="confirm-alert-button"]').click();
    cy.get('[data-testid="alert-result"]').should('contain', 'pressed OK');

    cy.visit('/upload-download.html');
    cy.get('#upload-input').selectFile('assets/files/sample-upload.txt');
    cy.get('[data-testid="upload-result"]').should('contain', 'File accepted');
    cy.get('[data-testid="upload-submit"]').click();
    cy.get('[data-testid="upload-result"]', { timeout: 10000 }).should('contain', 'Upload successful');

    cy.visit('/shadow-dom.html');
    cy.get('shadow-input-field#shadow-input-host').shadow()
      .find('#shadow-inner-input').type('Cypress');
    cy.get('[data-testid="shadow-input-result"]').should('contain', 'Cypress');
  });
});
```

---

## 13. Sample XPath locators

```text
# Basic / attribute based
//input[@id='login-username']
//input[@name='password']
//button[@data-testid='login-button']
//select[@id='reg-country']/option[text()='India']

# Text based
//button[text()='Login']
//p[contains(text(),'second paragraph')]
//button[starts-with(@id,'dyn-')]
//p[normalize-space(text())='Automation Testing Practice Hub']

# Logical operators
//input[@id='reg-username' and @name='username']
//input[@readonly or @disabled]

# Indexing
(//div[@id='button-group']//button)[3]
(//table[@id='employee-table']/tbody/tr)[last()]
//table[@id='employee-table']/tbody/tr[2]/td[3]

# Axes — the ones that matter most in real projects
//td[normalize-space()='Priya Sharma']/following-sibling::td[4]          # salary cell
//td[text()='Priya Sharma']/ancestor::tr//button[@data-action='delete']  # delete that row
//span[@class='target']/following-sibling::span[@class='sibling']
//span[@class='sibling']/preceding-sibling::span[@class='target']
//span[@id='challenge-child']/parent::div
//div[@id='nested-wrapper']//descendant::button
//h4[text()='Reports Section']/following-sibling::div//button
//input[@id='remember-me']/parent::label

# State based
//button[@id='enable-after-delay' and not(@disabled)]
//div[@id='dependent-other-wrap'][not(contains(@class,'hidden'))]//input
//div[contains(@class,'bad-zone')]//img[not(@alt)]
//div[contains(@class,'bad-zone')]//button[not(normalize-space())]
```

## 14. Sample CSS selectors

```text
# Basic
#login-username
input[name="password"]
[data-testid="login-button"]
button.btn.btn-primary

# Structure and position
#button-group .btn:nth-of-type(3)
#employee-table tbody tr:last-child
#employee-table tbody tr:nth-child(2) td:nth-child(3)
#product-grid .product-card:nth-child(3) .p-price

# Attribute matching
button[id^="dyn-"]          /* starts with  */
button[id*="dynamic-btn"]   /* contains     */
a[href$=".csv"]             /* ends with    */
input[type="checkbox"]:checked
button:not([disabled])

# Data attributes (the most stable option on this site)
tr[data-employee-id="EMP1003"]
tr[data-name="Priya Sharma"] [data-action="delete"]
.product-card[data-name="Wireless Mouse"] [data-testid="add-to-cart"]
tr[data-scenario-id="TS_LOGIN_01"] input[type="checkbox"]

# Siblings and descendants
#challenge-16 .anchor + .sibling
#contact-message ~ .char-counter
#nested-wrapper div div div button

# Shadow DOM (framework specific)
shadow-input-field#shadow-input-host input          /* Playwright pierces automatically   */
cy.get('shadow-input-field').shadow().find('input') /* Cypress                            */
host.shadowRoot.querySelector('input')              /* Selenium / plain JS                */
```

---

## 15. Storage keys used by the site

Useful for storage assertions and for cleaning state between tests.

| Key | Storage | Contents |
| --- | --- | --- |
| `ath_theme` | localStorage | `"light"` or `"dark"` |
| `ath_session` | **sessionStorage** | Logged-in user: username, email, role, loginTime |
| `ath_registered_users` | localStorage | Accounts created on `register.html` |
| `ath_login_attempts` | localStorage | Failed login counter (3 = locked) |
| `ath_remember_me` | localStorage | Remembered username + email |
| `ath_progress` | localStorage | Visited modules and visit counts |
| `ath_recent_modules` | localStorage | Last 6 visited modules |
| `ath_scenario_progress` | localStorage | Completed test scenarios |
| `ath_challenge_progress` | localStorage | Solved challenges |
| `ath_task_<page>` | localStorage | Criteria met in that page's Real Task |
| `ath_cart` / `ath_wishlist` | localStorage | Shopping cart and wishlist |
| `ath_orders` | localStorage | Placed practice orders |
| `ath_form_draft` | localStorage | Contact-form draft |
| `ath_profile` | localStorage | Profile page data |
| `ath_notifications` | localStorage | Dashboard notifications |
| `ath_child_message` | localStorage | Fallback channel for child-window → parent messages |

Clear everything from the **Developer Panel → Clear Storage** button on any practice page, or with:

```js
localStorage.clear(); sessionStorage.clear(); location.reload();
```

---

## 16. Automation-friendly attribute conventions

Every important interactive element carries a stable hook:

```html
<button
    id="loginButton"
    name="login"
    class="btn btn-primary"
    type="button"
    aria-label="Login to practice account"
    data-testid="login-button">
    Login
</button>
```

Naming convention used throughout:

```text
login-username      login-password      login-button
registration-submit employee-table      employee-search
country-dropdown    state-dropdown      city-dropdown
date-picker         upload-input        add-to-cart
checkout-submit     scenario-search     theme-toggle
```

For **advanced practice**, the following elements intentionally break the rules:

| Where | What is unstable |
| --- | --- |
| `elements.html` section 6 | Dynamic IDs, duplicate classes, duplicate text, no-ID elements, changing attributes, padded text |
| `dynamic-elements.html` | IDs regenerate on load, DOM is rebuilt (stale elements), the button moves |
| `dropdowns.html` case 7 | Two options share the visible text "QA" |
| `challenges.html` | Every challenge is built around one awkward locator problem |

---

## 17. Quality checklist (verified)

- [x] Every navigation link resolves to a file that exists
- [x] Every button performs a visible action and reports a result
- [x] Forms validate with inline messages **and** a summary block
- [x] Modals open, close with ✕, ESC and backdrop (except the deliberately static one)
- [x] Dropdowns, including cascading country → state → city, work
- [x] Tables sort, search, filter, paginate, edit inline, select rows, export CSV, delete with undo
- [x] File upload validates type and size; downloads generate real files
- [x] Login, session guard and logout behave consistently across pages
- [x] Cart maths verified: `(subtotal − 10 % coupon) + 8 % tax + shipping`
- [x] `localStorage` / `sessionStorage` read and written as documented
- [x] Dark mode works everywhere and persists
- [x] Layout verified at 375 px, 768 px and 1440 px widths
- [x] No console errors on load in Chrome, Edge or Firefox
- [x] Consistent layout, breadcrumbs, locator panel, developer panel and event log on practice pages
- [x] All important controls expose `data-testid`
- [x] Dynamic scenarios can be restarted individually or all at once
- [x] Test data is realistic but entirely fictional
- [x] Password values are never displayed in the event log (always `********`)

---

## 18. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Page looks unstyled | `css/styles.css` is missing or the folder structure was changed. Keep the relative paths intact. |
| Navbar, sidebar or footer is empty | `js/main.js` did not load. Check the browser console and that the `js/` folder sits next to the HTML files. |
| "Copy Log" does nothing | Clipboard access is restricted on `file://`. Use **Download Log**, or serve the site over `http://localhost`. |
| Child window does not send data back | Popups are blocked, or the browser isolates `file://` origins. Allow popups, or run Option B (local server). |
| `window.close()` does not close the tab | Browsers only allow closing windows opened by script. Close the tab manually — the page tells you so. |
| Downloads do not appear | Check your browser download directory and any "always ask where to save" setting; in automation set the driver download preferences. |
| Redirected to the login page immediately | `dashboard.html` and `profile.html` require a session. Log in with `testuser / test@example.com / Test@123`. |
| Account is locked and Login is disabled | Three failed attempts were recorded. Press **Unlock account**, or run `localStorage.removeItem('ath_login_attempts')`. |
| Progress / cart looks wrong | Clear storage from the Developer Panel, then reload. |
| Element not found inside a frame | You did not switch into the frame — or you switched in and forgot `switchTo().defaultContent()` afterwards. |
| XPath cannot find a Shadow DOM element | Expected: XPath cannot cross a shadow boundary. Use `shadowRoot`, Playwright piercing selectors or `cy.shadow()`. |
| Tests are flaky on dynamic pages | Replace fixed sleeps with explicit waits — that is exactly what `dynamic-elements.html` is designed to teach. |
| Dark mode resets | `localStorage` is cleared (private window or storage disabled). Allow site data. |

---

## 19. Disclaimer

All names, employees, products, prices, orders, cards, UPI IDs, banks and addresses on this site are
**fictional** and exist only for training. The payment forms are simulations — they never transmit or
store anything, and they only accept the well-known test card number `4111 1111 1111 1111`.
**Never enter real personal or payment data** into this practice site.

Happy testing — and remember: if a test needs `Thread.sleep()`, there is a better wait for it.
