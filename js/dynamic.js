/* ==========================================================================
   dynamic.js — interaction & synchronisation logic for four practice pages
     • alerts.html            → native dialogs, modal types, toasts, snackbars
     • windows.html           → tabs, windows, child-page data exchange, app tabs
     • mouse-actions.html     → mouse + keyboard actions, drag & drop, canvas
     • dynamic-elements.html  → waits, delays, loaders, stale elements, overlays
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  const page = e.detail.page;
  if (page === 'alerts') initAlertsPage();
  if (page === 'windows') initWindowsPage();
  if (page === 'mouse-actions') initMousePage();
  if (page === 'dynamic-elements') initDynamicPage();
});

/* ==========================================================================
   ALERTS & POPUPS
   ========================================================================== */
function initAlertsPage() {
  const { showResult, toast, snackbar, log, openModal, closeModal, delay, setFieldError, setFormSummary, escapeHtml } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ---------- 1 · native dialogs ---------- */
  g('simple-alert-button').addEventListener('click', () => {
    window.alert('This is a simple JavaScript alert from the Automation Testing Practice Hub.');
    showResult('alert-result', 'Simple alert: the user accepted the dialog (only OK is available).', 'success');
    log({ type: 'alert', id: 'simple-alert-button', text: 'Show alert()', value: 'accepted', result: 'PASS' });
  });

  g('confirm-alert-button').addEventListener('click', () => {
    const ok = window.confirm('Do you want to continue with this practice action?');
    showResult('alert-result',
      `Confirm alert: user pressed ${ok ? 'OK' : 'Cancel'} (${ok}).`, ok ? 'success' : 'warning');
    log({ type: 'confirm', id: 'confirm-alert-button', text: 'Show confirm()', value: String(ok), result: ok ? 'PASS' : 'WARN' });
  });

  g('prompt-alert-button').addEventListener('click', () => {
    const value = window.prompt('Please enter your automation tool of choice:');
    if (value === null) {
      showResult('alert-result', 'Prompt alert: the user dismissed the dialog (null returned).', 'warning');
      log({ type: 'prompt', id: 'prompt-alert-button', text: 'Show prompt()', value: 'dismissed', result: 'WARN' });
    } else {
      showResult('alert-result', `Prompt alert: the user entered "${value}".`, 'success');
      log({ type: 'prompt', id: 'prompt-alert-button', text: 'Show prompt()', value, result: 'PASS' });
    }
  });

  g('prompt-default-button').addEventListener('click', () => {
    const value = window.prompt('Confirm the release version:', 'v2.4.1');
    showResult('alert-result',
      value === null ? 'Prompt with default: dismissed (null returned).' : `Prompt with default: returned "${value}".`,
      value === null ? 'warning' : 'success');
  });

  g('delayed-alert-button').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    showResult('alert-result', 'A native alert will appear in 3 seconds — register your dialog handler now.', 'info');
    await delay(3000);
    ev.target.disabled = false;
    window.alert('Delayed alert: this dialog appeared 3 seconds after the click.');
    showResult('alert-result', 'Delayed alert accepted after the 3 second wait.', 'success');
    log({ type: 'alert', id: 'delayed-alert-button', text: 'alert() after 3 seconds', value: 'accepted after 3000ms', result: 'PASS' });
  });

  /* ---------- 2 · modal types ---------- */
  const modalNames = {
    'success-modal': 'Success modal', 'warning-modal': 'Warning modal', 'error-modal': 'Error modal',
    'info-modal': 'Information modal', 'delete-modal': 'Delete confirmation modal', 'session-modal': 'Session expired modal',
    'form-modal': 'Modal with input fields', 'nested-modal-1': 'Outer nested modal', 'nested-modal-2': 'Inner nested modal',
    'autoclose-modal': 'Auto-closing modal', 'static-modal': 'Static backdrop modal'
  };
  Object.keys(modalNames).forEach((id) => {
    const node = g(id);
    if (!node) return;
    new MutationObserver(() => {
      const open = node.classList.contains('open');
      const target = ['form-modal', 'nested-modal-1', 'nested-modal-2', 'autoclose-modal', 'static-modal'].includes(id)
        ? 'advanced-modal-result' : 'modal-result';
      showResult(target, `${modalNames[id]} is ${open ? 'OPEN' : 'CLOSED'} (element id: ${id}).`, open ? 'info' : 'success');
    }).observe(node, { attributes: true, attributeFilter: ['class'] });
  });

  g('warning-modal-leave').addEventListener('click', () => {
    closeModal('warning-modal');
    showResult('modal-result', 'Warning modal: the user chose “Discard and leave” — changes were discarded.', 'warning');
    toast('Unsaved changes discarded.', 'warning', 'Changes discarded');
  });

  g('error-modal-retry').addEventListener('click', async () => {
    await AutoHub.withButtonLoading(g('error-modal-retry'), 1200, 'Retrying');
    closeModal('error-modal');
    showResult('modal-result', 'Error modal: retry completed successfully on the second attempt.', 'success');
    toast('Retry succeeded — record saved.', 'success', 'Retry successful');
  });

  g('open-delete-modal').addEventListener('click', () => {
    g('delete-confirm-input').value = '';
    g('delete-modal-confirm').disabled = true;
    openModal('delete-modal');
  });
  g('delete-confirm-input').addEventListener('input', (ev) => {
    const match = ev.target.value === 'DELETE';
    g('delete-modal-confirm').disabled = !match;
    showResult('modal-result',
      match ? 'Confirmation text matches — the Delete button is now enabled.'
        : `Confirmation text "${ev.target.value}" does not match "DELETE" — the button stays disabled.`,
      match ? 'success' : 'warning');
  });
  g('delete-modal-confirm').addEventListener('click', async () => {
    await AutoHub.withButtonLoading(g('delete-modal-confirm'), 1000, 'Deleting');
    closeModal('delete-modal');
    toast('Record REC-88213 deleted permanently.', 'success', 'Record deleted');
    showResult('modal-result', 'Delete confirmation modal: record REC-88213 was deleted after typing DELETE.', 'success');
    snackbar('Record REC-88213 deleted.', 'Undo', () => toast('Delete undone — record restored.', 'success', 'Undo successful'));
  });

  /* ---------- 3 · advanced modals ---------- */
  g('form-modal-save').addEventListener('click', () => {
    const title = g('modal-note-title');
    const body = g('modal-note-body');
    const errors = [];
    if (!title.value.trim()) { setFieldError(title, 'Note title is required'); errors.push('Note title is required'); }
    else setFieldError(title, '');
    if (!body.value.trim()) { setFieldError(body, 'Details are required'); errors.push('Details are required'); }
    else if (body.value.trim().length < 10) { setFieldError(body, 'Details must be at least 10 characters'); errors.push('Details must be at least 10 characters'); }
    else setFieldError(body, '');

    if (errors.length) {
      setFormSummary(g('form-modal-summary'), errors, 'The note could not be saved');
      showResult('advanced-modal-result', `Modal form validation failed with ${errors.length} error(s).`, 'error');
      return;
    }
    setFormSummary(g('form-modal-summary'), []);
    const ref = `NOTE-${Math.floor(Math.random() * 9000 + 1000)}`;
    closeModal('form-modal');
    toast(`Note ${ref} saved (${g('modal-note-priority').value} priority).`, 'success', 'Note saved');
    showResult('advanced-modal-result',
      `Modal form submitted: ${ref} · title="${title.value}" · priority=${g('modal-note-priority').value}.`, 'success');
    title.value = '';
    body.value = '';
  });

  g('open-autoclose-modal').addEventListener('click', async () => {
    openModal('autoclose-modal');
    let left = 5;
    g('autoclose-counter').textContent = String(left);
    g('autoclose-progress').style.width = '100%';
    const timer = setInterval(() => {
      left--;
      g('autoclose-counter').textContent = String(Math.max(0, left));
      g('autoclose-progress').style.width = `${(left / 5) * 100}%`;
      if (left <= 0) {
        clearInterval(timer);
        closeModal('autoclose-modal');
        toast('The auto-closing modal closed itself after 5 seconds.', 'info', 'Modal closed');
        showResult('advanced-modal-result', 'Auto-closing modal closed automatically after 5 seconds.', 'success');
      }
    }, 1000);
  });

  g('open-static-modal').addEventListener('click', () => openModal('static-modal'));

  /* ---------- 4 · toasts, snackbars, delayed popup ---------- */
  const toastButtons = {
    'toast-success': ['Employee record saved successfully.', 'success', 'Success'],
    'toast-error': ['Failed to save the record: duplicate employee ID.', 'error', 'Error'],
    'toast-warning': ['Your session expires in 5 minutes.', 'warning', 'Warning'],
    'toast-info': ['A new practice module was added to the hub.', 'info', 'Information']
  };
  Object.entries(toastButtons).forEach(([id, [msg, type, title]]) => {
    g(id).addEventListener('click', () => {
      toast(msg, type, title);
      showResult('notification-result', `${title} toast displayed: "${msg}" (auto-closes in ~4 seconds).`, type === 'error' ? 'error' : 'info');
    });
  });

  g('toast-sticky').addEventListener('click', () => {
    toast('This toast does not close automatically — dismiss it with the × button.', 'info', 'Sticky notification', 0);
    showResult('notification-result', 'Sticky toast displayed — it stays until dismissed manually.', 'info');
  });

  g('snackbar-plain').addEventListener('click', () => {
    snackbar('Settings saved to your local browser storage.');
    showResult('notification-result', 'Snackbar displayed at the bottom of the page (6 second lifetime).', 'info');
  });

  g('snackbar-undo').addEventListener('click', () => {
    snackbar('Test case TC_014 removed from the suite.', 'Undo', () => {
      toast('TC_014 restored to the suite.', 'success', 'Undo successful');
      showResult('notification-result', 'Snackbar Undo pressed — the action was reverted.', 'success');
    });
    showResult('notification-result', 'Snackbar with an Undo action displayed — press Undo within 6 seconds.', 'info');
  });

  g('delayed-popup').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    showResult('notification-result', 'A modal popup will appear in 4 seconds…', 'info');
    await delay(4000);
    ev.target.disabled = false;
    openModal('info-modal');
    toast('Delayed popup opened after 4 seconds.', 'info', 'Popup ready');
    showResult('notification-result', 'Delayed popup appeared after 4 seconds (the information modal).', 'success');
    log({ type: 'delayed-popup', id: 'info-modal', text: 'Delayed popup', value: 'opened after 4000ms', result: 'PASS' });
  });

  g('clear-notifications').addEventListener('click', () => {
    document.querySelectorAll('#toast-container .toast').forEach((t) => t.remove());
    document.querySelectorAll('#snackbar-container .snackbar').forEach((s) => s.remove());
    showResult('notification-result', 'All visible toasts and snackbars removed.', 'info');
  });
}

