// Master Admin Dashboard — Main Frontend Controller
// Clean separation of API layer (api.js), UI components (components.js), and modal forms (modals.js).
// Classic script format so it works seamlessly on http(s):// AND direct PC local drive (file://).

(function () {
  'use strict';

  const { apiRequest, clearSessionTokens, setSessionTokens } = window.MasterAdmin.api;
  const {
    downloadPaymentReceiptPdf,
    esc,
    exportReportToPrintPdf,
    exportTableToExcelCsv,
    formatBytes,
    formatInr,
    formatKb,
    formatMbGb,
    formatShortDate,
    formatStorageGrowth,
    renderCompanyGrowthChart,
    renderPagination,
    renderPlanBadge,
    renderStatusBadge,
    renderStorageBreakdownBar,
    renderStorageMonthlyChart,
    renderSubscriptionsDonut
  } = window.MasterAdmin.components;
  const {
    buildCompanyFormHtml,
    buildCreateAdminModalHtml,
    buildCreateTicketModalHtml,
    buildCreateUserHtml,
    buildNotificationModalHtml,
    buildPlanFormHtml,
    buildRefundModalHtml,
    buildRenewSubscriptionHtml,
    buildUpdateTicketModalHtml,
    buildUpgradeSubscriptionHtml
  } = window.MasterAdmin.modals;

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '&#127968;' },
  { id: 'companies', label: 'Companies', icon: '&#127970;' },
  { id: 'subscriptions', label: 'Subscriptions', icon: '&#128197;' },
  { id: 'users', label: 'Users', icon: '&#128101;' },
  { id: 'plans', label: 'Plans & Pricing', icon: '&#128179;' },
  { id: 'payments', label: 'Payments', icon: '&#128176;' },
  { id: 'storage', label: 'Cloud Storage', icon: '&#9729;' },
  { id: 'reports', label: 'Reports', icon: '&#128202;' },
  { id: 'notifications', label: 'Notifications', icon: '&#128276;' },
  { id: 'tickets', label: 'Support Tickets', icon: '&#127915;' },
  { id: 'settings', label: 'Settings', icon: '&#9881;' }
];

const PAGE_META = {
  dashboard: ['Master Admin Dashboard', 'Manage companies, subscriptions, users and the entire Travel CRM platform'],
  companies: ['Companies Management', 'Register, search, edit, and manage travel company tenant accounts'],
  subscriptions: ['Subscriptions Management', 'Upgrade, renew, cancel plans and trigger expiry alerts'],
  users: ['Platform Users', 'Manage tenant users isolated by company_id across all travel companies'],
  plans: ['Plans & Pricing', 'Configure Starter, Standard, Premium, and Free Trial plans'],
  payments: ['Payments Management', 'Revenue analytics, payment history, refunds, and downloadable receipts'],
  storage: ['Cloud Storage Monitoring', 'Monitor actual company-wise database records, PDFs, documents, and monthly cloud storage growth'],
  storage_company: ['Company Storage Breakdown', 'Detailed category breakdown, individual booking storage, and monthly/yearly usage history'],
  reports: ['Reports & Analytics', 'Filterable SaaS reports with one-click PDF and Excel (CSV) export'],
  notifications: ['Notifications Center', 'Dispatch announcements, billing updates, and subscription expiry reminders'],
  tickets: ['Support Tickets', 'Track and resolve support inquiries from registered travel companies'],
  settings: ['Settings', 'Select a settings section to manage Master Admin credentials and platform options'],
  settings_credentials: ['Admin Credentials & Password', 'Update your Master Admin display name, login email, and password'],
  settings_platform: ['Platform Settings', 'Core SaaS identity, trial coupon, and currency preferences'],
  settings_email_sms: ['Email & SMS Settings', 'SMTP relay, SMS provider, and automated expiry alert windows'],
  settings_pdf_invoice: ['PDF & Invoice Settings', 'Invoice numbering prefix, GST rate, and receipt footer'],
  settings_backup: ['Backup, Maintenance & Security Logs', 'JSON backups, RBAC admins, audit logs, and login history']
};

const state = {
  needsInitialSetup: false,
  admin: null,
  activeView: 'dashboard',
  cache: {
    plans: [],
    companies: [],
    subscriptions: [],
    payments: [],
    tickets: [],
    companiesList: [],
    lastReport: null,
    lastStorageReport: null,
    lastCompanyStorageDetail: null
  },
  filters: {
    companies: { search: '', status: 'ALL', plan: 'ALL', page: 1 },
    subscriptions: { search: '', status: 'ALL', page: 1 },
    users: { search: '', companyId: 'ALL', page: 1 },
    payments: { search: '', status: 'ALL', page: 1 },
    storage: {
      search: '',
      sort: 'storage_desc',
      page: 1,
      selectedCompanyId: null,
      reportGranularity: 'monthly',
      reportCompanyId: 'ALL',
      detailHistoryTab: 'monthly'
    },
    storageBookings: { search: '', page: 1 },
    reports: { type: 'company_registrations', from: '', to: '' },
    notifications: { search: '', page: 1 },
    tickets: { search: '', status: 'ALL', page: 1 },
    audit: { search: '', page: 1 }
  }
};

const REMEMBERED_EMAIL_KEY = 'master_admin_remembered_email';

const EYE_OFF_SVG = `<svg class="ma-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="2" y1="2" x2="22" y2="22" /></svg>`;
const EYE_OPEN_SVG = `<svg class="ma-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>`;

const els = {
  authShell: document.getElementById('auth-shell'),
  appShell: document.getElementById('app-shell'),
  authModeBadge: document.getElementById('auth-mode-badge'),
  authHeading: document.getElementById('auth-heading'),
  authSubtitle: document.getElementById('auth-subtitle'),
  authError: document.getElementById('auth-error'),
  authInfo: document.getElementById('auth-info'),
  authForm: document.getElementById('master-auth-form'),
  setupNameGroup: document.getElementById('setup-name-group'),
  setupConfirmGroup: document.getElementById('setup-confirm-group'),
  authName: document.getElementById('auth-name'),
  authEmail: document.getElementById('auth-email'),
  authPassword: document.getElementById('auth-password'),
  authConfirm: document.getElementById('auth-confirm-password'),
  authSubmitBtn: document.getElementById('auth-submit-btn'),
  authSubmitLabel: document.getElementById('auth-submit-label'),
  maOptionsRow: document.getElementById('ma-options-row'),
  maRememberMe: document.getElementById('ma-remember-me'),
  maForgotBtn: document.getElementById('ma-forgot-password-btn'),
  toggleAuthPasswordBtn: document.getElementById('toggle-auth-password-btn'),
  toggleAuthConfirmBtn: document.getElementById('toggle-auth-confirm-btn'),
  sidebar: document.getElementById('sidebar'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  sidebarNav: document.getElementById('sidebar-nav'),
  pageTitle: document.getElementById('page-title'),
  pageSubtitle: document.getElementById('page-subtitle'),
  topbarAvatar: document.getElementById('topbar-avatar'),
  topbarAdminName: document.getElementById('topbar-admin-name'),
  topbarAdminEmail: document.getElementById('topbar-admin-email'),
  globalError: document.getElementById('global-error'),
  moduleRoot: document.getElementById('module-root'),
  modalBackdrop: document.getElementById('modal-backdrop'),
  modalTitle: document.getElementById('modal-title'),
  modalBody: document.getElementById('modal-body'),
  toastContainer: document.getElementById('toast-container')
};

function bindPasswordToggle(buttonEl, inputEl, showLabel, hideLabel) {
  if (!buttonEl || !inputEl) return;
  buttonEl.addEventListener('click', () => {
    const revealing = inputEl.type === 'password';
    inputEl.type = revealing ? 'text' : 'password';
    buttonEl.innerHTML = revealing ? EYE_OPEN_SVG : EYE_OFF_SVG;
    buttonEl.setAttribute('aria-label', revealing ? hideLabel : showLabel);
    buttonEl.setAttribute('aria-pressed', revealing ? 'true' : 'false');
    inputEl.focus();
  });
}

bindPasswordToggle(els.toggleAuthPasswordBtn, els.authPassword, 'Show password', 'Hide password');
bindPasswordToggle(els.toggleAuthConfirmBtn, els.authConfirm, 'Show confirm password', 'Hide confirm password');

if (els.maForgotBtn) {
  els.maForgotBtn.addEventListener('click', () => {
    openModal(
      'Master Admin Password Recovery',
      `
        <div class="detail-list" style="margin-bottom:16px;">
          <p style="font-size:13.5px; color:var(--text-primary); line-height:1.55; margin-bottom:10px;">
            For platform security, Master Admin passwords cannot be reset publicly from the sign-in screen.
          </p>
          <ul style="padding-left:18px; font-size:13px; color:var(--text-secondary); line-height:1.65;">
            <li><strong>Server / Production Mode:</strong> Ask another active Super Admin to update credentials under <em>Settings &rarr; Admin Credentials</em> or <em>RBAC Admins</em>, or run a server-side credential reset.</li>
            <li><strong>Local Browser Mode:</strong> If running directly from static hosting without a Master Admin backend, clearing this site's browser storage lets you re-run first-time Super Admin setup.</li>
          </ul>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="close-modal">Got it</button>
        </div>
      `
    );
  });
}

function showToast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  els.toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function showGlobalError(msg) {
  if (!msg) {
    els.globalError.style.display = 'none';
    els.globalError.textContent = '';
    return;
  }
  els.globalError.textContent = msg;
  els.globalError.style.display = 'block';
}

function openModal(title, html) {
  els.modalTitle.textContent = title;
  els.modalBody.innerHTML = html;
  els.modalBackdrop.style.display = 'flex';
}

function closeModal() {
  els.modalBackdrop.style.display = 'none';
  els.modalBody.innerHTML = '';
}

function setMobileSidebar(open) {
  els.sidebar.classList.toggle('open', open);
  els.sidebarOverlay.classList.toggle('open', open);
}

// ===========================================================================
// AUTHENTICATION BOOTSTRAP & LOGIN
// ===========================================================================
function setAuthSubmitText(text) {
  if (els.authSubmitLabel) {
    els.authSubmitLabel.textContent = text;
  } else if (els.authSubmitBtn) {
    els.authSubmitBtn.textContent = text;
  }
}

async function initAuthScreen() {
  els.authError.style.display = 'none';
  els.authInfo.style.display = 'none';

  try {
    const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (savedEmail && !els.authEmail.value) {
      els.authEmail.value = savedEmail;
      if (els.maRememberMe) els.maRememberMe.checked = true;
    }
  } catch (_) {}

  try {
    const status = await apiRequest('/api/master-admin/auth/status');
    state.needsInitialSetup = Boolean(status.needsInitialSetup);
    const isLocalMode = Boolean(status.localMode);
    if (state.needsInitialSetup) {
      els.authModeBadge.textContent = isLocalMode
        ? 'LOCAL MODE — FIRST-RUN SETUP'
        : 'FIRST-RUN SUPER ADMIN SETUP';
      els.authModeBadge.style.display = 'inline-block';
      els.authHeading.textContent = 'Super Admin Setup';
      els.authSubtitle.textContent = isLocalMode
        ? 'Create your Super Admin email & password below to unlock the Master Admin Dashboard.'
        : 'Create the initial Super Admin account for your Travel CRM SaaS platform.';
      els.authSubtitle.style.display = 'block';
      els.setupNameGroup.style.display = 'block';
      els.setupConfirmGroup.style.display = 'block';
      if (els.maOptionsRow) els.maOptionsRow.style.display = 'none';
      els.authName.required = true;
      els.authConfirm.required = true;
      setAuthSubmitText('Create Super Admin');
      els.authInfo.textContent = isLocalMode
        ? 'Local Mode: Super Admin credentials and saved data are stored securely in this browser.'
        : 'One-time setup: once created, public registration closes automatically.';
      els.authInfo.style.display = 'block';
    } else {
      els.authModeBadge.style.display = 'none';
      els.authHeading.textContent = 'Admin Login';
      els.authSubtitle.style.display = 'none';
      els.setupNameGroup.style.display = 'none';
      els.setupConfirmGroup.style.display = 'none';
      if (els.maOptionsRow) els.maOptionsRow.style.display = 'flex';
      els.authName.required = false;
      els.authConfirm.required = false;
      setAuthSubmitText('Sign in');
      if (isLocalMode) {
        els.authInfo.textContent = 'Local Mode active — sign in with your saved Super Admin credentials.';
        els.authInfo.style.display = 'block';
      }
    }
  } catch (err) {
    els.authError.textContent = err.message || 'Unable to reach Master Admin API server.';
    els.authError.style.display = 'block';
  }
}

els.authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.authError.style.display = 'none';
  const email = els.authEmail.value.trim();
  const password = els.authPassword.value;

  if (!email || !password) {
    els.authError.textContent = 'Email and password are required.';
    els.authError.style.display = 'block';
    return;
  }

  els.authSubmitBtn.disabled = true;
  try {
    let result;
    if (state.needsInitialSetup) {
      const name = els.authName.value.trim() || 'Super Admin';
      const confirmPassword = els.authConfirm.value;
      if (password.length < 8) throw new Error('Password must be at least 8 characters.');
      if (password !== confirmPassword) throw new Error('Passwords do not match.');
      result = await apiRequest('/api/master-admin/auth/bootstrap', {
        method: 'POST',
        body: { name, email, password, confirmPassword }
      });
    } else {
      result = await apiRequest('/api/master-admin/auth/login', {
        method: 'POST',
        body: { email, password }
      });
    }

    try {
      if (!els.maRememberMe || els.maRememberMe.checked) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch (_) {}

    setSessionTokens(result.token, result.csrfToken);
    state.admin = result.admin;
    els.authPassword.value = '';
    els.authConfirm.value = '';
    enterAppShell();
    showToast(`Welcome, ${result.admin.name}!`, 'success');
  } catch (err) {
    els.authError.textContent = err.message || 'Authentication failed.';
    els.authError.style.display = 'block';
  } finally {
    els.authSubmitBtn.disabled = false;
  }
});

