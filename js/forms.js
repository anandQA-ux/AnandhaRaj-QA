/* ==========================================================================
   forms.js — shared form logic for:
     • login.html    (positive / negative login, account lock, session)
     • register.html (18-field registration with full validation)
     • forms.html    (contact, employee, feedback, address, payment, dependent)
   Every validation message is intentionally explicit so that automated tests
   can assert on exact text.
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  const page = e.detail.page;
  if (page === 'login') initLoginPage();
  if (page === 'register') initRegisterPage();
  if (page === 'forms') initFormsPage();
});

/* --------------------------------------------------------------------------
   Shared helper: render a read-only "form data preview" table
   -------------------------------------------------------------------------- */
function renderPreview(hostId, title, data) {
  const host = document.getElementById(hostId);
  if (!host) return;
  const rows = Object.entries(data)
    .map(([k, v]) => `<tr><th style="width:38%">${AutoHub.escapeHtml(k)}</th>
      <td>${AutoHub.escapeHtml(v === '' || v === null || v === undefined ? '(empty)' : v)}</td></tr>`)
    .join('');
  host.innerHTML = `
    <div class="subsection" data-testid="${hostId}-panel">
      <h4>${AutoHub.escapeHtml(title)}</h4>
      <div class="table-wrap">
        <table class="data-table compact bordered" data-testid="${hostId}-table"><tbody>${rows}</tbody></table>
      </div>
    </div>`;
}

/* ==========================================================================
   LOGIN PAGE
   ========================================================================== */
function initLoginPage() {
  const { Store, KEYS, DEMO_USER, Session, Validate, setFieldError, setFormSummary, showResult, toast, log } = AutoHub;
  const MAX_ATTEMPTS = 3;

  const form = document.getElementById('login-form');
  const userInput = document.getElementById('login-username');
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  const remember = document.getElementById('remember-me');
  const loginBtn = document.getElementById('login-button');
  const summary = document.getElementById('login-error-summary');
  const lockedBanner = document.getElementById('account-locked-banner');
  const attemptOut = document.getElementById('attempt-count');

  /* ---- attempt / lock state (localStorage so it survives a reload) ---- */
  const getAttempts = () => Store.get(KEYS.loginAttempts, 0);
  const setAttempts = (n) => Store.set(KEYS.loginAttempts, n);
  const isLocked = () => getAttempts() >= MAX_ATTEMPTS;

  function refreshLockUI() {
    const attempts = getAttempts();
    attemptOut.textContent = String(attempts);
    const locked = isLocked();
    lockedBanner.classList.toggle('hidden', !locked);
    loginBtn.disabled = locked;
    loginBtn.title = locked ? 'Account locked — unlock it to continue' : 'Login to practice account';
    if (locked) showResult('login-result', 'Account locked: 3 of 3 failed attempts used. Use "Unlock account" to reset.', 'error');
  }

  /* ---- Remember me pre-fill ---- */
  const remembered = Store.get(KEYS.remember, null);
  if (remembered) {
    userInput.value = remembered.username || '';
    emailInput.value = remembered.email || '';
    remember.checked = true;
    showResult('login-result', `Remembered username "${remembered.username}" was restored from localStorage.`, 'info');
  }

  /* ---- Inline validation on blur ---- */
  userInput.addEventListener('blur', () => {
    if (!Validate.required(userInput.value)) setFieldError(userInput, 'Username is required');
    else if (userInput.value.trim().length < 4) setFieldError(userInput, 'Username must be at least 4 characters');
    else setFieldError(userInput, '');
  });
  emailInput.addEventListener('blur', () => {
    if (!Validate.required(emailInput.value)) setFieldError(emailInput, 'Email is required');
    else if (!Validate.email(emailInput.value)) setFieldError(emailInput, 'Enter a valid email address (example: test@example.com)');
    else setFieldError(emailInput, '');
  });
  passInput.addEventListener('blur', () => {
    if (!Validate.required(passInput.value)) setFieldError(passInput, 'Password is required');
    else setFieldError(passInput, '');
  });

  /* ---- Submit ---- */
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();

    if (isLocked()) {
      toast('Account is locked after 3 failed attempts.', 'error', 'Account locked');
      log({ type: 'login-attempt', id: 'login-button', text: 'Login', value: 'locked', result: 'FAIL' });
      return;
    }

    const username = userInput.value.trim();
    const email = emailInput.value.trim();
    const password = passInput.value;
    const errors = [];

    // 1) Empty-field validation
    if (!Validate.required(username)) { setFieldError(userInput, 'Username is required'); errors.push('Username is required'); }
    else setFieldError(userInput, '');
    if (!Validate.required(email)) { setFieldError(emailInput, 'Email is required'); errors.push('Email is required'); }
    else if (!Validate.email(email)) { setFieldError(emailInput, 'Enter a valid email address (example: test@example.com)'); errors.push('Email format is invalid'); }
    else setFieldError(emailInput, '');
    if (!Validate.required(password)) { setFieldError(passInput, 'Password is required'); errors.push('Password is required'); }
    else setFieldError(passInput, '');

    if (errors.length) {
      setFormSummary(summary, errors, 'Login failed — please fix these fields');
      showResult('login-result', `Validation failed: ${errors.length} field error(s).`, 'warning');
      toast(`${errors.length} validation error(s) found.`, 'warning', 'Validation failed');
      log({ type: 'login-attempt', id: 'login-button', text: 'Login', value: `${errors.length} validation errors`, result: 'FAIL' });
      return;
    }
    setFormSummary(summary, []);

    // 2) Loading state — the button is disabled while "processing"
    const original = loginBtn.innerHTML;
    loginBtn.disabled = true;
    loginBtn.setAttribute('aria-busy', 'true');
    loginBtn.innerHTML = '<span class="spinner"></span> Signing in…';
    showResult('login-result', 'Authenticating… (simulated 1.6 second delay)', 'info');
    await AutoHub.delay(1600);
    loginBtn.innerHTML = original;
    loginBtn.removeAttribute('aria-busy');
    loginBtn.disabled = false;

    // 3) Credential checks — demo user + any locally registered user
    const registered = Store.get(KEYS.users, []);
    const account = [DEMO_USER, ...registered].find((u) => u.username === username);

    const fail = (message, field) => {
      setAttempts(getAttempts() + 1);
      refreshLockUI();
      const left = Math.max(0, MAX_ATTEMPTS - getAttempts());
      if (field) setFieldError(field, message);
      setFormSummary(summary, [message], 'Login failed');
      const suffix = isLocked()
        ? ' Account is now locked after 3 failed attempts.'
        : ` ${left} attempt(s) remaining before the account is locked.`;
      showResult('login-result', `${message}.${suffix}`, 'error');
      toast(`${message}.${suffix}`, 'error', 'Login failed');
      log({ type: 'login-attempt', id: 'login-button', text: 'Login', value: message, result: 'FAIL' });
    };

    if (!account) { fail('Invalid username — no practice account found with that username', userInput); return; }
    if (account.email !== email) { fail('Invalid email address for this username', emailInput); return; }
    if (account.password !== password) { fail('Incorrect password', passInput); return; }

    // 4) Success
    setAttempts(0);
    refreshLockUI();
    const session = Session.login(account);
    if (remember.checked) Store.set(KEYS.remember, { username: account.username, email: account.email });
    else Store.remove(KEYS.remember);

    // Seed dashboard notifications for a freshly logged-in user
    if (!Store.get(KEYS.notifications, null)) {
      Store.set(KEYS.notifications, [
        { id: 1, title: 'Welcome to the practice hub', body: 'Start with the Basic Elements module.', unread: true, time: new Date().toISOString() },
        { id: 2, title: 'New challenge available', body: '20 locator challenges are waiting for you.', unread: true, time: new Date().toISOString() },
        { id: 3, title: 'Tip', body: 'Use data-testid attributes for stable locators.', unread: false, time: new Date().toISOString() }
      ]);
    }

    showResult('login-result', `Login successful! Welcome ${session.username}. Redirecting to your dashboard…`, 'success');
    toast('Login successful! Redirecting to your dashboard…', 'success', 'Welcome back');
    log({ type: 'login-attempt', id: 'login-button', text: 'Login', value: `user=${username}`, result: 'PASS' });

    const params = new URLSearchParams(window.location.search);
    const target = params.get('redirect');
    const allowed = ['dashboard', 'profile', 'ecommerce', 'tables'];
    const dest = allowed.includes(target) ? `${target}.html` : 'dashboard.html';
    loginBtn.disabled = true;
    setTimeout(() => { window.location.href = dest; }, 1200);
  });

  /* ---- Reset button ---- */
  form.addEventListener('reset', () => {
    setTimeout(() => {
      [userInput, emailInput, passInput].forEach((i) => setFieldError(i, ''));
      setFormSummary(summary, []);
      showResult('login-result', 'Form reset. All fields are cleared.', 'info');
      toast('Login form reset.', 'info', 'Form reset');
    }, 0);
  });

  /* ---- Forgot password modal ---- */
  document.getElementById('forgot-password-link').addEventListener('click', (ev) => {
    ev.preventDefault();
    AutoHub.openModal('forgot-password-modal');
  });
  document.getElementById('forgot-submit').addEventListener('click', async () => {
    const input = document.getElementById('forgot-email');
    if (!Validate.required(input.value)) { setFieldError(input, 'Email is required'); return; }
    if (!Validate.email(input.value)) { setFieldError(input, 'Enter a valid email address'); return; }
    setFieldError(input, '');
    await AutoHub.withButtonLoading(document.getElementById('forgot-submit'), 1200, 'Sending');
    AutoHub.closeModal('forgot-password-modal');
    toast(`Password reset link simulated for ${input.value}. No email is actually sent.`, 'success', 'Reset link sent');
    showResult('login-result', `Simulated password reset link sent to ${input.value}.`, 'success');
  });

  /* ---- Helper buttons ---- */
  document.getElementById('fill-valid').addEventListener('click', () => {
    userInput.value = DEMO_USER.username;
    emailInput.value = DEMO_USER.email;
    passInput.value = DEMO_USER.password;
    [userInput, emailInput, passInput].forEach((i) => setFieldError(i, ''));
    setFormSummary(summary, []);
    showResult('login-result', 'Valid demo credentials filled. Press Login.', 'info');
    toast('Valid credentials filled in.', 'info');
  });
  document.getElementById('fill-invalid').addEventListener('click', () => {
    userInput.value = 'wronguser';
    emailInput.value = 'wrong@example.com';
    passInput.value = 'WrongPass1!';
    showResult('login-result', 'Invalid credentials filled. Press Login to see the failure path.', 'warning');
    toast('Invalid credentials filled in.', 'warning');
  });
  document.getElementById('clear-fields').addEventListener('click', () => {
    AutoHub.resetForm(form);
    [userInput, emailInput, passInput].forEach((i) => setFieldError(i, ''));
    setFormSummary(summary, []);
    showResult('login-result', 'All fields cleared.', 'info');
  });
  document.getElementById('unlock-account').addEventListener('click', () => {
    setAttempts(0);
    refreshLockUI();
    setFormSummary(summary, []);
    showResult('login-result', 'Account unlocked. Failed attempt counter reset to 0.', 'success');
    toast('Account unlocked — attempt counter reset.', 'success', 'Account unlocked');
  });

  refreshLockUI();

  // Already logged in? Offer a shortcut instead of hiding the practice form.
  if (Session.isLoggedIn()) {
    showResult('login-result', `You are already logged in as ${Session.get().username}. Open the dashboard or log out to practise again.`, 'success');
  }
}

