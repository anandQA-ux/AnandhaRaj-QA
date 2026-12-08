/* ==========================================================================
   tables.js — behaviour for tables.html
     • 32 fictional employee records (EMPLOYEES)
     • search / filter / sort / paginate / page-size
     • row selection (single, multiple, select-all) + selected counter
     • inline cell editing
     • per-row action menu: view, edit, delete, activate, deactivate
     • delete → confirm modal → success toast → Undo snackbar
     • CSV export (selected + all), simulated refresh, loading + error states
   The employee list is also reused by other pages via window.EMPLOYEES.
   ========================================================================== */
'use strict';

/* Fictional employee data — realistic but completely made up. */
const EMPLOYEES = [
  { id: 'EMP1001', name: 'Priya Sharma', department: 'QA', location: 'Chennai', role: 'QA Lead', salary: 92000, joiningDate: '2019-04-15', status: 'Active' },
  { id: 'EMP1002', name: 'Rahul Verma', department: 'QA', location: 'Bengaluru', role: 'SDET', salary: 78000, joiningDate: '2020-07-01', status: 'Active' },
  { id: 'EMP1003', name: 'Sara Ali', department: 'Engineering', location: 'Hyderabad', role: 'Tech Lead', salary: 118000, joiningDate: '2017-01-09', status: 'Active' },
  { id: 'EMP1004', name: 'Vikram Nair', department: 'Engineering', location: 'Kochi', role: 'Engineering Manager', salary: 135000, joiningDate: '2015-11-23', status: 'Active' },
  { id: 'EMP1005', name: 'Neha Gupta', department: 'Product', location: 'Pune', role: 'Product Manager', salary: 121000, joiningDate: '2018-03-05', status: 'On Leave' },
  { id: 'EMP1006', name: 'Arjun Mehta', department: 'QA', location: 'Chennai', role: 'Automation Engineer', salary: 71000, joiningDate: '2021-09-13', status: 'Active' },
  { id: 'EMP1007', name: 'Fatima Khan', department: 'QA', location: 'Mumbai', role: 'Performance Tester', salary: 74500, joiningDate: '2020-02-17', status: 'Active' },
  { id: 'EMP1008', name: 'Nikhil Rao', department: 'Engineering', location: 'Bengaluru', role: 'Backend Developer', salary: 96000, joiningDate: '2019-08-26', status: 'Inactive' },
  { id: 'EMP1009', name: 'Meera Raj', department: 'Human Resources', location: 'Chennai', role: 'HR Manager', salary: 88000, joiningDate: '2016-06-06', status: 'Active' },
  { id: 'EMP1010', name: 'John Mathew', department: 'Human Resources', location: 'Kochi', role: 'HR Partner', salary: 62000, joiningDate: '2022-01-10', status: 'Probation' },
  { id: 'EMP1011', name: 'Anita Desai', department: 'Finance', location: 'Mumbai', role: 'Financial Analyst', salary: 83000, joiningDate: '2018-10-01', status: 'Active' },
  { id: 'EMP1012', name: 'Arun Kumar', department: 'Finance', location: 'Chennai', role: 'Finance Head', salary: 142000, joiningDate: '2014-05-19', status: 'Active' },
  { id: 'EMP1013', name: 'Divya Menon', department: 'QA', location: 'Coimbatore', role: 'Manual Tester', salary: 54000, joiningDate: '2022-06-20', status: 'Probation' },
  { id: 'EMP1014', name: 'Karthik Iyer', department: 'Engineering', location: 'Chennai', role: 'Frontend Developer', salary: 89000, joiningDate: '2019-12-02', status: 'Active' },
  { id: 'EMP1015', name: 'Sneha Pillai', department: 'Product', location: 'Bengaluru', role: 'Business Analyst', salary: 76000, joiningDate: '2021-04-12', status: 'Active' },
  { id: 'EMP1016', name: 'Rohit Sinha', department: 'QA', location: 'Pune', role: 'SDET', salary: 81000, joiningDate: '2020-11-30', status: 'Active' },
  { id: 'EMP1017', name: 'Lakshmi Suresh', department: 'QA', location: 'Madurai', role: 'QA Analyst', salary: 58000, joiningDate: '2023-02-06', status: 'Active' },
  { id: 'EMP1018', name: 'Imran Shaikh', department: 'Engineering', location: 'Hyderabad', role: 'DevOps Engineer', salary: 105000, joiningDate: '2018-07-23', status: 'Active' },
  { id: 'EMP1019', name: 'Pooja Bhatt', department: 'Product', location: 'Mumbai', role: 'UX Designer', salary: 79000, joiningDate: '2021-01-18', status: 'On Leave' },
  { id: 'EMP1020', name: 'Sanjay Patel', department: 'Finance', location: 'Pune', role: 'Accountant', salary: 61000, joiningDate: '2019-03-11', status: 'Inactive' },
  { id: 'EMP1021', name: 'Kavya Reddy', department: 'QA', location: 'Bengaluru', role: 'Automation Engineer', salary: 73000, joiningDate: '2021-08-09', status: 'Active' },
  { id: 'EMP1022', name: 'Deepak Joshi', department: 'Engineering', location: 'Trichy', role: 'Full Stack Developer', salary: 94000, joiningDate: '2020-05-04', status: 'Active' },
  { id: 'EMP1023', name: 'Ritika Jain', department: 'Human Resources', location: 'Bengaluru', role: 'Recruiter', salary: 57000, joiningDate: '2022-09-26', status: 'Active' },
  { id: 'EMP1024', name: 'Manoj Pillai', department: 'QA', location: 'Kochi', role: 'QA Engineer', salary: 66000, joiningDate: '2021-11-15', status: 'Active' },
  { id: 'EMP1025', name: 'Swati Kulkarni', department: 'Product', location: 'Pune', role: 'Product Owner', salary: 112000, joiningDate: '2017-09-18', status: 'Active' },
  { id: 'EMP1026', name: 'Aditya Ghosh', department: 'Engineering', location: 'Chennai', role: 'Mobile Developer', salary: 91000, joiningDate: '2019-06-24', status: 'Probation' },
  { id: 'EMP1027', name: 'Harini Balaji', department: 'QA', location: 'Chennai', role: 'Test Manager', salary: 128000, joiningDate: '2015-02-02', status: 'Active' },
  { id: 'EMP1028', name: 'Zoya Ansari', department: 'Finance', location: 'Hyderabad', role: 'Payroll Specialist', salary: 64000, joiningDate: '2020-08-17', status: 'Active' },
  { id: 'EMP1029', name: 'Gaurav Malhotra', department: 'Engineering', location: 'Mumbai', role: 'Site Reliability Engineer', salary: 116000, joiningDate: '2018-04-30', status: 'Active' },
  { id: 'EMP1030', name: 'Nandini Rao', department: 'QA', location: 'Coimbatore', role: 'Accessibility Tester', salary: 69000, joiningDate: '2022-03-21', status: 'Active' },
  { id: 'EMP1031', name: 'Suresh Babu', department: 'Human Resources', location: 'Madurai', role: 'HR Executive', salary: 48000, joiningDate: '2023-05-08', status: 'Inactive' },
  { id: 'EMP1032', name: 'Tanya Fernandes', department: 'Product', location: 'Chennai', role: 'Product Analyst', salary: 72000, joiningDate: '2021-10-11', status: 'Active' }
];
window.EMPLOYEES = EMPLOYEES;

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'tables') return;
  const { showResult, toast, snackbar, confirmDialog, log, escapeHtml, Fmt, icon, downloadFile, toCSV, delay } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ---------------------------------------------------------------- state */
  let rows = EMPLOYEES.map((r) => ({ ...r }));   // working copy
  let selected = new Set();
  let sortKey = null;
  let sortDir = 'asc';
  let page = 1;
  let pageSize = 10;
  let lastDeleted = null;                        // for Undo

  /* -------------------------------------------------------------- filters */
  const departments = [...new Set(EMPLOYEES.map((r) => r.department))].sort();
  const locations = [...new Set(EMPLOYEES.map((r) => r.location))].sort();
  g('department-filter').innerHTML = '<option value="">All departments</option>'
    + departments.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
  g('location-filter').innerHTML = '<option value="">All locations</option>'
    + locations.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');

  function getFiltered() {
    const term = g('employee-search').value.trim().toLowerCase();
    const dept = g('department-filter').value;
    const loc = g('location-filter').value;
    const status = g('status-filter').value;
    let out = rows.filter((r) => {
      if (term && !r.name.toLowerCase().includes(term) && !r.id.toLowerCase().includes(term)) return false;
      if (dept && r.department !== dept) return false;
      if (loc && r.location !== loc) return false;
      if (status && r.status !== status) return false;
      return true;
    });
    if (sortKey) {
      out = out.slice().sort((a, b) => {
        let x = a[sortKey];
        let y = b[sortKey];
        if (sortKey === 'salary') { x = Number(x); y = Number(y); }
        if (sortKey === 'joiningDate') { x = new Date(x).getTime(); y = new Date(y).getTime(); }
        if (typeof x === 'string') { x = x.toLowerCase(); y = String(y).toLowerCase(); }
        if (x < y) return sortDir === 'asc' ? -1 : 1;
        if (x > y) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return out;
  }

  const statusClass = (s) => ({
    Active: 'active', Inactive: 'inactive', 'On Leave': 'onleave', Probation: 'probation'
  }[s] || 'active');

  /* --------------------------------------------------------------- render */
  function render() {
    const filtered = getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (page > totalPages) page = totalPages;
    const start = (page - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);

    g('employee-table-body').innerHTML = visible.length ? visible.map((r) => `
      <tr data-employee-id="${escapeHtml(r.id)}" data-name="${escapeHtml(r.name)}"
          data-department="${escapeHtml(r.department)}" data-location="${escapeHtml(r.location)}"
          data-status="${escapeHtml(r.status)}" data-testid="employee-row-${escapeHtml(r.id)}"
          class="${selected.has(r.id) ? 'selected' : ''}">
        <td><input type="checkbox" class="row-check" value="${escapeHtml(r.id)}"
                   data-testid="row-check-${escapeHtml(r.id)}" aria-label="Select ${escapeHtml(r.name)}"
                   ${selected.has(r.id) ? 'checked' : ''}></td>
        <td>${escapeHtml(r.id)}</td>
        <td class="editable" data-field="name" title="Double-click to edit">${escapeHtml(r.name)}</td>
        <td class="editable" data-field="department" title="Double-click to edit">${escapeHtml(r.department)}</td>
        <td class="editable" data-field="location" title="Double-click to edit">${escapeHtml(r.location)}</td>
        <td class="editable" data-field="role" title="Double-click to edit">${escapeHtml(r.role)}</td>
        <td class="num editable" data-field="salary" title="Double-click to edit">${Fmt.money(r.salary)}</td>
        <td>${Fmt.date(r.joiningDate)}</td>
        <td><span class="status-pill ${statusClass(r.status)}" data-testid="status-${escapeHtml(r.id)}">${escapeHtml(r.status)}</span></td>
        <td>
          <div class="flex" style="gap:.25rem">
            <button class="act-btn" type="button" data-action="view" data-id="${escapeHtml(r.id)}"
                    title="View ${escapeHtml(r.name)}" aria-label="View ${escapeHtml(r.name)}"
                    data-testid="view-${escapeHtml(r.id)}">${icon('eye', 15)}</button>
            <button class="act-btn" type="button" data-action="edit" data-id="${escapeHtml(r.id)}"
                    title="Edit ${escapeHtml(r.name)}" aria-label="Edit ${escapeHtml(r.name)}"
                    data-testid="edit-${escapeHtml(r.id)}">${icon('edit', 15)}</button>
            <button class="act-btn danger" type="button" data-action="delete" data-id="${escapeHtml(r.id)}"
                    title="Delete ${escapeHtml(r.name)}" aria-label="Delete ${escapeHtml(r.name)}"
                    data-testid="delete-${escapeHtml(r.id)}">${icon('trash', 15)}</button>
            <div class="row-menu">
              <button class="act-btn" type="button" data-action="menu" data-id="${escapeHtml(r.id)}"
                      title="More actions" aria-label="More actions for ${escapeHtml(r.name)}"
                      aria-haspopup="menu" aria-expanded="false"
                      data-testid="menu-${escapeHtml(r.id)}">${icon('dots', 15)}</button>
              <div class="row-menu-list" role="menu">
                <button type="button" role="menuitem" data-action="activate" data-id="${escapeHtml(r.id)}"
                        data-testid="activate-${escapeHtml(r.id)}">${icon('check', 14)} Activate</button>
                <button type="button" role="menuitem" data-action="deactivate" data-id="${escapeHtml(r.id)}"
                        data-testid="deactivate-${escapeHtml(r.id)}">${icon('close', 14)} Deactivate</button>
                <button type="button" role="menuitem" data-action="copy-row" data-id="${escapeHtml(r.id)}"
                        data-testid="copy-${escapeHtml(r.id)}">${icon('copy', 14)} Copy row text</button>
                <button type="button" role="menuitem" class="danger" data-action="delete" data-id="${escapeHtml(r.id)}"
                        data-testid="menu-delete-${escapeHtml(r.id)}">${icon('trash', 14)} Delete</button>
              </div>
            </div>
          </div>
        </td>
      </tr>`).join('')
      : `<tr><td colspan="10" class="text-center text-muted" style="padding:1.6rem"
             data-testid="no-records-row">No employee matches the current search and filters.</td></tr>`;

    g('row-info').textContent = filtered.length
      ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} employees (${rows.length} total records)`
      : `Showing 0 of 0 employees (${rows.length} total records)`;

    // Pagination controls
    const buttons = [];
    buttons.push(`<button type="button" data-page="first" ${page === 1 ? 'disabled' : ''} data-testid="page-first" aria-label="First page">«</button>`);
    buttons.push(`<button type="button" data-page="prev" ${page === 1 ? 'disabled' : ''} data-testid="page-prev" aria-label="Previous page">‹</button>`);
    for (let p = 1; p <= totalPages; p++) {
      if (totalPages > 7 && p > 3 && p < totalPages - 2 && Math.abs(p - page) > 1) {
        if (p === 4) buttons.push('<button type="button" disabled>…</button>');
        continue;
      }
      buttons.push(`<button type="button" data-page="${p}" class="${p === page ? 'active' : ''}"
        data-testid="page-${p}" aria-label="Page ${p}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`);
    }
    buttons.push(`<button type="button" data-page="next" ${page === totalPages ? 'disabled' : ''} data-testid="page-next" aria-label="Next page">›</button>`);
    buttons.push(`<button type="button" data-page="last" ${page === totalPages ? 'disabled' : ''} data-testid="page-last" aria-label="Last page">»</button>`);
    g('pagination').innerHTML = buttons.join('');

    // Header sort indicators
    document.querySelectorAll('#employee-table th.sortable').forEach((th) => {
      th.classList.remove('asc', 'desc');
      th.removeAttribute('aria-sort');
      if (th.getAttribute('data-sort') === sortKey) {
        th.classList.add(sortDir);
        th.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : 'descending');
      }
    });

    // Select-all checkbox reflects the visible page
    const allChecked = visible.length > 0 && visible.every((r) => selected.has(r.id));
    g('select-all-rows').checked = allChecked;
    g('select-all-rows').indeterminate = !allChecked && visible.some((r) => selected.has(r.id));
    g('selected-count').textContent = `${selected.size} row${selected.size === 1 ? '' : 's'} selected`;
  }

  /* --------------------------------------------------------- interactions */
  ['employee-search', 'department-filter', 'location-filter', 'status-filter'].forEach((id) => {
    g(id).addEventListener('input', () => { page = 1; render(); });
    g(id).addEventListener('change', () => { page = 1; render(); });
  });

  g('page-size').addEventListener('change', (ev) => {
    pageSize = Number(ev.target.value);
    page = 1;
    render();
    showResult('table-result', `Page size changed to ${pageSize} rows per page.`, 'info');
  });

  g('clear-filters').addEventListener('click', () => {
    g('employee-search').value = '';
    g('department-filter').value = '';
    g('location-filter').value = '';
    g('status-filter').value = '';
    sortKey = null;
    page = 1;
    render();
    showResult('table-result', 'All filters, search text and sorting cleared.', 'info');
    toast('Filters cleared.', 'info');
  });

  document.querySelectorAll('#employee-table th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.getAttribute('data-sort');
      if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortKey = key; sortDir = 'asc'; }
      render();
      showResult('table-result', `Sorted by "${key}" in ${sortDir === 'asc' ? 'ascending' : 'descending'} order.`, 'success');
      log({ type: 'sort', id: th.getAttribute('data-testid'), text: th.textContent.trim(), value: `${key} ${sortDir}`, result: 'PASS' });
    });
  });

  g('pagination').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    const value = btn.getAttribute('data-page');
    const totalPages = Math.max(1, Math.ceil(getFiltered().length / pageSize));
    if (value === 'first') page = 1;
    else if (value === 'last') page = totalPages;
    else if (value === 'prev') page = Math.max(1, page - 1);
    else if (value === 'next') page = Math.min(totalPages, page + 1);
    else page = Number(value);
    render();
    showResult('table-result', `Navigated to page ${page} of ${totalPages}.`, 'info');
  });

  g('select-all-rows').addEventListener('change', (ev) => {
    const filtered = getFiltered();
    const start = (page - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);
    visible.forEach((r) => { if (ev.target.checked) selected.add(r.id); else selected.delete(r.id); });
    render();
    showResult('table-result',
      ev.target.checked ? `Selected all ${visible.length} visible row(s). Total selected: ${selected.size}.`
        : `Cleared the selection of ${visible.length} visible row(s). Total selected: ${selected.size}.`, 'info');
  });

  g('employee-table-body').addEventListener('change', (ev) => {
    const cb = ev.target.closest('.row-check');
    if (!cb) return;
    if (cb.checked) selected.add(cb.value); else selected.delete(cb.value);
    render();
    showResult('table-result', `${selected.size} row(s) selected: ${[...selected].join(', ') || '(none)'}`, 'info');
  });

  /* Row actions */
  g('employee-table-body').addEventListener('click', async (ev) => {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    const row = rows.find((r) => r.id === id);

    // close any open row menu first
    document.querySelectorAll('.row-menu.open').forEach((m) => {
      m.classList.remove('open');
      m.querySelector('[data-action="menu"]')?.setAttribute('aria-expanded', 'false');
    });

    if (action === 'menu') {
      const menu = btn.closest('.row-menu');
      const open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      return;
    }
    if (!row) return;

    if (action === 'view') {
      g('employee-view-body').innerHTML = [
        ['Employee ID', row.id], ['Name', row.name], ['Department', row.department],
        ['Location', row.location], ['Role', row.role], ['Salary', Fmt.money(row.salary)],
        ['Joining date', Fmt.date(row.joiningDate)], ['Status', row.status]
      ].map(([k, v]) => `<tr><th style="width:40%">${escapeHtml(k)}</th>
        <td data-testid="view-${k.toLowerCase().replace(/\s+/g, '-')}">${escapeHtml(v)}</td></tr>`).join('');
      AutoHub.openModal('employee-view-modal');
      showResult('table-result', `Viewing employee ${row.id} — ${row.name}.`, 'info');
      return;
    }

    if (action === 'edit') {
      const cell = btn.closest('tr').querySelector('td.editable[data-field="name"]');
      startEdit(cell, row);
      showResult('table-result', `Editing the name of ${row.id}. Press Enter to save or Escape to cancel.`, 'info');
      return;
    }

    if (action === 'activate' || action === 'deactivate') {
      const newStatus = action === 'activate' ? 'Active' : 'Inactive';
      if (row.status === newStatus) {
        toast(`${row.name} is already ${newStatus.toLowerCase()}.`, 'warning', 'No change');
        showResult('table-result', `${row.name} is already ${newStatus}. No update performed.`, 'warning');
        return;
      }
      row.status = newStatus;
      render();
      toast(`${row.name} is now ${newStatus}.`, 'success', 'Status updated');
      showResult('table-result', `Status of ${row.id} (${row.name}) changed to ${newStatus}.`, 'success');
      log({ type: 'status-change', id: `${action}-${row.id}`, text: row.name, value: newStatus, result: 'PASS' });
      return;
    }

    if (action === 'copy-row') {
      const text = [row.id, row.name, row.department, row.location, row.role, row.salary, row.joiningDate, row.status].join(' | ');
      const ok = await AutoHub.copyText(text);
      toast(ok ? 'Row copied to the clipboard.' : 'Clipboard unavailable — see the result box instead.', ok ? 'success' : 'warning');
      showResult('table-result', text, 'info');
      return;
    }

    if (action === 'delete') {
      const ok = await confirmDialog({
        title: `Delete ${row.name}?`,
        message: `Employee ${row.id} (${row.name}, ${row.department}) will be removed from the table. You can undo this immediately afterwards.`,
        confirmText: 'Delete employee',
        type: 'danger'
      });
      if (!ok) {
        showResult('table-result', `Deletion of ${row.id} cancelled — the row is still present.`, 'info');
        toast('Delete cancelled.', 'info');
        return;
      }
      const index = rows.findIndex((r) => r.id === id);
      lastDeleted = { row: { ...row }, index };
      rows.splice(index, 1);
      selected.delete(id);
      render();
      toast(`Employee ${row.id} (${row.name}) deleted successfully.`, 'success', 'Record deleted');
      showResult('table-result', `Employee ${row.id} deleted. ${rows.length} records remain.`, 'success');
      log({ type: 'delete', id: `delete-${row.id}`, text: row.name, value: 'deleted', result: 'PASS' });
      snackbar(`${row.name} deleted.`, 'Undo', () => {
        if (!lastDeleted) return;
        rows.splice(lastDeleted.index, 0, lastDeleted.row);
        const restored = lastDeleted.row;
        lastDeleted = null;
        render();
        toast(`Deletion undone — ${restored.name} is back in the table.`, 'success', 'Undo successful');
        showResult('table-result', `Undo successful: ${restored.id} restored at row position ${rows.findIndex((r) => r.id === restored.id) + 1}.`, 'success');
      });
    }
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.row-menu')) {
      document.querySelectorAll('.row-menu.open').forEach((m) => {
        m.classList.remove('open');
        m.querySelector('[data-action="menu"]')?.setAttribute('aria-expanded', 'false');
      });
    }
  });

  /* Inline editing (double-click a cell) */
  function startEdit(cell, row) {
    if (!cell || cell.classList.contains('editing')) return;
    const field = cell.getAttribute('data-field');
    const original = row[field];
    cell.classList.add('editing');
    const isSalary = field === 'salary';
    cell.innerHTML = `<input type="${isSalary ? 'number' : 'text'}" class="form-control"
      value="${escapeHtml(isSalary ? original : original)}" data-testid="edit-input-${row.id}-${field}"
      aria-label="Edit ${field} of ${escapeHtml(row.name)}">`;
    const input = cell.querySelector('input');
    input.focus();
    input.select();

    const commit = () => {
      const value = isSalary ? Number(input.value) : input.value.trim();
      if (isSalary && (Number.isNaN(value) || value <= 0)) {
        toast('Salary must be a positive number — edit cancelled.', 'error', 'Invalid value');
        cancel();
        return;
      }
      if (!isSalary && !value) {
        toast(`${field} cannot be empty — edit cancelled.`, 'error', 'Invalid value');
        cancel();
        return;
      }
      row[field] = value;
      cell.classList.remove('editing');
      render();
      toast(`${field} of ${row.id} updated to "${value}".`, 'success', 'Cell updated');
      showResult('table-result', `Inline edit saved: ${row.id}.${field} = "${value}" (was "${original}").`, 'success');
      log({ type: 'inline-edit', id: `${row.id}-${field}`, text: row.name, value: `${original} → ${value}`, result: 'PASS' });
    };
    const cancel = () => {
      cell.classList.remove('editing');
      render();
      showResult('table-result', `Inline edit cancelled — ${row.id}.${field} is still "${original}".`, 'info');
    };

    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
      if (ev.key === 'Escape') { ev.preventDefault(); cancel(); }
    });
    input.addEventListener('blur', () => setTimeout(commit, 120));
  }

  g('employee-table-body').addEventListener('dblclick', (ev) => {
    const cell = ev.target.closest('td.editable');
    if (!cell) return;
    const id = cell.closest('tr').getAttribute('data-employee-id');
    startEdit(cell, rows.find((r) => r.id === id));
  });

  /* Bulk actions */
  g('export-selected').addEventListener('click', () => {
    if (!selected.size) {
      toast('Select at least one row before exporting.', 'warning', 'Nothing selected');
      showResult('table-result', 'Export failed: no rows are selected.', 'warning');
      return;
    }
    const data = rows.filter((r) => selected.has(r.id));
    const csv = toCSV(data, ['id', 'name', 'department', 'location', 'role', 'salary', 'joiningDate', 'status']);
    downloadFile(`selected-employees-${AutoHub.stamp()}.csv`, csv, 'text/csv');
    toast(`${data.length} selected row(s) exported as CSV.`, 'success', 'Export complete');
    showResult('table-result', `Exported ${data.length} selected row(s) to CSV.`, 'success');
  });

  g('export-all').addEventListener('click', () => {
    const csv = toCSV(rows, ['id', 'name', 'department', 'location', 'role', 'salary', 'joiningDate', 'status']);
    downloadFile(`all-employees-${AutoHub.stamp()}.csv`, csv, 'text/csv');
    toast(`All ${rows.length} rows exported as CSV.`, 'success', 'Export complete');
    showResult('table-result', `Exported all ${rows.length} rows to CSV.`, 'success');
  });

  g('delete-selected').addEventListener('click', async () => {
    if (!selected.size) {
      toast('Select at least one row before deleting.', 'warning', 'Nothing selected');
      return;
    }
    const ok = await confirmDialog({
      title: `Delete ${selected.size} selected employee(s)?`,
      message: `The following records will be removed: ${[...selected].join(', ')}.`,
      confirmText: `Delete ${selected.size} record(s)`,
      type: 'danger'
    });
    if (!ok) { toast('Bulk delete cancelled.', 'info'); return; }
    const removed = rows.filter((r) => selected.has(r.id));
    rows = rows.filter((r) => !selected.has(r.id));
    const count = selected.size;
    selected.clear();
    render();
    toast(`${count} employee record(s) deleted.`, 'success', 'Bulk delete complete');
    showResult('table-result', `Deleted ${count} record(s): ${removed.map((r) => r.id).join(', ')}. ${rows.length} remain.`, 'success');
    snackbar(`${count} record(s) deleted.`, 'Undo', () => {
      rows = rows.concat(removed).sort((a, b) => a.id.localeCompare(b.id));
      render();
      toast('Bulk delete undone.', 'success', 'Undo successful');
    });
  });

  g('refresh-table').addEventListener('click', async (ev) => {
    const wrap = g('employee-table-wrap');
    const overlay = document.createElement('div');
    overlay.className = 'overlay-block';
    overlay.setAttribute('data-testid', 'table-loading-overlay');
    overlay.innerHTML = '<div><span class="spinner lg"></span><br>Refreshing employee data…</div>';
    wrap.appendChild(overlay);
    ev.target.disabled = true;
    await delay(2000);
    overlay.remove();
    ev.target.disabled = false;
    // Simulate a refresh: small random salary changes
    rows.forEach((r) => { r.salary = Math.round((r.salary * (1 + (Math.random() * 0.04 - 0.02))) / 100) * 100; });
    render();
    toast('Employee data refreshed (salaries re-fetched).', 'success', 'Data refreshed');
    showResult('table-result', `Data refreshed at ${new Date().toLocaleTimeString()} — ${rows.length} rows reloaded.`, 'success');
  });

  g('restore-data').addEventListener('click', () => {
    rows = EMPLOYEES.map((r) => ({ ...r }));
    selected.clear();
    sortKey = null;
    page = 1;
    render();
    toast('Original 32 employee records restored.', 'success', 'Data restored');
    showResult('table-result', 'Table restored to the original 32 records.', 'success');
  });

  render();

  /* ================= 11 · RADIO SELECTION TABLE ================= */
  document.querySelectorAll('#radio-table input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const tr = radio.closest('tr');
      document.querySelectorAll('#radio-table tr').forEach((r) => r.classList.remove('selected'));
      tr.classList.add('selected');
      const cells = Array.from(tr.querySelectorAll('td')).slice(1).map((td) => td.textContent.trim());
      showResult('radio-table-result', `Selected project: ${cells.join(' · ')}`, 'success');
      toast(`Project ${radio.value} selected.`, 'success', 'Row selected');
    });
  });

  /* ================= 15 · SCROLLING TABLE ================= */
  const RESULTS = ['Passed', 'Failed', 'Skipped', 'Blocked'];
  g('scroll-table-body').innerHTML = Array.from({ length: 50 }, (_, i) => {
    const n = String(i + 1).padStart(3, '0');
    const res = RESULTS[i % RESULTS.length];
    const cls = res === 'Passed' ? 'active' : res === 'Failed' ? 'inactive' : res === 'Skipped' ? 'probation' : 'onleave';
    return `<tr data-testid="scroll-row-${n}"><td>TC_${n}</td>
      <td>Practice test case ${i + 1}</td>
      <td><span class="status-pill ${cls}">${res}</span></td></tr>`;
  }).join('');

  /* ================= 15b · LOADING / ERROR STATE TABLE ================= */
  const asyncHost = g('async-table-host');
  function skeletonTable() {
    asyncHost.innerHTML = `
      <div class="table-wrap" data-testid="async-skeleton">
        <table class="data-table"><thead><tr><th>Sprint</th><th>Executed</th><th>Pass %</th></tr></thead>
        <tbody>${Array.from({ length: 4 }, () => `<tr>
          <td><div class="skeleton skeleton-line w-80"></div></td>
          <td><div class="skeleton skeleton-line w-60"></div></td>
          <td><div class="skeleton skeleton-line w-40"></div></td></tr>`).join('')}</tbody></table>
      </div>
      <p class="text-small text-muted mt-1">Skeleton loader visible — wait for the real rows.</p>`;
  }

  g('load-async-table').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    skeletonTable();
    await delay(3000);
    ev.target.disabled = false;
    const data = [
      { sprint: 'Sprint 41', executed: 482, pass: '94.2%' },
      { sprint: 'Sprint 42', executed: 510, pass: '92.7%' },
      { sprint: 'Sprint 43', executed: 533, pass: '95.9%' },
      { sprint: 'Sprint 44', executed: 498, pass: '93.1%' }
    ];
    asyncHost.innerHTML = `
      <div class="table-wrap anim-fade">
        <table class="data-table striped" id="async-table" data-testid="async-table">
          <thead><tr><th>Sprint</th><th>Executed</th><th>Pass %</th></tr></thead>
          <tbody>${data.map((d) => `<tr data-testid="async-row-${d.sprint.replace(/\s/g, '-').toLowerCase()}">
            <td>${d.sprint}</td><td class="num">${d.executed}</td><td class="num">${d.pass}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      <p class="success-msg mt-1" data-testid="async-success">Data loaded successfully after 3 seconds (4 rows).</p>`;
    toast('Async table data loaded after 3 seconds.', 'success', 'Data loaded');
    log({ type: 'async-load', id: 'async-table', text: 'Async table', value: '4 rows after 3000ms', result: 'PASS' });
  });

  g('fail-async-table').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    skeletonTable();
    await delay(2500);
    ev.target.disabled = false;
    asyncHost.innerHTML = `
      <div class="alert alert-danger" data-testid="async-error" role="alert">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>
        <div><strong>Failed to load sprint data.</strong><br>
          Simulated error <code class="inline-code">ERR_TIMEOUT_504</code> — press “Load data (3s)” to retry.</div>
      </div>`;
    toast('Simulated data load failure (ERR_TIMEOUT_504).', 'error', 'Load failed');
    log({ type: 'async-load', id: 'async-table', text: 'Async table', value: 'ERR_TIMEOUT_504', result: 'FAIL' });
  });

  g('clear-async-table').addEventListener('click', () => {
    asyncHost.innerHTML = '<p class="text-muted text-small" data-testid="async-empty">No data loaded. Press “Load data (3s)”.</p>';
  });
  g('clear-async-table').click();
});
