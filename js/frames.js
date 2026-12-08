/* ==========================================================================
   frames.js — behaviour for frames.html (the parent page only)
   Frame documents post messages to this page; we render them in a log so the
   result of an in-frame action is also assertable from the main document.
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'frames') return;
  const { showResult, toast, log, escapeHtml, fmtTime } = AutoHub;
  const g = (id) => document.getElementById(id);

  const messages = [];

  function renderMessages() {
    const host = g('frame-messages');
    if (!messages.length) {
      host.className = 'result-box';
      host.textContent = 'Nothing received yet. Submit the form inside the frame, or press a button inside a frame.';
      return;
    }
    host.className = 'result-box info';
    host.innerHTML = messages.slice(0, 8).map((m) =>
      `<div>[${fmtTime(m.time)}] <strong>${escapeHtml(m.frame)}</strong> → ${escapeHtml(m.text)}</div>`).join('');
  }

  window.addEventListener('message', (ev) => {
    const data = ev.data;
    if (!data || !data.athFrameMessage) return;
    messages.unshift({ time: new Date(), frame: data.frame || 'unknown-frame', text: data.text || '(no text)' });
    if (messages.length > 20) messages.length = 20;
    renderMessages();
    toast(`Message from ${data.frame}: ${data.text}`, 'info', 'Frame message');
    log({ type: 'frame-message', id: data.frame, text: data.text, value: data.value || '', result: 'PASS' });
  });

  g('clear-frame-messages').addEventListener('click', () => {
    messages.length = 0;
    renderMessages();
    toast('Frame message log cleared.', 'info');
  });

  g('main-page-button').addEventListener('click', () => {
    showResult('main-page-result',
      `Main page button clicked successfully at ${new Date().toLocaleTimeString()} — you are in the default content.`, 'success');
    toast('Main page button clicked (default content).', 'success', 'Main page');
  });

  g('main-page-input').addEventListener('change', (ev) => {
    showResult('main-page-result', `Main page input value: "${ev.target.value}"`, 'info');
  });

  g('count-frames').addEventListener('click', () => {
    const frames = Array.from(document.querySelectorAll('iframe'));
    const details = frames.map((f) => `${f.id} (name="${f.name}")`).join(', ');
    showResult('main-page-result',
      `This page contains ${frames.length} top-level iframe(s): ${details}. One more frame is nested inside #nested-outer-frame, so the total is ${frames.length + 1}.`,
      'info');
  });

  g('reload-frames').addEventListener('click', () => {
    document.querySelectorAll('iframe').forEach((f) => { f.src = f.src; });
    showResult('main-page-result', 'All frames reloaded — previously located frame elements are now stale.', 'warning');
    toast('All frames reloaded.', 'warning', 'Frames reloaded');
  });

  renderMessages();
});
