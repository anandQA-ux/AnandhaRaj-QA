/* ==========================================================================
   home.js — logic for index.html
     • Module card grid rendered from the shared module registry
     • Difficulty filters + text search
     • Learning progress + recently visited modules (localStorage)
     • Hero code sample switcher (Selenium / Playwright / Cypress)
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', () => {
  const { MODULES, Progress, Store, KEYS, icon, escapeHtml, toast, confirmDialog, Fmt } = AutoHub;

  /* ---------------------------------------------------------------- Hero code */
  const CODE_SAMPLES = {
    selenium: `// Selenium (Java) — login with the demo account
driver.get("file:///.../login.html");
driver.findElement(By.id("login-username")).sendKeys("testuser");
driver.findElement(By.name("email")).sendKeys("test@example.com");
driver.findElement(By.cssSelector("[data-testid='login-password']"))
      .sendKeys("Test@123");
driver.findElement(By.xpath("//button[@id='login-button']")).click();

new WebDriverWait(driver, Duration.ofSeconds(10))
    .until(ExpectedConditions.urlContains("dashboard.html"));`,
    playwright: `// Playwright (TypeScript) — login with the demo account
await page.goto('login.html');
await page.getByTestId('login-username').fill('testuser');
await page.getByTestId('login-email').fill('test@example.com');
await page.getByTestId('login-password').fill('Test@123');
await page.getByTestId('login-button').click();

await expect(page).toHaveURL(/dashboard\\.html/);
await expect(page.getByTestId('welcome-name')).toContainText('testuser');`,
    cypress: `// Cypress — login with the demo account
cy.visit('login.html');
cy.get('[data-testid="login-username"]').type('testuser');
cy.get('[data-testid="login-email"]').type('test@example.com');
cy.get('[data-testid="login-password"]').type('Test@123');
cy.get('#login-button').click();

cy.url().should('include', 'dashboard.html');
cy.get('[data-testid="toast-message"]').should('contain', 'Login successful');`
  };

  const codeOut = document.getElementById('hero-code');
  const codeTabs = Array.from(document.querySelectorAll('.tabs-mini button'));
  function showCode(tool) {
    codeOut.textContent = CODE_SAMPLES[tool];
    codeTabs.forEach((b) => {
      const on = b.getAttribute('data-code') === tool;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }
  codeTabs.forEach((b) => b.addEventListener('click', () => {
    showCode(b.getAttribute('data-code'));
    AutoHub.log({ type: 'click', id: b.getAttribute('data-testid'), text: b.textContent.trim(), value: b.getAttribute('data-code'), result: 'PASS' });
  }));
  showCode('selenium');

  /* ------------------------------------------------------------ Module cards */
  const grid = document.getElementById('module-grid');
  const empty = document.getElementById('module-empty');
  const countOut = document.getElementById('module-count');
  const searchInput = document.getElementById('module-search');
  let activeLevel = 'all';

  const cards = MODULES.filter((m) => m.practice !== false);

  function renderCards() {
    const term = (searchInput.value || '').trim().toLowerCase();
    const progress = Progress.all();
    const visible = cards.filter((m) => {
      const levelOk = activeLevel === 'all' || m.level === activeLevel;
      const textOk = !term || `${m.title} ${m.desc} ${m.id}`.toLowerCase().includes(term);
      return levelOk && textOk;
    });

    grid.innerHTML = visible.map((m) => {
      const seen = progress[m.id];
      return `
      <article class="card module-card" data-module="${m.id}" data-level="${m.level}" data-testid="module-card-${m.id}">
        <span class="m-icon">${icon(m.icon, 22)}</span>
        <div class="flex-center flex-wrap" style="gap:.35rem">
          <span class="badge badge-${m.level}" data-testid="card-level-${m.id}">${m.level}</span>
          ${seen ? `<span class="visited-tick" data-testid="visited-${m.id}">${icon('check', 13)} visited ${seen.visits}×</span>` : ''}
        </div>
        <h3>${escapeHtml(m.title)}</h3>
        <p>${escapeHtml(m.desc)}</p>
        <div class="m-foot">
          <a class="btn btn-sm btn-primary" href="${m.file}" data-testid="open-${m.id}"
             aria-label="Open the ${escapeHtml(m.title)} practice module">Open module ${icon('chevronRight', 14)}</a>
          <code class="inline-code">${escapeHtml(m.file)}</code>
        </div>
      </article>`;
    }).join('');

    empty.classList.toggle('hidden', visible.length > 0);
    countOut.textContent = `Showing ${visible.length} of ${cards.length} practice modules`
      + (activeLevel !== 'all' ? ` · difficulty: ${activeLevel}` : '')
      + (term ? ` · search: "${term}"` : '');
  }

  document.querySelectorAll('[data-level]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-level]').forEach((c) => c.classList.toggle('active', c === chip));
      activeLevel = chip.getAttribute('data-level');
      renderCards();
      AutoHub.log({ type: 'filter', id: chip.getAttribute('data-testid'), text: chip.textContent.trim(), value: activeLevel, result: 'PASS' });
    });
  });

  searchInput.addEventListener('input', () => renderCards());

  document.getElementById('clear-module-filters').addEventListener('click', () => {
    searchInput.value = '';
    activeLevel = 'all';
    document.querySelectorAll('[data-level]').forEach((c) => c.classList.toggle('active', c.getAttribute('data-level') === 'all'));
    renderCards();
    toast('Module filters cleared.', 'info');
  });

  /* --------------------------------------------------------------- Progress */
  function renderProgress() {
    const { visited, total, percent } = Progress.stats();
    const bar = document.getElementById('progress-bar');
    bar.style.width = `${percent}%`;
    document.getElementById('progress-label').textContent = `${visited} of ${total} modules (${percent}%)`;
    document.getElementById('progress-meter').setAttribute('aria-valuenow', String(percent));

    const scenarioProgress = Store.get(KEYS.scenarios, {});
    const doneScenarios = Object.values(scenarioProgress).filter(Boolean).length;
    const cart = Store.get(KEYS.cart, []);
    const orders = Store.get(KEYS.orders, []);

    document.getElementById('progress-tiles').innerHTML = [
      { label: 'Modules visited', value: `${visited}/${total}`, testid: 'tile-modules' },
      { label: 'Completion', value: `${percent}%`, testid: 'tile-percent' },
      { label: 'Scenarios completed', value: String(doneScenarios), testid: 'tile-scenarios' },
      { label: 'Cart items / orders', value: `${cart.reduce((s, i) => s + i.qty, 0)} / ${orders.length}`, testid: 'tile-cart' }
    ].map((t) => `
      <div class="stat-tile" data-testid="${t.testid}">
        <div class="value">${escapeHtml(t.value)}</div>
        <div class="label">${escapeHtml(t.label)}</div>
      </div>`).join('');

    const recent = Progress.recent();
    const host = document.getElementById('recent-modules');
    host.innerHTML = recent.length
      ? recent.map((r) => {
        const m = AutoHub.MODULE_MAP[r.id];
        return `<a class="card" href="${m ? m.file : 'index.html'}" data-testid="recent-${r.id}" style="text-decoration:none">
            <div class="flex-center" style="gap:.55rem">
              <span class="m-icon" style="width:34px;height:34px;border-radius:10px">${icon(m ? m.icon : 'box', 17)}</span>
              <div>
                <strong style="color:var(--text)">${escapeHtml(r.title)}</strong>
                <div class="text-small text-muted">${Fmt.dateTime(r.time)}</div>
              </div>
            </div>
          </a>`;
      }).join('')
      : `<p class="text-muted text-small" data-testid="recent-empty">No modules visited yet — open any practice module and it will appear here.</p>`;
  }

  document.getElementById('reset-progress').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset learning progress?',
      message: 'Visited modules and the recently visited list will be removed from localStorage. Scenario progress and the cart are not affected.',
      confirmText: 'Reset progress',
      type: 'danger'
    });
    if (!ok) { toast('Reset cancelled — your progress is safe.', 'info'); return; }
    Progress.reset();
    renderProgress();
    renderCards();
    toast('Learning progress has been reset.', 'success', 'Progress reset');
  });

  renderCards();
  renderProgress();
});