/* ==========================================================================
   REGISTRATION PAGE
   ========================================================================== */
function initRegisterPage() {
  const { Store, KEYS, Validate, setFieldError, setFormSummary, showResult, toast, confirmDialog, Fmt, log, escapeHtml } = AutoHub;

  const form = document.getElementById('registration-form');
  const summary = document.getElementById('register-error-summary');
  const MAX_FILE_BYTES = 1024 * 1024; // 1 MB
  const ALLOWED_TYPES = ['image/png', 'image/jpeg'];

  const f = (id) => document.getElementById(id);
  const fields = {
    first: f('reg-first-name'),
    middle: f('reg-middle-name'),
    last: f('reg-last-name'),
    username: f('reg-username'),
    email: f('reg-email'),
    phone: f('reg-phone'),
    password: f('reg-password'),
    confirm: f('reg-confirm-password'),
    dob: f('reg-dob'),
    country: f('reg-country'),
    state: f('reg-state'),
    city: f('reg-city'),
    pincode: f('reg-pincode'),
    address: f('reg-address'),
    picture: f('reg-profile-picture'),
    terms: f('reg-terms')
  };

  /* ---- Cascading country → state → city ---- */
  AutoHub.initCascade('reg-country', 'reg-state', 'reg-city', () => updateCompletion());

  /* ---- Password strength meter ---- */
  fields.password.addEventListener('input', () => {
    const { level, label } = Validate.strength(fields.password.value);
    const meter = document.getElementById('password-strength');
    meter.className = `strength ${level}`;
    meter.setAttribute('data-strength', level || 'none');
    meter.setAttribute('title', label);
    document.getElementById('password-rules').textContent = label;
  });

  /* ---- Live completion badge ---- */
  function updateCompletion() {
    const required = ['first', 'last', 'username', 'email', 'phone', 'password', 'confirm', 'dob', 'country', 'state', 'city', 'address'];
    let filled = required.filter((k) => String(fields[k].value || '').trim()).length;
    if (form.querySelector('input[name="gender"]:checked')) filled++;
    if (form.querySelector('input[name="skills"]:checked')) filled++;
    if (fields.terms.checked) filled++;
    const total = required.length + 3;
    const pct = Math.round((filled / total) * 100);
    const badge = document.getElementById('form-completion-badge');
    badge.textContent = `${pct}% complete`;
    badge.className = `badge ${pct === 100 ? 'badge-success' : pct > 50 ? 'badge-warning' : 'badge-primary'}`;
  }
  form.addEventListener('input', updateCompletion);
  form.addEventListener('change', updateCompletion);

  /* ---- Field-level validators (reused on blur and on submit) ---- */
  const rules = {
    first: () => {
      const v = fields.first.value.trim();
      if (!v) return 'First name is required';
      if (v.length < 2) return 'First name must be at least 2 characters';
      if (v.length > 20) return 'First name cannot exceed 20 characters';
      if (!/^[A-Za-z ]+$/.test(v)) return 'First name may contain letters and spaces only';
      return '';
    },
    middle: () => {
      const v = fields.middle.value.trim();
      if (v && !/^[A-Za-z ]+$/.test(v)) return 'Middle name may contain letters and spaces only';
      return '';
    },
    last: () => {
      const v = fields.last.value.trim();
      if (!v) return 'Last name is required';
      if (v.length > 20) return 'Last name cannot exceed 20 characters';
      if (!/^[A-Za-z ]+$/.test(v)) return 'Last name may contain letters and spaces only';
      return '';
    },
    username: () => {
      const v = fields.username.value.trim();
      if (!v) return 'Username is required';
      if (!Validate.username(v)) return 'Username must be 4–20 characters using letters, numbers or underscore';
      const exists = Store.get(KEYS.users, []).some((u) => u.username.toLowerCase() === v.toLowerCase());
      if (exists || v.toLowerCase() === AutoHub.DEMO_USER.username) return 'This username is already taken — choose another';
      return '';
    },
    email: () => {
      const v = fields.email.value.trim();
      if (!v) return 'Email is required';
      if (!Validate.email(v)) return 'Enter a valid email address (example: name@example.com)';
      return '';
    },
    phone: () => {
      const v = fields.phone.value.trim();
      if (!v) return 'Phone number is required';
      if (!/^\d+$/.test(v)) return 'Phone number may contain digits only';
      if (v.length !== 10) return 'Phone number must be exactly 10 digits';
      if (!Validate.phone(v)) return 'Phone number must start with 6, 7, 8 or 9';
      return '';
    },
    password: () => {
      const v = fields.password.value;
      if (!v) return 'Password is required';
      if (v.length < 8) return 'Password must be at least 8 characters';
      if (!Validate.password(v)) return 'Weak password — add upper case, lower case, a number and a special character';
      return '';
    },
    confirm: () => {
      const v = fields.confirm.value;
      if (!v) return 'Confirm password is required';
      if (v !== fields.password.value) return 'Password and confirm password do not match';
      return '';
    },
    dob: () => {
      const v = fields.dob.value;
      if (!v) return 'Date of birth is required';
      if (new Date(v) > new Date()) return 'Date of birth cannot be in the future';
      if (!Validate.minAge(v, 18)) return 'You must be at least 18 years old to register';
      return '';
    },
    country: () => (fields.country.value ? '' : 'Country is required'),
    state: () => (fields.state.value ? '' : 'State is required'),
    city: () => (fields.city.value ? '' : 'City is required'),
    pincode: () => {
      const v = fields.pincode.value.trim();
      if (v && !Validate.pincode(v)) return 'Postal code must be 5 or 6 digits';
      return '';
    },
    address: () => {
      const v = fields.address.value.trim();
      if (!v) return 'Address is required';
      if (v.length < 10) return 'Address must be at least 10 characters';
      if (v.length > 200) return 'Address cannot exceed 200 characters';
      return '';
    }
  };

  Object.entries(rules).forEach(([key, rule]) => {
    fields[key].addEventListener('blur', () => setFieldError(fields[key], rule()));
  });

  /* ---- Profile picture validation + preview ---- */
  let pictureError = '';
  fields.picture.addEventListener('change', () => {
    const list = document.getElementById('profile-picture-preview');
    list.innerHTML = '';
    pictureError = '';
    setFieldError(fields.picture, '');
    const file = fields.picture.files[0];
    if (!file) return;

    const nameOk = /\.(png|jpe?g)$/i.test(file.name);
    if (!ALLOWED_TYPES.includes(file.type) && !nameOk) {
      pictureError = `Invalid file type "${file.type || file.name.split('.').pop()}" — only JPG, JPEG and PNG images are allowed`;
    } else if (file.size > MAX_FILE_BYTES) {
      pictureError = `File is too large (${Fmt.bytes(file.size)}). Maximum allowed size is 1 MB`;
    }

    if (pictureError) {
      setFieldError(fields.picture, pictureError);
      toast(pictureError, 'error', 'File rejected');
      log({ type: 'file-validation', id: 'reg-profile-picture', text: file.name, value: Fmt.bytes(file.size), result: 'FAIL' });
      fields.picture.value = '';
      return;
    }

    const item = document.createElement('li');
    item.className = 'file-item';
    item.setAttribute('data-testid', 'profile-picture-item');
    item.innerHTML = `
      <span class="f-ico">${escapeHtml(file.name.split('.').pop())}</span>
      <div class="f-meta">
        <div class="f-name" data-testid="profile-picture-name">${escapeHtml(file.name)}</div>
        <div class="f-size" data-testid="profile-picture-size">${Fmt.bytes(file.size)} · ${escapeHtml(file.type || 'unknown type')}</div>
      </div>
      <button class="btn btn-xs btn-secondary" type="button" data-testid="profile-picture-remove">Remove</button>`;
    list.appendChild(item);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = document.createElement('img');
      img.className = 'preview';
      img.src = ev.target.result;
      img.alt = `Preview of ${file.name}`;
      img.setAttribute('data-testid', 'profile-picture-image');
      item.insertBefore(img, item.firstChild);
    };
    reader.readAsDataURL(file);

    item.querySelector('button').addEventListener('click', () => {
      fields.picture.value = '';
      list.innerHTML = '';
      toast('Profile picture removed.', 'info');
    });

    toast(`${file.name} accepted (${Fmt.bytes(file.size)}).`, 'success', 'File accepted');
    log({ type: 'file-validation', id: 'reg-profile-picture', text: file.name, value: Fmt.bytes(file.size), result: 'PASS' });
  });

  /* ---- Submit ---- */
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];

    Object.entries(rules).forEach(([key, rule]) => {
      const msg = rule();
      setFieldError(fields[key], msg);
      if (msg) errors.push(msg);
    });

    const gender = form.querySelector('input[name="gender"]:checked');
    const genderErr = document.getElementById('reg-gender-error');
    if (!gender) { genderErr.textContent = 'Please select a gender'; errors.push('Please select a gender'); }
    else genderErr.textContent = '';

    const skills = Array.from(form.querySelectorAll('input[name="skills"]:checked')).map((c) => c.value);
    const skillsErr = document.getElementById('reg-skills-error');
    if (!skills.length) { skillsErr.textContent = 'Select at least one automation skill'; errors.push('Select at least one automation skill'); }
    else skillsErr.textContent = '';

    const termsErr = document.getElementById('reg-terms-error');
    if (!fields.terms.checked) {
      termsErr.textContent = 'You must accept the Terms and Conditions to continue';
      errors.push('Terms and Conditions not accepted');
    } else termsErr.textContent = '';

    if (pictureError) errors.push(pictureError);

    if (errors.length) {
      setFormSummary(summary, errors, 'Registration failed — please correct the following');
      showResult('registration-result', `Registration failed with ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) found. See the summary at the top of the form.`, 'error', 'Validation failed');
      log({ type: 'form-submit', id: 'registration-submit', text: 'Submit registration', value: `${errors.length} errors`, result: 'FAIL' });
      return;
    }

    setFormSummary(summary, []);
    await AutoHub.withButtonLoading(document.getElementById('registration-submit'), 1500, 'Creating account');

    const users = Store.get(KEYS.users, []);
    const userId = `USR${String(1000 + users.length + 1)}`;
    const record = {
      userId,
      firstName: fields.first.value.trim(),
      middleName: fields.middle.value.trim(),
      lastName: fields.last.value.trim(),
      fullName: [fields.first.value.trim(), fields.middle.value.trim(), fields.last.value.trim()].filter(Boolean).join(' '),
      username: fields.username.value.trim(),
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      password: fields.password.value,        // demo only — a real site never stores plain text
      dob: fields.dob.value,
      gender: gender.value,
      skills,
      country: fields.country.value,
      state: fields.state.value,
      city: fields.city.value,
      pincode: fields.pincode.value.trim(),
      address: fields.address.value.trim(),
      profilePicture: fields.picture.files[0]?.name || '(not uploaded)',
      newsletter: document.getElementById('reg-newsletter').checked,
      role: 'QA Practice User',
      registeredAt: new Date().toISOString()
    };
    users.push(record);
    Store.set(KEYS.users, users);

    // Success modal summary (password is never displayed)
    document.getElementById('registration-summary-body').innerHTML = [
      ['User ID', record.userId],
      ['Full name', record.fullName],
      ['Username', record.username],
      ['Email', record.email],
      ['Phone', record.phone],
      ['Date of birth', Fmt.date(record.dob)],
      ['Gender', record.gender],
      ['Skills', record.skills.join(', ')],
      ['Location', `${record.city}, ${record.state}, ${record.country}`],
      ['Profile picture', record.profilePicture],
      ['Password', '******** (never displayed or logged)']
    ].map(([k, v]) => `<tr><th style="width:38%">${escapeHtml(k)}</th><td data-testid="summary-${k.toLowerCase().replace(/\s+/g, '-')}">${escapeHtml(v)}</td></tr>`).join('');

    AutoHub.openModal('registration-success-modal');
    showResult('registration-result', `Registration successful. User ID ${userId} created and stored in localStorage. You can now log in with this username.`, 'success');
    toast(`Registration successful! Your user ID is ${userId}.`, 'success', 'Account created');
    log({ type: 'form-submit', id: 'registration-submit', text: 'Submit registration', value: `userId=${userId}`, result: 'PASS' });

    AutoHub.resetForm(form);
    document.getElementById('profile-picture-preview').innerHTML = '';
    document.getElementById('password-strength').className = 'strength';
    fields.state.disabled = true;
    fields.city.disabled = true;
    Object.values(fields).forEach((i) => i.classList.remove('is-valid', 'is-invalid'));
    updateCompletion();
    renderUsers();
  });

  /* ---- Reset with confirmation ---- */
  document.getElementById('registration-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset the registration form?',
      message: 'Every field you have filled in will be cleared. This cannot be undone.',
      confirmText: 'Yes, reset the form',
      cancelText: 'No, keep my data',
      type: 'warning'
    });
    if (!ok) {
      showResult('registration-result', 'Reset cancelled — your data is unchanged.', 'info');
      toast('Reset cancelled.', 'info');
      return;
    }
    AutoHub.resetForm(form);
    Object.values(fields).forEach((i) => { setFieldError(i, ''); i.classList.remove('is-valid'); });
    document.getElementById('reg-gender-error').textContent = '';
    document.getElementById('reg-skills-error').textContent = '';
    document.getElementById('reg-terms-error').textContent = '';
    document.getElementById('profile-picture-preview').innerHTML = '';
    document.getElementById('password-strength').className = 'strength';
    setFormSummary(summary, []);
    fields.state.disabled = true;
    fields.city.disabled = true;
    updateCompletion();
    showResult('registration-result', 'Form has been reset. All fields are empty.', 'info');
    toast('Registration form reset.', 'success', 'Form reset');
  });

  /* ---- Auto-fill valid demo data ---- */
  document.getElementById('registration-fill').addEventListener('click', () => {
    fields.first.value = 'Anjali';
    fields.middle.value = 'R';
    fields.last.value = 'Krishnan';
    fields.username.value = `qa_user_${Math.floor(Math.random() * 900 + 100)}`;
    fields.email.value = `qa.user${Math.floor(Math.random() * 900 + 100)}@example.com`;
    fields.phone.value = '9876543210';
    fields.password.value = 'Practice@2026';
    fields.confirm.value = 'Practice@2026';
    fields.dob.value = '1996-04-18';
    document.getElementById('gender-female').checked = true;
    document.getElementById('skill-selenium').checked = true;
    document.getElementById('skill-playwright').checked = true;
    fields.country.value = 'India';
    fields.country.dispatchEvent(new Event('change'));
    fields.state.value = 'Tamil Nadu';
    fields.state.dispatchEvent(new Event('change'));
    fields.city.value = 'Chennai';
    fields.pincode.value = '600042';
    fields.address.value = '12/4, Anna Salai, Guindy, Chennai';
    fields.terms.checked = true;
    fields.password.dispatchEvent(new Event('input'));
    updateCompletion();
    setFormSummary(summary, []);
    Object.values(fields).forEach((i) => setFieldError(i, ''));
    showResult('registration-result', 'Valid demo data filled in. Press "Submit registration".', 'info');
    toast('Form filled with valid demo data.', 'info');
  });

  /* ---- Registered users table ---- */
  function renderUsers() {
    const body = document.getElementById('registered-users-body');
    const users = Store.get(KEYS.users, []);
    body.innerHTML = users.length
      ? users.map((u) => `<tr data-testid="user-row-${escapeHtml(u.username)}">
          <td>${escapeHtml(u.userId)}</td><td>${escapeHtml(u.fullName)}</td>
          <td>${escapeHtml(u.username)}</td><td>${escapeHtml(u.email)}</td>
          <td>${escapeHtml(u.city)}</td><td>${Fmt.dateTime(u.registeredAt)}</td></tr>`).join('')
      : `<tr><td colspan="6" class="text-center text-muted" data-testid="no-users-row">No practice users registered yet.</td></tr>`;
  }
  document.getElementById('clear-users').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Delete all registered practice users?',
      message: 'Every account stored in localStorage (ath_registered_users) will be removed. The built-in testuser account is not affected.',
      confirmText: 'Delete all',
      type: 'danger'
    });
    if (!ok) { toast('Delete cancelled.', 'info'); return; }
    Store.remove(KEYS.users);
    renderUsers();
    toast('All registered practice users deleted.', 'success', 'Users cleared');
  });

  renderUsers();
  updateCompletion();
}