/* ==========================================================================
   WINDOWS & TABS
   ========================================================================== */
function initWindowsPage() {
  const { showResult, toast, log, escapeHtml, Store } = AutoHub;
  const g = (id) => document.getElementById(id);
  const children = [];

  function openChild(url, name, features) {
    const win = window.open(url, name, features);
    if (!win) {
      showResult('window-result', 'The browser blocked the popup. Allow popups for this page and try again.', 'error');
      toast('Popup blocked by the browser.', 'error', 'Popup blocked');
      return null;
    }
    children.push(win);
    return win;
  }

  g('open-new-tab').addEventListener('click', () => {
    openChild('pages/child-window-1.html', '_blank');
    showResult('window-result',
      'Opened pages/child-window-1.html in a new TAB. Title: "Child Window One | Practice Hub". '
      + `Open child windows tracked by this page: ${children.length}.`, 'success');
    toast('New tab opened — switch to the new window handle.', 'success', 'Tab opened');
    log({ type: 'window-open', id: 'open-new-tab', text: 'Open a new tab', value: 'child-window-1.html', result: 'PASS' });
  });

  g('open-new-window').addEventListener('click', () => {
    openChild('pages/child-window-2.html', 'ChildWindowTwo', 'width=900,height=600,left=180,top=120');
    showResult('window-result',
      'Opened pages/child-window-2.html in a new WINDOW (900×600). Title: "Child Window Two | Practice Hub".', 'success');
    toast('New window opened (900×600).', 'success', 'Window opened');
    log({ type: 'window-open', id: 'open-new-window', text: 'Open a new window', value: '900x600', result: 'PASS' });
  });

  g('open-multiple-tabs').addEventListener('click', () => {
    ['pages/child-window-1.html', 'pages/child-window-2.html', 'pages/child-window-3.html']
      .forEach((url, i) => openChild(url, `_blank_${i}`));
    showResult('window-result',
      `Opened 3 tabs at once. Total handles now: 1 parent + ${children.length} children. `
      + 'Iterate getWindowHandles() and assert each title.', 'success');
    toast('Three tabs opened at once.', 'success', 'Tabs opened');
  });

  g('open-child-page').addEventListener('click', () => {
    openChild('pages/child-window-1.html', 'DataExchangeChild', 'width=760,height=620');
    showResult('window-result',
      'Child page opened for data exchange. Type a message there and press “Send to parent”.', 'info');
  });

  g('close-child-window').addEventListener('click', () => {
    const win = children.pop();
    if (!win || win.closed) {
      showResult('window-result', 'No open child window to close.', 'warning');
      toast('There is no open child window to close.', 'warning', 'Nothing to close');
      return;
    }
    win.close();
    showResult('window-result', `Last child window closed. Remaining tracked children: ${children.length}.`, 'success');
    toast('Child window closed.', 'success', 'Window closed');
  });

  g('close-all-children').addEventListener('click', () => {
    let closed = 0;
    while (children.length) {
      const win = children.pop();
      if (win && !win.closed) { win.close(); closed++; }
    }
    showResult('window-result', `Closed ${closed} child window(s). Only the parent window remains.`, closed ? 'success' : 'warning');
    toast(closed ? `${closed} child window(s) closed.` : 'No child windows were open.', closed ? 'success' : 'warning');
  });

  g('count-children').addEventListener('click', () => {
    const open = children.filter((w) => w && !w.closed).length;
    showResult('window-result', `Open child windows tracked by this page: ${open}. Total window handles: ${open + 1}.`, 'info');
  });

  /* ---- receive data from a child page ---- */
  function handleChildData(data) {
    const from = data.from || 'unknown-child';
    const message = data.message || '(empty message)';
    const time = data.time ? new Date(data.time).toLocaleTimeString() : new Date().toLocaleTimeString();
    showResult('child-message',
      `Received from ${from} at ${time} → "${message}"`, 'success');
    toast(`Message received from ${from}.`, 'success', 'Data from child window');
    log({ type: 'child-message', id: 'child-message', text: from, value: message, result: 'PASS' });
  }
  // Exposed so a same-origin child can call it directly: window.opener.receiveChildMessage({...})
  window.receiveChildMessage = handleChildData;

  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.athChildMessage) handleChildData(ev.data);
  });

  // localStorage fallback (works even when direct access is blocked by the browser)
  window.addEventListener('storage', (ev) => {
    if (ev.key === 'ath_child_message' && ev.newValue) {
      try { handleChildData(JSON.parse(ev.newValue)); } catch (err) { /* ignore */ }
    }
  });
  // Poll as a last resort (file:// in some browsers does not fire storage events)
  let lastSeen = JSON.stringify(Store.get('ath_child_message', null));
  setInterval(() => {
    const current = JSON.stringify(Store.get('ath_child_message', null));
    if (current !== lastSeen) {
      lastSeen = current;
      const data = Store.get('ath_child_message', null);
      if (data) handleChildData(data);
    }
  }, 1000);

  /* ---- simulated app tabs ---- */
  document.querySelectorAll('[data-tabs] .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      showResult('app-tab-result', `Active tab: ${btn.textContent.trim()} (panel id: ${btn.getAttribute('data-tab')})`, 'info');
    });
  });
}

