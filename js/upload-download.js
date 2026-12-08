/* ==========================================================================
   upload-download.js — behaviour for upload-download.html
     • single upload with type + size validation and progress simulation
     • multiple upload with per-file validation and totals
     • drag-and-drop upload with image previews
     • generated downloads: txt, csv, json, minimal pdf, html report
   Files never leave the browser — only the FileReader API is used.
   ========================================================================== */
'use strict';

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'upload-download') return;
  const { showResult, toast, log, escapeHtml, Fmt, setFieldError, downloadFile, toCSV, delay, stamp } = AutoHub;
  const g = (id) => document.getElementById(id);

  const MAX_BYTES = 2 * 1024 * 1024;          // 2 MB
  const MAX_FILES = 5;
  const ALLOWED_EXT = ['txt', 'csv', 'json', 'pdf', 'png', 'jpg', 'jpeg'];
  const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'svg'];

  const ext = (name) => (name.split('.').pop() || '').toLowerCase();

  /** Validate one file. Returns an error string, or '' when the file is valid. */
  function validateFile(file, allowed = ALLOWED_EXT) {
    const e = ext(file.name);
    if (!allowed.includes(e)) {
      return `Invalid file type ".${e}" — allowed types are ${allowed.map((a) => `.${a}`).join(', ')}`;
    }
    if (file.size > MAX_BYTES) {
      return `File is too large (${Fmt.bytes(file.size)}) — the maximum allowed size is ${Fmt.bytes(MAX_BYTES)}`;
    }
    if (file.size === 0) return 'File is empty (0 bytes)';
    return '';
  }

  /** Render one <li> row for a file. */
  function fileRow(file, options = {}) {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.setAttribute('data-testid', `file-item-${file.name}`);
    li.setAttribute('data-file-name', file.name);
    li.innerHTML = `
      <span class="f-ico">${escapeHtml(ext(file.name) || '?')}</span>
      <div class="f-meta">
        <div class="f-name" data-testid="file-name">${escapeHtml(file.name)}</div>
        <div class="f-size" data-testid="file-size">${Fmt.bytes(file.size)} · ${escapeHtml(file.type || 'unknown type')}
          · modified ${Fmt.dateTime(file.lastModified)}</div>
        ${options.error ? `<div class="error-msg" data-testid="file-error">${escapeHtml(options.error)}</div>` : ''}
      </div>
      <span class="badge ${options.error ? 'badge-danger' : 'badge-success'}" data-testid="file-status">
        ${options.error ? 'Rejected' : 'Ready'}</span>
      <button class="btn btn-xs btn-secondary" type="button" data-action="remove"
              data-testid="remove-file" aria-label="Remove ${escapeHtml(file.name)}">Remove</button>`;

    // Thumbnail preview for images
    if (IMAGE_EXT.includes(ext(file.name)) && !options.error) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = document.createElement('img');
        img.className = 'preview';
        img.src = ev.target.result;
        img.alt = `Preview of ${file.name}`;
        img.setAttribute('data-testid', 'image-preview');
        li.insertBefore(img, li.firstChild);
      };
      reader.readAsDataURL(file);
    }
    return li;
  }

  /* ================= 1 · SINGLE UPLOAD ================= */
  let singleFile = null;
  const singleInput = g('upload-input');

  singleInput.addEventListener('change', () => {
    const list = g('upload-file-list');
    list.innerHTML = '';
    singleFile = null;
    g('upload-submit').disabled = true;
    g('upload-progress-wrap').classList.add('hidden');
    g('upload-progress').style.width = '0%';

    const file = singleInput.files[0];
    if (!file) {
      setFieldError(singleInput, '');
      showResult('upload-result', 'Selection cleared — no file chosen.', 'info');
      return;
    }

    const error = validateFile(file);
    const row = fileRow(file, { error });
    list.appendChild(row);
    row.querySelector('[data-action="remove"]').addEventListener('click', () => {
      singleInput.value = '';
      list.innerHTML = '';
      singleFile = null;
      g('upload-submit').disabled = true;
      setFieldError(singleInput, '');
      showResult('upload-result', 'File removed from the selection.', 'info');
      toast('File removed.', 'info');
    });

    if (error) {
      setFieldError(singleInput, error);
      showResult('upload-result', `Validation failed: ${error}`, 'error');
      toast(error, 'error', 'File rejected');
      log({ type: 'file-validation', id: 'upload-input', text: file.name, value: Fmt.bytes(file.size), result: 'FAIL' });
      return;
    }

    setFieldError(singleInput, '');
    singleFile = file;
    g('upload-submit').disabled = false;
    showResult('upload-result',
      `File accepted: name="${file.name}", size=${Fmt.bytes(file.size)}, type="${file.type || 'unknown'}". Press “Upload file”.`, 'success');
    toast(`${file.name} is ready to upload.`, 'success', 'File accepted');
    log({ type: 'file-validation', id: 'upload-input', text: file.name, value: Fmt.bytes(file.size), result: 'PASS' });
  });

  g('upload-submit').addEventListener('click', async () => {
    if (!singleFile) return;
    const wrap = g('upload-progress-wrap');
    const bar = g('upload-progress');
    wrap.classList.remove('hidden');
    g('upload-submit').disabled = true;

    for (let p = 0; p <= 100; p += 10) {
      bar.style.width = `${p}%`;
      bar.setAttribute('data-progress', String(p));
      showResult('upload-result', `Uploading ${singleFile.name}… ${p}%`, 'info');
      await delay(180);
    }
    bar.classList.remove('striped');
    g('upload-submit').disabled = false;
    const ref = `UPL-${Date.now().toString().slice(-6)}`;
    showResult('upload-result',
      `Upload successful! ${singleFile.name} (${Fmt.bytes(singleFile.size)}) stored with reference ${ref}. Nothing left your browser.`, 'success');
    toast(`${singleFile.name} uploaded successfully.`, 'success', 'Upload complete');
    log({ type: 'upload', id: 'upload-submit', text: singleFile.name, value: ref, result: 'PASS' });
  });

  g('upload-clear').addEventListener('click', () => {
    singleInput.value = '';
    singleFile = null;
    g('upload-file-list').innerHTML = '';
    g('upload-submit').disabled = true;
    g('upload-progress-wrap').classList.add('hidden');
    g('upload-progress').style.width = '0%';
    g('upload-progress').classList.add('striped');
    setFieldError(singleInput, '');
    showResult('upload-result', 'Selection cleared.', 'info');
  });

  g('upload-fail').addEventListener('click', async () => {
    const wrap = g('upload-progress-wrap');
    const bar = g('upload-progress');
    wrap.classList.remove('hidden');
    bar.style.width = '0%';
    for (let p = 0; p <= 60; p += 15) {
      bar.style.width = `${p}%`;
      await delay(220);
    }
    showResult('upload-result',
      'Upload failed at 60%: simulated server error ERR_UPLOAD_500. Press “Upload file” to retry.', 'error');
    toast('Upload failed — simulated error ERR_UPLOAD_500.', 'error', 'Upload failed');
    log({ type: 'upload', id: 'upload-fail', text: singleFile ? singleFile.name : '(no file)', value: 'ERR_UPLOAD_500', result: 'FAIL' });
  });

  /* ================= 2 · MULTIPLE UPLOAD ================= */
  const multiInput = g('multi-upload-input');
  let multiFiles = [];

  function renderMulti() {
    const list = g('multi-file-list');
    list.innerHTML = '';
    let total = 0;
    let valid = 0;

    multiFiles.forEach((file, index) => {
      const error = validateFile(file);
      if (!error) { valid++; total += file.size; }
      const row = fileRow(file, { error });
      row.querySelector('[data-action="remove"]').addEventListener('click', () => {
        multiFiles.splice(index, 1);
        renderMulti();
        toast(`${file.name} removed from the list.`, 'info');
      });
      list.appendChild(row);
    });

    g('multi-file-count').textContent = String(multiFiles.length);
    g('multi-file-size').textContent = Fmt.bytes(total);
    g('multi-upload-submit').disabled = valid === 0;

    if (!multiFiles.length) {
      showResult('multi-upload-result', 'No files selected yet.', 'info');
      return;
    }
    const rejected = multiFiles.length - valid;
    showResult('multi-upload-result',
      `${multiFiles.length} file(s) selected · ${valid} accepted · ${rejected} rejected · total accepted size ${Fmt.bytes(total)}.`,
      rejected ? 'warning' : 'success');
  }

  multiInput.addEventListener('change', () => {
    const picked = Array.from(multiInput.files);
    if (picked.length > MAX_FILES) {
      setFieldError(multiInput, `Too many files selected (${picked.length}) — the maximum is ${MAX_FILES}`);
      toast(`Only ${MAX_FILES} files can be uploaded at once.`, 'error', 'Too many files');
      multiFiles = picked.slice(0, MAX_FILES);
    } else {
      setFieldError(multiInput, '');
      multiFiles = picked;
    }
    renderMulti();
    log({ type: 'file-select', id: 'multi-upload-input', text: `${multiFiles.length} files`, value: multiFiles.map((f) => f.name).join(', '), result: 'PASS' });
  });

  g('multi-upload-submit').addEventListener('click', async () => {
    const valid = multiFiles.filter((f) => !validateFile(f));
    await AutoHub.withButtonLoading(g('multi-upload-submit'), 1600, `Uploading ${valid.length} file(s)`);
    showResult('multi-upload-result',
      `Uploaded ${valid.length} file(s) successfully: ${valid.map((f) => f.name).join(', ')}.`, 'success');
    toast(`${valid.length} file(s) uploaded.`, 'success', 'Upload complete');
    log({ type: 'upload', id: 'multi-upload-submit', text: `${valid.length} files`, value: valid.map((f) => f.name).join(', '), result: 'PASS' });
  });

  g('multi-upload-clear').addEventListener('click', () => {
    multiInput.value = '';
    multiFiles = [];
    setFieldError(multiInput, '');
    renderMulti();
    toast('Multiple-file selection cleared.', 'info');
  });
  renderMulti();

  /* ================= 3 · DRAG & DROP UPLOAD ================= */
  const zone = g('drag-drop-zone');
  const dndInput = g('dnd-file-input');
  let dndFiles = [];

  function renderDnd() {
    const list = g('dnd-file-list');
    list.innerHTML = '';
    if (!dndFiles.length) {
      showResult('dnd-result', 'Nothing dropped yet.', 'info');
      return;
    }
    let accepted = 0;
    dndFiles.forEach((file, index) => {
      const error = validateFile(file, [...ALLOWED_EXT, 'gif', 'svg']);
      if (!error) accepted++;
      const row = fileRow(file, { error });
      row.querySelector('[data-action="remove"]').addEventListener('click', () => {
        dndFiles.splice(index, 1);
        renderDnd();
        toast(`${file.name} removed.`, 'info');
      });
      list.appendChild(row);
    });
    showResult('dnd-result',
      `${dndFiles.length} file(s) in the drop zone · ${accepted} accepted · ${dndFiles.length - accepted} rejected.`,
      accepted === dndFiles.length ? 'success' : 'warning');
  }

  ['dragenter', 'dragover'].forEach((type) => {
    zone.addEventListener(type, (ev) => { ev.preventDefault(); zone.classList.add('over'); });
  });
  ['dragleave', 'dragend'].forEach((type) => {
    zone.addEventListener(type, () => zone.classList.remove('over'));
  });
  zone.addEventListener('drop', (ev) => {
    ev.preventDefault();
    zone.classList.remove('over');
    const dropped = Array.from(ev.dataTransfer.files || []);
    if (!dropped.length) {
      showResult('dnd-result', 'Drop event received but it contained no files.', 'warning');
      return;
    }
    dndFiles = dndFiles.concat(dropped).slice(0, MAX_FILES);
    renderDnd();
    toast(`${dropped.length} file(s) dropped.`, 'success', 'Files dropped');
    log({ type: 'drop-upload', id: 'drag-drop-zone', text: `${dropped.length} files`, value: dropped.map((f) => f.name).join(', '), result: 'PASS' });
  });

  zone.addEventListener('click', () => dndInput.click());
  zone.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); dndInput.click(); }
  });
  dndInput.addEventListener('change', () => {
    dndFiles = dndFiles.concat(Array.from(dndInput.files)).slice(0, MAX_FILES);
    renderDnd();
  });

  /* ================= 4 · DOWNLOADS ================= */
  const EMPLOYEE_SAMPLE = [
    { id: 'EMP1001', name: 'Priya Sharma', department: 'QA', location: 'Chennai', salary: 92000, status: 'Active' },
    { id: 'EMP1002', name: 'Rahul Verma', department: 'QA', location: 'Bengaluru', salary: 78000, status: 'Active' },
    { id: 'EMP1003', name: 'Sara Ali', department: 'Engineering', location: 'Hyderabad', salary: 118000, status: 'Active' },
    { id: 'EMP1005', name: 'Neha Gupta', department: 'Product', location: 'Pune', salary: 121000, status: 'On Leave' }
  ];

  g('generate-txt').addEventListener('click', () => {
    const content = [
      'AUTOMATION TESTING PRACTICE HUB — GENERATED TEXT FILE',
      '======================================================',
      `Generated at : ${new Date().toString()}`,
      `Page         : upload-download.html`,
      `User agent   : ${navigator.userAgent}`,
      '',
      'This file was created in the browser with a Blob and downloaded',
      'without any server involvement. Use it to verify your download',
      'directory configuration.',
      '',
      'Sample data:',
      ...EMPLOYEE_SAMPLE.map((e) => ` - ${e.id} | ${e.name} | ${e.department} | ${e.status}`)
    ].join('\n');
    downloadFile(`practice-text-${stamp()}.txt`, content, 'text/plain');
    showResult('download-result', 'Generated and downloaded a .txt file (practice-text-<timestamp>.txt).', 'success');
    toast('Text file downloaded.', 'success', 'Download started');
  });

  g('generate-csv').addEventListener('click', () => {
    const csv = toCSV(EMPLOYEE_SAMPLE, ['id', 'name', 'department', 'location', 'salary', 'status']);
    downloadFile(`practice-employees-${stamp()}.csv`, csv, 'text/csv');
    showResult('download-result', `Generated and downloaded a .csv file with ${EMPLOYEE_SAMPLE.length} data rows.`, 'success');
    toast('CSV file downloaded.', 'success', 'Download started');
  });

  g('generate-json').addEventListener('click', () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      source: 'Automation Testing Practice Hub',
      page: 'upload-download.html',
      recordCount: EMPLOYEE_SAMPLE.length,
      records: EMPLOYEE_SAMPLE
    };
    downloadFile(`practice-data-${stamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    showResult('download-result', 'Generated and downloaded a .json file with 4 employee records.', 'success');
    toast('JSON file downloaded.', 'success', 'Download started');
  });

  /** Build a minimal but valid single-page PDF with plain JavaScript. */
  function buildPdf(lines) {
    const escapePdf = (s) => String(s).replace(/([()\\])/g, '\\$1');
    let text = 'BT /F1 12 Tf 60 760 Td 16 TL\n';
    lines.forEach((line, i) => {
      text += i === 0 ? `(${escapePdf(line)}) Tj\n` : `T* (${escapePdf(line)}) Tj\n`;
    });
    text += 'ET';

    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
      `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objects.forEach((body, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach((off) => { pdf += `${String(off).padStart(10, '0')} 00000 n \n`; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    return pdf;
  }

  g('generate-pdf').addEventListener('click', () => {
    const pdf = buildPdf([
      'Automation Testing Practice Hub',
      'Generated PDF document',
      '',
      `Generated at: ${new Date().toISOString()}`,
      'Page: upload-download.html',
      '',
      'This PDF was generated entirely in the browser using',
      'plain JavaScript - no library and no server.',
      '',
      'Sample employee records:',
      ...EMPLOYEE_SAMPLE.map((e) => `${e.id}  ${e.name}  ${e.department}  ${e.status}`)
    ]);
    downloadFile(`practice-document-${stamp()}.pdf`, new Blob([pdf], { type: 'application/pdf' }));
    showResult('download-result', 'Generated and downloaded a .pdf file (single page, Helvetica).', 'success');
    toast('PDF file downloaded.', 'success', 'Download started');
  });

  g('generate-report').addEventListener('click', () => {
    const progress = AutoHub.Progress.stats();
    const rows = AutoHub.EventLog.rows.slice(0, 25);
    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>Practice Session Report</title>
<style>
 body{font-family:Segoe UI,Arial,sans-serif;margin:32px;color:#0f172a}
 h1{color:#2563eb;margin-bottom:4px} h2{margin-top:28px;color:#7c3aed}
 table{border-collapse:collapse;width:100%;font-size:13px;margin-top:8px}
 th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}
 th{background:#f1f5f9} .meta{color:#475569;font-size:13px}
</style></head><body>
<h1>Automation Testing Practice Hub — Session Report</h1>
<p class="meta">Generated: ${escapeHtml(new Date().toString())}<br>
User agent: ${escapeHtml(navigator.userAgent)}<br>
Viewport: ${window.innerWidth} × ${window.innerHeight} px<br>
Theme: ${escapeHtml(document.documentElement.getAttribute('data-theme'))}</p>
<h2>Learning progress</h2>
<table><tr><th>Modules visited</th><td>${progress.visited} of ${progress.total}</td></tr>
<tr><th>Completion</th><td>${progress.percent}%</td></tr></table>
<h2>Recent events on this page (${rows.length})</h2>
<table><thead><tr><th>Time</th><th>Type</th><th>Element</th><th>Text</th><th>Value</th><th>Result</th></tr></thead>
<tbody>${rows.map((r) => `<tr><td>${escapeHtml(AutoHub.fmtTime(r.time))}</td><td>${escapeHtml(r.type)}</td>
<td>${escapeHtml(r.id)}</td><td>${escapeHtml(r.text)}</td><td>${escapeHtml(r.value)}</td>
<td>${escapeHtml(r.result)}</td></tr>`).join('')}</tbody></table>
<p class="meta">All data in this report comes from your own browser session. Nothing was sent anywhere.</p>
</body></html>`;
    downloadFile(`practice-session-report-${stamp()}.html`, html, 'text/html');
    showResult('download-result',
      `Generated an HTML execution report containing ${rows.length} logged event(s) and your learning progress.`, 'success');
    toast('Execution report downloaded.', 'success', 'Report ready');
  });

  document.querySelectorAll('[id^="download-static"], #download-sample-upload').forEach((a) => {
    a.addEventListener('click', () => {
      showResult('download-result',
        `Static download started: ${a.getAttribute('href')} (check your browser download folder).`, 'info');
    });
  });
});