/* ==========================================================================
   FORMS PAGE — six independent forms
   ========================================================================== */
function initFormsPage() {
  const { Store, KEYS, Validate, setFieldError, setFormSummary, showResult, toast, log, escapeHtml, Fmt } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* A form.reset() fired straight after a successful submit would overwrite the
     success message with "form reset". These helpers keep the success text
     visible while still running the reset clean-up. */
  const quietResets = new Set();
  const resetQuietly = (form, key) => { quietResets.add(key); AutoHub.resetForm(form); };
  const consumedQuietReset = (key) => quietResets.delete(key);

  /* ====================== 1. CONTACT FORM ====================== */
  const contactForm = g('contact-form');
  const SUBJECTS = [
    'Automation framework design', 'Locator strategy help', 'Waits and synchronisation',
    'Login automation issue', 'Dropdown handling', 'Table data validation',
    'File upload automation', 'iFrame switching', 'Shadow DOM elements',
    'Alert and popup handling', 'Cross browser testing', 'Accessibility testing'
  ];

  // Auto-suggest for the subject field
  const subjInput = g('contact-subject');
  const subjList = g('subject-suggestions');
  let highlighted = -1;
  function renderSuggestions() {
    const term = subjInput.value.trim().toLowerCase();
    const matches = term ? SUBJECTS.filter((s) => s.toLowerCase().includes(term)) : SUBJECTS.slice(0, 6);
    subjList.innerHTML = matches.length
      ? matches.map((m, i) => `<li role="option" data-index="${i}" data-value="${escapeHtml(m)}"
          data-testid="subject-option-${i}">${escapeHtml(m)}</li>`).join('')
      : '<li class="text-muted" style="cursor:default" data-testid="subject-no-match">No matching subject</li>';
    subjList.classList.add('open');
    subjInput.setAttribute('aria-expanded', 'true');
    highlighted = -1;
  }
  subjInput.addEventListener('input', renderSuggestions);
  subjInput.addEventListener('focus', renderSuggestions);
  subjList.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-value]');
    if (!li) return;
    subjInput.value = li.getAttribute('data-value');
    subjList.classList.remove('open');
    subjInput.setAttribute('aria-expanded', 'false');
    setFieldError(subjInput, '');
    log({ type: 'autosuggest-select', id: 'contact-subject', text: 'Subject', value: subjInput.value, result: 'PASS' });
  });
  subjInput.addEventListener('keydown', (ev) => {
    const items = Array.from(subjList.querySelectorAll('li[data-value]'));
    if (!items.length) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      highlighted = ev.key === 'ArrowDown'
        ? (highlighted + 1) % items.length
        : (highlighted - 1 + items.length) % items.length;
      items.forEach((it, i) => it.classList.toggle('highlighted', i === highlighted));
    } else if (ev.key === 'Enter' && highlighted > -1) {
      ev.preventDefault();
      items[highlighted].click();
    } else if (ev.key === 'Escape') {
      subjList.classList.remove('open');
      subjInput.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#subject-autosuggest')) {
      subjList.classList.remove('open');
      subjInput.setAttribute('aria-expanded', 'false');
    }
  });

  // Draft persistence in localStorage
  const draftFields = ['contact-name', 'contact-email', 'contact-phone', 'contact-subject', 'contact-message'];
  function saveDraft() {
    const draft = {};
    draftFields.forEach((id) => { draft[id] = g(id).value; });
    Store.set(KEYS.formDraft, draft);
  }
  function loadDraft() {
    const draft = Store.get(KEYS.formDraft, null);
    if (!draft) return;
    draftFields.forEach((id) => { if (draft[id] !== undefined) g(id).value = draft[id]; });
    showResult('contact-result', 'A saved draft was restored from localStorage (ath_form_draft).', 'info');
  }
  draftFields.forEach((id) => g(id).addEventListener('input', saveDraft));
  loadDraft();
  AutoHub.initCharCounters(document);

  g('contact-clear-draft').addEventListener('click', () => {
    Store.remove(KEYS.formDraft);
    showResult('contact-result', 'Saved draft removed from localStorage.', 'info');
    toast('Contact form draft cleared.', 'info');
  });

  const contactRules = {
    'contact-name': (v) => (!v.trim() ? 'Full name is required' : v.trim().length < 3 ? 'Full name must be at least 3 characters' : ''),
    'contact-email': (v) => (!v.trim() ? 'Email is required' : !Validate.email(v) ? 'Enter a valid email address' : ''),
    'contact-phone': (v) => (v.trim() && !Validate.phone(v) ? 'Enter a valid 10-digit mobile number starting with 6-9' : ''),
    'contact-subject': (v) => (!v.trim() ? 'Subject is required' : ''),
    'contact-message': (v) => (!v.trim() ? 'Message is required' : v.trim().length < 20 ? `Message must be at least 20 characters (currently ${v.trim().length})` : '')
  };
  Object.keys(contactRules).forEach((id) => {
    g(id).addEventListener('blur', () => setFieldError(g(id), contactRules[id](g(id).value)));
  });

  contactForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];
    Object.keys(contactRules).forEach((id) => {
      const msg = contactRules[id](g(id).value);
      setFieldError(g(id), msg);
      if (msg) errors.push(msg);
    });
    if (errors.length) {
      setFormSummary(g('contact-error-summary'), errors);
      showResult('contact-result', `Message not sent — ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) in the contact form.`, 'error', 'Validation failed');
      return;
    }
    setFormSummary(g('contact-error-summary'), []);
    await AutoHub.withButtonLoading(g('contact-submit'), 1200, 'Sending');
    const ticket = `TCK-${Math.floor(Math.random() * 9000 + 1000)}`;
    showResult('contact-result', `Message sent successfully. Reference number: ${ticket}. Our practice team will never actually reply :)`, 'success');
    toast(`Message sent. Reference ${ticket}.`, 'success', 'Message sent');
    renderPreview('contact-preview', 'Submitted contact form data', {
      'Reference': ticket,
      'Full name': g('contact-name').value,
      'Email': g('contact-email').value,
      'Phone': g('contact-phone').value || '(not provided)',
      'Subject': g('contact-subject').value,
      'Priority': g('contact-priority').value,
      'Response via': (contactForm.querySelector('input[name="responseVia"]:checked') || {}).value,
      'Send copy': g('contact-copy').checked ? 'Yes' : 'No',
      'Message': g('contact-message').value
    });
    log({ type: 'form-submit', id: 'contact-submit', text: 'Send message', value: ticket, result: 'PASS' });
    Store.remove(KEYS.formDraft);
    resetQuietly(contactForm, 'contact');
    AutoHub.initCharCounters(document);
  });
  contactForm.addEventListener('reset', () => setTimeout(() => {
    Object.keys(contactRules).forEach((id) => setFieldError(g(id), ''));
    setFormSummary(g('contact-error-summary'), []);
    if (!consumedQuietReset('contact')) showResult('contact-result', 'Contact form reset.', 'info');
  }, 0));

  /* ====================== 2. EMPLOYEE FORM ====================== */
  const MANAGERS = {
    QA: ['Priya Sharma (QA Lead)', 'Rahul Verma (QA Manager)'],
    Engineering: ['Vikram Nair (Engineering Manager)', 'Sara Ali (Tech Lead)'],
    Product: ['Neha Gupta (Product Manager)'],
    Finance: ['Arun Kumar (Finance Head)'],
    'Human Resources': ['Meera Raj (HR Manager)', 'John Mathew (HR Partner)']
  };
  const employeeForm = g('employee-form');
  const deptSelect = g('employee-department');
  const mgrSelect = g('employee-manager');

  deptSelect.addEventListener('change', () => {
    const list = MANAGERS[deptSelect.value] || [];
    mgrSelect.innerHTML = list.length
      ? `<option value="">-- Select manager --</option>${list.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}`
      : '<option value="">-- Select department first --</option>';
    mgrSelect.disabled = list.length === 0;
    setFieldError(mgrSelect, '');
  });

  const employeeRules = {
    'employee-id': (v) => (!v.trim() ? 'Employee ID is required' : !/^EMP\d{4}$/.test(v.trim()) ? 'Employee ID must match the format EMP1001' : ''),
    'employee-name': (v) => (!v.trim() ? 'Employee name is required' : v.trim().length < 3 ? 'Employee name must be at least 3 characters' : ''),
    'employee-department': (v) => (!v ? 'Department is required' : ''),
    'employee-manager': (v) => (!v ? 'Reporting manager is required' : ''),
    'employee-salary': (v) => {
      if (!v) return 'Annual salary is required';
      const n = Number(v);
      if (Number.isNaN(n)) return 'Salary must be a number';
      if (n < 20000) return 'Salary cannot be below 20,000';
      if (n > 500000) return 'Salary cannot exceed 500,000';
      return '';
    },
    'employee-joining-date': (v) => {
      if (!v) return 'Joining date is required';
      const d = new Date(v);
      const min = new Date('2000-01-01');
      if (d < min) return 'Joining date cannot be before 01 Jan 2000';
      const max = new Date(); max.setMonth(max.getMonth() + 3);
      if (d > max) return 'Joining date cannot be more than 3 months in the future';
      return '';
    }
  };
  Object.keys(employeeRules).forEach((id) => {
    g(id).addEventListener('blur', () => setFieldError(g(id), employeeRules[id](g(id).value)));
  });

  function collectEmployee() {
    return {
      'Employee ID': g('employee-id').value.trim(),
      'Employee name': g('employee-name').value.trim(),
      'Department': deptSelect.value,
      'Reporting manager': mgrSelect.value,
      'Annual salary': Fmt.money(g('employee-salary').value),
      'Joining date': Fmt.date(g('employee-joining-date').value),
      'Experience (years)': g('employee-experience').value,
      'Employment type': (employeeForm.querySelector('input[name="employmentType"]:checked') || {}).value || '',
      'Remote': g('employee-remote').checked ? 'Yes' : 'No'
    };
  }

  employeeForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const errors = [];
    Object.keys(employeeRules).forEach((id) => {
      const msg = employeeRules[id](g(id).value);
      setFieldError(g(id), msg);
      if (msg) errors.push(msg);
    });
    const type = employeeForm.querySelector('input[name="employmentType"]:checked');
    const typeErr = g('employee-employmentType-error');
    if (!type) { typeErr.textContent = 'Employment type is required'; errors.push('Employment type is required'); }
    else typeErr.textContent = '';

    if (errors.length) {
      setFormSummary(g('employee-error-summary'), errors);
      showResult('employee-result', `Employee not saved — ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) in the employee form.`, 'error', 'Validation failed');
      return;
    }
    setFormSummary(g('employee-error-summary'), []);

    // Confirmation modal before the final save
    const data = collectEmployee();
    g('employee-confirm-body').innerHTML = Object.entries(data)
      .map(([k, v]) => `<tr><th style="width:42%">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('');
    AutoHub.openModal('employee-confirm-modal');
    showResult('employee-result', 'Waiting for confirmation in the modal dialog…', 'info');
  });

  g('employee-confirm-save').addEventListener('click', async () => {
    await AutoHub.withButtonLoading(g('employee-confirm-save'), 1100, 'Saving');
    AutoHub.closeModal('employee-confirm-modal');
    const data = collectEmployee();
    showResult('employee-result', `Employee ${data['Employee ID']} (${data['Employee name']}) saved successfully.`, 'success');
    toast(`Employee ${data['Employee ID']} saved.`, 'success', 'Employee saved');
    renderPreview('employee-preview', 'Saved employee record', data);
    log({ type: 'form-submit', id: 'employee-confirm-save', text: 'Confirm & save', value: data['Employee ID'], result: 'PASS' });
    resetQuietly(employeeForm, 'employee');
    mgrSelect.disabled = true;
    mgrSelect.innerHTML = '<option value="">-- Select department first --</option>';
    AutoHub.initRangeOutputs(document);
  });

  employeeForm.addEventListener('reset', () => setTimeout(() => {
    Object.keys(employeeRules).forEach((id) => setFieldError(g(id), ''));
    g('employee-employmentType-error').textContent = '';
    setFormSummary(g('employee-error-summary'), []);
    mgrSelect.disabled = true;
    mgrSelect.innerHTML = '<option value="">-- Select department first --</option>';
    if (!consumedQuietReset('employee')) showResult('employee-result', 'Employee form reset.', 'info');
  }, 0));

  /* ====================== 3. FEEDBACK FORM ====================== */
  const feedbackForm = g('feedback-form');
  feedbackForm.querySelectorAll('input[name="rating"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const low = Number(radio.value) <= 2;
      g('feedback-issue-wrap').classList.toggle('hidden', !low);
      if (low) toast('Low rating selected — the "What went wrong?" field is now required.', 'warning', 'Conditional field');
      log({ type: 'conditional-field', id: 'feedback-issue-wrap', text: 'What went wrong?', value: low ? 'shown' : 'hidden', result: 'PASS' });
    });
  });

  feedbackForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];
    const module = g('feedback-module');
    if (!module.value) { setFieldError(module, 'Select the module you are reviewing'); errors.push('Module is required'); }
    else setFieldError(module, '');

    const rating = feedbackForm.querySelector('input[name="rating"]:checked');
    const ratingErr = g('feedback-rating-error');
    if (!rating) { ratingErr.textContent = 'Please select an overall rating'; errors.push('Overall rating is required'); }
    else ratingErr.textContent = '';

    const issue = g('feedback-issue');
    if (rating && Number(rating.value) <= 2 && !issue.value.trim()) {
      setFieldError(issue, 'Please tell us what went wrong (required for ratings 1–2)');
      errors.push('Issue description is required for low ratings');
    } else setFieldError(issue, '');

    if (errors.length) {
      setFormSummary(g('feedback-error-summary'), errors);
      showResult('feedback-result', `Feedback not submitted — ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) in the feedback form.`, 'error', 'Validation failed');
      return;
    }
    setFormSummary(g('feedback-error-summary'), []);
    await AutoHub.withButtonLoading(g('feedback-submit'), 1000, 'Submitting');
    const topics = Array.from(g('feedback-topics').selectedOptions).map((o) => o.value);
    showResult('feedback-result', `Thank you! Feedback for the ${module.value} module was recorded with a ${rating.value}-star rating.`, 'success');
    toast('Feedback submitted successfully.', 'success', 'Thank you');
    renderPreview('feedback-preview', 'Submitted feedback', {
      'Name': g('feedback-name').value || '(anonymous)',
      'Module': module.value,
      'Rating': `${rating.value} / 5`,
      'Issue': issue.value || '(none)',
      'Topics practised': topics.length ? topics.join(', ') : '(none selected)',
      'NPS score': `${g('feedback-nps').value} / 10`,
      'Comments': g('feedback-comments').value || '(none)'
    });
    log({ type: 'form-submit', id: 'feedback-submit', text: 'Submit feedback', value: `${rating.value} stars`, result: 'PASS' });
    resetQuietly(feedbackForm, 'feedback');
    g('feedback-issue-wrap').classList.add('hidden');
    AutoHub.initRangeOutputs(document);
  });
  feedbackForm.addEventListener('reset', () => setTimeout(() => {
    setFormSummary(g('feedback-error-summary'), []);
    g('feedback-rating-error').textContent = '';
    setFieldError(g('feedback-module'), '');
    setFieldError(g('feedback-issue'), '');
    g('feedback-issue-wrap').classList.add('hidden');
    if (!consumedQuietReset('feedback')) showResult('feedback-result', 'Feedback form reset.', 'info');
  }, 0));

  /* ====================== 4. ADDRESS FORM ====================== */
  const addressForm = g('address-form');
  AutoHub.initCascade('address-country', 'address-state', 'address-city');

  const sameCheck = g('address-same');
  sameCheck.addEventListener('change', () => {
    g('shipping-block').classList.toggle('hidden', sameCheck.checked);
    toast(sameCheck.checked ? 'Shipping address will copy the billing address.' : 'Separate shipping address fields are now visible.', 'info');
  });

  addressForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];
    const checks = [
      ['address-line1', (v) => (!v.trim() ? 'Address line 1 is required' : '')],
      ['address-country', (v) => (!v ? 'Country is required' : '')],
      ['address-state', (v) => (!v ? 'State is required' : '')],
      ['address-city', (v) => (!v ? 'City is required' : '')],
      ['address-postal', (v) => (!v.trim() ? 'Postal code is required' : !Validate.pincode(v) ? 'Postal code must be 5 or 6 digits' : '')]
    ];
    checks.forEach(([id, rule]) => {
      const msg = rule(g(id).value);
      setFieldError(g(id), msg);
      if (msg) errors.push(msg);
    });
    if (!sameCheck.checked) {
      [['shipping-line1', 'Shipping address line 1 is required'], ['shipping-city', 'Shipping city is required']]
        .forEach(([id, msg]) => {
          const bad = !g(id).value.trim();
          setFieldError(g(id), bad ? msg : '');
          if (bad) errors.push(msg);
        });
    }
    if (errors.length) {
      setFormSummary(g('address-error-summary'), errors);
      showResult('address-result', `Address not saved — ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) in the address form.`, 'error', 'Validation failed');
      return;
    }
    setFormSummary(g('address-error-summary'), []);
    await AutoHub.withButtonLoading(g('address-submit'), 900, 'Saving');
    showResult('address-result', 'Address saved successfully.', 'success');
    toast('Address saved.', 'success', 'Address saved');
    renderPreview('address-preview', 'Saved address', {
      'Address line 1': g('address-line1').value,
      'Address line 2': g('address-line2').value || '(empty)',
      'Country': g('address-country').value,
      'State': g('address-state').value,
      'City': g('address-city').value,
      'Postal code': g('address-postal').value,
      'Shipping same as billing': sameCheck.checked ? 'Yes' : 'No',
      'Shipping line 1': sameCheck.checked ? g('address-line1').value : g('shipping-line1').value,
      'Shipping city': sameCheck.checked ? g('address-city').value : g('shipping-city').value
    });
    log({ type: 'form-submit', id: 'address-submit', text: 'Save address', value: g('address-city').value, result: 'PASS' });
  });
  addressForm.addEventListener('reset', () => setTimeout(() => {
    ['address-line1', 'address-country', 'address-state', 'address-city', 'address-postal', 'shipping-line1', 'shipping-city']
      .forEach((id) => setFieldError(g(id), ''));
    setFormSummary(g('address-error-summary'), []);
    g('address-state').disabled = true;
    g('address-city').disabled = true;
    g('shipping-block').classList.add('hidden');
    showResult('address-result', 'Address form reset.', 'info');
  }, 0));

  /* ====================== 5. PAYMENT DEMO FORM ====================== */
  const paymentForm = g('payment-form');
  const VALID_CARD = '4111111111111111';

  function applyMethod() {
    const method = (paymentForm.querySelector('input[name="method"]:checked') || {}).value || 'card';
    ['card-number-wrap', 'card-name-wrap', 'card-expiry-wrap', 'card-cvv-wrap']
      .forEach((id) => g(id).classList.toggle('hidden', method !== 'card'));
    g('upi-wrap').classList.toggle('hidden', method !== 'upi');
    g('netbanking-wrap').classList.toggle('hidden', method !== 'netbanking');
  }
  paymentForm.querySelectorAll('input[name="method"]').forEach((r) => r.addEventListener('change', () => {
    applyMethod();
    toast(`Payment method changed to ${r.value}. The visible fields changed too.`, 'info', 'Conditional fields');
  }));
  applyMethod();

  // Format the card number as the user types (space every 4 digits)
  g('payment-card-number').addEventListener('input', (ev) => {
    const digits = ev.target.value.replace(/\D/g, '').slice(0, 16);
    ev.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
  });
  g('payment-expiry').addEventListener('input', (ev) => {
    const digits = ev.target.value.replace(/\D/g, '').slice(0, 4);
    ev.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });

  paymentForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];
    const method = (paymentForm.querySelector('input[name="method"]:checked') || {}).value;

    if (method === 'card') {
      const num = g('payment-card-number').value.replace(/\s/g, '');
      if (!num) { setFieldError(g('payment-card-number'), 'Card number is required'); errors.push('Card number is required'); }
      else if (num.length !== 16) { setFieldError(g('payment-card-number'), 'Card number must be 16 digits'); errors.push('Card number must be 16 digits'); }
      else if (num !== VALID_CARD) { setFieldError(g('payment-card-number'), 'Card declined — only the fictional test card 4111 1111 1111 1111 is accepted'); errors.push('Card declined by the demo gateway'); }
      else setFieldError(g('payment-card-number'), '');

      const name = g('payment-card-name').value.trim();
      if (!name) { setFieldError(g('payment-card-name'), 'Name on card is required'); errors.push('Name on card is required'); }
      else setFieldError(g('payment-card-name'), '');

      const exp = g('payment-expiry').value.trim();
      if (!exp) { setFieldError(g('payment-expiry'), 'Expiry date is required'); errors.push('Expiry date is required'); }
      else if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) { setFieldError(g('payment-expiry'), 'Expiry must use the MM/YY format'); errors.push('Expiry format is invalid'); }
      else {
        const [mm, yy] = exp.split('/').map(Number);
        const expiryDate = new Date(2000 + yy, mm, 0);
        if (expiryDate < new Date()) { setFieldError(g('payment-expiry'), 'Card has expired'); errors.push('Card has expired'); }
        else setFieldError(g('payment-expiry'), '');
      }

      const cvv = g('payment-cvv').value;
      if (!cvv) { setFieldError(g('payment-cvv'), 'CVV is required'); errors.push('CVV is required'); }
      else if (!/^\d{3}$/.test(cvv)) { setFieldError(g('payment-cvv'), 'CVV must be exactly 3 digits'); errors.push('CVV must be 3 digits'); }
      else setFieldError(g('payment-cvv'), '');
    } else if (method === 'upi') {
      const upi = g('payment-upi').value.trim();
      if (!upi) { setFieldError(g('payment-upi'), 'UPI ID is required'); errors.push('UPI ID is required'); }
      else if (!/^[\w.-]{3,}@[a-zA-Z]{3,}$/.test(upi)) { setFieldError(g('payment-upi'), 'UPI ID must look like name@bank'); errors.push('UPI ID format is invalid'); }
      else setFieldError(g('payment-upi'), '');
    } else {
      const bank = g('payment-bank').value;
      if (!bank) { setFieldError(g('payment-bank'), 'Please select a demo bank'); errors.push('Bank selection is required'); }
      else setFieldError(g('payment-bank'), '');
    }

    const amount = Number(g('payment-amount').value);
    if (!g('payment-amount').value) { setFieldError(g('payment-amount'), 'Amount is required'); errors.push('Amount is required'); }
    else if (amount <= 0) { setFieldError(g('payment-amount'), 'Amount must be greater than 0'); errors.push('Amount must be greater than 0'); }
    else if (amount > 10000) { setFieldError(g('payment-amount'), 'Amount cannot exceed 10,000 in this demo'); errors.push('Amount exceeds the demo limit'); }
    else setFieldError(g('payment-amount'), '');

    const termsErr = g('payment-terms-error');
    if (!g('payment-terms').checked) { termsErr.textContent = 'Please confirm that you understand this is a simulated payment'; errors.push('Simulation acknowledgement is required'); }
    else termsErr.textContent = '';

    if (errors.length) {
      setFormSummary(g('payment-error-summary'), errors);
      showResult('payment-result', `Payment failed — ${errors.length} validation error(s).`, 'error');
      toast(`Payment rejected: ${errors[0]}.`, 'error', 'Payment failed');
      log({ type: 'payment', id: 'payment-submit', text: 'Pay (simulated)', value: `${errors.length} errors`, result: 'FAIL' });
      return;
    }
    setFormSummary(g('payment-error-summary'), []);
    await AutoHub.withButtonLoading(g('payment-submit'), 1800, 'Processing payment');
    const txn = `TXN${Date.now().toString().slice(-8)}`;
    showResult('payment-result', `Payment of ${Fmt.money(amount)} approved (simulated). Transaction reference: ${txn}.`, 'success');
    toast(`Simulated payment approved. Reference ${txn}.`, 'success', 'Payment approved');
    renderPreview('payment-preview', 'Simulated transaction receipt', {
      'Transaction reference': txn,
      'Method': method,
      'Amount': Fmt.money(amount),
      'Card number': method === 'card' ? `**** **** **** ${g('payment-card-number').value.slice(-4)}` : '(not applicable)',
      'Name on card': method === 'card' ? g('payment-card-name').value : '(not applicable)',
      'UPI ID': method === 'upi' ? g('payment-upi').value : '(not applicable)',
      'Bank': method === 'netbanking' ? g('payment-bank').value : '(not applicable)',
      'CVV': '*** (never stored or logged)',
      'Status': 'APPROVED (simulated)'
    });
    log({ type: 'payment', id: 'payment-submit', text: 'Pay (simulated)', value: txn, result: 'PASS' });
    resetQuietly(paymentForm, 'payment');
    applyMethod();
  });
  paymentForm.addEventListener('reset', () => setTimeout(() => {
    ['payment-card-number', 'payment-card-name', 'payment-expiry', 'payment-cvv', 'payment-upi', 'payment-bank', 'payment-amount']
      .forEach((id) => setFieldError(g(id), ''));
    g('payment-terms-error').textContent = '';
    setFormSummary(g('payment-error-summary'), []);
    applyMethod();
    if (!consumedQuietReset('payment')) showResult('payment-result', 'Payment form reset.', 'info');
  }, 0));

  /* ====================== 6. DEPENDENT FIELD FORM ====================== */
  const depForm = g('dependent-form');
  const accountType = g('dependent-account-type');
  accountType.addEventListener('change', () => {
    g('dependent-individual-wrap').classList.toggle('hidden', accountType.value !== 'individual');
    g('dependent-company-wrap').classList.toggle('hidden', accountType.value !== 'company');
    g('dependent-other-wrap').classList.toggle('hidden', accountType.value !== 'other');
    log({ type: 'conditional-field', id: 'dependent-account-type', text: 'Account type', value: accountType.value, result: 'PASS' });
  });
  g('dependent-has-gst').addEventListener('change', (ev) => {
    g('dependent-gst-wrap').classList.toggle('hidden', !ev.target.checked);
  });

  let rowCount = 0;
  g('add-contact-row').addEventListener('click', () => {
    rowCount++;
    const row = document.createElement('div');
    row.className = 'form-grid';
    row.id = `contact-row-${rowCount}`;
    row.setAttribute('data-testid', `contact-row-${rowCount}`);
    row.style.marginBottom = '.6rem';
    row.innerHTML = `
      <div class="field">
        <label for="contact-row-name-${rowCount}">Contact ${rowCount} name</label>
        <input type="text" id="contact-row-name-${rowCount}" name="contactName${rowCount}" class="form-control"
               placeholder="Name" data-testid="contact-row-name-${rowCount}" aria-label="Contact ${rowCount} name">
      </div>
      <div class="field">
        <label for="contact-row-email-${rowCount}">Contact ${rowCount} email</label>
        <div class="flex" style="gap:.4rem">
          <input type="email" id="contact-row-email-${rowCount}" name="contactEmail${rowCount}" class="form-control"
                 placeholder="name@example.com" data-testid="contact-row-email-${rowCount}" aria-label="Contact ${rowCount} email">
          <button class="btn btn-sm btn-danger" type="button" data-remove-row="${rowCount}"
                  data-testid="contact-row-delete-${rowCount}" aria-label="Remove contact row ${rowCount}">×</button>
        </div>
      </div>`;
    g('dynamic-rows').appendChild(row);
    row.querySelector('[data-remove-row]').addEventListener('click', () => {
      row.remove();
      toast(`Contact row removed.`, 'info');
    });
    toast(`Contact row ${rowCount} added with id "contact-row-${rowCount}".`, 'success', 'Dynamic field added');
    log({ type: 'dynamic-field', id: `contact-row-${rowCount}`, text: `Contact ${rowCount}`, value: 'added', result: 'PASS' });
  });

  g('remove-contact-row').addEventListener('click', () => {
    const rows = g('dynamic-rows').children;
    if (!rows.length) { toast('There are no contact rows to remove.', 'warning', 'Nothing to remove'); return; }
    const last = rows[rows.length - 1];
    const id = last.id;
    last.remove();
    toast(`Removed ${id}.`, 'info', 'Row removed');
  });

  g('add-delayed-field').addEventListener('click', async (ev) => {
    const slot = g('delayed-field-slot');
    slot.innerHTML = `<div class="loading-block"><span class="spinner dark"></span> Adding a field in 3 seconds…</div>`;
    ev.target.disabled = true;
    await AutoHub.delay(3000);
    ev.target.disabled = false;
    slot.innerHTML = `
      <div class="field anim-bounce" data-testid="delayed-field">
        <label for="delayed-reference">Reference code <span class="hint">(appeared after 3 seconds)</span></label>
        <input type="text" id="delayed-reference" name="delayedReference" class="form-control"
               placeholder="Type here once the field appears" data-testid="delayed-reference"
               aria-label="Delayed reference code">
      </div>`;
    toast('Delayed field is now available (id: delayed-reference).', 'success', 'Element appeared');
    log({ type: 'delayed-element', id: 'delayed-reference', text: 'Reference code', value: 'appeared after 3000ms', result: 'PASS' });
  });

  depForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const errors = [];
    if (!accountType.value) { setFieldError(accountType, 'Account type is required'); errors.push('Account type is required'); }
    else setFieldError(accountType, '');

    if (accountType.value === 'individual' && !g('dependent-pan').value.trim()) {
      setFieldError(g('dependent-pan'), 'Individual tax ID is required'); errors.push('Individual tax ID is required');
    } else setFieldError(g('dependent-pan'), '');

    if (accountType.value === 'company' && !g('dependent-company').value.trim()) {
      setFieldError(g('dependent-company'), 'Company name is required'); errors.push('Company name is required');
    } else setFieldError(g('dependent-company'), '');

    if (accountType.value === 'other' && !g('dependent-other').value.trim()) {
      setFieldError(g('dependent-other'), 'Please specify the account type'); errors.push('Account type description is required');
    } else setFieldError(g('dependent-other'), '');

    if (g('dependent-has-gst').checked && !g('dependent-gst').value.trim()) {
      setFieldError(g('dependent-gst'), 'Tax registration number is required when the checkbox is ticked');
      errors.push('Tax registration number is required');
    } else setFieldError(g('dependent-gst'), '');

    if (errors.length) {
      showResult('dependent-result', `Submission blocked — ${errors.join('; ')}.`, 'error');
      toast(`${errors.length} validation error(s) in the dependent form.`, 'error', 'Validation failed');
      return;
    }
    const contacts = Array.from(g('dynamic-rows').children).map((row) => {
      const name = row.querySelector('input[type="text"]').value || '(empty)';
      const email = row.querySelector('input[type="email"]').value || '(empty)';
      return `${name} <${email}>`;
    });
    showResult('dependent-result', `Submitted successfully with ${contacts.length} dynamic contact row(s).`, 'success');
    toast('Dependent form submitted successfully.', 'success', 'Submitted');
    renderPreview('dependent-preview', 'Submitted dependent-field data', {
      'Account type': accountType.value,
      'Individual tax ID': g('dependent-pan').value || '(not applicable)',
      'Company name': g('dependent-company').value || '(not applicable)',
      'Other description': g('dependent-other').value || '(not applicable)',
      'Has tax registration': g('dependent-has-gst').checked ? 'Yes' : 'No',
      'Tax registration number': g('dependent-gst').value || '(not provided)',
      'Dynamic contacts': contacts.length ? contacts.join(' | ') : '(none added)',
      'Delayed reference': (document.getElementById('delayed-reference') || {}).value || '(field not added)'
    });
    log({ type: 'form-submit', id: 'dependent-submit', text: 'Submit', value: accountType.value, result: 'PASS' });
  });

  depForm.addEventListener('reset', () => setTimeout(() => {
    ['dependent-account-type', 'dependent-pan', 'dependent-company', 'dependent-other', 'dependent-gst']
      .forEach((id) => setFieldError(g(id), ''));
    ['dependent-individual-wrap', 'dependent-company-wrap', 'dependent-other-wrap', 'dependent-gst-wrap']
      .forEach((id) => g(id).classList.add('hidden'));
    g('dynamic-rows').innerHTML = '';
    g('delayed-field-slot').innerHTML = '';
    rowCount = 0;
    showResult('dependent-result', 'Dependent form reset — dynamic rows removed.', 'info');
  }, 0));
}