function enterAppShell() {
  els.authShell.style.display = 'none';
  els.appShell.style.display = 'flex';
  els.topbarAdminName.textContent = state.admin?.name || 'Super Admin';
  els.topbarAdminEmail.textContent = state.admin?.email || '';
  els.topbarAvatar.textContent = (state.admin?.name || 'S').charAt(0).toUpperCase();
  renderSidebar();
  navigateTo('dashboard');
}

async function handleLogout() {
  try {
    await apiRequest('/api/master-admin/auth/logout', { method: 'POST', body: {} });
  } catch (_) {}
  clearSessionTokens();
  state.admin = null;
  els.appShell.style.display = 'none';
  els.authShell.style.display = 'flex';
  await initAuthScreen();
}

// ===========================================================================
// SIDEBAR & NAVIGATION
// ===========================================================================
function renderSidebar() {
  const html = MENU_ITEMS.map(item => {
    const isActive = item.id === 'settings'
      ? (state.activeView === 'settings' || state.activeView.startsWith('settings_'))
      : item.id === 'storage'
        ? (state.activeView === 'storage' || state.activeView === 'storage_company')
        : state.activeView === item.id;
    return `
      <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav="${esc(item.id)}">
        <span class="nav-icon">${item.icon}</span>
        <span>${esc(item.label)}</span>
      </button>
    `;
  }).join('');
  els.sidebarNav.innerHTML = html;
}

async function navigateTo(viewId) {
  state.activeView = viewId;
  const [title, subtitle] = PAGE_META[viewId] || PAGE_META.dashboard;
  els.pageTitle.textContent = title;
  els.pageSubtitle.textContent = subtitle;
  renderSidebar();
  setMobileSidebar(false);
  showGlobalError('');
  await loadActiveModule();
}

async function loadActiveModule() {
  els.moduleRoot.innerHTML = '<div class="card loading-box">Loading data from secure API...</div>';
  try {
    switch (state.activeView) {
      case 'dashboard': await renderDashboardView(); break;
      case 'companies': await renderCompaniesView(); break;
      case 'subscriptions': await renderSubscriptionsView(); break;
      case 'users': await renderUsersView(); break;
      case 'plans': await renderPlansView(); break;
      case 'payments': await renderPaymentsView(); break;
      case 'storage': await renderStorageView(); break;
      case 'storage_company': await renderCompanyStorageDetailView(); break;
      case 'reports': await renderReportsView(); break;
      case 'notifications': await renderNotificationsView(); break;
      case 'tickets': await renderTicketsView(); break;
      case 'settings':
      case 'settings_credentials':
      case 'settings_platform':
      case 'settings_email_sms':
      case 'settings_pdf_invoice':
      case 'settings_backup':
        await renderSettingsView(state.activeView);
        break;
      default:
        await renderDashboardView();
    }
  } catch (err) {
    if (err.status === 401) {
      showToast('Session expired. Please sign in again.', 'error');
      await handleLogout();
      return;
    }
    showGlobalError(err.message || 'Failed to load view.');
    els.moduleRoot.innerHTML = `<div class="card loading-box">Unable to load module. <button type="button" class="btn-secondary btn-xs" data-action="reload-view">Retry</button></div>`;
  }
}

