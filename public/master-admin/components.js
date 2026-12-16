// Reusable UI Components, Charts & Export Helpers for Master Admin Dashboard
// Classic script format so it works over both http(s):// and local drive file://

(function () {
  'use strict';

  window.MasterAdmin = window.MasterAdmin || {};

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInr(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN');
  }

  function formatShortDate(raw) {
    if (!raw) return '—';
    const d = new Date(String(raw).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function renderStatusBadge(status) {
    const s = String(status || '');
    const map = {
      Active: 'green',
      Successful: 'green',
      Paid: 'green',
      Success: 'green',
      Resolved: 'green',
      Sent: 'green',
      Trial: 'blue',
      'In Progress': 'blue',
      Open: 'amber',
      Pending: 'amber',
      Unpaid: 'amber',
      Refunded: 'purple',
      Expired: 'red',
      Failed: 'red',
      Suspended: 'red',
      Cancelled: 'red',
      Inactive: 'slate',
      Closed: 'slate'
    };
    return `<span class="pill ${map[s] || 'slate'}">${esc(s)}</span>`;
  }

  function renderPlanBadge(planName) {
    const p = String(planName || '');
    if (p.includes('Premium')) return `<span class="pill purple">${esc(p)}</span>`;
    if (p.includes('Standard')) return `<span class="pill blue">${esc(p)}</span>`;
    if (p.includes('Starter')) return `<span class="pill amber">${esc(p)}</span>`;
    return `<span class="pill slate">${esc(p || 'Free Trial')}</span>`;
  }

  function renderPagination({ page, totalPages, total, pageSize, target }) {
    const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const end = Math.min(total, page * pageSize);
    return `
      <div class="pagination-bar">
        <div>Showing <strong>${start}-${end}</strong> of <strong>${total}</strong> records</div>
        <div class="pagination-controls">
          <button type="button" class="btn-secondary btn-xs" data-page-target="${esc(target)}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>&larr; Prev</button>
          <span class="pill slate">Page ${page} / ${totalPages}</span>
          <button type="button" class="btn-secondary btn-xs" data-page-target="${esc(target)}" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
        </div>
      </div>
    `;
  }

  function renderCompanyGrowthChart(series) {
    const maxVal = Math.max(1, ...series.map(s => Number(s.count) || 0));
    const bars = series.map(s => {
      const count = Number(s.count) || 0;
      const pct = count === 0 ? 0 : Math.max(8, Math.round((count / maxVal) * 84));
      return `
        <div class="bar-col">
          <div class="bar-val">${esc(count)}</div>
          <div class="bar-fill" style="height:${pct}%;${count === 0 ? 'min-height:2px;opacity:0.25;' : ''}"></div>
        </div>
      `;
    }).join('');

    const labels = series.map(s => `<div class="bar-month">${esc(s.month)}</div>`).join('');
    return `
      <div class="bar-chart-wrap">${bars}</div>
      <div class="bar-labels-row">${labels}</div>
    `;
  }

  function renderSubscriptionsDonut({ total, active, expired, trial }) {
    const safeTotal = Math.max(1, Number(total) || 0);
    const r = 68;
    const circ = 2 * Math.PI * r;
    const activeLen = (active / safeTotal) * circ;
    const expiredLen = (expired / safeTotal) * circ;
    const trialLen = (trial / safeTotal) * circ;

    const pct = (n) => ((n / safeTotal) * 100).toFixed(1) + '%';

    return `
      <div class="donut-layout">
        <div class="donut-svg-wrap">
          <svg viewBox="0 0 180 180" width="180" height="180" aria-label="Subscriptions Overview Chart">
            <circle cx="90" cy="90" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="24"></circle>
            <circle cx="90" cy="90" r="${r}" fill="none" stroke="#16A34A" stroke-width="24"
              stroke-dasharray="${activeLen} ${circ}" stroke-dashoffset="0" transform="rotate(-90 90 90)"></circle>
            <circle cx="90" cy="90" r="${r}" fill="none" stroke="#2563EB" stroke-width="24"
              stroke-dasharray="${expiredLen} ${circ}" stroke-dashoffset="${-activeLen}" transform="rotate(-90 90 90)"></circle>
            <circle cx="90" cy="90" r="${r}" fill="none" stroke="#F43F5E" stroke-width="24"
              stroke-dasharray="${trialLen} ${circ}" stroke-dashoffset="${-(activeLen + expiredLen)}" transform="rotate(-90 90 90)"></circle>
          </svg>
          <div class="donut-center">
            <div class="donut-center-val">${esc(total)}</div>
            <div class="donut-center-lbl">Companies</div>
          </div>
        </div>

        <div class="donut-legend">
          <div class="legend-row">
            <div class="legend-left"><span class="legend-dot" style="background:#16A34A;"></span>Active</div>
            <div><strong>${esc(active)}</strong> (${pct(active)})</div>
          </div>
          <div class="legend-row">
            <div class="legend-left"><span class="legend-dot" style="background:#2563EB;"></span>Expired</div>
            <div><strong>${esc(expired)}</strong> (${pct(expired)})</div>
          </div>
          <div class="legend-row">
            <div class="legend-left"><span class="legend-dot" style="background:#F43F5E;"></span>Trial</div>
            <div><strong>${esc(trial)}</strong> (${pct(trial)})</div>
          </div>
        </div>
      </div>
    `;
  }

  function exportTableToExcelCsv(filename, columns, rows) {
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [columns.map(escapeCsv).join(',')];
    rows.forEach(r => lines.push(r.map(escapeCsv).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportReportToPrintPdf(title, columns, rows, dateRangeLabel) {
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    const headerCells = columns.map(c => `<th>${esc(c)}</th>`).join('');
    const bodyRows = rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('');
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${esc(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 28px; color: #0F172A; }
          .head { display:flex; justify-content:space-between; border-bottom:2px solid #0E7AFE; padding-bottom:12px; margin-bottom:18px; }
          h1 { font-size:20px; margin:0; color:#0C1F4A; }
          .sub { font-size:12px; color:#64748B; margin-top:4px; }
          table { width:100%; border-collapse:collapse; font-size:12.5px; }
          th, td { border:1px solid #CBD5E1; padding:8px 10px; text-align:left; }
          th { background:#EFF6FF; color:#0C1F4A; }
        </style>
      </head>
      <body>
        <div class="head">
          <div>
            <h1>Travel CRM SaaS — ${esc(title)}</h1>
            <div class="sub">${esc(dateRangeLabel)} &bull; Generated ${esc(new Date().toLocaleString())}</div>
          </div>
        </div>
        <table>
          <thead><tr>${headerCells}</tr></thead>
          <tbody>${bodyRows || '<tr><td colspan="10">No records matched selected date range.</td></tr>'}</tbody>
        </table>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function downloadPaymentReceiptPdf(payment) {
    const gst = Math.round((Number(payment.amount_inr) || 0) * 0.18);
    const grand = (Number(payment.amount_inr) || 0) + gst;
    const win = window.open('', '_blank', 'width=820,height=680');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt ${esc(payment.receipt_number)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #0F172A; }
          .box { border:2px solid #0E7AFE; border-radius:14px; overflow:hidden; }
          .top { background:#0C1F4A; color:#fff; padding:22px 26px; display:flex; justify-content:space-between; }
          .body { padding:24px 26px; }
          .grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:20px; font-size:13.5px; }
          table { width:100%; border-collapse:collapse; margin-top:12px; }
          th, td { border:1px solid #CBD5E1; padding:10px; text-align:left; }
          th { background:#F1F5F9; }
          .total { font-size:16px; font-weight:800; color:#0C1F4A; }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="top">
            <div>
              <h2 style="margin:0;">Travel CRM SaaS Platform</h2>
              <div style="font-size:12px; opacity:0.85;">Official Subscription Payment Receipt</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:16px; font-weight:800;">${esc(payment.receipt_number)}</div>
              <div style="font-size:12px;">Date: ${esc(formatShortDate(payment.paid_at))}</div>
            </div>
          </div>
          <div class="body">
            <div class="grid">
              <div>
                <strong>Billed To:</strong><br/>
                ${esc(payment.company_name)} (${esc(payment.company_code)})<br/>
                Owner: ${esc(payment.owner_name || '')}<br/>
                Email: ${esc(payment.email_address || '')}
              </div>
              <div>
                <strong>Transaction Details:</strong><br/>
                Status: ${esc(payment.status)}<br/>
                Method: ${esc(payment.payment_method)}<br/>
                Reference: ${esc(payment.transaction_ref || '—')}
              </div>
            </div>
            <table>
              <thead><tr><th>Description</th><th>Subtotal</th><th>GST (18%)</th><th>Total</th></tr></thead>
              <tbody>
                <tr>
                  <td>${esc(payment.plan_name)} Subscription</td>
                  <td>${esc(formatInr(payment.amount_inr))}</td>
                  <td>${esc(formatInr(gst))}</td>
                  <td class="total">${esc(formatInr(grand))}</td>
                </tr>
              </tbody>
            </table>
            ${Number(payment.refund_amount) > 0 ? `<p style="color:#E11D48; font-weight:700; margin-top:14px;">Refund Issued: ${esc(formatInr(payment.refund_amount))} — ${esc(payment.refund_reason)}</p>` : ''}
          </div>
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function formatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024 * 1024) return (b / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + ' MB';
    if (b >= 1024) return (b / 1024).toFixed(2) + ' KB';
    return b + ' B';
  }

  function formatKb(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    return (b / 1024).toFixed(2) + ' KB';
  }

  function formatMbGb(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024 * 1024) return (b / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    const mb = b / (1024 * 1024);
    if (mb === 0) return '0.00 MB';
    if (mb < 0.01) return mb.toFixed(4) + ' MB';
    return mb.toFixed(2) + ' MB';
  }

  function formatStorageGrowth(deltaBytes, pct) {
    const delta = Number(deltaBytes) || 0;
    const p = Number(pct) || 0;
    if (delta === 0) return '0 B (0%)';
    const sign = delta > 0 ? '+' : '-';
    const absStr = formatBytes(Math.abs(delta));
    const pctSign = p > 0 ? '+' : '';
    return `${sign}${absStr} (${pctSign}${p}%)`;
  }

  function renderStorageBreakdownBar(breakdown) {
    const b = breakdown || {};
    const total = Math.max(0, Number(b.total_storage_bytes) || 0);
    const segments = [
      { key: 'booking', label: 'Booking Data', bytes: Number(b.booking_data_bytes) || 0, color: '#0E7AFE' },
      { key: 'customer', label: 'Customer Data', bytes: Number(b.customer_data_bytes) || 0, color: '#7C3AED' },
      { key: 'pdf', label: 'PDF Storage', bytes: Number(b.pdf_bytes) || 0, color: '#E11D48' },
      { key: 'document', label: 'Document Storage', bytes: Number(b.document_bytes) || 0, color: '#D97706' },
      { key: 'other', label: 'Other File Storage', bytes: Number(b.other_file_bytes) || 0, color: '#0D9488' }
    ];

    const barHtml = total === 0
      ? '<div class="storage-bar-empty">No storage consumed yet</div>'
      : segments.map(seg => {
          if (seg.bytes <= 0) return '';
          const pct = Math.max(1.5, (seg.bytes / total) * 100);
          return `<div class="storage-bar-seg" style="width:${pct.toFixed(2)}%;background:${seg.color};" title="${esc(seg.label)}: ${esc(formatBytes(seg.bytes))}"></div>`;
        }).join('');

    const legendHtml = segments.map(seg => {
      const pct = total > 0 ? ((seg.bytes / total) * 100).toFixed(1) : '0.0';
      return `
        <div class="storage-legend-item">
          <span class="legend-dot" style="background:${seg.color};"></span>
          <span class="storage-legend-name">${esc(seg.label)}</span>
          <strong class="storage-legend-val">${esc(formatBytes(seg.bytes))}</strong>
          <span class="storage-legend-pct">(${esc(pct)}%)</span>
        </div>
      `;
    }).join('');

    return `
      <div class="storage-breakdown-visual">
        <div class="storage-bar-track" role="img" aria-label="Storage breakdown by category">${barHtml}</div>
        <div class="storage-legend">${legendHtml}</div>
      </div>
    `;
  }

  function renderStorageMonthlyChart(series) {
    const items = Array.isArray(series) ? series : [];
    if (!items.length) {
      return '<div class="loading-box" style="padding:24px;">No monthly storage history recorded yet.</div>';
    }
    const maxVal = Math.max(1, ...items.map(s => Number(s.new_storage_added_bytes) || Number(s.total_storage_bytes) || 0));
    const bars = items.map(s => {
      const val = Number(s.new_storage_added_bytes) || 0;
      const pct = val === 0 ? 0 : Math.max(10, Math.round((val / maxVal) * 84));
      return `
        <div class="bar-col" title="${esc(s.year_month)}: New ${esc(formatBytes(val))} | Total ${esc(formatBytes(s.total_storage_bytes))}">
          <div class="bar-val">${esc(formatBytes(val))}</div>
          <div class="bar-fill storage-bar-fill" style="height:${pct}%;${val === 0 ? 'min-height:2px;opacity:0.25;' : ''}"></div>
        </div>
      `;
    }).join('');
    const labels = items.map(s => `<div class="bar-month">${esc(s.year_month)}</div>`).join('');
    return `
      <div class="bar-chart-wrap">${bars}</div>
      <div class="bar-labels-row">${labels}</div>
    `;
  }

  window.MasterAdmin.components = {
    esc,
    formatInr,
    formatShortDate,
    formatBytes,
    formatKb,
    formatMbGb,
    formatStorageGrowth,
    renderStatusBadge,
    renderPlanBadge,
    renderPagination,
    renderCompanyGrowthChart,
    renderSubscriptionsDonut,
    renderStorageBreakdownBar,
    renderStorageMonthlyChart,
    exportTableToExcelCsv,
    exportReportToPrintPdf,
    downloadPaymentReceiptPdf
  };
})();