/* ==========================================================================
   MOUSE & KEYBOARD ACTIONS
   ========================================================================== */
function initMousePage() {
  const { showResult, toast, log, escapeHtml, fmtTime, copyText } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ---------- interaction list (last 10) ---------- */
  const interactions = [];
  function addInteraction(action, element, detail) {
    interactions.unshift({ time: new Date(), action, element, detail });
    if (interactions.length > 10) interactions.length = 10;
    g('interaction-body').innerHTML = interactions.map((i, idx) => `
      <tr data-testid="interaction-row-${idx}">
        <td>${interactions.length - idx}</td>
        <td>${fmtTime(i.time)}</td>
        <td><strong>${escapeHtml(i.action)}</strong></td>
        <td>${escapeHtml(i.element)}</td>
        <td>${escapeHtml(i.detail)}</td>
      </tr>`).join('');
  }
  g('clear-interactions').addEventListener('click', () => {
    interactions.length = 0;
    g('interaction-body').innerHTML =
      '<tr><td colspan="5" class="text-center text-muted" data-testid="interaction-empty">No interactions yet.</td></tr>';
    toast('Interaction list cleared.', 'info');
  });

  /* ---------- 1 · mouse actions ---------- */
  let clickCount = 0;
  g('single-click-box').addEventListener('click', (ev) => {
    clickCount++;
    ev.currentTarget.classList.add('hit');
    showResult('mouse-result', `Single click detected (${clickCount} total) on #single-click-box.`, 'success');
    addInteraction('click', '#single-click-box', `count=${clickCount}`);
  });

  g('double-click-box').addEventListener('dblclick', (ev) => {
    ev.currentTarget.classList.add('hit');
    ev.currentTarget.textContent = 'Double click registered!';
    showResult('mouse-result', 'Double click detected on #double-click-box.', 'success');
    addInteraction('dblclick', '#double-click-box', 'double click');
    toast('Double click registered.', 'success', 'Double click');
  });
  g('double-click-box').addEventListener('click', () => {
    addInteraction('click', '#double-click-box', 'single click (ignored)');
  });

  const contextMenu = g('context-menu');
  g('right-click-box').addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    contextMenu.style.left = `${Math.min(ev.clientX, window.innerWidth - 190)}px`;
    contextMenu.style.top = `${ev.clientY}px`;
    contextMenu.classList.add('open');
    showResult('mouse-result', `Right click detected at x=${ev.clientX}, y=${ev.clientY} — custom context menu opened.`, 'success');
    addInteraction('contextmenu', '#right-click-box', `x=${ev.clientX}, y=${ev.clientY}`);
  });
  document.addEventListener('click', () => contextMenu.classList.remove('open'));
  contextMenu.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-context-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-context-action');
    contextMenu.classList.remove('open');
    if (action === 'copy') {
      const ok = await copyText('Right click target element text');
      toast(ok ? 'Element text copied.' : 'Clipboard blocked by the browser.', ok ? 'success' : 'warning');
    } else {
      toast(`Context menu action "${action}" executed (simulated).`, 'info', 'Context action');
    }
    showResult('mouse-result', `Context menu item "${btn.textContent.trim()}" clicked (action=${action}).`, 'success');
    addInteraction('context-action', `[data-context-action="${action}"]`, btn.textContent.trim());
  });

  let hoverCount = 0;
  g('hover-box').addEventListener('mouseover', (ev) => {
    hoverCount++;
    ev.currentTarget.textContent = `Hovered ${hoverCount} time(s)`;
    showResult('mouse-result', `Mouse hover detected on #hover-box (${hoverCount} time(s)).`, 'success');
    addInteraction('mouseover', '#hover-box', `count=${hoverCount}`);
  });

  g('enter-leave-box').addEventListener('mouseenter', (ev) => {
    ev.currentTarget.textContent = 'mouseenter fired';
    ev.currentTarget.classList.add('hit');
    addInteraction('mouseenter', '#enter-leave-box', 'entered');
    showResult('mouse-result', 'mouseenter event fired on #enter-leave-box.', 'info');
  });
  g('enter-leave-box').addEventListener('mouseleave', (ev) => {
    ev.currentTarget.textContent = 'mouseleave fired';
    ev.currentTarget.classList.remove('hit');
    addInteraction('mouseleave', '#enter-leave-box', 'left');
    showResult('mouse-result', 'mouseleave event fired on #enter-leave-box.', 'info');
  });

  // Click and hold for one second
  const holdBox = g('click-hold-box');
  let holdTimer = null;
  let holdStart = 0;
  holdBox.addEventListener('mousedown', () => {
    holdStart = Date.now();
    holdBox.textContent = 'Holding…';
    holdTimer = setTimeout(() => {
      holdBox.textContent = 'Hold completed (1s)';
      holdBox.classList.add('hit');
      showResult('mouse-result', 'Click-and-hold completed: the button was held for at least 1000 ms.', 'success');
      addInteraction('click-and-hold', '#click-hold-box', 'held 1000ms');
      toast('Click and hold registered (1 second).', 'success', 'Hold complete');
    }, 1000);
  });
  const cancelHold = () => {
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = null;
    const held = Date.now() - holdStart;
    if (held < 1000) {
      holdBox.textContent = `Released too early (${held} ms)`;
      showResult('mouse-result', `Click released after only ${held} ms — hold for 1000 ms to succeed.`, 'warning');
      addInteraction('click-and-hold', '#click-hold-box', `released after ${held}ms`);
    }
  };
  holdBox.addEventListener('mouseup', cancelHold);
  holdBox.addEventListener('mouseleave', cancelHold);

  // Hover menu
  const hoverWrap = g('hover-menu-wrap');
  const hoverMenu = g('hover-menu');
  const showHoverMenu = (show) => {
    hoverMenu.style.display = show ? 'block' : 'none';
    g('hover-menu-trigger').setAttribute('aria-expanded', String(show));
  };
  showHoverMenu(false);
  hoverWrap.addEventListener('mouseenter', () => showHoverMenu(true));
  hoverWrap.addEventListener('mouseleave', () => showHoverMenu(false));
  g('hover-menu-trigger').addEventListener('focus', () => showHoverMenu(true));
  hoverMenu.addEventListener('click', (ev) => {
    const item = ev.target.closest('a');
    if (!item) return;
    ev.preventDefault();
    showResult('hover-menu-result', `Hover menu item clicked: "${item.textContent.trim()}" (href=${item.getAttribute('href')}).`, 'success');
    addInteraction('hover-then-click', item.getAttribute('data-testid'), item.textContent.trim());
    showHoverMenu(false);
  });

  // Resizable box
  if (window.ResizeObserver) {
    const ro = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        const { width, height } = entry.contentRect;
        showResult('resize-result', `Box resized to ${Math.round(width)} × ${Math.round(height)} px.`, 'info');
      });
    });
    ro.observe(g('resizable-box'));
  }

  /* ---------- 2 · drag and drop ---------- */
  let dragged = null;
  document.querySelectorAll('.drag-item[draggable="true"]').forEach((item) => {
    item.addEventListener('dragstart', (ev) => {
      dragged = item;
      item.classList.add('dragging');
      ev.dataTransfer.setData('text/plain', item.id);
      ev.dataTransfer.effectAllowed = 'move';
      addInteraction('dragstart', `#${item.id}`, item.textContent.trim());
    });
    item.addEventListener('dragend', () => item.classList.remove('dragging'));
  });

  ['drag-source', 'drop-target', 'drop-target-2'].forEach((id) => {
    const zone = g(id);
    zone.addEventListener('dragover', (ev) => { ev.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      zone.classList.remove('over');
      const itemId = ev.dataTransfer.getData('text/plain');
      const item = document.getElementById(itemId) || dragged;
      if (!item) return;
      zone.appendChild(item);
      const counts = {
        'drag-source': g('drag-source').querySelectorAll('.drag-item').length,
        'drop-target': g('drop-target').querySelectorAll('.drag-item').length,
        'drop-target-2': g('drop-target-2').querySelectorAll('.drag-item').length
      };
      showResult('drag-result',
        `Dropped "${item.textContent.trim()}" into #${id}. Source: ${counts['drag-source']} · Plan: ${counts['drop-target']} · Archive: ${counts['drop-target-2']}.`,
        'success');
      toast(`"${item.textContent.trim()}" moved to ${id}.`, 'success', 'Item dropped');
      addInteraction('drop', `#${id}`, item.textContent.trim());
      log({ type: 'drag-drop', id: item.id, text: item.textContent.trim(), value: `dropped into ${id}`, result: 'PASS' });
    });
  });

  /* ---------- sortable list ---------- */
  const sortable = g('sortable-list');
  let sortDragged = null;
  sortable.querySelectorAll('li').forEach((li) => {
    li.addEventListener('dragstart', () => { sortDragged = li; li.classList.add('dragging'); });
    li.addEventListener('dragend', () => {
      li.classList.remove('dragging');
      const order = Array.from(sortable.children).map((c) => c.getAttribute('data-value')).join(' → ');
      showResult('sort-result', `New order: ${order}`, 'success');
      addInteraction('sort', '#sortable-list', order);
    });
    li.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      if (!sortDragged || sortDragged === li) return;
      const rect = li.getBoundingClientRect();
      const after = (ev.clientY - rect.top) / rect.height > 0.5;
      sortable.insertBefore(sortDragged, after ? li.nextSibling : li);
    });
  });

  /* ---------- slider ---------- */
  g('action-slider').addEventListener('input', (ev) => {
    g('slider-progress').style.width = `${ev.target.value}%`;
  });
  g('action-slider').addEventListener('change', (ev) => {
    showResult('mouse-result', `Slider value changed to ${ev.target.value}%.`, 'success');
    addInteraction('slider', '#action-slider', `${ev.target.value}%`);
  });

  /* ---------- canvas drawing ---------- */
  const canvas = g('draw-canvas');
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let strokes = 0;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7c3aed';

  const pos = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height)
    };
  };
  canvas.addEventListener('pointerdown', (ev) => {
    drawing = true;
    strokes++;
    const p = pos(ev);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    g('canvas-status').textContent = `Strokes: ${strokes}`;
    addInteraction('draw-start', '#draw-canvas', `x=${Math.round(p.x)}, y=${Math.round(p.y)}`);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drawing) return;
    const p = pos(ev);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  const stopDraw = () => { drawing = false; };
  canvas.addEventListener('pointerup', stopDraw);
  canvas.addEventListener('pointerleave', stopDraw);
  g('clear-canvas').addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes = 0;
    g('canvas-status').textContent = 'Strokes: 0';
    toast('Canvas cleared.', 'info');
  });

  /* ---------- 3 · keyboard actions ---------- */
  g('enter-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const value = g('enter-input').value;
    showResult('enter-result',
      value ? `Form submitted with value "${value}" (Enter key or Submit button).`
        : 'Form submitted with an empty value — add validation in your test expectations.',
      value ? 'success' : 'warning');
    addInteraction('submit', '#enter-form', value || '(empty)');
    toast('Form submitted.', 'success', 'Enter key');
  });

  ['tab-1', 'tab-2', 'tab-3', 'tab-4'].forEach((id) => {
    g(id).addEventListener('focus', () => {
      showResult('focus-result',
        `Focused #${id} (tabindex=${g(id).getAttribute('tabindex')}, placeholder="${g(id).placeholder}").`, 'info');
      addInteraction('focus', `#${id}`, `tabindex=${g(id).getAttribute('tabindex')}`);
    });
  });

  ['copy-source', 'paste-target'].forEach((id) => {
    const node = g(id);
    node.addEventListener('copy', () => {
      showResult('clipboard-result', `Copy event detected on #${id} — value copied to the clipboard.`, 'success');
      addInteraction('copy', `#${id}`, node.value);
    });
    node.addEventListener('cut', () => {
      showResult('clipboard-result', `Cut event detected on #${id}.`, 'warning');
    });
    node.addEventListener('paste', (ev) => {
      const pasted = (ev.clipboardData || window.clipboardData)?.getData('text') || '';
      showResult('clipboard-result', `Paste event detected on #${id} — pasted text: "${pasted}".`, 'success');
      addInteraction('paste', `#${id}`, pasted);
    });
    node.addEventListener('select', () => {
      if (node.selectionStart === 0 && node.selectionEnd === node.value.length && node.value) {
        showResult('clipboard-result', `Select-all detected on #${id} (${node.value.length} characters selected).`, 'info');
      }
    });
  });

  /* ---------- arrow key navigation ---------- */
  const arrowList = g('arrow-list');
  const options = Array.from(arrowList.querySelectorAll('li'));
  let arrowIndex = -1;
  function highlight(index) {
    options.forEach((o, i) => {
      o.classList.toggle('selected', i === index);
      o.style.background = i === index ? 'var(--brand-gradient-soft)' : '';
      o.setAttribute('aria-selected', String(i === index));
    });
    if (index > -1) {
      showResult('arrow-result', `Highlighted option ${index + 1} of ${options.length}: "${options[index].textContent.trim()}".`, 'info');
    }
  }
  arrowList.addEventListener('keydown', (ev) => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(ev.key)) {
      ev.preventDefault();
      if (ev.key === 'ArrowDown') arrowIndex = (arrowIndex + 1) % options.length;
      if (ev.key === 'ArrowUp') arrowIndex = (arrowIndex - 1 + options.length) % options.length;
      if (ev.key === 'Home') arrowIndex = 0;
      if (ev.key === 'End') arrowIndex = options.length - 1;
      highlight(arrowIndex);
      addInteraction('arrow-key', '#arrow-list', `${ev.key} → index ${arrowIndex}`);
    } else if (ev.key === 'Enter' && arrowIndex > -1) {
      const value = options[arrowIndex].getAttribute('data-value');
      showResult('arrow-result', `Selected "${value}" with the Enter key.`, 'success');
      toast(`${value} selected using the keyboard.`, 'success', 'Keyboard selection');
      addInteraction('enter-select', '#arrow-list', value);
    } else if (ev.key === 'Escape') {
      arrowIndex = -1;
      highlight(-1);
      showResult('arrow-result', 'Selection cleared with the Escape key.', 'info');
    }
  });
  arrowList.addEventListener('click', (ev) => {
    const li = ev.target.closest('li');
    if (!li) return;
    arrowIndex = options.indexOf(li);
    highlight(arrowIndex);
  });

  /* ---------- key logger + shortcuts ---------- */
  g('key-logger').addEventListener('keydown', (ev) => {
    const combo = [ev.ctrlKey && 'Ctrl', ev.altKey && 'Alt', ev.shiftKey && 'Shift', ev.metaKey && 'Meta', ev.key]
      .filter(Boolean).join(' + ');
    showResult('key-result',
      `key="${ev.key}" · code="${ev.code}" · keyCode=${ev.keyCode} · combination="${combo}"`, 'info');
    addInteraction('keydown', '#key-logger', combo);
  });

  document.addEventListener('keydown', (ev) => {
    const isCtrl = ev.ctrlKey || ev.metaKey;
    if (isCtrl && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      AutoHub.toast('Ctrl + S detected — simulated save completed.', 'success', 'Shortcut');
      showResult('key-result', 'Shortcut Ctrl + S detected: simulated save executed.', 'success');
      addInteraction('shortcut', 'document', 'Ctrl + S');
    }
    if (isCtrl && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      g('key-logger').focus();
      AutoHub.toast('Ctrl + K detected — focus moved to the key logger.', 'info', 'Shortcut');
      addInteraction('shortcut', 'document', 'Ctrl + K');
    }
    if (ev.shiftKey && ev.key === '?') {
      AutoHub.openModal('shortcut-modal');
      addInteraction('shortcut', 'document', 'Shift + ?');
    }
  });
}

