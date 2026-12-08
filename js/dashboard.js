/* ==========================================================================
   dashboard.js — behaviour for dashboard.html and profile.html
     • session guard (redirects to login.html when no session exists)
     • dashboard: stat tiles, module progress tables, activity timeline,
       notifications menu, profile-completion ring, progress download,
       simulated session expiry
     • profile: editable profile form (localStorage), avatar upload with
       preview, change-password form with strength meter and validation
   ========================================================================== */
'use strict';

const PROFILE_KEY = 'ath_profile';

document.addEventListener('ath:ready', (e) => {
  const page = e.detail.page;
  if (page !== 'dashboard' && page !== 'profile') return;

  const { Session, Store, KEYS, toast, showResult, log, escapeHtml, Fmt, Progress,
    MODULES, PRACTICE_MODULES, confirmDialog, downloadFile, Validate, setFieldError,
    setFormSummary, DEMO_USER, icon } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ------------------------------------------------------- session guard */
  const session = Session.get();
  if (!session) {
    g('session-warning')?.classList.remove('hidden');
    Session.guard();          // shows a toast and redirects to login.html
    return;
  }

  /* -------------------------------------------------------- profile data */
  const defaultProfile = {
    firstName: 'Test',
    lastName: 'User',
    email: session.email || DEMO_USER.email,
    phone: '',
    role: session.role || DEMO_USER.role,
    experience: 2,
    country: '',
    state: '',
    city: '',
    bio: '',
    avatar: '',
    prefs: { email: true, tips: false, reports: false }
  };
  let profile = Object.assign({}, defaultProfile, Store.get(PROFILE_KEY, {}));

  const initials = () =>
    `${(profile.firstName || 'T')[0]}${(profile.lastName || 'U')[0]}`.toUpperCase();

  /** Profile completion: which optional pieces are filled in. */
  function completionItems() {
    return [
      { label: 'First and last name', done: !!(profile.firstName && profile.lastName) },
      { label: 'Email address', done: Validate.email(profile.email || '') },
      { label: 'Phone number', done: Validate.phone(profile.phone || '') },
      { label: 'Role selected', done: !!profile.role },
      { label: 'Location (country / state / city)', done: !!(profile.country && profile.state && profile.city) },
      { label: 'Short bio', done: (profile.bio || '').trim().length >= 10 },
      { label: 'Profile picture', done: !!profile.avatar },
      { label: 'Notification preference chosen', done: Object.values(profile.prefs || {}).some(Boolean) }
    ];
  }
  function completionPercent() {
    const items = completionItems();
    return Math.round((items.filter((i) => i.done).length / items.length) * 100);
  }
  function renderChecklist(hostId) {
    const host = g(hostId);
    if (!host) return;
    host.innerHTML = completionItems().map((i) => `
      <li style="display:flex;gap:.45rem;align-items:flex-start;padding:.18rem 0"
          data-testid="checklist-${i.label.toLowerCase().replace(/[^a-z]+/g, '-')}">
        <span style="color:${i.done ? 'var(--success)' : 'var(--text-muted)'};font-weight:800">
          ${i.done ? '✓' : '○'}</span>
        <span style="color:${i.done ? 'var(--text)' : 'var(--text-muted)'}">${escapeHtml(i.label)}</span>
      </li>`).join('');
  }

  /* ======================================================================
     DASHBOARD
     ====================================================================== */
  if (page === 'dashboard') {
    const lastLogin = Store.get(KEYS.lastLogin, session.loginTime);

    g('welcome-name').textContent = session.username;
    g('dashboard-email').textContent = profile.email;
    g('dashboard-role').textContent = profile.role;
    g('dashboard-last-login').textContent = Fmt.dateTime(lastLogin);
    g('dashboard-avatar').textContent = initials();
    if (profile.avatar) {
      g('dashboard-avatar').innerHTML = `<img src="${profile.avatar}" alt="Profile picture of ${escapeHtml(session.username)}"
        style="width:100%;height:100%;object-fit:cover">`;
    }

    /* ---- stat tiles ---- */
    function renderTiles() {
      const stats = Progress.stats();
      const scenarios = Store.get(KEYS.scenarios, {});
      const challenges = Store.get('ath_challenge_progress', {});
      const orders = Store.get(KEYS.orders, []);
      const cart = Store.get(KEYS.cart, []);
      g('dashboard-tiles').innerHTML = [
        { label: 'Modules completed', value: `${stats.visited}/${stats.total}`, testid: 'tile-modules' },
        { label: 'Scenarios completed', value: String(Object.keys(scenarios).length), testid: 'tile-scenarios' },
        { label: 'Challenges solved', value: `${Object.keys(challenges).length}/20`, testid: 'tile-challenges' },
        { label: 'Orders placed / cart items', value: `${orders.length} / ${cart.reduce((n, l) => n + l.qty, 0)}`, testid: 'tile-orders' }
      ].map((t) => `<div class="stat-tile" data-testid="${t.testid}">
          <div class="value">${escapeHtml(t.value)}</div>
          <div class="label">${escapeHtml(t.label)}</div></div>`).join('');
    }

    /* ---- module progress tables ---- */
    function renderModules() {
      const data = Progress.all();
      const completed = PRACTICE_MODULES.filter((m) => data[m.id]);
      const pending = PRACTICE_MODULES.filter((m) => !data[m.id]);

      g('completed-modules-body').innerHTML = completed.length
        ? completed.map((m) => `<tr data-testid="completed-row-${m.id}">
            <td>${escapeHtml(m.title)}</td>
            <td><span class="badge badge-${m.level}">${m.level}</span></td>
            <td class="num">${data[m.id].visits}</td>
            <td>${Fmt.dateTime(data[m.id].last)}</td>
            <td><a href="${m.file}" data-testid="open-completed-${m.id}">Open</a></td></tr>`).join('')
        : `<tr><td colspan="5" class="text-center text-muted" data-testid="no-completed-modules">
             No module opened yet — start with Basic Elements.</td></tr>`;

      g('pending-modules-body').innerHTML = pending.length
        ? pending.map((m) => `<tr data-testid="pending-row-${m.id}">
            <td>${escapeHtml(m.title)}</td>
            <td><span class="badge badge-${m.level}">${m.level}</span></td>
            <td class="text-small">${escapeHtml(m.desc)}</td>
            <td><a href="${m.file}" data-testid="open-pending-${m.id}">Open</a></td></tr>`).join('')
        : `<tr><td colspan="4" class="text-center text-success" data-testid="all-modules-done">
             Every practice module has been visited. Well done!</td></tr>`;
    }

    /* ---- activity timeline ---- */
    function renderActivity() {
      const items = [];
      items.push({ time: session.loginTime, text: `Logged in as <strong>${escapeHtml(session.username)}</strong>` });

      Progress.recent().forEach((r) => {
        items.push({ time: r.time, text: `Opened the <strong>${escapeHtml(r.title)}</strong> module` });
      });

      Store.get(KEYS.orders, []).forEach((o) => {
        items.push({
          time: o.placedAt,
          text: `Placed order <strong>${escapeHtml(o.orderId)}</strong> for ${Fmt.money(o.totals.total)}`
        });
      });

      Store.get(KEYS.users, []).forEach((u) => {
        items.push({ time: u.registeredAt, text: `Registered the practice account <strong>${escapeHtml(u.username)}</strong>` });
      });

      items.sort((a, b) => new Date(b.time) - new Date(a.time));

      g('activity-timeline').innerHTML = items.length
        ? items.slice(0, 12).map((i, idx) => `<li data-testid="activity-${idx}">
            <span class="t-time">${Fmt.dateTime(i.time)}</span>${i.text}</li>`).join('')
        : '<li class="text-muted" data-testid="activity-empty">No recorded activity yet.</li>';
    }

    /* ---- notifications ---- */
    function renderNotifications() {
      const list = Store.get(KEYS.notifications, [
        { id: 1, title: 'Welcome to the practice hub', body: 'Start with the Basic Elements module.', unread: true, time: new Date().toISOString() },
        { id: 2, title: 'New challenge available', body: '20 locator challenges are waiting for you.', unread: true, time: new Date().toISOString() }
      ]);
      Store.set(KEYS.notifications, list);
      const unread = list.filter((n) => n.unread).length;
      g('notification-dot').classList.toggle('hidden', unread === 0);
      g('notification-button').setAttribute('aria-label', `Open notifications (${unread} unread)`);
      g('notification-list').innerHTML = `
        <div class="flex-between" style="padding:.4rem .55rem">
          <strong class="text-small">Notifications (${unread} unread)</strong>
          <button class="btn-link text-small" type="button" id="mark-all-read" data-testid="mark-all-read">Mark all read</button>
        </div>
        ${list.map((n) => `<div class="notif-item ${n.unread ? 'unread' : ''}" role="menuitem"
            data-testid="notification-${n.id}">
            <span>${icon('bell', 16)}</span>
            <div><strong>${escapeHtml(n.title)}</strong>
              <div class="text-small text-muted">${escapeHtml(n.body)}</div>
              <div class="text-small text-muted">${Fmt.dateTime(n.time)}</div></div>
          </div>`).join('')}`;

      g('mark-all-read').addEventListener('click', () => {
        const updated = Store.get(KEYS.notifications, []).map((n) => ({ ...n, unread: false }));
        Store.set(KEYS.notifications, updated);
        renderNotifications();
        toast('All notifications marked as read.', 'success', 'Notifications');
      });
    }

    const notifWrap = g('notification-wrap');
    g('notification-button').addEventListener('click', (ev) => {
      ev.stopPropagation();
      const open = notifWrap.classList.toggle('open');
      g('notification-button').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('#notification-wrap')) {
        notifWrap.classList.remove('open');
        g('notification-button').setAttribute('aria-expanded', 'false');
      }
    });

    /* ---- completion ring + session table ---- */
    function renderCompletion() {
      const percent = completionPercent();
      g('completion-ring').style.setProperty('--p', String(percent));
      g('completion-value').textContent = `${percent}%`;
      g('completion-ring').setAttribute('aria-label', `Profile completion ${percent} percent`);
      renderChecklist('completion-checklist');
    }

    function renderSessionTable() {
      const rows = [
        ['Username', session.username],
        ['Email', profile.email],
        ['Role', profile.role],
        ['Login time', Fmt.dateTime(session.loginTime)],
        ['Storage key', 'sessionStorage → ath_session'],
        ['Theme', document.documentElement.getAttribute('data-theme')]
      ];
      g('session-table-body').innerHTML = rows.map(([k, v]) =>
        `<tr><th style="width:44%">${escapeHtml(k)}</th>
         <td data-testid="session-${k.toLowerCase().replace(/[^a-z]+/g, '-')}">${escapeHtml(v)}</td></tr>`).join('');
    }

    g('dashboard-theme').addEventListener('click', () => {
      AutoHub.Theme.toggle();
      renderSessionTable();
    });

    g('dashboard-logout').addEventListener('click', () => AutoHub.doLogout());

    g('refresh-dashboard').addEventListener('click', async (ev) => {
      ev.target.disabled = true;
      const original = ev.target.textContent;
      ev.target.innerHTML = '<span class="spinner dark"></span> Refreshing';
      await AutoHub.delay(1200);
      ev.target.disabled = false;
      ev.target.textContent = original;
      profile = Object.assign({}, defaultProfile, Store.get(PROFILE_KEY, {}));
      renderTiles(); renderModules(); renderActivity(); renderCompletion(); renderSessionTable();
      toast('Dashboard data refreshed from storage.', 'success', 'Refreshed');
    });

    g('clear-activity').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Clear activity data?',
        message: 'Recently visited modules, orders and registered practice users will be removed from localStorage. '
          + 'Your session stays active.',
        confirmText: 'Clear activity',
        type: 'danger'
      });
      if (!ok) { toast('Clear cancelled.', 'info'); return; }
      Store.remove(KEYS.recent);
      Store.remove(KEYS.orders);
      Store.remove(KEYS.users);
      renderActivity(); renderTiles();
      toast('Activity data cleared.', 'success', 'Activity cleared');
    });

    g('download-progress').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        user: { username: session.username, email: profile.email, role: profile.role },
        moduleProgress: Progress.all(),
        recentModules: Progress.recent(),
        scenarioProgress: Store.get(KEYS.scenarios, {}),
        challengeProgress: Store.get('ath_challenge_progress', {}),
        orders: Store.get(KEYS.orders, []).map((o) => ({ orderId: o.orderId, total: o.totals.total, placedAt: o.placedAt })),
        profileCompletion: `${completionPercent()}%`
      };
      downloadFile(`my-practice-progress-${AutoHub.stamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
      toast('Progress exported as JSON.', 'success', 'Download started');
    });

    g('expire-session').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Simulate a session expiry?',
        message: 'The session will be removed from sessionStorage and you will be redirected to the login page — '
          + 'exactly what happens after a real timeout.',
        confirmText: 'Expire my session',
        type: 'warning'
      });
      if (!ok) { toast('Session kept alive.', 'info'); return; }
      Session.logout();
      toast('Session expired. Redirecting to the login page…', 'warning', 'Session expired');
      log({ type: 'session-expiry', id: 'expire-session', text: 'Simulate session expiry', value: 'session cleared', result: 'PASS' });
      setTimeout(() => { window.location.href = 'login.html?redirect=dashboard'; }, 1400);
    });

    renderTiles();
    renderModules();
    renderActivity();
    renderNotifications();
    renderCompletion();
    renderSessionTable();
    log({ type: 'dashboard-load', id: 'dashboard', text: 'Dashboard', value: `user=${session.username}`, result: 'PASS' });
  }

  /* ======================================================================
     PROFILE
     ====================================================================== */
  if (page === 'profile') {
    let dirty = false;
    // A reset() right after a successful password change must not overwrite the success text.
    let quietPasswordReset = false;

    function fillForm() {
      g('profile-first-name').value = profile.firstName || '';
      g('profile-last-name').value = profile.lastName || '';
      g('profile-email').value = profile.email || '';
      g('profile-phone').value = profile.phone || '';
      g('profile-role').value = profile.role || 'QA Automation Engineer';
      g('profile-experience').value = profile.experience ?? 2;
      g('profile-bio').value = profile.bio || '';
      g('pref-email').checked = !!profile.prefs?.email;
      g('pref-tips').checked = !!profile.prefs?.tips;
      g('pref-reports').checked = !!profile.prefs?.reports;
      AutoHub.initRangeOutputs(document);
      AutoHub.initCharCounters(document);

      if (profile.country) {
        g('profile-country').value = profile.country;
        g('profile-country').dispatchEvent(new Event('change'));
        if (profile.state) {
          g('profile-state').value = profile.state;
          g('profile-state').dispatchEvent(new Event('change'));
          if (profile.city) g('profile-city').value = profile.city;
        }
      }
    }

    function renderHeader() {
      const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || session.username;
      g('profile-display-name').textContent = fullName;
      g('profile-username').textContent = session.username;
      g('profile-email-display').textContent = profile.email;
      g('profile-role-display').textContent = profile.role;
      g('profile-completion-badge').textContent = `${completionPercent()}%`;
      g('profile-avatar').innerHTML = profile.avatar
        ? `<img src="${profile.avatar}" alt="Profile picture of ${escapeHtml(fullName)}"
             style="width:100%;height:100%;object-fit:cover">`
        : initials();
      g('avatar-preview-host').innerHTML = profile.avatar
        ? `<img src="${profile.avatar}" alt="Uploaded avatar preview" data-testid="avatar-preview-image"
             style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid var(--brand-purple);margin-inline:auto">
           <p class="text-small text-muted mt-1 mb-0">Uploaded image preview.</p>`
        : `<div class="avatar" style="background:var(--brand-gradient);color:#fff;margin-inline:auto"
              id="avatar-preview-initials" data-testid="avatar-preview-initials">${initials()}</div>
           <p class="text-small text-muted mt-1 mb-0">No image uploaded — initials are used as a placeholder.</p>`;

      const percent = completionPercent();
      g('profile-ring').style.setProperty('--p', String(percent));
      g('profile-ring-value').textContent = `${percent}%`;
      renderChecklist('profile-checklist');
      g('profile-json').textContent = JSON.stringify(
        Object.assign({}, profile, { avatar: profile.avatar ? '(data URL omitted)' : '' }), null, 2);
    }

    AutoHub.initCascade('profile-country', 'profile-state', 'profile-city');
    fillForm();
    renderHeader();

    g('profile-form').addEventListener('input', () => {
      dirty = true;
      g('profile-dirty-badge').textContent = 'Unsaved changes';
      g('profile-dirty-badge').className = 'badge badge-warning';
    });

    /* ---- avatar upload ---- */
    g('profile-avatar-upload').addEventListener('change', (ev) => {
      const file = ev.target.files[0];
      const input = ev.target;
      setFieldError(input, '');
      if (!file) return;
      if (!/\.(png|jpe?g)$/i.test(file.name)) {
        setFieldError(input, `Invalid file type — only JPG, JPEG and PNG images are allowed (got "${file.name}")`);
        toast('Avatar rejected: unsupported file type.', 'error', 'Upload failed');
        input.value = '';
        return;
      }
      if (file.size > 1024 * 1024) {
        setFieldError(input, `File is too large (${Fmt.bytes(file.size)}) — the maximum is 1 MB`);
        toast('Avatar rejected: file larger than 1 MB.', 'error', 'Upload failed');
        input.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (r) => {
        profile.avatar = r.target.result;
        renderHeader();
        toast(`Avatar "${file.name}" loaded — press “Save profile” to keep it.`, 'success', 'Image ready');
        dirty = true;
        g('profile-dirty-badge').textContent = 'Unsaved changes';
        g('profile-dirty-badge').className = 'badge badge-warning';
      };
      reader.readAsDataURL(file);
    });

    /* ---- save profile ---- */
    g('profile-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const errors = [];
      const checks = [
        ['profile-first-name', (v) => (!v.trim() ? 'First name is required' : v.trim().length < 2 ? 'First name must be at least 2 characters' : '')],
        ['profile-last-name', (v) => (!v.trim() ? 'Last name is required' : '')],
        ['profile-email', (v) => (!v.trim() ? 'Email is required' : !Validate.email(v) ? 'Enter a valid email address' : '')],
        ['profile-phone', (v) => (v.trim() && !Validate.phone(v) ? 'Enter a valid 10-digit mobile number starting with 6-9' : '')]
      ];
      checks.forEach(([id, rule]) => {
        const msg = rule(g(id).value);
        setFieldError(g(id), msg);
        if (msg) errors.push(msg);
      });

      if (errors.length) {
        setFormSummary(g('profile-error-summary'), errors, 'The profile could not be saved');
        showResult('profile-result', `Profile not saved — ${errors.length} validation error(s).`, 'error');
        toast(`${errors.length} validation error(s) in the profile form.`, 'error', 'Save failed');
        return;
      }
      setFormSummary(g('profile-error-summary'), []);
      await AutoHub.withButtonLoading(g('profile-save'), 1200, 'Saving');

      profile = {
        firstName: g('profile-first-name').value.trim(),
        lastName: g('profile-last-name').value.trim(),
        email: g('profile-email').value.trim(),
        phone: g('profile-phone').value.trim(),
        role: g('profile-role').value,
        experience: Number(g('profile-experience').value),
        country: g('profile-country').value,
        state: g('profile-state').value,
        city: g('profile-city').value,
        bio: g('profile-bio').value.trim(),
        avatar: profile.avatar || '',
        prefs: {
          email: g('pref-email').checked,
          tips: g('pref-tips').checked,
          reports: g('pref-reports').checked
        }
      };
      Store.set(PROFILE_KEY, profile);
      dirty = false;
      g('profile-dirty-badge').textContent = 'No unsaved changes';
      g('profile-dirty-badge').className = 'badge badge-success';
      renderHeader();
      showResult('profile-result',
        `Profile updated successfully. Completion is now ${completionPercent()}% and the data is stored in localStorage (ath_profile).`,
        'success');
      toast('Profile updated successfully.', 'success', 'Profile saved');
      log({ type: 'profile-save', id: 'profile-save', text: 'Save profile', value: `${profile.firstName} ${profile.lastName}`, result: 'PASS' });
    });

    g('profile-cancel').addEventListener('click', async () => {
      if (!dirty) { toast('There are no unsaved changes to discard.', 'info'); return; }
      const ok = await confirmDialog({
        title: 'Discard unsaved changes?',
        message: 'The form will be reloaded from the stored profile and your edits will be lost.',
        confirmText: 'Discard changes',
        type: 'warning'
      });
      if (!ok) { toast('Changes kept.', 'info'); return; }
      profile = Object.assign({}, defaultProfile, Store.get(PROFILE_KEY, {}));
      fillForm();
      renderHeader();
      dirty = false;
      g('profile-dirty-badge').textContent = 'No unsaved changes';
      g('profile-dirty-badge').className = 'badge badge-primary';
      showResult('profile-result', 'Unsaved changes discarded — the form was reloaded from storage.', 'info');
    });

    g('profile-reset-storage').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Reset the stored profile?',
        message: 'localStorage key ath_profile will be deleted and the default demo profile restored.',
        confirmText: 'Reset profile',
        type: 'danger'
      });
      if (!ok) { toast('Reset cancelled.', 'info'); return; }
      Store.remove(PROFILE_KEY);
      profile = Object.assign({}, defaultProfile);
      fillForm();
      renderHeader();
      showResult('profile-result', 'Stored profile deleted — defaults restored.', 'info');
      toast('Profile data reset.', 'success', 'Profile reset');
    });

    g('profile-logout').addEventListener('click', () => AutoHub.doLogout());

    /* ---- change password ---- */
    g('new-password').addEventListener('input', () => {
      const { level, label } = Validate.strength(g('new-password').value);
      const meter = g('new-password-strength');
      meter.className = `strength ${level}`;
      meter.setAttribute('data-strength', level || 'none');
      g('new-password-hint').textContent = label;
    });

    g('password-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const current = g('current-password');
      const next = g('new-password');
      const confirmField = g('confirm-new-password');
      const errors = [];
      const storedPassword = Store.get('ath_current_password', DEMO_USER.password);

      if (!current.value) { setFieldError(current, 'Current password is required'); errors.push('Current password is required'); }
      else if (current.value !== storedPassword) { setFieldError(current, 'Current password is incorrect'); errors.push('Current password is incorrect'); }
      else setFieldError(current, '');

      if (!next.value) { setFieldError(next, 'New password is required'); errors.push('New password is required'); }
      else if (next.value.length < 8) { setFieldError(next, 'New password must be at least 8 characters'); errors.push('New password is too short'); }
      else if (!Validate.password(next.value)) {
        setFieldError(next, 'Weak password — add upper case, lower case, a number and a special character');
        errors.push('New password is too weak');
      } else if (next.value === storedPassword) {
        setFieldError(next, 'The new password must be different from the current password');
        errors.push('New password must differ from the current one');
      } else setFieldError(next, '');

      if (!confirmField.value) { setFieldError(confirmField, 'Please confirm the new password'); errors.push('Confirmation is required'); }
      else if (confirmField.value !== next.value) { setFieldError(confirmField, 'New password and confirmation do not match'); errors.push('Passwords do not match'); }
      else setFieldError(confirmField, '');

      if (errors.length) {
        setFormSummary(g('password-error-summary'), errors, 'The password could not be changed');
        showResult('password-result', `Password not changed — ${errors.length} validation error(s).`, 'error');
        toast(`${errors.length} validation error(s) in the password form.`, 'error', 'Change failed');
        log({ type: 'password-change', id: 'password-submit', text: 'Update password', value: `${errors.length} errors`, result: 'FAIL' });
        return;
      }

      setFormSummary(g('password-error-summary'), []);
      await AutoHub.withButtonLoading(g('password-submit'), 1400, 'Updating');
      Store.set('ath_current_password', next.value);
      quietPasswordReset = true;
      AutoHub.resetForm(g('password-form'));
      g('new-password-strength').className = 'strength';
      showResult('password-result',
        'Password changed successfully. The new password is used by this profile page only — the login page still accepts Test@123 for the demo account.',
        'success');
      toast('Password changed successfully.', 'success', 'Password updated');
      log({ type: 'password-change', id: 'password-submit', text: 'Update password', value: '******** (never logged)', result: 'PASS' });
    });

    g('password-form').addEventListener('reset', () => setTimeout(() => {
      ['current-password', 'new-password', 'confirm-new-password'].forEach((id) => setFieldError(g(id), ''));
      setFormSummary(g('password-error-summary'), []);
      g('new-password-strength').className = 'strength';
      if (quietPasswordReset) quietPasswordReset = false;
      else showResult('password-result', 'Password form cleared.', 'info');
    }, 0));

    // Deep link support: profile.html#change-password
    if (window.location.hash === '#change-password') {
      setTimeout(() => {
        g('change-password').scrollIntoView({ behavior: 'smooth', block: 'start' });
        g('current-password').focus();
      }, 400);
    }
  }
});
