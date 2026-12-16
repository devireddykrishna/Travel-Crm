// Modal Form Builders & Validation for Master Admin Dashboard
// Classic script format so it works over both http(s):// and local drive file://

(function () {
  'use strict';

  window.MasterAdmin = window.MasterAdmin || {};
  const { esc } = window.MasterAdmin.components;

  function buildCompanyFormHtml(company = null, plans = []) {
  const isEdit = Boolean(company);
  const planOptions = (plans.length ? plans.map(p => p.name) : ['Free Trial', 'Starter Plan', 'Standard Plan', 'Premium Plan'])
    .map(name => `<option value="${esc(name)}" ${(company?.subscription_plan || 'Starter Plan') === name ? 'selected' : ''}>${esc(name)}</option>`)
    .join('');

  const statuses = ['Active', 'Trial', 'Suspended', 'Expired']
    .map(st => `<option value="${esc(st)}" ${(company?.account_status || 'Active') === st ? 'selected' : ''}>${esc(st)}</option>`)
    .join('');

  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="${isEdit ? 'edit-company' : 'create-company'}" data-id="${esc(company?.id || '')}">
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-company-name">Company Name *</label>
          <input id="f-company-name" name="company_name" required maxlength="140" value="${esc(company?.company_name || '')}" placeholder="e.g. Himalaya Travel Pvt. Ltd." />
        </div>
        <div class="form-field">
          <label for="f-owner-name">Owner Name *</label>
          <input id="f-owner-name" name="owner_name" required maxlength="120" value="${esc(company?.owner_name || '')}" placeholder="e.g. Rajesh Sharma" />
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-mobile">Mobile Number *</label>
          <input id="f-mobile" name="mobile_number" required maxlength="20" value="${esc(company?.mobile_number || '')}" placeholder="+91 9876543210" />
        </div>
        <div class="form-field">
          <label for="f-email">Email Address *</label>
          <input id="f-email" name="email_address" type="email" required maxlength="150" value="${esc(company?.email_address || '')}" placeholder="owner@company.com" />
        </div>
      </div>

      <div class="form-field">
        <label for="f-address">Office Address</label>
        <input id="f-address" name="address" maxlength="250" value="${esc(company?.address || '')}" placeholder="Street, City, State" />
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-plan">Subscription Plan</label>
          <select id="f-plan" name="subscription_plan">${planOptions}</select>
        </div>
        <div class="form-field">
          <label for="f-status">Account Status</label>
          <select id="f-status" name="account_status">${statuses}</select>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-start">Subscription Start Date</label>
          <input id="f-start" name="subscription_start_date" type="date" value="${esc(company?.subscription_start_date || today)}" />
        </div>
        <div class="form-field">
          <label for="f-expiry">Subscription Expiry Date</label>
          <input id="f-expiry" name="subscription_expiry_date" type="date" value="${esc(company?.subscription_expiry_date || nextMonth)}" />
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">${isEdit ? 'Save Changes' : 'Register Company'}</button>
      </div>
    </form>
  `;
}

  function buildUpgradeSubscriptionHtml(sub, plans = []) {
  const planOptions = (plans.length ? plans.map(p => p.name) : ['Free Trial', 'Starter Plan', 'Standard Plan', 'Premium Plan'])
    .map(name => `<option value="${esc(name)}" ${sub.plan_name === name ? 'selected' : ''}>${esc(name)}</option>`)
    .join('');

  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <p style="margin-bottom:14px; font-size:13.5px; color:#475569;">
      Upgrade subscription for <strong>${esc(sub.company_name)}</strong> (Current: <strong>${esc(sub.plan_name)}</strong>).
    </p>
    <form id="modal-form" data-form-type="upgrade-sub" data-id="${esc(sub.id)}">
      <div class="form-field">
        <label for="f-upg-plan">Target Subscription Plan</label>
        <select id="f-upg-plan" name="plan_name">${planOptions}</select>
      </div>
      <div class="form-field">
        <label for="f-upg-cycle">Billing Cycle</label>
        <select id="f-upg-cycle" name="billing_cycle">
          <option value="Monthly">Monthly (30 Days)</option>
          <option value="6 Months">6 Months (180 Days)</option>
          <option value="Yearly" selected>Yearly (365 Days)</option>
        </select>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Confirm Upgrade</button>
      </div>
    </form>
  `;
}

  function buildRenewSubscriptionHtml(sub) {
  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <p style="margin-bottom:14px; font-size:13.5px; color:#475569;">
      Renew <strong>${esc(sub.plan_name)}</strong> for <strong>${esc(sub.company_name)}</strong> (Current Expiry: <strong>${esc(sub.expiry_date)}</strong>).
    </p>
    <form id="modal-form" data-form-type="renew-sub" data-id="${esc(sub.id)}">
      <div class="form-field">
        <label for="f-renew-days">Renewal Duration</label>
        <select id="f-renew-days" name="days">
          <option value="30">1 Month (+30 Days)</option>
          <option value="180">6 Months (+180 Days)</option>
          <option value="365">1 Year (+365 Days)</option>
        </select>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-success">Renew &amp; Generate Invoice</button>
      </div>
    </form>
  `;
}

  function buildCreateUserHtml(companies = []) {
  const companyOptions = companies
    .map(c => `<option value="${esc(c.id)}">${esc(c.company_name)} (${esc(c.company_code)})</option>`)
    .join('');

  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="create-user">
      <div class="form-field">
        <label for="f-user-company">Assign to Travel Company *</label>
        <select id="f-user-company" name="company_id" required>${companyOptions}</select>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-user-name">Full Name *</label>
          <input id="f-user-name" name="name" required maxlength="120" placeholder="e.g. Suresh Verma" />
        </div>
        <div class="form-field">
          <label for="f-user-role">Company Role</label>
          <select id="f-user-role" name="role">
            <option value="Company Owner">Company Owner</option>
            <option value="Fleet Manager" selected>Fleet Manager</option>
            <option value="Accounts Manager">Accounts Manager</option>
            <option value="Booking Agent">Booking Agent</option>
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-user-email">Email Address *</label>
          <input id="f-user-email" name="email" type="email" required maxlength="150" placeholder="manager@company.com" />
        </div>
        <div class="form-field">
          <label for="f-user-mobile">Mobile Number *</label>
          <input id="f-user-mobile" name="mobile_number" required maxlength="20" placeholder="+91 9876543210" />
        </div>
      </div>
      <div class="form-field">
        <label for="f-user-pass">Temporary Password (min 6 characters) *</label>
        <input id="f-user-pass" name="password" type="password" required minlength="6" placeholder="Min 6 characters" />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Create User</button>
      </div>
    </form>
  `;
}

  function buildPlanFormHtml(plan = null) {
  const isEdit = Boolean(plan);
  const featuresText = Array.isArray(plan?.features) ? plan.features.join('\n') : '';
  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="${isEdit ? 'edit-plan' : 'create-plan'}" data-id="${esc(plan?.id || '')}">
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-plan-name">Plan Name *</label>
          <input id="f-plan-name" name="name" required maxlength="80" value="${esc(plan?.name || '')}" placeholder="e.g. Enterprise Plan" />
        </div>
        <div class="form-field">
          <label for="f-plan-tier">Tier Label</label>
          <input id="f-plan-tier" name="tier" maxlength="50" value="${esc(plan?.tier || '')}" placeholder="e.g. Enterprise" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-plan-mo">Monthly Price (₹) *</label>
          <input id="f-plan-mo" name="price_monthly" type="number" min="0" required value="${esc(plan?.price_monthly ?? 99)}" />
        </div>
        <div class="form-field">
          <label for="f-plan-six">6-Months Price (₹) *</label>
          <input id="f-plan-six" name="price_six_months" type="number" min="0" required value="${esc(plan?.price_six_months ?? 599)}" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-plan-yr">Yearly Price (₹) *</label>
          <input id="f-plan-yr" name="price_yearly" type="number" min="0" required value="${esc(plan?.price_yearly ?? 999)}" />
        </div>
        <div class="form-field">
          <label for="f-plan-users">Max Users</label>
          <input id="f-plan-users" name="max_users" type="number" min="1" value="${esc(plan?.max_users ?? 10)}" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-plan-veh">Max Vehicles</label>
          <input id="f-plan-veh" name="max_vehicles" type="number" min="1" value="${esc(plan?.max_vehicles ?? 50)}" />
        </div>
        <div class="form-field">
          <label for="f-plan-days">Base Duration (Days)</label>
          <input id="f-plan-days" name="duration_days" type="number" min="1" value="${esc(plan?.duration_days ?? 30)}" />
        </div>
      </div>
      <div class="form-field">
        <label for="f-plan-features">Included Features (one per line)</label>
        <textarea id="f-plan-features" name="features" placeholder="Full Trip & Expense Management&#10;PDF Invoice Export">${esc(featuresText)}</textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">${isEdit ? 'Save Plan' : 'Create Plan'}</button>
      </div>
    </form>
  `;
}

  function buildRefundModalHtml(payment) {
  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <p style="margin-bottom:14px; font-size:13.5px; color:#475569;">
      Issue refund for receipt <strong>${esc(payment.receipt_number)}</strong> (${esc(payment.company_name)}) — Paid: <strong>₹${esc(payment.amount_inr)}</strong>.
    </p>
    <form id="modal-form" data-form-type="refund-payment" data-id="${esc(payment.id)}">
      <div class="form-field">
        <label for="f-refund-amt">Refund Amount (₹) *</label>
        <input id="f-refund-amt" name="refund_amount" type="number" min="1" max="${esc(payment.amount_inr)}" required value="${esc(payment.amount_inr)}" />
      </div>
      <div class="form-field">
        <label for="f-refund-reason">Refund Reason *</label>
        <textarea id="f-refund-reason" name="refund_reason" required placeholder="e.g. Duplicate charge or prorated plan cancellation"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-danger">Process Refund</button>
      </div>
    </form>
  `;
}

  function buildNotificationModalHtml(companies = []) {
  const companyOptions = `<option value="">All Registered Companies (Platform Broadcast)</option>` +
    companies.map(c => `<option value="${esc(c.id)}">${esc(c.company_name)}</option>`).join('');

  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="create-notification">
      <div class="form-field">
        <label for="f-notif-company">Target Audience</label>
        <select id="f-notif-company" name="company_id">${companyOptions}</select>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-notif-cat">Category</label>
          <select id="f-notif-cat" name="category">
            <option value="Expiry Alert">Expiry Alert</option>
            <option value="Billing">Billing</option>
            <option value="System">System Announcement</option>
            <option value="Registration">Onboarding</option>
          </select>
        </div>
        <div class="form-field">
          <label for="f-notif-channel">Delivery Channel</label>
          <select id="f-notif-channel" name="channel">
            <option value="In-App & Email">In-App &amp; Email</option>
            <option value="Email & SMS">Email &amp; SMS</option>
            <option value="In-App">In-App Only</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label for="f-notif-title">Notification Title *</label>
        <input id="f-notif-title" name="title" required maxlength="150" placeholder="e.g. Scheduled API Maintenance Window" />
      </div>
      <div class="form-field">
        <label for="f-notif-msg">Message Body *</label>
        <textarea id="f-notif-msg" name="message" required maxlength="500" placeholder="Enter clear notification details for travel companies..."></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Send Notification</button>
      </div>
    </form>
  `;
}

  function buildCreateTicketModalHtml(companies = []) {
  const companyOptions = companies
    .map(c => `<option value="${esc(c.id)}">${esc(c.company_name)}</option>`)
    .join('');

  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="create-ticket">
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-tkt-company">Company *</label>
          <select id="f-tkt-company" name="company_id" required>${companyOptions}</select>
        </div>
        <div class="form-field">
          <label for="f-tkt-priority">Priority</label>
          <select id="f-tkt-priority" name="priority">
            <option value="Low">Low</option>
            <option value="Medium" selected>Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label for="f-tkt-email">Requester Email *</label>
        <input id="f-tkt-email" name="requester_email" type="email" required placeholder="support@company.com" />
      </div>
      <div class="form-field">
        <label for="f-tkt-subject">Subject *</label>
        <input id="f-tkt-subject" name="subject" required maxlength="160" placeholder="Describe the issue briefly" />
      </div>
      <div class="form-field">
        <label for="f-tkt-desc">Description</label>
        <textarea id="f-tkt-desc" name="description" maxlength="800" placeholder="Full issue details..."></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Create Ticket</button>
      </div>
    </form>
  `;
}

  function buildUpdateTicketModalHtml(ticket) {
  const statuses = ['Open', 'In Progress', 'Resolved', 'Closed']
    .map(st => `<option value="${esc(st)}" ${ticket.status === st ? 'selected' : ''}>${esc(st)}</option>`)
    .join('');
  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <p style="margin-bottom:12px; font-size:13.5px; color:#475569;">
      <strong>${esc(ticket.ticket_number)}</strong> — ${esc(ticket.subject)} (${esc(ticket.company_name)})
    </p>
    <p style="margin-bottom:14px; font-size:13px; background:#F8FAFC; padding:10px 12px; border-radius:10px; border:1px solid #E2E8F0;">
      ${esc(ticket.description || 'No description provided.')}
    </p>
    <form id="modal-form" data-form-type="update-ticket" data-id="${esc(ticket.id)}">
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-upd-status">Ticket Status</label>
          <select id="f-upd-status" name="status">${statuses}</select>
        </div>
        <div class="form-field">
          <label for="f-upd-assign">Assigned Team / Agent</label>
          <input id="f-upd-assign" name="assigned_to" value="${esc(ticket.assigned_to || 'Support Desk')}" />
        </div>
      </div>
      <div class="form-field">
        <label for="f-upd-notes">Resolution / Reply Notes</label>
        <textarea id="f-upd-notes" name="resolution_notes" placeholder="Document resolution steps or response...">${esc(ticket.resolution_notes || '')}</textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Update Ticket</button>
      </div>
    </form>
  `;
}

  function buildCreateAdminModalHtml() {
  return `
    <div id="modal-form-error" class="inline-alert error" style="display:none;"></div>
    <form id="modal-form" data-form-type="create-admin">
      <div class="form-grid-2">
        <div class="form-field">
          <label for="f-adm-name">Admin Name *</label>
          <input id="f-adm-name" name="name" required maxlength="100" placeholder="e.g. Operations Lead" />
        </div>
        <div class="form-field">
          <label for="f-adm-role">RBAC Role *</label>
          <select id="f-adm-role" name="role">
            <option value="super_admin">Super Admin (Full Access)</option>
            <option value="operations_admin" selected>Operations Admin (Companies &amp; Users)</option>
            <option value="billing_admin">Billing Admin (Plans, Subscriptions &amp; Payments)</option>
            <option value="support_admin">Support Admin (Tickets &amp; Notifications)</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label for="f-adm-email">Admin Email *</label>
        <input id="f-adm-email" name="email" type="email" required maxlength="150" placeholder="ops@travelcrm.com" />
      </div>
      <div class="form-field">
        <label for="f-adm-pass">Initial Password (min 8 chars) *</label>
        <input id="f-adm-pass" name="password" type="password" required minlength="8" placeholder="Strong password (8+ characters)" />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn-primary">Create Master Admin</button>
      </div>
    </form>
  `;
  }

  window.MasterAdmin.modals = {
    buildCompanyFormHtml,
    buildUpgradeSubscriptionHtml,
    buildRenewSubscriptionHtml,
    buildCreateUserHtml,
    buildPlanFormHtml,
    buildRefundModalHtml,
    buildNotificationModalHtml,
    buildCreateTicketModalHtml,
    buildUpdateTicketModalHtml,
    buildCreateAdminModalHtml
  };
})();