// ===========================================================================
// 1. DASHBOARD VIEW
// ===========================================================================
async function renderDashboardView() {
  const data = await apiRequest('/api/master-admin/dashboard');
  const c = data.cards;

  const recentCompanyRows = data.recentCompanies.map((item, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${esc(item.company_name)}</strong><div style="font-size:11.5px; color:#64748B;">${esc(item.company_code)}</div></td>
      <td>${renderPlanBadge(item.subscription_plan)}</td>
      <td>&#128101; ${esc(item.users_count)}</td>
      <td>${renderStatusBadge(item.account_status)}</td>
      <td>${esc(formatShortDate(item.created_at))}</td>
    </tr>
  `).join('');

  const activityIcons = {
    Registration: { bg: '#DCFCE7', color: '#16A34A', icon: '&#43;' },
    Billing: { bg: '#DBEAFE', color: '#2563EB', icon: '&#128179;' },
    Users: { bg: '#EDE9FE', color: '#7C3AED', icon: '&#128101;' },
    'Expiry Alert': { bg: '#FFE4E6', color: '#E11D48', icon: '&#9888;' },
    System: { bg: '#E0F2FE', color: '#0284C7', icon: '&#9881;' }
  };

  const activitiesHtml = data.recentActivities.map(act => {
    const sty = activityIcons[act.category] || activityIcons.System;
    return `
      <div class="activity-item">
        <div class="activity-badge" style="background:${sty.bg}; color:${sty.color};">${sty.icon}</div>
        <div>
          <div class="activity-title">${esc(act.title)}</div>
          <div class="activity-time">${esc(formatShortDate(act.created_at))} &bull; ${esc(act.category)}</div>
        </div>
      </div>
    `;
  }).join('');

  const dailyComp = c.dailyRegisteredCompanies || { value: 0, growthPct: 0 };
  const dailyRev = c.dailyRevenue || { value: 0, growthPct: 0 };

  els.moduleRoot.innerHTML = `
    <section class="kpi-grid cols-4">
      <div class="kpi-card">
        <div class="kpi-icon-circle purple">&#127970;</div>
        <div>
          <div class="kpi-label">Total Registered Companies</div>
          <div class="kpi-value">${esc(c.totalCompanies.value)}</div>
          <div class="kpi-growth up">&#8593; +${esc(c.totalCompanies.growthPct)}% this month</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle blue">&#10133;</div>
        <div>
          <div class="kpi-label">Daily Registered Companies</div>
          <div class="kpi-value">${esc(dailyComp.value)}</div>
          <div class="kpi-growth ${dailyComp.growthPct >= 0 ? 'up' : 'warn'}">${dailyComp.growthPct >= 0 ? '&#8593; +' : '&#8595; '}${esc(dailyComp.growthPct)}% vs yesterday</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle blue">&#128101;</div>
        <div>
          <div class="kpi-label">Total Users</div>
          <div class="kpi-value">${esc(c.totalUsers.value)}</div>
          <div class="kpi-growth up">&#8593; +${esc(c.totalUsers.growthPct)}% this month</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle green">&#8377;</div>
        <div>
          <div class="kpi-label">Active Subscriptions</div>
          <div class="kpi-value">${esc(c.activeSubscriptions.value)}</div>
          <div class="kpi-growth up">&#8593; +${esc(c.activeSubscriptions.growthPct)}% this month</div>
        </div>
      </div>

      <div class="kpi-card alert-tint">
        <div class="kpi-icon-circle rose">&#128197;</div>
        <div>
          <div class="kpi-label">Expired Subscriptions</div>
          <div class="kpi-value">${esc(c.expiredSubscriptions.value)}</div>
          <div class="kpi-growth warn">${esc(c.expiredSubscriptions.expiringSoon)} expiring in next 7 days</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle green">&#128181;</div>
        <div>
          <div class="kpi-label">Daily Revenue</div>
          <div class="kpi-value">${esc(formatInr(dailyRev.value))}</div>
          <div class="kpi-growth ${dailyRev.growthPct >= 0 ? 'up' : 'warn'}">${dailyRev.growthPct >= 0 ? '&#8593; +' : '&#8595; '}${esc(dailyRev.growthPct)}% vs yesterday</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle amber">&#128176;</div>
        <div>
          <div class="kpi-label">Monthly Revenue</div>
          <div class="kpi-value">${esc(formatInr(c.monthlyRevenue.value))}</div>
          <div class="kpi-growth up">&#8593; +${esc(c.monthlyRevenue.growthPct)}% this month</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon-circle cyan">&#9992;</div>
        <div>
          <div class="kpi-label">Total Bookings (Platform-Wide)</div>
          <div class="kpi-value">${esc(Number(c.totalBookings.value).toLocaleString('en-IN'))}</div>
          <div class="kpi-growth up">&#8593; +${esc(c.totalBookings.growthPct)}% this month</div>
        </div>
      </div>
    </section>

    ${data.storageCards ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">&#9729; Cloud Storage Monitoring Snapshot</h2>
            <div class="card-sub">Live actual database &amp; cloud file usage across all registered companies</div>
          </div>
          <button type="button" class="btn-primary btn-xs" data-nav="storage">Open Storage Dashboard &rarr;</button>
        </div>
        <section class="kpi-grid cols-4" style="margin-bottom:0;">
          <div class="kpi-card kpi-card-clickable" data-nav="storage">
            <div class="kpi-icon-circle teal">&#9729;</div>
            <div>
              <div class="kpi-label">Total Cloud Storage Used</div>
              <div class="kpi-value">${esc(formatMbGb(data.storageCards.totalCloudStorageBytes))}</div>
              <div class="kpi-growth up">${esc(formatBytes(data.storageCards.totalCloudStorageBytes))} actual</div>
            </div>
          </div>
          <div class="kpi-card kpi-card-clickable" data-nav="storage">
            <div class="kpi-icon-circle blue">&#128200;</div>
            <div>
              <div class="kpi-label">Storage Used This Month</div>
              <div class="kpi-value">${esc(formatBytes(data.storageCards.totalStorageThisMonthBytes))}</div>
              <div class="kpi-growth ${Number(data.storageCards.monthlyGrowthBytes) >= 0 ? 'up' : 'warn'}">${esc(formatStorageGrowth(data.storageCards.monthlyGrowthBytes, data.storageCards.monthlyGrowthPct))} vs prev</div>
            </div>
          </div>
          <div class="kpi-card kpi-card-clickable" data-nav="storage">
            <div class="kpi-icon-circle purple">&#128230;</div>
            <div>
              <div class="kpi-label">Avg Storage / Booking</div>
              <div class="kpi-value">${esc(formatBytes(data.storageCards.averageStoragePerBookingBytes))}</div>
              <div class="kpi-growth up">${esc(Number(data.storageCards.totalBookingsAcrossCompanies || 0).toLocaleString('en-IN'))} total bookings</div>
            </div>
          </div>
          <div class="kpi-card kpi-card-clickable" data-nav="storage">
            <div class="kpi-icon-circle amber">&#128196;</div>
            <div>
              <div class="kpi-label">Total Uploaded Files</div>
              <div class="kpi-value">${esc(Number(data.storageCards.totalUploadedFiles || 0).toLocaleString('en-IN'))}</div>
              <div class="kpi-growth up">${esc(Number(data.storageCards.totalUploadedPdfs || 0).toLocaleString('en-IN'))} PDFs stored</div>
            </div>
          </div>
        </section>
      </div>
    ` : ''}

    <section class="dashboard-row">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Company Growth</h2>
            <div class="card-sub">6-month SaaS tenant growth trajectory</div>
          </div>
          <span class="pill blue">Scalable to 500+ Tenants</span>
        </div>
        ${renderCompanyGrowthChart(data.companyGrowth)}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Subscriptions Overview</h2>
            <div class="card-sub">Active, expired &amp; trial distribution</div>
          </div>
        </div>
        ${renderSubscriptionsDonut(data.subscriptionsOverview)}
      </div>
    </section>

    <section class="dashboard-row">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Recent Companies</h2>
          <button type="button" class="link-btn" data-nav="companies">View All &rarr;</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr><th>#</th><th>Company Name</th><th>Plan</th><th>Users</th><th>Status</th><th>Joined On</th></tr>
            </thead>
            <tbody>${recentCompanyRows || '<tr><td colspan="6">No companies yet.</td></tr>'}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Recent Activities</h2>
          <button type="button" class="link-btn" data-nav="notifications">View All &rarr;</button>
        </div>
        <div class="activity-list">${activitiesHtml || '<div class="card-sub">No recent activities.</div>'}</div>
      </div>
    </section>
  `;
}

// ===========================================================================
// 2. COMPANIES VIEW (ALL 10 REQUIRED FIELDS)
// ===========================================================================
async function renderCompaniesView() {
  const f = state.filters.companies;
  const [data, plansRes] = await Promise.all([
    apiRequest('/api/master-admin/companies', { query: { page: f.page, pageSize: 8, search: f.search, status: f.status, plan: f.plan } }),
    state.cache.plans.length ? Promise.resolve({ items: state.cache.plans }) : apiRequest('/api/master-admin/plans')
  ]);
  state.cache.companies = data.items;
  state.cache.plans = plansRes.items || [];

  const rows = data.items.map(c => `
    <tr>
      <td><strong>${esc(c.company_code)}</strong></td>
      <td>
        <strong>${esc(c.company_name)}</strong>
        <div style="font-size:12px; color:#64748B;">${esc(c.address || '—')}</div>
      </td>
      <td>${esc(c.owner_name)}</td>
      <td>
        <div>${esc(c.mobile_number)}</div>
        <div style="font-size:12px; color:#64748B;">${esc(c.email_address)}</div>
      </td>
      <td>${renderPlanBadge(c.subscription_plan)}</td>
      <td>${esc(formatShortDate(c.subscription_start_date))}</td>
      <td>${esc(formatShortDate(c.subscription_expiry_date))}</td>
      <td>${renderStatusBadge(c.account_status)}</td>
      <td>
        <div class="action-group">
          <button type="button" class="btn-secondary btn-xs" data-action="open-company-storage" data-id="${esc(c.id)}">Storage</button>
          <button type="button" class="btn-secondary btn-xs" data-action="edit-company" data-id="${esc(c.id)}">Edit</button>
          <button type="button" class="btn-danger btn-xs" data-action="delete-company" data-id="${esc(c.id)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="companies-search" placeholder="Search ID, company, owner, mobile or email..." value="${esc(f.search)}" />
          <select class="filter-select" id="companies-status-filter">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>All Statuses</option>
            <option value="Active" ${f.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Trial" ${f.status === 'Trial' ? 'selected' : ''}>Trial</option>
            <option value="Expired" ${f.status === 'Expired' ? 'selected' : ''}>Expired</option>
            <option value="Suspended" ${f.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
          </select>
          <select class="filter-select" id="companies-plan-filter">
            <option value="ALL" ${f.plan === 'ALL' ? 'selected' : ''}>All Plans</option>
            <option value="Free Trial" ${f.plan === 'Free Trial' ? 'selected' : ''}>Free Trial</option>
            <option value="Starter Plan" ${f.plan === 'Starter Plan' ? 'selected' : ''}>Starter Plan</option>
            <option value="Standard Plan" ${f.plan === 'Standard Plan' ? 'selected' : ''}>Standard Plan</option>
            <option value="Premium Plan" ${f.plan === 'Premium Plan' ? 'selected' : ''}>Premium Plan</option>
          </select>
        </div>
        <button type="button" class="btn-primary" data-action="open-create-company">+ Add Company</button>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Company ID</th>
              <th>Company &amp; Address</th>
              <th>Owner Name</th>
              <th>Mobile &amp; Email</th>
              <th>Subscription Plan</th>
              <th>Start Date</th>
              <th>Expiry Date</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="9">No companies match your filters.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'companies' })}
    </div>
  `;
}

// ===========================================================================
// 3. SUBSCRIPTIONS MANAGEMENT VIEW
// ===========================================================================
async function renderSubscriptionsView() {
  const f = state.filters.subscriptions;
  const [data, plansRes] = await Promise.all([
    apiRequest('/api/master-admin/subscriptions', { query: { page: f.page, pageSize: 8, search: f.search, status: f.status } }),
    state.cache.plans.length ? Promise.resolve({ items: state.cache.plans }) : apiRequest('/api/master-admin/plans')
  ]);
  state.cache.subscriptions = data.items;
  state.cache.plans = plansRes.items || [];

  const rows = data.items.map(s => `
    <tr>
      <td><strong>${esc(s.company_name)}</strong><div style="font-size:12px; color:#64748B;">${esc(s.company_code)} &bull; ${esc(s.email_address)}</div></td>
      <td>${renderPlanBadge(s.plan_name)}</td>
      <td>${esc(s.billing_cycle)}${s.coupon_code ? ` <span class="pill slate">${esc(s.coupon_code)}</span>` : ''}</td>
      <td><strong>${esc(formatInr(s.amount_inr))}</strong></td>
      <td>${esc(formatShortDate(s.start_date))}</td>
      <td>${esc(formatShortDate(s.expiry_date))}</td>
      <td>${renderStatusBadge(s.status)}</td>
      <td>
        <div class="action-group">
          <button type="button" class="btn-primary btn-xs" data-action="open-upgrade-sub" data-id="${esc(s.id)}">Upgrade</button>
          <button type="button" class="btn-success btn-xs" data-action="open-renew-sub" data-id="${esc(s.id)}">Renew</button>
          <button type="button" class="btn-secondary btn-xs" data-action="notify-expiry-sub" data-id="${esc(s.id)}">Expiry Alert</button>
          ${s.status !== 'Cancelled' ? `<button type="button" class="btn-danger btn-xs" data-action="cancel-sub" data-id="${esc(s.id)}">Cancel</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="subs-search" placeholder="Search company or plan..." value="${esc(f.search)}" />
          <select class="filter-select" id="subs-status-filter">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>All Subscriptions</option>
            <option value="Active" ${f.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Trial" ${f.status === 'Trial' ? 'selected' : ''}>Free Trial</option>
            <option value="EXPIRING_SOON" ${f.status === 'EXPIRING_SOON' ? 'selected' : ''}>Expiring in 7 Days</option>
            <option value="Expired" ${f.status === 'Expired' ? 'selected' : ''}>Expired</option>
            <option value="Cancelled" ${f.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </div>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Company</th>
              <th>Plan</th>
              <th>Billing Cycle</th>
              <th>Amount</th>
              <th>Start Date</th>
              <th>Expiry Date</th>
              <th>Status</th>
              <th>Subscription Controls</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="8">No subscriptions found.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'subscriptions' })}
    </div>
  `;
}

// ===========================================================================
// 4. USERS VIEW
// ===========================================================================
async function renderUsersView() {
  const f = state.filters.users;
  const data = await apiRequest('/api/master-admin/users', { query: { page: f.page, pageSize: 8, search: f.search, companyId: f.companyId } });
  state.cache.companiesList = data.companiesList || [];

  const companyOptions = `<option value="ALL">All Companies</option>` +
    state.cache.companiesList.map(c => `<option value="${esc(c.id)}" ${String(f.companyId) === String(c.id) ? 'selected' : ''}>${esc(c.company_name)}</option>`).join('');

  const rows = data.items.map(u => `
    <tr>
      <td><strong>${esc(u.name)}</strong><div style="font-size:12px; color:#64748B;">${esc(u.email)}</div></td>
      <td><strong>${esc(u.company_name)}</strong><div style="font-size:12px; color:#64748B;">${esc(u.company_code)}</div></td>
      <td>${esc(u.mobile_number)}</td>
      <td><span class="pill blue">${esc(u.role)}</span></td>
      <td>${renderStatusBadge(u.status)}</td>
      <td>${esc(formatShortDate(u.created_at))}</td>
      <td>
        <div class="action-group">
          <button type="button" class="btn-secondary btn-xs" data-action="toggle-user-status" data-id="${esc(u.id)}" data-next-status="${u.status === 'Active' ? 'Inactive' : 'Active'}">
            ${u.status === 'Active' ? 'Deactivate' : 'Activate'}
          </button>
          <button type="button" class="btn-danger btn-xs" data-action="delete-user" data-id="${esc(u.id)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="users-search" placeholder="Search user name, email, phone or company..." value="${esc(f.search)}" />
          <select class="filter-select" id="users-company-filter">${companyOptions}</select>
        </div>
        <button type="button" class="btn-primary" data-action="open-create-user">+ Add Tenant User</button>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>User</th><th>Company (Tenant Scope)</th><th>Mobile</th><th>Role</th><th>Status</th><th>Joined</th><th>Action</th></tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="7">No users matched your filter.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'users' })}
    </div>
  `;
}

// ===========================================================================
// 5. PLANS & PRICING VIEW
// ===========================================================================
async function renderPlansView() {
  const data = await apiRequest('/api/master-admin/plans');
  state.cache.plans = data.items || [];

  const cards = state.cache.plans.map(p => `
    <div class="plan-card ${p.name.includes('Standard') ? 'highlight' : ''}">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          ${renderPlanBadge(p.name)}
          <span class="pill ${p.is_active ? 'green' : 'slate'}">${p.is_active ? 'Active' : 'Archived'}</span>
        </div>
        <div class="plan-price">${p.price_monthly > 0 ? esc(formatInr(p.price_monthly)) + '<span style="font-size:13px; color:#64748B;">/mo</span>' : 'Free'}</div>
        <div style="font-size:12.5px; color:#64748B;">
          6 Months: <strong>${esc(formatInr(p.price_six_months))}</strong> &bull; Yearly: <strong>${esc(formatInr(p.price_yearly))}</strong>
        </div>
        <div style="margin-top:8px; font-size:12.5px; font-weight:700; color:#334155;">
          Up to ${esc(p.max_users)} Users &bull; ${esc(p.max_vehicles)} Vehicles
        </div>
        <ul class="plan-features">
          ${(p.features || []).map(ft => `<li>&#10003; ${esc(ft)}</li>`).join('')}
        </ul>
      </div>
      <button type="button" class="btn-secondary full-width" data-action="edit-plan" data-id="${esc(p.id)}">Edit Plan Pricing</button>
    </div>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="toolbar">
      <div>
        <h2 class="card-title">SaaS Subscription Tiers</h2>
        <div class="card-sub">Create and manage your Travel CRM subscription plans</div>
      </div>
      <button type="button" class="btn-primary" data-action="open-create-plan">+ Create Custom Plan</button>
    </div>
    ${cards
      ? `<div class="plans-grid">${cards}</div>`
      : `<div class="card loading-box">No subscription plans saved yet. Click <strong>+ Create Custom Plan</strong> to add your first plan.</div>`}
  `;
}

// ===========================================================================
// 6. PAYMENTS MANAGEMENT VIEW
// ===========================================================================
async function renderPaymentsView() {
  const f = state.filters.payments;
  const data = await apiRequest('/api/master-admin/payments', { query: { page: f.page, pageSize: 8, search: f.search, status: f.status } });
  state.cache.payments = data.items || [];
  const s = data.summary;

  const rows = state.cache.payments.map(p => `
    <tr>
      <td><strong>${esc(p.receipt_number)}</strong><div style="font-size:11.5px; color:#64748B;">Ref: ${esc(p.transaction_ref || '—')}</div></td>
      <td><strong>${esc(p.company_name)}</strong><div style="font-size:12px; color:#64748B;">${esc(p.company_code)}</div></td>
      <td>${renderPlanBadge(p.plan_name)}</td>
      <td>
        <strong>${esc(formatInr(p.amount_inr))}</strong>
        ${Number(p.refund_amount) > 0 ? `<div style="font-size:11.5px; color:#E11D48;">Refunded: ${esc(formatInr(p.refund_amount))}</div>` : ''}
      </td>
      <td>${esc(p.payment_method)}</td>
      <td>${esc(formatShortDate(p.paid_at))}</td>
      <td>${renderStatusBadge(p.status)}</td>
      <td>
        <div class="action-group">
          <button type="button" class="btn-secondary btn-xs" data-action="download-receipt" data-id="${esc(p.id)}">Receipt PDF</button>
          ${p.status === 'Successful' ? `<button type="button" class="btn-danger btn-xs" data-action="open-refund" data-id="${esc(p.id)}">Refund</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon-circle green">&#8377;</div>
        <div><div class="kpi-label">Total Revenue</div><div class="kpi-value">${esc(formatInr(s.totalRevenue))}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-circle blue">&#128200;</div>
        <div><div class="kpi-label">Monthly Revenue</div><div class="kpi-value">${esc(formatInr(s.monthlyRevenue))}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-circle cyan">&#10004;</div>
        <div><div class="kpi-label">Successful Payments</div><div class="kpi-value">${esc(s.successfulCount)}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-circle rose">&#10006;</div>
        <div><div class="kpi-label">Failed Payments</div><div class="kpi-value">${esc(s.failedCount)}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-circle amber">&#9203;</div>
        <div><div class="kpi-label">Pending Payments</div><div class="kpi-value">${esc(s.pendingCount)}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-circle purple">&#8634;</div>
        <div><div class="kpi-label">Total Refunded</div><div class="kpi-value">${esc(formatInr(s.refundedTotal))}</div></div>
      </div>
    </section>

    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="payments-search" placeholder="Search receipt #, ref, company or plan..." value="${esc(f.search)}" />
          <select class="filter-select" id="payments-status-filter">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>All Payment Statuses</option>
            <option value="Successful" ${f.status === 'Successful' ? 'selected' : ''}>Successful</option>
            <option value="Pending" ${f.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Failed" ${f.status === 'Failed' ? 'selected' : ''}>Failed</option>
            <option value="Refunded" ${f.status === 'Refunded' ? 'selected' : ''}>Refunded</option>
          </select>
        </div>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>Receipt &amp; Ref</th><th>Company</th><th>Plan</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="8">No payment transactions found.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'payments' })}
    </div>
  `;
}

// ===========================================================================
// 6B. CLOUD STORAGE MONITORING SYSTEM (PLATFORM OVERVIEW & COMPANY DETAIL)
// ===========================================================================
async function renderStorageView() {
  const f = state.filters.storage;
  const [overview, report] = await Promise.all([
    apiRequest('/api/master-admin/storage/overview', {
      query: { search: f.search, sort: f.sort, page: f.page, pageSize: 10 }
    }),
    apiRequest('/api/master-admin/storage/reports', {
      query: { granularity: f.reportGranularity, companyId: f.reportCompanyId }
    })
  ]);

  const cards = overview.cards || {};
  state.cache.lastStorageReport = report;
  state.cache.companiesList = overview.allCompaniesList || [];

  const companyRows = (overview.companies || []).map(item => `
    <tr>
      <td>
        <strong>${esc(item.company_name)}</strong>
        <div style="font-size:12px; color:#64748B;">${esc(item.company_code)} &bull; ${esc(item.email_address || '')}</div>
      </td>
      <td class="storage-mono">${esc(Number(item.total_bookings || 0).toLocaleString('en-IN'))}</td>
      <td class="storage-mono">${esc(Number(item.total_customers || 0).toLocaleString('en-IN'))}</td>
      <td>
        <div class="storage-mono">${esc(formatMbGb(item.total_storage_bytes))}</div>
        <div style="font-size:11.5px; color:#64748B;">${esc(formatBytes(item.total_storage_bytes))}</div>
      </td>
      <td>
        <div class="storage-mono">${esc(formatBytes(item.current_month_storage_bytes))}</div>
        <div style="font-size:11.5px; color:${Number(item.monthly_growth_bytes) >= 0 ? '#16A34A' : '#E11D48'};">
          ${esc(formatStorageGrowth(item.monthly_growth_bytes, item.monthly_growth_pct))}
        </div>
      </td>
      <td class="storage-mono">${esc(formatBytes(item.previous_month_storage_bytes))}</td>
      <td>
        <div class="storage-mono">${esc(Number(item.total_files_count || 0).toLocaleString('en-IN'))} files</div>
        <div style="font-size:11.5px; color:#64748B;">${esc(Number(item.total_pdfs_count || 0))} PDFs &bull; ${esc(Number(item.total_documents_count || 0))} docs</div>
      </td>
      <td>
        <button type="button" class="btn-primary btn-xs" data-action="open-company-storage" data-id="${esc(item.company_id)}">View Breakdown &rarr;</button>
      </td>
    </tr>
  `).join('');

  const companyFilterOpts = `<option value="ALL" ${String(f.reportCompanyId) === 'ALL' ? 'selected' : ''}>All Registered Companies</option>` +
    (overview.allCompaniesList || []).map(c =>
      `<option value="${esc(c.id)}" ${String(f.reportCompanyId) === String(c.id) ? 'selected' : ''}>${esc(c.company_name)} (${esc(c.company_code)})</option>`
    ).join('');

  const repHeadHtml = (report.columns || []).map(col => `<th>${esc(col)}</th>`).join('');
  const repBodyHtml = (report.rows || []).map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');

  els.moduleRoot.innerHTML = `
    <div class="storage-section-stack">
      <section class="kpi-grid cols-3" style="margin-bottom:0;">
        <div class="kpi-card">
          <div class="kpi-icon-circle purple">&#127970;</div>
          <div>
            <div class="kpi-label">Total Registered Companies</div>
            <div class="kpi-value">${esc(Number(cards.totalRegisteredCompanies || 0).toLocaleString('en-IN'))}</div>
            <div class="kpi-growth up">Isolated per company_id</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon-circle teal">&#9729;</div>
          <div>
            <div class="kpi-label">Total Cloud Storage Used</div>
            <div class="kpi-value">${esc(formatMbGb(cards.totalCloudStorageBytes))}</div>
            <div class="kpi-growth up">${esc(formatBytes(cards.totalCloudStorageBytes))} actual DB + files</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon-circle blue">&#128200;</div>
          <div>
            <div class="kpi-label">Total Storage Used This Month</div>
            <div class="kpi-value">${esc(formatBytes(cards.totalStorageThisMonthBytes))}</div>
            <div class="kpi-growth ${Number(cards.monthlyGrowthBytes) >= 0 ? 'up' : 'warn'}">${esc(formatStorageGrowth(cards.monthlyGrowthBytes, cards.monthlyGrowthPct))} vs prev month</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon-circle cyan">&#128230;</div>
          <div>
            <div class="kpi-label">Average Storage Per Booking</div>
            <div class="kpi-value">${esc(formatBytes(cards.averageStoragePerBookingBytes))}</div>
            <div class="kpi-growth up">Based on ${esc(Number(cards.trackedBookingsCount || 0).toLocaleString('en-IN'))} measured bookings</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon-circle green">&#9992;</div>
          <div>
            <div class="kpi-label">Total Bookings Across All Companies</div>
            <div class="kpi-value">${esc(Number(cards.totalBookingsAcrossCompanies || 0).toLocaleString('en-IN'))}</div>
            <div class="kpi-growth up">Auto-updated on sync &amp; delete</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon-circle amber">&#128196;</div>
          <div>
            <div class="kpi-label">Total Uploaded Files</div>
            <div class="kpi-value">${esc(Number(cards.totalUploadedFiles || 0).toLocaleString('en-IN'))}</div>
            <div class="kpi-growth up">${esc(Number(cards.totalUploadedPdfs || 0).toLocaleString('en-IN'))} PDFs deduplicated</div>
          </div>
        </div>
      </section>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Registered Companies &ndash; Storage Details</h2>
            <div class="card-sub">Select any company to inspect its 6-category storage breakdown and individual booking storage</div>
          </div>
          <span class="pill blue">Zero Double-Counting Enforced</span>
        </div>

        <div class="toolbar">
          <div class="toolbar-filters">
            <input type="search" class="search-input" id="storage-search" placeholder="Search company name, ID or email..." value="${esc(f.search)}" />
            <select class="filter-select" id="storage-sort">
              <option value="storage_desc" ${f.sort === 'storage_desc' ? 'selected' : ''}>Highest Storage First</option>
              <option value="storage_asc" ${f.sort === 'storage_asc' ? 'selected' : ''}>Lowest Storage First</option>
              <option value="month_desc" ${f.sort === 'month_desc' ? 'selected' : ''}>Highest This Month</option>
              <option value="bookings_desc" ${f.sort === 'bookings_desc' ? 'selected' : ''}>Most Bookings</option>
              <option value="name_asc" ${f.sort === 'name_asc' ? 'selected' : ''}>Company Name (A-Z)</option>
            </select>
          </div>
          <button type="button" class="btn-secondary btn-xs" data-action="reload-view">&#8635; Recalculate Now</button>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Company Name</th>
                <th>Total Bookings</th>
                <th>Total Customers</th>
                <th>Total Cloud Storage (MB / GB)</th>
                <th>Current Month Usage</th>
                <th>Previous Month Usage</th>
                <th>Total Files &amp; PDFs</th>
                <th>Breakdown</th>
              </tr>
            </thead>
            <tbody>${companyRows || '<tr><td colspan="8">No registered companies found.</td></tr>'}</tbody>
          </table>
        </div>
        ${renderPagination({ page: overview.page, totalPages: overview.totalPages, total: overview.total, pageSize: overview.pageSize, target: 'storage' })}
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Platform Monthly Storage Growth Trend</h2>
            <div class="card-sub">New actual database &amp; cloud file storage added each month across all companies</div>
          </div>
          <span class="pill green">Persisted Monthly History</span>
        </div>
        ${renderStorageMonthlyChart(overview.monthlyTrend)}
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Monthly &amp; Yearly Storage Usage Reports</h2>
            <div class="card-sub">Filter by period granularity or company and export to Excel (CSV) or PDF</div>
          </div>
          <div class="storage-toggle-group">
            <button type="button" class="storage-toggle-btn ${f.reportGranularity === 'monthly' ? 'active' : ''}" data-action="set-storage-granularity" data-granularity="monthly">Monthly Report</button>
            <button type="button" class="storage-toggle-btn ${f.reportGranularity === 'yearly' ? 'active' : ''}" data-action="set-storage-granularity" data-granularity="yearly">Yearly Report</button>
          </div>
        </div>

        <div class="toolbar">
          <div class="toolbar-filters">
            <select class="filter-select" id="storage-report-company">${companyFilterOpts}</select>
          </div>
          <div class="action-group">
            <button type="button" class="btn-success btn-xs" data-action="export-storage-report-csv">&#128196; Export Excel (CSV)</button>
            <button type="button" class="btn-primary btn-xs" data-action="export-storage-report-pdf">&#128424; Export PDF</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead><tr>${repHeadHtml}</tr></thead>
            <tbody>${repBodyHtml || `<tr><td colspan="${(report.columns || []).length || 1}">No storage history recorded yet.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

async function renderCompanyStorageDetailView() {
  const sf = state.filters.storage;
  const bf = state.filters.storageBookings;
  const targetId = Number(sf.selectedCompanyId);
  if (!targetId) {
    await navigateTo('storage');
    return;
  }

  const detail = await apiRequest(`/api/master-admin/storage/companies/${targetId}`, {
    query: { search: bf.search, page: bf.page, pageSize: 10 }
  });
  state.cache.lastCompanyStorageDetail = detail;

  const comp = detail.company || {};
  const br = detail.breakdown || {};
  const ma = detail.monthlyAnalytics || {};
  const bkData = detail.bookings || { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 };
  const allCompanies = detail.allCompaniesList || [];

  const companySwitcherOptions = allCompanies.map(c =>
    `<option value="${esc(c.id)}" ${Number(c.id) === Number(comp.company_id) ? 'selected' : ''}>${esc(c.company_name)} (${esc(c.company_code)})</option>`
  ).join('');

  const bookingRows = (bkData.items || []).map(bk => `
    <tr>
      <td>
        <strong>${esc(bk.display_booking_id)}</strong>
        <div style="font-size:11.5px; color:#64748B;">${esc(bk.route || '—')} &bull; ${esc(formatShortDate(bk.booking_date))}</div>
      </td>
      <td>${esc(bk.customer_name)}</td>
      <td class="storage-mono">${esc(formatKb(bk.booking_data_bytes))}</td>
      <td>
        <div class="storage-mono">${esc(formatBytes(bk.attached_files_bytes))}</div>
        <div style="font-size:11.5px; color:#64748B;">${esc(bk.attached_files_count || 0)} files (${esc(bk.attached_pdfs_count || 0)} PDFs)</div>
      </td>
      <td class="storage-mono">${esc(formatBytes(bk.total_booking_storage_bytes))}</td>
      <td>${renderStatusBadge(bk.status)}</td>
    </tr>
  `).join('');

  const isYearlyTab = sf.detailHistoryTab === 'yearly';
  const historyRows = isYearlyTab
    ? (detail.yearlyHistory || []).map(y => `
        <tr>
          <td><strong>${esc(y.year)}</strong></td>
          <td>${esc(y.months_tracked)} months</td>
          <td class="storage-mono">${esc(formatBytes(y.new_storage_added_bytes))}</td>
          <td class="storage-mono">${esc(formatBytes(y.peak_total_storage_bytes))}</td>
          <td class="storage-mono">${esc(Number(y.new_bookings_count || 0).toLocaleString('en-IN'))}</td>
          <td class="storage-mono">${esc(Number(y.uploaded_files_count || 0))} (${esc(Number(y.uploaded_pdfs_count || 0))} PDFs)</td>
        </tr>
      `).join('')
    : (detail.monthlyHistory || []).map(m => `
        <tr>
          <td><strong>${esc(m.year_month)}</strong></td>
          <td class="storage-mono">${esc(formatBytes(m.new_storage_added_bytes))}</td>
          <td class="storage-mono">${esc(formatBytes(m.total_storage_bytes))}</td>
          <td class="storage-mono">${esc(formatBytes(m.booking_data_bytes))}</td>
          <td class="storage-mono">${esc(formatBytes(m.pdf_bytes))}</td>
          <td class="storage-mono">${esc(formatBytes(m.document_bytes))}</td>
          <td class="storage-mono">${esc(Number(m.new_bookings_count || 0))}</td>
          <td class="storage-mono">${esc(Number(m.uploaded_files_count || 0))} (${esc(Number(m.uploaded_pdfs_count || 0))} PDFs)</td>
        </tr>
      `).join('');

  const fileRows = (detail.files || []).map(fl => {
    const cleanBooking = fl.booking_ref
      ? String(fl.booking_ref).replace(new RegExp(`^C${comp.company_id}-`), '')
      : 'Company-Level';
    const catPill = fl.file_category === 'pdf' ? 'red' : (fl.file_category === 'document' ? 'amber' : 'blue');
    const catLabel = fl.file_category === 'pdf' ? 'PDF' : (fl.file_category === 'document' ? 'Document' : 'Other File');
    return `
      <tr>
        <td><strong>${esc(fl.file_name)}</strong><div style="font-size:11.5px; color:#64748B;">${esc(fl.mime_type || fl.source || '')}</div></td>
        <td><span class="pill ${catPill}">${esc(catLabel)}</span></td>
        <td>${esc(cleanBooking)}</td>
        <td class="storage-mono">${esc(formatBytes(fl.size_bytes))}</td>
        <td>${esc(formatShortDate(fl.uploaded_at))}</td>
        <td>
          <button type="button" class="btn-danger btn-xs" data-action="delete-storage-file" data-id="${esc(fl.id)}">Remove</button>
        </td>
      </tr>
    `;
  }).join('');

  els.moduleRoot.innerHTML = `
    <div class="storage-section-stack">
      <div class="storage-company-bar">
        <button type="button" class="btn-secondary btn-xs" data-nav="storage">&larr; Back to Cloud Storage</button>
        <div class="storage-company-switcher-wrap">
          <label for="storage-company-switcher">Switch Company:</label>
          <select class="filter-select" id="storage-company-switcher">${companySwitcherOptions}</select>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:14px;">
          <div>
            <h2 class="card-title">${esc(comp.company_name)} <span style="font-size:13px; color:#64748B; font-weight:600;">(${esc(comp.company_code)})</span></h2>
            <div class="card-sub">Owner: ${esc(comp.owner_name || '—')} &bull; ${esc(comp.email_address || '')} &bull; ${esc(comp.total_bookings || 0)} Bookings &bull; ${esc(comp.total_customers || 0)} Customers</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${renderPlanBadge(comp.subscription_plan)}
            ${renderStatusBadge(comp.account_status)}
          </div>
        </div>

        <h3 style="font-size:14px; font-weight:800; margin-bottom:10px; color:var(--text-primary);">Company-Wise Storage Breakdown</h3>
        <div class="storage-breakdown-grid">
          <div class="storage-breakdown-card">
            <div class="storage-cat-head"><span class="storage-cat-label"><span class="legend-dot" style="background:#0E7AFE;"></span>Booking Data Storage</span></div>
            <div class="storage-cat-val">${esc(formatBytes(br.booking_data_bytes))}</div>
            <div class="storage-cat-sub">${esc(Number(comp.tracked_bookings_count || 0))} measured booking records</div>
          </div>

          <div class="storage-breakdown-card">
            <div class="storage-cat-head"><span class="storage-cat-label"><span class="legend-dot" style="background:#7C3AED;"></span>Customer Data Storage</span></div>
            <div class="storage-cat-val">${esc(formatBytes(br.customer_data_bytes))}</div>
            <div class="storage-cat-sub">${esc(Number(comp.total_customers || 0))} registered customer profiles</div>
          </div>

          <div class="storage-breakdown-card">
            <div class="storage-cat-head"><span class="storage-cat-label"><span class="legend-dot" style="background:#E11D48;"></span>PDF Storage</span></div>
            <div class="storage-cat-val">${esc(formatBytes(br.pdf_bytes))}</div>
            <div class="storage-cat-sub">${esc(Number(comp.total_pdfs_count || 0))} unique PDF files</div>
          </div>

          <div class="storage-breakdown-card">
            <div class="storage-cat-head"><span class="storage-cat-label"><span class="legend-dot" style="background:#D97706;"></span>Document Storage</span></div>
            <div class="storage-cat-val">${esc(formatBytes(br.document_bytes))}</div>
            <div class="storage-cat-sub">${esc(Number(comp.total_documents_count || 0))} unique documents</div>
          </div>

          <div class="storage-breakdown-card">
            <div class="storage-cat-head"><span class="storage-cat-label"><span class="legend-dot" style="background:#0D9488;"></span>Other File Storage</span></div>
            <div class="storage-cat-val">${esc(formatBytes(br.other_file_bytes))}</div>
            <div class="storage-cat-sub">${esc(Number(comp.total_other_files_count || 0))} other files &amp; CRM metadata</div>
          </div>

          <div class="storage-breakdown-card total-highlight">
            <div class="storage-cat-head"><span class="storage-cat-label">Total Storage</span></div>
            <div class="storage-cat-val">${esc(formatMbGb(br.total_storage_bytes))}</div>
            <div class="storage-cat-sub">${esc(formatBytes(br.total_storage_bytes))} exact total</div>
          </div>
        </div>

        ${renderStorageBreakdownBar(br)}
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Monthly Storage Analytics (${esc(ma.current_month || '')})</h2>
            <div class="card-sub">Current month activity compared against previous month (${esc(ma.previous_month || '')})</div>
          </div>
          <span class="pill blue">Auto-Recalculated</span>
        </div>

        <section class="kpi-grid cols-3" style="margin-bottom:0;">
          <div class="kpi-card">
            <div class="kpi-icon-circle blue">&#128197;</div>
            <div>
              <div class="kpi-label">Storage Used This Month</div>
              <div class="kpi-value">${esc(formatBytes(ma.storage_used_this_month_bytes))}</div>
              <div class="kpi-growth up">Prev month: ${esc(formatBytes(ma.previous_month_storage_bytes))}</div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon-circle teal">&#10133;</div>
            <div>
              <div class="kpi-label">New Storage Added This Month</div>
              <div class="kpi-value">${esc(formatBytes(ma.new_storage_added_this_month_bytes))}</div>
              <div class="kpi-growth up">Exact new records &amp; files</div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon-circle purple">&#9729;</div>
            <div>
              <div class="kpi-label">Total Storage Used</div>
              <div class="kpi-value">${esc(formatMbGb(ma.total_storage_used_bytes))}</div>
              <div class="kpi-growth up">${esc(formatBytes(ma.total_storage_used_bytes))} cumulative</div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon-circle ${Number(ma.monthly_storage_growth_bytes) >= 0 ? 'green' : 'rose'}">&#128200;</div>
            <div>
              <div class="kpi-label">Monthly Storage Growth</div>
              <div class="kpi-value">${esc(Number(ma.monthly_storage_growth_pct || 0) > 0 ? '+' : '')}${esc(ma.monthly_storage_growth_pct || 0)}%</div>
              <div class="kpi-growth ${Number(ma.monthly_storage_growth_bytes) >= 0 ? 'up' : 'warn'}">${esc(formatStorageGrowth(ma.monthly_storage_growth_bytes, ma.monthly_storage_growth_pct))}</div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon-circle cyan">&#9992;</div>
            <div>
              <div class="kpi-label">Number of New Bookings</div>
              <div class="kpi-value">${esc(Number(ma.new_bookings_count || 0).toLocaleString('en-IN'))}</div>
              <div class="kpi-growth up">Added in ${esc(ma.current_month || 'this month')}</div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-icon-circle amber">&#128196;</div>
            <div>
              <div class="kpi-label">Uploaded PDFs &amp; Documents</div>
              <div class="kpi-value">${esc(Number(ma.uploaded_pdfs_and_docs_this_month || 0).toLocaleString('en-IN'))}</div>
              <div class="kpi-growth up">${esc(Number(ma.uploaded_pdfs_this_month || 0))} PDFs this month &bull; ${esc(Number(ma.total_files_count || 0))} total</div>
            </div>
          </div>
        </section>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:10px;">
          <div>
            <h2 class="card-title">Individual Booking Storage</h2>
            <div class="card-sub">Actual booking database record size (KB) + deduplicated attached documents / PDFs per booking</div>
          </div>
          <span class="pill green">${esc(bkData.total)} Bookings Measured</span>
        </div>

        <div class="toolbar">
          <div class="toolbar-filters">
            <input type="search" class="search-input" id="storage-booking-search" placeholder="Search Booking ID, customer name or route..." value="${esc(bf.search)}" />
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer Name</th>
                <th>Booking Data Size (KB)</th>
                <th>Attached Documents / PDFs Size</th>
                <th>Total Booking Storage Size</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${bookingRows || '<tr><td colspan="6">No bookings recorded for this company yet.</td></tr>'}</tbody>
          </table>
        </div>
        ${renderPagination({ page: bkData.page, totalPages: bkData.totalPages, total: bkData.total, pageSize: bkData.pageSize, target: 'storageBookings' })}
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Company Monthly &amp; Yearly Storage History</h2>
            <div class="card-sub">Stored usage snapshots for audit and reporting</div>
          </div>
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
            <div class="storage-toggle-group">
              <button type="button" class="storage-toggle-btn ${!isYearlyTab ? 'active' : ''}" data-action="set-company-history-tab" data-tab="monthly">Monthly</button>
              <button type="button" class="storage-toggle-btn ${isYearlyTab ? 'active' : ''}" data-action="set-company-history-tab" data-tab="yearly">Yearly</button>
            </div>
            <button type="button" class="btn-success btn-xs" data-action="export-company-storage-csv">&#128196; Export CSV</button>
            <button type="button" class="btn-primary btn-xs" data-action="export-company-storage-pdf">&#128424; Export PDF</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              ${isYearlyTab
                ? '<tr><th>Year</th><th>Months Tracked</th><th>New Storage Added</th><th>Peak Total Storage</th><th>New Bookings</th><th>Uploaded Files &amp; PDFs</th></tr>'
                : '<tr><th>Month</th><th>New Storage Added</th><th>Total Storage</th><th>Booking Data</th><th>PDF Storage</th><th>Document Storage</th><th>New Bookings</th><th>Uploaded Files &amp; PDFs</th></tr>'}
            </thead>
            <tbody>${historyRows || `<tr><td colspan="${isYearlyTab ? 6 : 8}">No usage history available yet.</td></tr>`}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Stored Files &amp; PDFs Registry</h2>
            <div class="card-sub">Deduplicated files tracked for ${esc(comp.company_name)} (removing a file recalculates storage automatically)</div>
          </div>
          <span class="pill slate">${esc((detail.files || []).length)} Unique Files</span>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Category</th>
                <th>Linked Booking</th>
                <th>Actual Size</th>
                <th>Uploaded On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>${fileRows || '<tr><td colspan="6">No uploaded files or PDFs tracked for this company yet.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ===========================================================================
// 7. REPORTS VIEW (8 REPORTS + DATE FILTERS + PDF/EXCEL EXPORT)
// ===========================================================================
const REPORT_TABS = [
  { id: 'company_registrations', label: 'Company Registrations' },
  { id: 'active_companies', label: 'Active Companies' },
  { id: 'monthly_revenue', label: 'Monthly Revenue' },
  { id: 'subscription_renewals', label: 'Subscription Renewals' },
  { id: 'user_growth', label: 'User Growth' },
  { id: 'booking_statistics', label: 'Booking Statistics' },
  { id: 'cloud_storage_monthly', label: 'Cloud Storage (Monthly)' },
  { id: 'cloud_storage_yearly', label: 'Cloud Storage (Yearly)' }
];

async function renderReportsView() {
  const f = state.filters.reports;
  const data = await apiRequest('/api/master-admin/reports', { query: { type: f.type, from: f.from, to: f.to } });
  state.cache.lastReport = data;

  const tabsHtml = REPORT_TABS.map(t => `
    <button type="button" class="report-tab-btn ${f.type === t.id ? 'active' : ''}" data-report-type="${esc(t.id)}">${esc(t.label)}</button>
  `).join('');

  const headHtml = data.columns.map(col => `<th>${esc(col)}</th>`).join('');
  const bodyHtml = data.rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="report-tabs">${tabsHtml}</div>
      <div class="toolbar">
        <div class="toolbar-filters">
          <label style="font-size:12.5px; font-weight:700;">From <input type="date" id="report-from" class="date-input" value="${esc(f.from)}" /></label>
          <label style="font-size:12.5px; font-weight:700;">To <input type="date" id="report-to" class="date-input" value="${esc(f.to)}" /></label>
          <button type="button" class="btn-secondary" data-action="apply-report-dates">Apply Date Filter</button>
          <button type="button" class="btn-ghost-sm" data-action="clear-report-dates">Reset</button>
        </div>
        <div class="action-group">
          <button type="button" class="btn-success" data-action="export-report-excel">&#128196; Export Excel (CSV)</button>
          <button type="button" class="btn-primary" data-action="export-report-pdf">&#128424; Export PDF</button>
        </div>
      </div>

      <div class="card-header" style="margin-bottom:10px;">
        <h3 class="card-title">${esc(data.title)}</h3>
        <span class="pill blue">${esc(data.rows.length)} Records</span>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml || `<tr><td colspan="${data.columns.length}">No records match selected date range.</td></tr>`}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ===========================================================================
// 8. NOTIFICATIONS VIEW
// ===========================================================================
async function renderNotificationsView() {
  const f = state.filters.notifications;
  const data = await apiRequest('/api/master-admin/notifications', { query: { page: f.page, pageSize: 8, search: f.search } });
  state.cache.companiesList = data.companiesList || [];

  const rows = data.items.map(n => `
    <tr>
      <td><strong>${esc(n.title)}</strong><div style="font-size:12.5px; color:#64748B;">${esc(n.message)}</div></td>
      <td>${esc(n.company_name || 'All Companies (Broadcast)')}</td>
      <td><span class="pill blue">${esc(n.category)}</span></td>
      <td>${esc(n.channel)}</td>
      <td>${renderStatusBadge(n.status)}</td>
      <td>${esc(formatShortDate(n.created_at))}</td>
      <td>
        <button type="button" class="btn-danger btn-xs" data-action="delete-notif" data-id="${esc(n.id)}">Delete</button>
      </td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="notif-search" placeholder="Search notification title, message or category..." value="${esc(f.search)}" />
        </div>
        <button type="button" class="btn-primary" data-action="open-create-notif">+ Send Notification</button>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Notification</th><th>Recipient</th><th>Category</th><th>Channel</th><th>Status</th><th>Sent On</th><th>Action</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7">No notifications logged yet.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'notifications' })}
    </div>
  `;
}

// ===========================================================================
// 9. SUPPORT TICKETS VIEW
// ===========================================================================
async function renderTicketsView() {
  const f = state.filters.tickets;
  const data = await apiRequest('/api/master-admin/tickets', { query: { page: f.page, pageSize: 8, search: f.search, status: f.status } });
  state.cache.tickets = data.items || [];
  state.cache.companiesList = data.companiesList || [];

  const rows = state.cache.tickets.map(t => `
    <tr>
      <td><strong>${esc(t.ticket_number)}</strong></td>
      <td><strong>${esc(t.company_name)}</strong><div style="font-size:12px; color:#64748B;">${esc(t.requester_email)}</div></td>
      <td><strong>${esc(t.subject)}</strong><div style="font-size:12px; color:#64748B;">${esc(t.resolution_notes || t.description || '')}</div></td>
      <td><span class="pill ${t.priority === 'Urgent' || t.priority === 'High' ? 'red' : 'amber'}">${esc(t.priority)}</span></td>
      <td>${renderStatusBadge(t.status)}</td>
      <td>${esc(t.assigned_to)}</td>
      <td><button type="button" class="btn-secondary btn-xs" data-action="open-update-ticket" data-id="${esc(t.id)}">Manage</button></td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="search" class="search-input" id="tickets-search" placeholder="Search ticket #, subject, company or email..." value="${esc(f.search)}" />
          <select class="filter-select" id="tickets-status-filter">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>All Statuses</option>
            <option value="Open" ${f.status === 'Open' ? 'selected' : ''}>Open</option>
            <option value="In Progress" ${f.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Resolved" ${f.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
            <option value="Closed" ${f.status === 'Closed' ? 'selected' : ''}>Closed</option>
          </select>
        </div>
        <button type="button" class="btn-primary" data-action="open-create-ticket">+ New Ticket</button>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Ticket #</th><th>Company &amp; Requester</th><th>Subject &amp; Notes</th><th>Priority</th><th>Status</th><th>Assigned To</th><th>Action</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7">No support tickets matched.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: data.page, totalPages: data.totalPages, total: data.total, pageSize: data.pageSize, target: 'tickets' })}
    </div>
  `;
}

// ===========================================================================
// 10. SETTINGS HUB & SUB-SECTIONS (ON-DEMAND NAVIGATION + CREDENTIALS UPDATE)
// ===========================================================================
async function renderSettingsView(subView) {
  // Default Settings Hub — sub-settings are NOT shown directly until chosen
  if (subView === 'settings') {
    const sections = [
      {
        id: 'settings_credentials',
        icon: '&#128274;',
        tone: 'blue',
        title: 'Admin Credentials & Password',
        desc: 'Update Master Admin full name, login email address, and password'
      },
      {
        id: 'settings_platform',
        icon: '&#9881;',
        tone: 'purple',
        title: 'Platform Settings',
        desc: 'Configure platform name, support email, free trial days, coupon, and currency'
      },
      {
        id: 'settings_email_sms',
        icon: '&#9993;',
        tone: 'cyan',
        title: 'Email & SMS Settings',
        desc: 'Manage SMTP host, sender email, SMS provider, and expiry alert lead time'
      },
      {
        id: 'settings_pdf_invoice',
        icon: '&#128196;',
        tone: 'amber',
        title: 'PDF & Invoice Settings',
        desc: 'Set invoice number prefix, default GST percentage, and receipt footer'
      },
      {
        id: 'settings_backup',
        icon: '&#128737;',
        tone: 'green',
        title: 'Backup, RBAC & Security Logs',
        desc: 'Download JSON backup, maintenance mode, admin accounts, audit & login history'
      }
    ];

    const cardsHtml = sections.map(sec => `
      <button type="button" class="settings-hub-card" data-nav="${esc(sec.id)}">
        <div class="kpi-icon-circle ${esc(sec.tone)}">${sec.icon}</div>
        <div class="settings-hub-body">
          <div class="settings-hub-title">${esc(sec.title)}</div>
          <div class="settings-hub-desc">${esc(sec.desc)}</div>
        </div>
        <div class="settings-hub-arrow" aria-hidden="true">&rarr;</div>
      </button>
    `).join('');

    els.moduleRoot.innerHTML = `
      <div class="settings-hub-grid">${cardsHtml}</div>
    `;
    return;
  }

  const backBar = `
    <div class="settings-back-bar">
      <button type="button" class="btn-secondary btn-xs" data-nav="settings">&larr; Back to Settings</button>
    </div>
  `;

  if (subView === 'settings_credentials') {
    const admin = state.admin || {};
    els.moduleRoot.innerHTML = `
      ${backBar}
      <div class="card" style="max-width:740px;">
        <div class="card-header" style="margin-bottom:16px;">
          <div>
            <h2 class="card-title">Master Admin Credentials &amp; Password</h2>
            <div class="card-sub">Update your Master Admin display name, login email, or change your password securely</div>
          </div>
          <span class="pill purple">${esc(admin.role || 'super_admin')}</span>
        </div>

        <div id="credentials-error" class="inline-alert error" style="display:none;" role="alert"></div>
        <div id="credentials-success" class="inline-alert info" style="display:none;"></div>

        <form id="credentials-form" autocomplete="off">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="cred-name">Master Admin Full Name *</label>
              <input id="cred-name" name="name" type="text" required minlength="2" maxlength="100" value="${esc(admin.name || '')}" placeholder="e.g. Super Admin" />
            </div>
            <div class="form-field">
              <label for="cred-email">Login Email Address *</label>
              <input id="cred-email" name="email" type="email" required maxlength="150" value="${esc(admin.email || '')}" placeholder="admin@travelcrm.com" />
            </div>
          </div>

          <div class="form-field">
            <label for="cred-current-password">Current Password (Required to Verify Changes) *</label>
            <input id="cred-current-password" name="currentPassword" type="password" required placeholder="Enter your current Master Admin password" autocomplete="current-password" />
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label for="cred-new-password">New Password (Optional, min 8 characters)</label>
              <input id="cred-new-password" name="newPassword" type="password" minlength="8" placeholder="Leave blank to keep current password" autocomplete="new-password" />
            </div>
            <div class="form-field">
              <label for="cred-confirm-password">Confirm New Password</label>
              <input id="cred-confirm-password" name="confirmNewPassword" type="password" minlength="8" placeholder="Re-enter new password" autocomplete="new-password" />
            </div>
          </div>

          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-top:6px;">
            <button type="submit" id="credentials-submit-btn" class="btn-primary">Update Admin Credentials</button>
            <button type="button" class="btn-secondary" data-nav="settings">Cancel</button>
          </div>
        </form>
      </div>
    `;
    return;
  }

  const { settings, admins } = await apiRequest('/api/master-admin/settings');

  if (subView === 'settings_platform') {
    els.moduleRoot.innerHTML = `
      ${backBar}
      <div class="card" style="max-width:740px;">
        <h2 class="card-title" style="margin-bottom:14px;">Platform Configuration</h2>
        <form id="settings-form">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-name">Platform Name</label>
              <input id="s-name" name="platform_name" value="${esc(settings.platform_name || 'Travel CRM SaaS')}" required />
            </div>
            <div class="form-field">
              <label for="s-email">Support Email</label>
              <input id="s-email" name="support_email" type="email" value="${esc(settings.support_email || '')}" required />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-trial-days">Default Trial Duration (Days)</label>
              <input id="s-trial-days" name="default_trial_days" type="number" min="1" value="${esc(settings.default_trial_days || '1')}" />
            </div>
            <div class="form-field">
              <label for="s-coupon">Default Free Trial Coupon Code</label>
              <input id="s-coupon" name="default_trial_coupon" value="${esc(settings.default_trial_coupon || 'Demo1day')}" />
            </div>
          </div>
          <div class="form-field">
            <label for="s-currency">Currency Symbol</label>
            <input id="s-currency" name="currency_symbol" value="${esc(settings.currency_symbol || '₹')}" maxlength="6" />
          </div>
          <button type="submit" class="btn-primary">Save Platform Settings</button>
        </form>
      </div>
    `;
    return;
  }

  if (subView === 'settings_email_sms') {
    els.moduleRoot.innerHTML = `
      ${backBar}
      <div class="card" style="max-width:740px;">
        <h2 class="card-title" style="margin-bottom:14px;">Email &amp; SMS Gateway Settings</h2>
        <form id="settings-form">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-smtp-host">SMTP Host</label>
              <input id="s-smtp-host" name="smtp_host" value="${esc(settings.smtp_host || '')}" />
            </div>
            <div class="form-field">
              <label for="s-smtp-from">From Email Address</label>
              <input id="s-smtp-from" name="smtp_from" type="email" value="${esc(settings.smtp_from || '')}" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-sms">SMS Provider</label>
              <input id="s-sms" name="sms_provider" value="${esc(settings.sms_provider || 'MSG91')}" />
            </div>
            <div class="form-field">
              <label for="s-expiry">Expiry Alert Lead Time (Days Before Expiry)</label>
              <input id="s-expiry" name="expiry_alert_days" type="number" min="1" value="${esc(settings.expiry_alert_days || '7')}" />
            </div>
          </div>
          <button type="submit" class="btn-primary">Save Email &amp; SMS Settings</button>
        </form>
      </div>
    `;
    return;
  }

  if (subView === 'settings_pdf_invoice') {
    els.moduleRoot.innerHTML = `
      ${backBar}
      <div class="card" style="max-width:740px;">
        <h2 class="card-title" style="margin-bottom:14px;">PDF &amp; Invoice Settings</h2>
        <form id="settings-form">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-prefix">Invoice Number Prefix</label>
              <input id="s-prefix" name="invoice_prefix" value="${esc(settings.invoice_prefix || 'SAAS-INV-2026')}" />
            </div>
            <div class="form-field">
              <label for="s-gst">Default GST (%)</label>
              <input id="s-gst" name="default_gst_percent" type="number" min="0" max="28" value="${esc(settings.default_gst_percent || '18')}" />
            </div>
          </div>
          <div class="form-field">
            <label for="s-footer">Receipt &amp; Invoice Footer</label>
            <textarea id="s-footer" name="invoice_footer">${esc(settings.invoice_footer || '')}</textarea>
          </div>
          <button type="submit" class="btn-primary">Save Invoice Settings</button>
        </form>
      </div>
    `;
    return;
  }

  // settings_backup: Backup & Maintenance + Admin RBAC + Audit Logs + Login History
  const af = state.filters.audit;
  const logsData = await apiRequest('/api/master-admin/security-logs', { query: { page: af.page, pageSize: 8, search: af.search } });

  const adminRows = admins.map(a => `
    <tr>
      <td><strong>${esc(a.name)}</strong></td>
      <td>${esc(a.email)}</td>
      <td><span class="pill purple">${esc(a.role)}</span></td>
      <td>${renderStatusBadge(a.status)}</td>
      <td>${esc(formatShortDate(a.last_login_at))}</td>
    </tr>
  `).join('');

  const auditRows = logsData.auditLogs.map(l => `
    <tr>
      <td><span class="pill blue">${esc(l.action)}</span></td>
      <td>${esc(l.actor_email || l.actor_type)}</td>
      <td>${esc(l.resource_type)} ${l.resource_id ? '#' + esc(l.resource_id) : ''}</td>
      <td>${esc(l.details)}</td>
      <td>${esc(l.ip_address)}</td>
      <td>${esc(formatShortDate(l.created_at))}</td>
    </tr>
  `).join('');

  const loginRows = logsData.loginHistory.map(h => `
    <tr>
      <td><span class="pill slate">${esc(h.actor_type)}</span></td>
      <td>${esc(h.email)}</td>
      <td>${renderStatusBadge(h.status)}</td>
      <td>${esc(h.failure_reason || '—')}</td>
      <td>${esc(h.ip_address)}</td>
      <td>${esc(formatShortDate(h.created_at))}</td>
    </tr>
  `).join('');

  els.moduleRoot.innerHTML = `
    ${backBar}
    <section class="dashboard-row">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Backup &amp; Maintenance</h2>
            <div class="card-sub">Export database snapshot &amp; configure maintenance schedule</div>
          </div>
          <button type="button" class="btn-success btn-xs" data-action="download-backup">&#11015; Download JSON Backup</button>
        </div>
        <form id="settings-form">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="s-maint">Maintenance Mode</label>
              <select id="s-maint" name="maintenance_mode">
                <option value="Off" ${settings.maintenance_mode === 'Off' ? 'selected' : ''}>Off (Live Production)</option>
                <option value="On" ${settings.maintenance_mode === 'On' ? 'selected' : ''}>On (Maintenance Banner)</option>
              </select>
            </div>
            <div class="form-field">
              <label for="s-bkp">Automated Backup Schedule</label>
              <input id="s-bkp" name="auto_backup_schedule" value="${esc(settings.auto_backup_schedule || 'Daily 02:00 IST')}" />
            </div>
          </div>
          <button type="submit" class="btn-primary">Update Maintenance Policy</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Master Admin RBAC Accounts</h2>
            <div class="card-sub">Role-based access control (isolated from tenant users)</div>
          </div>
          <button type="button" class="btn-primary btn-xs" data-action="open-create-admin">+ Add Admin</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead>
            <tbody>${adminRows || '<tr><td colspan="5">No DB admins yet (using env secret).</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </section>

    <div class="card" style="margin-bottom:18px;">
      <div class="toolbar">
        <h2 class="card-title">Security Audit Logs</h2>
        <input type="search" class="search-input" id="audit-search" placeholder="Search audit action, actor or details..." value="${esc(af.search)}" />
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Action</th><th>Actor</th><th>Resource</th><th>Details</th><th>IP</th><th>Date</th></tr></thead>
          <tbody>${auditRows || '<tr><td colspan="6">No audit events recorded yet.</td></tr>'}</tbody>
        </table>
      </div>
      ${renderPagination({ page: logsData.page, totalPages: logsData.totalPages, total: logsData.totalAudit, pageSize: logsData.pageSize, target: 'audit' })}
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Login History (Master Admins &amp; Tenants)</h2>
        <span class="pill green">Tenant company_id Isolation Enforced</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Actor Type</th><th>Email</th><th>Status</th><th>Reason</th><th>IP</th><th>Timestamp</th></tr></thead>
          <tbody>${loginRows || '<tr><td colspan="6">No login records yet.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ===========================================================================
// GLOBAL DELEGATED EVENT LISTENERS (ZERO INLINE ONCLICK)
// ===========================================================================
document.getElementById('mobile-menu-btn').addEventListener('click', () => setMobileSidebar(true));
document.getElementById('close-sidebar-btn').addEventListener('click', () => setMobileSidebar(false));
els.sidebarOverlay.addEventListener('click', () => setMobileSidebar(false));
document.getElementById('logout-btn').addEventListener('click', handleLogout);
document.getElementById('topbar-notif-btn').addEventListener('click', () => navigateTo('notifications'));
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
els.modalBackdrop.addEventListener('click', (e) => {
  if (e.target === els.modalBackdrop) closeModal();
});

els.sidebarNav.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) navigateTo(navBtn.dataset.nav);
});

els.moduleRoot.addEventListener('click', async (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    navigateTo(navBtn.dataset.nav);
    return;
  }

  const pageBtn = e.target.closest('[data-page-target]');
  if (pageBtn && !pageBtn.disabled) {
    const target = pageBtn.dataset.pageTarget;
    const nextPage = Math.max(1, Number(pageBtn.dataset.page) || 1);
    if (state.filters[target]) {
      state.filters[target].page = nextPage;
      await loadActiveModule();
    }
    return;
  }

  const reportTabBtn = e.target.closest('[data-report-type]');
  if (reportTabBtn) {
    state.filters.reports.type = reportTabBtn.dataset.reportType;
    await renderReportsView();
    return;
  }

  const actionBtn = e.target.closest('[data-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.action;
  const id = Number(actionBtn.dataset.id);

  try {
    if (action === 'reload-view') {
      await loadActiveModule();
    } else if (action === 'open-create-company') {
      openModal('Register New Travel Company', buildCompanyFormHtml(null, state.cache.plans));
    } else if (action === 'edit-company') {
      const comp = state.cache.companies.find(c => Number(c.id) === id);
      if (comp) openModal(`Edit ${comp.company_name}`, buildCompanyFormHtml(comp, state.cache.plans));
    } else if (action === 'delete-company') {
      if (!window.confirm('Delete this company and its associated tenant records?')) return;
      await apiRequest(`/api/master-admin/companies/${id}`, { method: 'DELETE' });
      showToast('Company deleted.', 'success');
      await renderCompaniesView();
    } else if (action === 'open-upgrade-sub') {
      const sub = state.cache.subscriptions.find(s => Number(s.id) === id);
      if (sub) openModal('Upgrade Subscription', buildUpgradeSubscriptionHtml(sub, state.cache.plans));
    } else if (action === 'open-renew-sub') {
      const sub = state.cache.subscriptions.find(s => Number(s.id) === id);
      if (sub) openModal('Renew Subscription', buildRenewSubscriptionHtml(sub));
    } else if (action === 'cancel-sub') {
      if (!window.confirm('Cancel this company subscription immediately?')) return;
      await apiRequest(`/api/master-admin/subscriptions/${id}/cancel`, { method: 'POST', body: {} });
      showToast('Subscription cancelled.', 'success');
      await renderSubscriptionsView();
    } else if (action === 'notify-expiry-sub') {
      await apiRequest(`/api/master-admin/subscriptions/${id}/notify-expiry`, { method: 'POST', body: {} });
      showToast('Subscription expiry alert sent and logged.', 'success');
    } else if (action === 'open-create-user') {
      openModal('Add Tenant User', buildCreateUserHtml(state.cache.companiesList));
    } else if (action === 'toggle-user-status') {
      const nextStatus = actionBtn.dataset.nextStatus;
      await apiRequest(`/api/master-admin/users/${id}/status`, { method: 'PATCH', body: { status: nextStatus } });
      showToast(`User marked as ${nextStatus}.`, 'success');
      await renderUsersView();
    } else if (action === 'delete-user') {
      if (!window.confirm('Delete this user account permanently?')) return;
      await apiRequest(`/api/master-admin/users/${id}`, { method: 'DELETE' });
      showToast('User deleted.', 'success');
      await renderUsersView();
    } else if (action === 'open-create-plan') {
      openModal('Create Subscription Plan', buildPlanFormHtml(null));
    } else if (action === 'edit-plan') {
      const plan = state.cache.plans.find(p => Number(p.id) === id);
      if (plan) openModal(`Edit ${plan.name}`, buildPlanFormHtml(plan));
    } else if (action === 'download-receipt') {
      const pay = state.cache.payments.find(p => Number(p.id) === id);
      if (pay) downloadPaymentReceiptPdf(pay);
    } else if (action === 'open-refund') {
      const pay = state.cache.payments.find(p => Number(p.id) === id);
      if (pay) openModal('Refund Payment', buildRefundModalHtml(pay));
    } else if (action === 'apply-report-dates') {
      state.filters.reports.from = document.getElementById('report-from')?.value || '';
      state.filters.reports.to = document.getElementById('report-to')?.value || '';
      await renderReportsView();
    } else if (action === 'clear-report-dates') {
      state.filters.reports.from = '';
      state.filters.reports.to = '';
      await renderReportsView();
    } else if (action === 'export-report-excel') {
      const rep = state.cache.lastReport;
      if (rep) exportTableToExcelCsv(`${state.filters.reports.type}_report.csv`, rep.columns, rep.rows);
    } else if (action === 'export-report-pdf') {
      const rep = state.cache.lastReport;
      const range = (state.filters.reports.from || state.filters.reports.to)
        ? `Range: ${state.filters.reports.from || 'Start'} to ${state.filters.reports.to || 'Today'}`
        : 'All Dates';
      if (rep) exportReportToPrintPdf(rep.title, rep.columns, rep.rows, range);
    } else if (action === 'open-create-notif') {
      openModal('Send Notification', buildNotificationModalHtml(state.cache.companiesList));
    } else if (action === 'delete-notif') {
      if (!window.confirm('Delete this notification?')) return;
      await apiRequest(`/api/master-admin/notifications/${id}`, { method: 'DELETE' });
      showToast('Notification deleted.', 'success');
      await renderNotificationsView();
    } else if (action === 'open-create-ticket') {
      openModal('Create Support Ticket', buildCreateTicketModalHtml(state.cache.companiesList));
    } else if (action === 'open-update-ticket') {
      const tkt = state.cache.tickets.find(t => Number(t.id) === id);
      if (tkt) openModal(`Manage Ticket ${tkt.ticket_number}`, buildUpdateTicketModalHtml(tkt));
    } else if (action === 'open-create-admin') {
      openModal('Add Master Admin (RBAC)', buildCreateAdminModalHtml());
    } else if (action === 'open-company-storage') {
      if (id > 0) {
        state.filters.storage.selectedCompanyId = id;
        state.filters.storageBookings = { search: '', page: 1 };
        await navigateTo('storage_company');
      }
    } else if (action === 'set-storage-granularity') {
      state.filters.storage.reportGranularity = actionBtn.dataset.granularity === 'yearly' ? 'yearly' : 'monthly';
      await renderStorageView();
    } else if (action === 'set-company-history-tab') {
      state.filters.storage.detailHistoryTab = actionBtn.dataset.tab === 'yearly' ? 'yearly' : 'monthly';
      await renderCompanyStorageDetailView();
    } else if (action === 'delete-storage-file') {
      if (!window.confirm('Remove this tracked file from storage monitoring and recalculate usage?')) return;
      await apiRequest(`/api/master-admin/storage/files/${id}`, { method: 'DELETE' });
      showToast('File removed and storage analytics recalculated.', 'success');
      await renderCompanyStorageDetailView();
    } else if (action === 'export-storage-report-csv') {
      const rep = state.cache.lastStorageReport;
      if (rep) exportTableToExcelCsv(`cloud_storage_${rep.granularity || 'monthly'}_report.csv`, rep.columns, rep.rows);
    } else if (action === 'export-storage-report-pdf') {
      const rep = state.cache.lastStorageReport;
      if (rep) exportReportToPrintPdf(rep.title, rep.columns, rep.rows, `Granularity: ${rep.granularity || 'monthly'}`);
    } else if (action === 'export-company-storage-csv' || action === 'export-company-storage-pdf') {
      const detail = state.cache.lastCompanyStorageDetail;
      if (detail && detail.company) {
        const isYr = state.filters.storage.detailHistoryTab === 'yearly';
        const title = `${detail.company.company_name} — ${isYr ? 'Yearly' : 'Monthly'} Cloud Storage Report`;
        const cols = isYr
          ? ['Year', 'Months Tracked', 'New Storage Added', 'Peak Total Storage', 'New Bookings', 'Uploaded Files', 'Uploaded PDFs']
          : ['Month', 'New Storage Added', 'Total Storage', 'Booking Data', 'Customer Data', 'PDF Storage', 'Document Storage', 'Other Storage', 'New Bookings', 'Uploaded Files', 'Uploaded PDFs'];
        const rows = isYr
          ? (detail.yearlyHistory || []).map(y => [y.year, y.months_tracked, formatBytes(y.new_storage_added_bytes), formatBytes(y.peak_total_storage_bytes), y.new_bookings_count, y.uploaded_files_count, y.uploaded_pdfs_count])
          : (detail.monthlyHistory || []).map(m => [m.year_month, formatBytes(m.new_storage_added_bytes), formatBytes(m.total_storage_bytes), formatBytes(m.booking_data_bytes), formatBytes(m.customer_data_bytes), formatBytes(m.pdf_bytes), formatBytes(m.document_bytes), formatBytes(m.other_file_bytes), m.new_bookings_count, m.uploaded_files_count, m.uploaded_pdfs_count]);
        if (action === 'export-company-storage-csv') {
          exportTableToExcelCsv(`${detail.company.company_code}_storage_${isYr ? 'yearly' : 'monthly'}.csv`, cols, rows);
        } else {
          exportReportToPrintPdf(title, cols, rows, `Company ID: ${detail.company.company_code}`);
        }
      }
    } else if (action === 'download-backup') {
      const snapshot = await apiRequest('/api/master-admin/backup');
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `travel_crm_saas_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('Database backup downloaded.', 'success');
    }
  } catch (err) {
    showToast(err.message || 'Action failed.', 'error');
  }
});

// Delegated Search & Filter Changes
let searchTimer = null;
els.moduleRoot.addEventListener('input', (e) => {
  const id = e.target.id;
  const searchMap = {
    'companies-search': 'companies',
    'subs-search': 'subscriptions',
    'users-search': 'users',
    'payments-search': 'payments',
    'storage-search': 'storage',
    'storage-booking-search': 'storageBookings',
    'notif-search': 'notifications',
    'tickets-search': 'tickets',
    'audit-search': 'audit'
  };
  const key = searchMap[id];
  if (!key) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.filters[key].search = e.target.value.trim();
    state.filters[key].page = 1;
    loadActiveModule();
  }, 300);
});

els.moduleRoot.addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'companies-status-filter') { state.filters.companies.status = e.target.value; state.filters.companies.page = 1; loadActiveModule(); }
  else if (id === 'companies-plan-filter') { state.filters.companies.plan = e.target.value; state.filters.companies.page = 1; loadActiveModule(); }
  else if (id === 'subs-status-filter') { state.filters.subscriptions.status = e.target.value; state.filters.subscriptions.page = 1; loadActiveModule(); }
  else if (id === 'users-company-filter') { state.filters.users.companyId = e.target.value; state.filters.users.page = 1; loadActiveModule(); }
  else if (id === 'payments-status-filter') { state.filters.payments.status = e.target.value; state.filters.payments.page = 1; loadActiveModule(); }
  else if (id === 'storage-sort') { state.filters.storage.sort = e.target.value; state.filters.storage.page = 1; loadActiveModule(); }
  else if (id === 'storage-report-company') { state.filters.storage.reportCompanyId = e.target.value; loadActiveModule(); }
  else if (id === 'storage-company-switcher') {
    const nextCompanyId = Number(e.target.value);
    if (nextCompanyId > 0) {
      state.filters.storage.selectedCompanyId = nextCompanyId;
      state.filters.storageBookings = { search: '', page: 1 };
      loadActiveModule();
    }
  }
  else if (id === 'tickets-status-filter') { state.filters.tickets.status = e.target.value; state.filters.tickets.page = 1; loadActiveModule(); }
});

// Delegated Settings & Credentials Form Submissions
els.moduleRoot.addEventListener('submit', async (e) => {
  if (e.target.id === 'credentials-form') {
    e.preventDefault();
    const errBox = document.getElementById('credentials-error');
    const okBox = document.getElementById('credentials-success');
    const submitBtn = document.getElementById('credentials-submit-btn');
    if (errBox) errBox.style.display = 'none';
    if (okBox) okBox.style.display = 'none';

    const payload = Object.fromEntries(new FormData(e.target).entries());
    if (payload.newPassword) {
      if (payload.newPassword.length < 8) {
        if (errBox) { errBox.textContent = 'New password must be at least 8 characters.'; errBox.style.display = 'block'; }
        return;
      }
      if (payload.newPassword !== payload.confirmNewPassword) {
        if (errBox) { errBox.textContent = 'New password and confirm password do not match.'; errBox.style.display = 'block'; }
        return;
      }
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await apiRequest('/api/master-admin/auth/credentials', { method: 'PUT', body: payload });
      if (res.token && res.csrfToken) {
        setSessionTokens(res.token, res.csrfToken);
      }
      if (res.admin) {
        state.admin = res.admin;
        els.topbarAdminName.textContent = res.admin.name || 'Super Admin';
        els.topbarAdminEmail.textContent = res.admin.email || '';
        els.topbarAvatar.textContent = (res.admin.name || 'S').charAt(0).toUpperCase();
      }
      const curPwd = document.getElementById('cred-current-password');
      const newPwd = document.getElementById('cred-new-password');
      const cnfPwd = document.getElementById('cred-confirm-password');
      if (curPwd) curPwd.value = '';
      if (newPwd) newPwd.value = '';
      if (cnfPwd) cnfPwd.value = '';

      const msg = res.passwordChanged
        ? 'Master Admin credentials and password updated successfully.'
        : 'Master Admin profile credentials updated successfully.';
      if (okBox) { okBox.textContent = msg; okBox.style.display = 'block'; }
      showToast(msg, 'success');
    } catch (err) {
      const msg = err.message || 'Could not update credentials.';
      if (errBox) { errBox.textContent = msg; errBox.style.display = 'block'; }
      showToast(msg, 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
    return;
  }

  if (e.target.id !== 'settings-form') return;
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    await apiRequest('/api/master-admin/settings', { method: 'PUT', body: payload });
    showToast('Settings saved successfully.', 'success');
  } catch (err) {
    showToast(err.message || 'Could not save settings.', 'error');
  }
});

// Delegated Modal Clicks & Form Submissions
els.modalBody.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="close-modal"]')) closeModal();
});

els.modalBody.addEventListener('submit', async (e) => {
  const form = e.target.closest('#modal-form');
  if (!form) return;
  e.preventDefault();
  const errBox = document.getElementById('modal-form-error');
  if (errBox) errBox.style.display = 'none';

  const type = form.dataset.formType;
  const id = Number(form.dataset.id);
  const raw = Object.fromEntries(new FormData(form).entries());

  try {
    if (type === 'create-company') {
      await apiRequest('/api/master-admin/companies', { method: 'POST', body: raw });
      showToast('Company registered successfully.', 'success');
    } else if (type === 'edit-company') {
      await apiRequest(`/api/master-admin/companies/${id}`, { method: 'PUT', body: raw });
      showToast('Company updated successfully.', 'success');
    } else if (type === 'upgrade-sub') {
      await apiRequest(`/api/master-admin/subscriptions/${id}/upgrade`, { method: 'POST', body: raw });
      showToast('Subscription upgraded and invoice generated.', 'success');
    } else if (type === 'renew-sub') {
      await apiRequest(`/api/master-admin/subscriptions/${id}/renew`, { method: 'POST', body: { days: Number(raw.days) } });
      showToast('Subscription renewed successfully.', 'success');
    } else if (type === 'create-user') {
      await apiRequest('/api/master-admin/users', { method: 'POST', body: raw });
      showToast('Tenant user created.', 'success');
    } else if (type === 'create-plan') {
      raw.features = String(raw.features || '').split('\n').map(s => s.trim()).filter(Boolean);
      await apiRequest('/api/master-admin/plans', { method: 'POST', body: raw });
      showToast('Subscription plan created.', 'success');
    } else if (type === 'edit-plan') {
      raw.features = String(raw.features || '').split('\n').map(s => s.trim()).filter(Boolean);
      await apiRequest(`/api/master-admin/plans/${id}`, { method: 'PUT', body: raw });
      showToast('Plan pricing updated.', 'success');
    } else if (type === 'refund-payment') {
      await apiRequest(`/api/master-admin/payments/${id}/refund`, { method: 'POST', body: raw });
      showToast('Refund processed and logged.', 'success');
    } else if (type === 'create-notification') {
      await apiRequest('/api/master-admin/notifications', { method: 'POST', body: raw });
      showToast('Notification dispatched.', 'success');
    } else if (type === 'create-ticket') {
      await apiRequest('/api/master-admin/tickets', { method: 'POST', body: raw });
      showToast('Support ticket created.', 'success');
    } else if (type === 'update-ticket') {
      await apiRequest(`/api/master-admin/tickets/${id}`, { method: 'PATCH', body: raw });
      showToast('Support ticket updated.', 'success');
    } else if (type === 'create-admin') {
      await apiRequest('/api/master-admin/admins', { method: 'POST', body: raw });
      showToast('Master Admin account created.', 'success');
    }
    closeModal();
    await loadActiveModule();
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Validation or server error.';
      errBox.style.display = 'block';
    } else {
      showToast(err.message || 'Request failed.', 'error');
    }
  }
});

  // Boot
  initAuthScreen();
})();