/* ==========================================================================
   DYNAMIC ELEMENTS & WAITS
   ========================================================================== */
function initDynamicPage() {
  const { showResult, toast, log, delay, escapeHtml, icon } = AutoHub;
  const g = (id) => document.getElementById(id);
  const timers = [];
  const track = (t) => { timers.push(t); return t; };

  /* ---------- 1 · appear / disappear / enable ---------- */
  function runAppear() {
    const slot = g('delayed-element-slot');
    slot.innerHTML = '<div class="loading-block"><span class="spinner dark"></span> Loading…</div>';
    track(setTimeout(() => {
      slot.innerHTML = `<div class="alert alert-success mb-0 anim-bounce" id="delayed-element" data-testid="delayed-element">
        I appeared after 3 seconds!</div>`;
      showResult('dynamic-result', 'Element #delayed-element became visible after 3000 ms.', 'success');
      toast('Element appeared after 3 seconds.', 'success', 'Element visible');
      log({ type: 'wait-visible', id: 'delayed-element', text: 'I appeared after 3 seconds!', value: '3000ms', result: 'PASS' });
    }, 3000));
  }
  g('restart-appear').addEventListener('click', () => { runAppear(); toast('Appear test restarted.', 'info', 'Test restarted'); });
  runAppear();

  function runDisappear() {
    const slot = g('disappearing-slot');
    slot.innerHTML = `<div class="alert alert-warning mb-0" id="disappearing-element" data-testid="disappearing-element">
      I will disappear in <strong id="disappear-counter" data-testid="disappear-counter">5</strong>s</div>`;
    let left = 5;
    const t = track(setInterval(() => {
      left--;
      const counter = g('disappear-counter');
      if (counter) counter.textContent = String(Math.max(0, left));
      if (left <= 0) {
        clearInterval(t);
        slot.innerHTML = '<p class="text-small text-muted" data-testid="disappeared-note">The element is gone — assert invisibility.</p>';
        showResult('dynamic-result', 'Element #disappearing-element was removed from the DOM after 5000 ms.', 'success');
        toast('Element disappeared after 5 seconds.', 'info', 'Element gone');
        log({ type: 'wait-invisible', id: 'disappearing-element', text: 'Disappearing element', value: 'removed after 5000ms', result: 'PASS' });
      }
    }, 1000));
  }
  g('restart-disappear').addEventListener('click', () => { runDisappear(); toast('Disappear test restarted.', 'info', 'Test restarted'); });
  runDisappear();

  function runEnable() {
    const btn = g('enable-after-delay');
    btn.disabled = true;
    btn.textContent = 'Enabled in 4s…';
    g('enable-status').textContent = 'State: disabled';
    track(setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'I am clickable now';
      g('enable-status').textContent = 'State: enabled';
      showResult('dynamic-result', 'Button #enable-after-delay became clickable after 4000 ms.', 'success');
      toast('Button is now clickable.', 'success', 'Element ready');
      log({ type: 'wait-clickable', id: 'enable-after-delay', text: 'Delayed button', value: 'enabled after 4000ms', result: 'PASS' });
    }, 4000));
  }
  g('enable-after-delay').addEventListener('click', () => {
    showResult('dynamic-result', 'The delayed button was clicked successfully after the wait.', 'success');
  });
  g('restart-enable').addEventListener('click', () => { runEnable(); toast('Enable test restarted.', 'info', 'Test restarted'); });
  runEnable();

  /* ---------- 2 · changing text / ids / classes ---------- */
  const PIPELINE = ['Idle', 'Queued', 'Building', 'Testing', 'Deploying', 'Completed'];
  let pipelineTimer = null;
  function runPipeline() {
    if (pipelineTimer) clearInterval(pipelineTimer);
    let i = 0;
    g('auto-status').textContent = PIPELINE[0];
    pipelineTimer = track(setInterval(() => {
      i++;
      if (i >= PIPELINE.length) {
        clearInterval(pipelineTimer);
        pipelineTimer = null;
        showResult('dynamic-result', 'Pipeline text reached the final state "Completed".', 'success');
        toast('Pipeline completed — text is now "Completed".', 'success', 'Text changed');
        log({ type: 'wait-text', id: 'auto-status', text: 'Pipeline status', value: 'Completed', result: 'PASS' });
        return;
      }
      g('auto-status').textContent = PIPELINE[i];
      g('auto-status').setAttribute('data-state', PIPELINE[i].toLowerCase());
    }, 2000));
  }
  g('start-pipeline').addEventListener('click', runPipeline);
  g('restart-pipeline').addEventListener('click', () => {
    g('auto-status').textContent = 'Idle';
    if (pipelineTimer) { clearInterval(pipelineTimer); pipelineTimer = null; }
    toast('Pipeline test reset to "Idle".', 'info', 'Test restarted');
  });

  function regenerateDynId() {
    const btn = document.querySelector('[data-testid="dynamic-id-target"]');
    const newId = `dyn-${Math.floor(Math.random() * 900000 + 100000)}`;
    btn.id = newId;
    g('dyn-id-value').textContent = newId;
    log({ type: 'dynamic-id', id: newId, text: 'Dynamic ID button', value: 'regenerated', result: 'PASS' });
  }
  g('regenerate-dyn-id').addEventListener('click', () => {
    regenerateDynId();
    toast('ID regenerated — use starts-with(@id,"dyn-") instead.', 'warning', 'Dynamic ID');
  });
  regenerateDynId();
  document.querySelector('[data-testid="dynamic-id-target"]').addEventListener('click', (ev) => {
    showResult('dynamic-result', `Dynamic-ID button clicked. Current id="${ev.currentTarget.id}".`, 'success');
  });

  const CLASS_STATES = ['idle', 'loading', 'success', 'error'];
  let classIndex = 0;
  g('rotate-class').addEventListener('click', () => {
    classIndex = (classIndex + 1) % CLASS_STATES.length;
    const state = CLASS_STATES[classIndex];
    const box = g('dynamic-class-box');
    box.className = `action-box state-${state}`;
    box.setAttribute('data-state', state);
    box.textContent = `class: action-box state-${state}`;
    showResult('dynamic-result', `Class rotated to "action-box state-${state}" (data-state="${state}").`, 'info');
  });

  const HEALTH = [['Healthy', 'active'], ['Degraded', 'onleave'], ['Failing', 'inactive'], ['Recovering', 'probation']];
  let refreshTimer = null;
  let refreshCount = 0;
  g('toggle-auto-refresh').addEventListener('click', (ev) => {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
      ev.target.textContent = 'Start auto refresh';
      showResult('dynamic-result', `Auto refresh stopped after ${refreshCount} update(s).`, 'info');
      return;
    }
    ev.target.textContent = 'Stop auto refresh';
    refreshTimer = track(setInterval(() => {
      refreshCount++;
      const [label, cls] = HEALTH[refreshCount % HEALTH.length];
      const pill = g('auto-refresh-status');
      pill.className = `status-pill ${cls}`;
      pill.textContent = label;
      g('refresh-count').textContent = String(refreshCount);
    }, 3000));
    toast('Auto refresh started — the status changes every 3 seconds.', 'info', 'Auto refresh');
  });

  /* ---------- 3 · loaders ---------- */
  let progressTimer = null;
  function runProgress() {
    if (progressTimer) clearInterval(progressTimer);
    const host = g('progress-bar-demo');
    const bar = host.querySelector('.progress-bar');
    let value = 0;
    host.setAttribute('data-progress', '0');
    bar.style.width = '0%';
    g('progress-value').textContent = '0%';
    progressTimer = track(setInterval(() => {
      value += 10;
      bar.style.width = `${value}%`;
      host.setAttribute('data-progress', String(value));
      g('progress-value').textContent = `${value}%`;
      if (value >= 100) {
        clearInterval(progressTimer);
        progressTimer = null;
        bar.classList.remove('striped');
        showResult('dynamic-result', 'Progress bar reached 100% — data-progress="100".', 'success');
        toast('Upload finished (100%).', 'success', 'Progress complete');
        log({ type: 'wait-attribute', id: 'progress-bar-demo', text: 'Progress bar', value: 'data-progress=100', result: 'PASS' });
      }
    }, 500));
  }
  g('start-progress').addEventListener('click', runProgress);
  g('restart-progress').addEventListener('click', () => {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    const bar = g('progress-bar-demo').querySelector('.progress-bar');
    bar.style.width = '0%';
    bar.classList.add('striped');
    g('progress-bar-demo').setAttribute('data-progress', '0');
    g('progress-value').textContent = '0%';
    toast('Progress bar reset to 0%.', 'info', 'Test restarted');
  });

  g('start-spinner').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    g('spinner-slot').innerHTML =
      '<div class="loading-block" id="loading-spinner" data-testid="loading-spinner"><span class="spinner dark lg"></span> Loading data…</div>';
    await delay(3000);
    ev.target.disabled = false;
    g('spinner-slot').innerHTML =
      '<p class="success-msg" data-testid="spinner-done">Data loaded — the spinner is gone (wait for invisibility of #loading-spinner).</p>';
    toast('Spinner removed after 3 seconds.', 'success', 'Loading finished');
    log({ type: 'wait-invisible', id: 'loading-spinner', text: 'Loading spinner', value: 'removed after 3000ms', result: 'PASS' });
  });

  g('start-skeleton').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    g('skeleton-slot').innerHTML = `
      <div class="skeleton-card" data-testid="skeleton-card">
        <div class="flex-center mb-2"><div class="skeleton skeleton-circle"></div>
          <div style="flex:1"><div class="skeleton skeleton-line w-60"></div>
          <div class="skeleton skeleton-line w-40" style="margin-bottom:0"></div></div></div>
        <div class="skeleton skeleton-line w-80"></div>
        <div class="skeleton skeleton-line" style="margin-bottom:0"></div>
      </div>`;
    await delay(3000);
    ev.target.disabled = false;
    g('skeleton-slot').innerHTML = `
      <div class="card anim-fade" data-testid="loaded-card">
        <div class="flex-center mb-1">
          <span class="avatar sm" style="background:var(--brand-gradient);color:#fff">PS</span>
          <div><strong>Priya Sharma</strong><div class="text-small text-muted">QA Lead · Chennai</div></div>
        </div>
        <p class="text-small mb-0">Profile loaded after the skeleton placeholder disappeared.</p>
      </div>`;
    toast('Skeleton replaced with real content.', 'success', 'Content loaded');
  });

  /* ---------- 4 · delayed data ---------- */
  function runDelayedDropdown() {
    const sel = g('delayed-dropdown');
    sel.disabled = true;
    sel.innerHTML = '<option value="">-- Loading options… --</option>';
    track(setTimeout(() => {
      const items = ['DEV', 'QA', 'UAT', 'PRE-PROD', 'PROD'];
      sel.innerHTML = '<option value="">-- Select environment --</option>'
        + items.map((i) => `<option value="${i}">${i}</option>`).join('');
      sel.disabled = false;
      showResult('dynamic-result', `Delayed dropdown loaded ${items.length} options after 3000 ms.`, 'success');
      toast('Dropdown options loaded.', 'success', 'Options ready');
    }, 3000));
  }
  g('restart-delayed-dropdown').addEventListener('click', () => { runDelayedDropdown(); toast('Dropdown test restarted.', 'info', 'Test restarted'); });
  runDelayedDropdown();

  function runDelayedTable() {
    const body = g('delayed-table-body');
    body.innerHTML = `<tr><td colspan="3">
      <div class="skeleton skeleton-line w-80"></div></td></tr>
      <tr><td colspan="3"><div class="skeleton skeleton-line w-60"></div></td></tr>
      <tr><td colspan="3"><div class="skeleton skeleton-line w-40"></div></td></tr>`;
    track(setTimeout(() => {
      const rows = [
        ['RUN-501', 'Smoke', 'Passed', 'active'],
        ['RUN-502', 'Regression', 'Failed', 'inactive'],
        ['RUN-503', 'API', 'Passed', 'active'],
        ['RUN-504', 'Accessibility', 'Skipped', 'probation']
      ];
      body.innerHTML = rows.map(([id, suite, status, cls]) =>
        `<tr data-testid="delayed-row-${id}"><td>${id}</td><td>${suite}</td>
         <td><span class="status-pill ${cls}">${status}</span></td></tr>`).join('');
      showResult('dynamic-result', `Delayed table rendered ${rows.length} rows after 3000 ms.`, 'success');
      toast('Table rows loaded.', 'success', 'Rows ready');
    }, 3000));
  }
  g('restart-delayed-table').addEventListener('click', () => { runDelayedTable(); toast('Table test restarted.', 'info', 'Test restarted'); });
  runDelayedTable();

  /* ---------- 5 · scroll reveal + lazy load ---------- */
  const revealSlot = g('scroll-reveal-slot');
  new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !revealSlot.children.length) {
        revealSlot.innerHTML = `<div class="alert alert-success mb-0 anim-bounce" id="scroll-revealed"
          data-testid="scroll-revealed">I became visible because you scrolled here.</div>`;
        toast('Scroll-revealed element rendered.', 'info', 'Element visible');
        log({ type: 'scroll-reveal', id: 'scroll-revealed', text: 'Scroll revealed element', value: 'rendered', result: 'PASS' });
      }
    });
  }, { root: g('scroll-area'), threshold: 0.1 }).observe(g('scroll-target-sentinel'));

  const LAZY_CARDS = [
    ['Locator strategies', 'ID, name, CSS and XPath fundamentals'],
    ['Explicit waits', 'WebDriverWait and expected conditions'],
    ['Frames', 'Switching into and out of iFrames'],
    ['Alerts', 'Accept, dismiss and send keys'],
    ['Uploads', 'sendKeys on the file input'],
    ['Shadow DOM', 'Piercing the shadow boundary']
  ];
  let lazyLoaded = 0;
  let lazyObserver = null;

  function loadLazyBatch() {
    const container = g('lazy-container');
    const next = LAZY_CARDS.slice(lazyLoaded, lazyLoaded + 2);
    next.forEach(([title, desc], i) => {
      const index = lazyLoaded + i + 1;
      const card = document.createElement('div');
      card.className = 'card anim-fade';
      card.setAttribute('data-testid', `lazy-card-${index}`);
      card.innerHTML = `<h4 style="margin-bottom:.25rem">${index}. ${escapeHtml(title)}</h4>
        <p class="text-small mb-0">${escapeHtml(desc)}</p>`;
      container.appendChild(card);
    });
    lazyLoaded += next.length;
    g('lazy-count').textContent = String(lazyLoaded);
    if (lazyLoaded >= LAZY_CARDS.length) {
      g('lazy-sentinel').innerHTML = '<span class="text-small text-muted" data-testid="lazy-complete">All 6 cards loaded.</span>';
      if (lazyObserver) lazyObserver.disconnect();
      showResult('dynamic-result', 'Lazy loading finished — all 6 cards are in the DOM.', 'success');
    }
  }

  function startLazy() {
    lazyLoaded = 0;
    g('lazy-container').innerHTML = '';
    g('lazy-count').textContent = '0';
    g('lazy-sentinel').innerHTML = '<span class="spinner dark"></span> Loading more cards…';
    if (lazyObserver) lazyObserver.disconnect();
    loadLazyBatch();
    lazyObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && lazyLoaded < LAZY_CARDS.length) setTimeout(loadLazyBatch, 700);
      });
    }, { root: g('lazy-scroll'), threshold: 0.2 });
    lazyObserver.observe(g('lazy-sentinel'));
  }
  g('restart-lazy').addEventListener('click', () => { startLazy(); toast('Lazy loading restarted.', 'info', 'Test restarted'); });
  startLazy();

  /* ---------- 6 · stale element / overlay / moving / random ---------- */
  let generation = 1;
  function rebuildDom() {
    generation++;
    g('stale-host').innerHTML = `<button class="btn btn-sm btn-primary" type="button" id="stale-button"
      data-testid="stale-button">Rebuilt button (generation ${generation})</button>`;
    bindStale();
    showResult('dynamic-result',
      `DOM rebuilt — the old #stale-button reference is now stale. Current generation: ${generation}.`, 'warning');
    toast('DOM rebuilt — old element references are stale.', 'warning', 'Stale element');
    log({ type: 'stale-element', id: 'stale-button', text: `generation ${generation}`, value: 'DOM replaced', result: 'WARN' });
  }
  function bindStale() {
    g('stale-button').addEventListener('click', (ev) => {
      showResult('dynamic-result', `Clicked ${ev.currentTarget.textContent.trim()} — re-locate the element after every rebuild.`, 'success');
    });
  }
  bindStale();
  g('rebuild-dom').addEventListener('click', rebuildDom);
  g('restart-stale').addEventListener('click', () => {
    generation = 1;
    g('stale-host').innerHTML = `<button class="btn btn-sm btn-primary" type="button" id="stale-button"
      data-testid="stale-button">Original button (generation 1)</button>`;
    bindStale();
    toast('Stale element test reset to generation 1.', 'info', 'Test restarted');
  });

  function runOverlay() {
    const host = g('overlay-demo');
    host.querySelector('.overlay-block')?.remove();
    const overlay = document.createElement('div');
    overlay.className = 'overlay-block';
    overlay.setAttribute('data-testid', 'blocking-overlay');
    overlay.innerHTML = '<div><span class="spinner lg"></span><br>Overlay blocks clicks for 4 seconds…</div>';
    host.appendChild(overlay);
    track(setTimeout(() => {
      overlay.remove();
      showResult('dynamic-result', 'The blocking overlay disappeared after 4000 ms — the button is now clickable.', 'success');
      toast('Overlay removed — button is clickable.', 'success', 'Overlay gone');
    }, 4000));
  }
  g('blocked-button').addEventListener('click', () => {
    showResult('dynamic-result', 'Blocked button clicked successfully (the overlay was gone).', 'success');
  });
  g('restart-overlay').addEventListener('click', () => { runOverlay(); toast('Overlay test restarted.', 'info', 'Test restarted'); });
  runOverlay();

  g('move-element').addEventListener('click', () => {
    const el = g('moving-element');
    const target = el.parentElement.id === 'container-a' ? g('container-b') : g('container-a');
    target.appendChild(el);
    showResult('dynamic-result', `#moving-element is now inside #${target.id} — its ancestors changed.`, 'info');
    toast(`Element moved to ${target.id}.`, 'info', 'Element moved');
    log({ type: 'element-move', id: 'moving-element', text: 'Moving element', value: `now in ${target.id}`, result: 'PASS' });
  });
  g('restart-move').addEventListener('click', () => {
    g('container-a').appendChild(g('moving-element'));
    toast('Moving element returned to Container A.', 'info', 'Test restarted');
  });

  let jumpTimer = null;
  let catches = 0;
  function jump() {
    const area = g('random-area');
    const btn = g('random-button');
    const maxX = Math.max(0, area.clientWidth - btn.offsetWidth - 8);
    const maxY = Math.max(0, area.clientHeight - btn.offsetHeight - 8);
    btn.style.left = `${Math.floor(Math.random() * maxX)}px`;
    btn.style.top = `${Math.floor(Math.random() * maxY)}px`;
  }
  g('random-button').addEventListener('click', () => {
    catches++;
    g('catch-count').textContent = String(catches);
    showResult('dynamic-result', `Random button caught ${catches} time(s).`, 'success');
    jump();
  });
  g('toggle-jumping').addEventListener('click', (ev) => {
    if (jumpTimer) {
      clearInterval(jumpTimer);
      jumpTimer = null;
      ev.target.textContent = 'Start jumping (every 2s)';
      toast('The button stopped moving.', 'info');
      return;
    }
    jumpTimer = track(setInterval(jump, 2000));
    ev.target.textContent = 'Stop jumping';
    toast('The button now jumps every 2 seconds.', 'warning', 'Moving target');
  });
  g('restart-random').addEventListener('click', () => {
    if (jumpTimer) { clearInterval(jumpTimer); jumpTimer = null; g('toggle-jumping').textContent = 'Start jumping (every 2s)'; }
    catches = 0;
    g('catch-count').textContent = '0';
    const btn = g('random-button');
    btn.style.left = '10px';
    btn.style.top = '10px';
    toast('Random button test reset.', 'info', 'Test restarted');
  });

  /* ---------- 7 · temporary notification + restart all ---------- */
  g('show-temp-notification').addEventListener('click', async () => {
    const slot = g('temp-notification-slot');
    slot.innerHTML = `<div class="alert alert-info mb-0 anim-bounce" id="temp-notification" data-testid="temp-notification">
      Temporary notification — I will be removed in 3 seconds.</div>`;
    log({ type: 'temp-notification', id: 'temp-notification', text: 'Temporary notification', value: 'shown', result: 'PASS' });
    await delay(3000);
    slot.innerHTML = '';
    showResult('dynamic-result', 'Temporary notification #temp-notification was removed after 3000 ms.', 'success');
    toast('Temporary notification removed.', 'info', 'Notification gone');
  });

  g('restart-all').addEventListener('click', () => {
    timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    timers.length = 0;
    runAppear(); runDisappear(); runEnable(); runDelayedDropdown(); runDelayedTable(); runOverlay(); startLazy();
    g('auto-status').textContent = 'Idle';
    g('restart-progress').click();
    g('restart-stale').click();
    g('restart-move').click();
    g('restart-random').click();
    showResult('dynamic-result', 'All dynamic scenarios restarted from their initial state.', 'info');
    toast('Every dynamic test on this page was restarted.', 'success', 'All tests restarted');
  });
}
