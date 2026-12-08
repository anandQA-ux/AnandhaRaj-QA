/* ==========================================================================
   date-time.js — behaviour for date-time.html
     • native date / time / month / week inputs with min-max limits
     • custom calendar widget (month + year navigation, disabled dates,
       weekend highlighting, Today / Clear buttons)
     • date-range calendar
     • time-slot picker + appointment booking flow
     • time-zone clock
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'date-time') return;
  const { showResult, toast, log, Fmt, Validate, setFieldError, escapeHtml } = AutoHub;
  const g = (id) => document.getElementById(id);

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const iso = (d) => Fmt.iso(d);

  /* ================= 1. NATIVE INPUTS ================= */
  // min / max limits: today −30 days … today +60 days
  const minDate = new Date(today); minDate.setDate(minDate.getDate() - 30);
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 60);
  const limited = g('limited-date');
  limited.min = iso(minDate);
  limited.max = iso(maxDate);
  g('limited-hint').textContent = `Allowed: ${Fmt.date(minDate)} → ${Fmt.date(maxDate)}`;

  const pastInput = g('past-date');
  pastInput.max = iso(today);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const futureInput = g('future-date');
  futureInput.min = iso(tomorrow);

  pastInput.addEventListener('change', () => {
    if (pastInput.value && new Date(pastInput.value) > today) {
      setFieldError(pastInput, 'Only dates in the past (or today) are allowed here');
    } else setFieldError(pastInput, '');
  });
  futureInput.addEventListener('change', () => {
    if (futureInput.value && new Date(futureInput.value) <= today) {
      setFieldError(futureInput, 'Only future dates (from tomorrow) are allowed here');
    } else setFieldError(futureInput, '');
  });
  limited.addEventListener('change', () => {
    if (!limited.value) return;
    const v = new Date(limited.value);
    if (v < minDate || v > maxDate) {
      showResult('native-result', `${limited.value} is outside the allowed range ${iso(minDate)} … ${iso(maxDate)}.`, 'error');
      toast('Selected date is outside the allowed min/max range.', 'error', 'Out of range');
    } else {
      showResult('native-result', `${limited.value} is inside the allowed range.`, 'success');
    }
  });

  // Year + month select pickers
  const yearSel = g('year-picker');
  const startYear = today.getFullYear() - 60;
  yearSel.innerHTML = '<option value="">-- Select year --</option>'
    + Array.from({ length: 81 }, (_, i) => startYear + i)
      .map((y) => `<option value="${y}" ${y === today.getFullYear() ? 'selected' : ''}>${y}</option>`).join('');
  g('month-name-picker').innerHTML = '<option value="">-- Select month --</option>'
    + MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');

  g('read-native-dates').addEventListener('click', () => {
    const ids = ['native-date', 'native-time', 'native-datetime', 'native-month', 'native-week',
      'limited-date', 'past-date', 'future-date', 'year-picker', 'month-name-picker', 'timezone-select'];
    const text = ids.map((id) => `${id}="${g(id).value || '(empty)'}"`).join(' | ');
    showResult('native-result', text, 'success');
    toast('All native date/time values read.', 'success', 'Values read');
    log({ type: 'read-values', id: 'read-native-dates', text: 'Read all values', value: `${ids.length} fields`, result: 'PASS' });
  });

  g('set-today-native').addEventListener('click', () => {
    const now = new Date();
    g('native-date').value = iso(now);
    g('native-time').value = now.toTimeString().slice(0, 5);
    g('native-datetime').value = `${iso(now)}T${now.toTimeString().slice(0, 5)}`;
    g('native-month').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    g('limited-date').value = iso(now);
    g('past-date').value = iso(now);
    const t = new Date(now); t.setDate(t.getDate() + 1);
    g('future-date').value = iso(t);
    showResult('native-result', `All native inputs set to today (${iso(now)}).`, 'success');
    toast('Native inputs set to today.', 'success');
  });

  g('clear-native-dates').addEventListener('click', () => {
    ['native-date', 'native-time', 'native-datetime', 'native-month', 'native-week',
      'limited-date', 'past-date', 'future-date'].forEach((id) => { g(id).value = ''; });
    setFieldError(pastInput, '');
    setFieldError(futureInput, '');
    showResult('native-result', 'All native date and time inputs cleared.', 'info');
  });

  // Time-zone clock
  function tickTz() {
    const zone = g('timezone-select').value;
    try {
      g('tz-clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: zone, hour12: false });
    } catch (err) {
      g('tz-clock').textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
    }
  }
  setInterval(tickTz, 1000);
  tickTz();
  g('timezone-select').addEventListener('change', (ev) => {
    tickTz();
    showResult('native-result', `Time zone changed to ${ev.target.value}.`, 'info');
  });

  /* ================= 2. CUSTOM CALENDAR ================= */
  const calMin = new Date(today.getFullYear(), today.getMonth() - 6, 1);
  const calMax = new Date(today.getFullYear(), today.getMonth() + 12, 0);
  g('calendar-range-text').textContent = `${Fmt.date(calMin)} → ${Fmt.date(calMax)}`;

  let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = null;
  let weekendsDisabled = false;

  const calendarPanel = g('custom-calendar');
  const dateInput = g('custom-date-input');

  /** A date is blocked on the 10th/20th, outside the range, or on a weekend when the toggle is on. */
  function isDisabledDate(d) {
    if (d < calMin || d > calMax) return true;
    if (d.getDate() === 10 || d.getDate() === 20) return true;
    if (weekendsDisabled && (d.getDay() === 0 || d.getDay() === 6)) return true;
    return false;
  }

  function renderCalendar() {
    g('calendar-title').textContent = `${MONTHS[viewDate.getMonth()]} ${viewDate.getFullYear()}`;
    const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
    const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
    const lead = first.getDay();

    let html = DOW.map((d) => `<div class="dow" role="columnheader">${d}</div>`).join('');
    html += Array.from({ length: lead }, () => '<button class="cal-day empty" tabindex="-1" aria-hidden="true"></button>').join('');

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
      const isoDate = iso(d);
      const classes = ['cal-day'];
      if (isoDate === iso(today)) classes.push('today');
      if (d.getDay() === 0 || d.getDay() === 6) classes.push('weekend');
      if (selectedDate && isoDate === selectedDate) classes.push('selected');
      const disabled = isDisabledDate(d);
      html += `<button type="button" class="${classes.join(' ')}" data-date="${isoDate}" data-day="${day}"
        data-testid="cal-day-${isoDate}" role="gridcell"
        aria-label="${Fmt.date(d)}${disabled ? ' (unavailable)' : ''}"
        ${disabled ? 'disabled aria-disabled="true"' : ''}>${day}</button>`;
    }
    g('calendar-grid').innerHTML = html;
  }

  function openCalendar(open) {
    calendarPanel.classList.toggle('hidden', !open);
    dateInput.setAttribute('aria-expanded', String(open));
    if (open) renderCalendar();
  }

  dateInput.addEventListener('click', () => openCalendar(calendarPanel.classList.contains('hidden')));
  dateInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openCalendar(true); }
    if (ev.key === 'Escape') openCalendar(false);
  });

  calendarPanel.addEventListener('click', (ev) => {
    const role = ev.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'prev-month') { viewDate.setMonth(viewDate.getMonth() - 1); renderCalendar(); return; }
    if (role === 'next-month') { viewDate.setMonth(viewDate.getMonth() + 1); renderCalendar(); return; }
    if (role === 'prev-year') { viewDate.setFullYear(viewDate.getFullYear() - 1); renderCalendar(); return; }
    if (role === 'next-year') { viewDate.setFullYear(viewDate.getFullYear() + 1); renderCalendar(); return; }
    if (role === 'close') { openCalendar(false); return; }
    if (role === 'today') {
      viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
      if (isDisabledDate(today)) {
        renderCalendar();
        showResult('custom-date-result', `Today (${iso(today)}) is an unavailable date — pick another day.`, 'warning');
        toast('Today is disabled on this calendar. Choose another day.', 'warning', 'Date unavailable');
        return;
      }
      selectDate(iso(today));
      return;
    }
    if (role === 'clear') {
      selectedDate = null;
      dateInput.value = '';
      renderCalendar();
      showResult('custom-date-result', 'Date cleared.', 'info');
      toast('Selected date cleared.', 'info');
      return;
    }
    const dayBtn = ev.target.closest('.cal-day[data-date]');
    if (dayBtn && !dayBtn.disabled) selectDate(dayBtn.getAttribute('data-date'));
  });

  function selectDate(isoDate) {
    selectedDate = isoDate;
    const d = new Date(isoDate);
    dateInput.value = Fmt.date(d);
    dateInput.setAttribute('data-iso-date', isoDate);
    renderCalendar();
    openCalendar(false);
    const dayName = d.toLocaleDateString('en-GB', { weekday: 'long' });
    showResult('custom-date-result',
      `Selected date → ISO: ${isoDate} | display: ${Fmt.date(d)} | day: ${dayName}`, 'success');
    toast(`Date ${Fmt.date(d)} selected from the custom calendar.`, 'success', 'Date selected');
    log({ type: 'date-select', id: 'date-picker', text: 'Custom calendar', value: isoDate, result: 'PASS' });
  }

  g('toggle-weekend-block').addEventListener('click', () => {
    weekendsDisabled = !weekendsDisabled;
    renderCalendar();
    toast(weekendsDisabled ? 'Weekends are now disabled in the calendar.' : 'Weekends are selectable again.', 'info', 'Calendar rules changed');
  });
  g('reset-calendar').addEventListener('click', () => {
    viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedDate = null;
    weekendsDisabled = false;
    dateInput.value = '';
    renderCalendar();
    showResult('custom-date-result', 'Calendar reset to the current month with no selection.', 'info');
    toast('Calendar reset.', 'info', 'Test restarted');
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#custom-calendar') && ev.target !== dateInput) openCalendar(false);
  });
  renderCalendar();

  /* ================= 3. DATE RANGE CALENDAR ================= */
  let rangeView = new Date(today.getFullYear(), today.getMonth(), 1);
  let rangeStart = null;
  let rangeEnd = null;

  function renderRange() {
    g('range-calendar-title').textContent = `${MONTHS[rangeView.getMonth()]} ${rangeView.getFullYear()}`;
    const daysInMonth = new Date(rangeView.getFullYear(), rangeView.getMonth() + 1, 0).getDate();
    const lead = new Date(rangeView.getFullYear(), rangeView.getMonth(), 1).getDay();
    let html = DOW.map((d) => `<div class="dow">${d}</div>`).join('');
    html += Array.from({ length: lead }, () => '<button class="cal-day empty" tabindex="-1"></button>').join('');
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(rangeView.getFullYear(), rangeView.getMonth(), day);
      const isoDate = iso(d);
      const classes = ['cal-day'];
      if (isoDate === iso(today)) classes.push('today');
      if (d.getDay() === 0 || d.getDay() === 6) classes.push('weekend');
      if (isoDate === rangeStart || isoDate === rangeEnd) classes.push('selected');
      else if (rangeStart && rangeEnd && isoDate > rangeStart && isoDate < rangeEnd) classes.push('in-range');
      html += `<button type="button" class="${classes.join(' ')}" data-date="${isoDate}" data-day="${day}"
        data-testid="range-day-${isoDate}" aria-label="${Fmt.date(d)}">${day}</button>`;
    }
    g('range-calendar-grid').innerHTML = html;
  }

  g('range-calendar').addEventListener('click', (ev) => {
    const role = ev.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'prev-month') { rangeView.setMonth(rangeView.getMonth() - 1); renderRange(); return; }
    if (role === 'next-month') { rangeView.setMonth(rangeView.getMonth() + 1); renderRange(); return; }
    const day = ev.target.closest('.cal-day[data-date]');
    if (!day) return;
    const value = day.getAttribute('data-date');

    if (!rangeStart || (rangeStart && rangeEnd)) {
      rangeStart = value; rangeEnd = null;
      g('range-start').value = Fmt.date(new Date(value));
      g('range-end').value = '';
      showResult('range-result', `Start date set to ${value}. Now pick an end date.`, 'info');
    } else if (value < rangeStart) {
      showResult('range-result', `${value} is before the start date — the range restarted from ${value}.`, 'warning');
      rangeStart = value;
      g('range-start').value = Fmt.date(new Date(value));
      toast('End date was earlier than the start date — range restarted.', 'warning', 'Invalid range');
    } else {
      rangeEnd = value;
      g('range-end').value = Fmt.date(new Date(value));
      const days = Math.round((new Date(rangeEnd) - new Date(rangeStart)) / 86400000) + 1;
      showResult('range-result',
        `Range selected → ${rangeStart} to ${rangeEnd} (${days} day${days === 1 ? '' : 's'} inclusive).`, 'success');
      toast(`Range selected: ${days} day(s).`, 'success', 'Range selected');
      log({ type: 'date-range', id: 'range-calendar', text: 'Date range', value: `${rangeStart}..${rangeEnd}`, result: 'PASS' });
    }
    renderRange();
  });

  g('clear-range').addEventListener('click', () => {
    rangeStart = null; rangeEnd = null;
    g('range-start').value = '';
    g('range-end').value = '';
    renderRange();
    showResult('range-result', 'Date range cleared.', 'info');
  });
  renderRange();

  /* ================= 4. APPOINTMENT BOOKING ================= */
  const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
  const BLOCKED_SLOTS = ['13:00', '13:30'];
  let selectedSlot = null;

  function renderSlots() {
    g('time-slots').innerHTML = SLOTS.map((s) => {
      const blocked = BLOCKED_SLOTS.includes(s);
      return `<button type="button" class="slot ${selectedSlot === s ? 'selected' : ''}" data-slot="${s}"
        data-testid="slot-${s.replace(':', '-')}" aria-pressed="${selectedSlot === s}"
        ${blocked ? 'disabled aria-disabled="true" title="Unavailable — lunch break"' : ''}>${s}</button>`;
    }).join('');
  }
  renderSlots();

  g('time-slots').addEventListener('click', (ev) => {
    const btn = ev.target.closest('.slot[data-slot]');
    if (!btn || btn.disabled) return;
    selectedSlot = btn.getAttribute('data-slot');
    renderSlots();
    g('appointment-slot-error').textContent = '';
    showResult('appointment-result', `Time slot ${selectedSlot} selected.`, 'info');
    log({ type: 'slot-select', id: 'time-slots', text: 'Time slot', value: selectedSlot, result: 'PASS' });
  });

  g('appointment-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];
    const dateField = g('appointment-date');
    const nameField = g('appointment-name');
    const emailField = g('appointment-email');

    if (!dateField.value) { setFieldError(dateField, 'Appointment date is required'); errors.push('date'); }
    else {
      const d = new Date(dateField.value);
      if (d < new Date(iso(today))) { setFieldError(dateField, 'Appointment date cannot be in the past'); errors.push('past date'); }
      else if (d.getDay() === 0 || d.getDay() === 6) { setFieldError(dateField, 'Weekend appointments are not available — choose Monday to Friday'); errors.push('weekend'); }
      else setFieldError(dateField, '');
    }

    if (!selectedSlot) { g('appointment-slot-error').textContent = 'Please select a time slot'; errors.push('slot'); }
    else g('appointment-slot-error').textContent = '';

    if (!nameField.value.trim()) { setFieldError(nameField, 'Your name is required'); errors.push('name'); }
    else setFieldError(nameField, '');

    if (!emailField.value.trim()) { setFieldError(emailField, 'Email is required'); errors.push('email'); }
    else if (!Validate.email(emailField.value)) { setFieldError(emailField, 'Enter a valid email address'); errors.push('email format'); }
    else setFieldError(emailField, '');

    if (errors.length) {
      showResult('appointment-result', `Booking failed — ${errors.length} validation error(s): ${errors.join(', ')}.`, 'error');
      toast(`Booking failed: ${errors.length} validation error(s).`, 'error', 'Validation failed');
      return;
    }

    await AutoHub.withButtonLoading(g('book-appointment'), 1500, 'Booking');
    const ref = `APT-${Date.now().toString().slice(-6)}`;
    const d = new Date(dateField.value);
    showResult('appointment-result',
      `Appointment confirmed! Reference ${ref} on ${Fmt.date(d)} at ${selectedSlot} for ${g('appointment-duration').value} minutes.`, 'success');
    toast(`Appointment ${ref} booked for ${Fmt.date(d)} at ${selectedSlot}.`, 'success', 'Booking confirmed');
    g('appointment-summary').innerHTML = `
      <div class="subsection" data-testid="appointment-summary">
        <h4>Appointment summary</h4>
        <div class="table-wrap">
          <table class="data-table compact bordered"><tbody>
            <tr><th style="width:38%">Reference</th><td data-testid="appointment-ref">${escapeHtml(ref)}</td></tr>
            <tr><th>Date</th><td data-testid="appointment-summary-date">${Fmt.date(d)} (${d.toLocaleDateString('en-GB', { weekday: 'long' })})</td></tr>
            <tr><th>Time slot</th><td data-testid="appointment-summary-slot">${escapeHtml(selectedSlot)}</td></tr>
            <tr><th>Duration</th><td>${escapeHtml(g('appointment-duration').value)} minutes</td></tr>
            <tr><th>Name</th><td>${escapeHtml(nameField.value)}</td></tr>
            <tr><th>Email</th><td>${escapeHtml(emailField.value)}</td></tr>
            <tr><th>Time zone</th><td>${escapeHtml(g('timezone-select').value)}</td></tr>
          </tbody></table>
        </div>
      </div>`;
    log({ type: 'appointment', id: 'book-appointment', text: 'Book appointment', value: `${ref} ${dateField.value} ${selectedSlot}`, result: 'PASS' });
  });

  g('appointment-form').addEventListener('reset', () => setTimeout(() => {
    selectedSlot = null;
    renderSlots();
    ['appointment-date', 'appointment-name', 'appointment-email'].forEach((id) => setFieldError(g(id), ''));
    g('appointment-slot-error').textContent = '';
    g('appointment-summary').innerHTML = '';
    showResult('appointment-result', 'Booking form reset — no slot selected.', 'info');
  }, 0));
});
