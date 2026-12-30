/* ==========================================================================
   FleetCRM Complete Web Application Logic (app.js)
   - Only Mobile Number + Password Login & Registration (No Email Login)
   - Left Sidebar is ALWAYS visible on the left; selecting any New Form keeps
     the form on the RIGHT SIDE of the sidebar
   - In all website forms, Details Entry Tabs and input fields are placed SIDE BY SIDE
   - Download option available in ALL forms and on all saved records
   - Invoice format in website matches the exact Royal-Blue Taxi Tax Invoice
     format available in the Android app (INV-2026-1001-XX, SAC 996412,
     Amount in Indian Words, Billed To Passenger & Trip/Vehicle/Driver boxes,
     Sub Total / GST / Grand Total, and Authorized Signatory)
   ========================================================================== */

const STORAGE_KEYS = {
  ACCOUNTS: 'fleetcrm_email_accounts',
  GOOGLE_ACCOUNTS: 'fleetcrm_google_accounts',
  SESSION: 'fleetcrm_active_account_session',
  DATA_PREFIX: 'fleetcrm_user_data_'
};

const SECTIONS = [
  { id: 'DASHBOARD', title: 'Dashboard Overview', icon: '&#129517;', tint: '#38BDF8' },
  { id: 'LEADS', title: 'Leads', icon: '&#128100;', tint: '#FBBF24' },
  { id: 'BOOKING_HISTORY', title: 'Booking History', icon: '&#128197;', tint: '#38BDF8' },
  { id: 'INVOICES_BILLING', title: 'Invoices History', icon: '&#129534;', tint: '#34D399' },
  { id: 'GST_TAX', title: 'GST Tax Details', icon: '&#37;', tint: '#2DD4BF' },
  { id: 'VEHICLES_MAINTENANCE', title: 'Vehicles Maintenance', icon: '&#128663;', tint: '#FACC15' },
  { id: 'DRIVER_ROSTER', title: 'Driver Roster', icon: '&#129706;', tint: '#F472B6' },
  { id: 'TRIP_EXPENSES', title: 'Trip Details & Expenses', icon: '&#8645;', tint: '#FB7185' },
  { id: 'PAYMENTS', title: 'Payments', icon: '&#128179;', tint: '#34D399' },
  { id: 'CUSTOMERS_ACCOUNTS', title: 'Customer Data', icon: '&#128101;', tint: '#38BDF8' },
  { id: 'REPORTS_EXPORT', title: 'Reports', icon: '&#128202;', tint: '#4ADE80' },
  { id: 'ACCOUNTS', title: 'Accounts', icon: '&#128210;', tint: '#60A5FA' },
  { id: 'SUBSCRIPTION', title: 'Subscription', icon: '&#11088;', tint: '#F59E0B' },
  { id: 'SYSTEM_SETTINGS', title: 'System Settings', icon: '&#9881;', tint: '#E2E8F0' }
];

const TEAM_USER_ROLES = [
  { role: 'Admin', desc: 'Full Access: Dashboard, Bookings, Invoices, GST, Fleet & Settings' },
  { role: 'Manager', desc: 'Operations Access: Bookings, Leads, Drivers, Vehicles & Reports' },
  { role: 'Booking Operator', desc: 'Booking Desk: New Bookings, Leads, Customers & Invoices' },
  { role: 'Accountant', desc: 'Finance Access: Invoices, GST Tax, Payments, Expenses & Reports' },
  { role: 'Viewer', desc: 'Read-Only Access: Dashboard Overview & Reports' }
];

function getTeamRoleSummary(role) {
  const found = TEAM_USER_ROLES.find(r => r.role.toLowerCase() === String(role || '').toLowerCase());
  return found ? found.desc : 'Standard CRM Team Member Access';
}

function getResolvedCompanyName() {
  const fromSettings = (state.settings && state.settings.agencyName) ? String(state.settings.agencyName).trim() : '';
  const fromReg = (state.companyRegistration && state.companyRegistration.companyName) ? String(state.companyRegistration.companyName).trim() : '';
  return fromSettings || fromReg || '';
}

function getConfiguredAgencyGstin() {
  const fromReg = (state.companyRegistration && state.companyRegistration.gstin)
    ? String(state.companyRegistration.gstin).trim().toUpperCase()
    : '';
  const fromSettings = (state.settings && state.settings.agencyGstin)
    ? String(state.settings.agencyGstin).trim().toUpperCase()
    : '';
  return fromReg || fromSettings || '';
}

const TRIAL_COUPON_CODE = 'Demo1day';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SUBSCRIPTION_PLANS = [
  {
    id: 'MONTHLY_99',
    name: 'Monthly Plan',
    priceInr: 99,
    durationDays: 30,
    cycleLabel: '/ month (30 days)',
    badge: '',
    cardClass: '',
    accent: '#006CFF',
    tagline: 'Flexible monthly access for growing travel agencies.',
    features: [
      'Unlimited Bookings, Leads & Tax Invoices',
      'Fleet Maintenance, Drivers & Trip Expenses',
      'Payments Ledger, GST Reports & PDF Exports'
    ]
  },
  {
    id: 'SIX_MONTHS_599',
    name: '6 Months Plan',
    priceInr: 599,
    durationDays: 180,
    cycleLabel: '/ 6 months (180 days)',
    badge: 'POPULAR',
    cardClass: 'popular',
    accent: '#7C3AED',
    tagline: 'Uninterrupted half-yearly SaaS fleet operations.',
    features: [
      'All Monthly Plan SaaS Modules Included',
      'Complete Customer Accounts & Payment Tracking',
      'GST Filing Statements & Unlimited Downloads'
    ]
  },
  {
    id: 'YEARLY_999',
    name: '1 Year Plan',
    priceInr: 999,
    durationDays: 365,
    cycleLabel: '/ year (365 days)',
    badge: 'BEST VALUE',
    cardClass: 'best-value',
    accent: '#059669',
    tagline: 'Maximum savings for full-year fleet & travel CRM.',
    features: [
      'Full-Year Access to All FleetCRM SaaS Tools',
      'Save ₹189 compared to Monthly billing',
      'Unlimited Invoices, GST Slabs, Profit & Loss Reports'
    ]
  }
];

const INFLOW_CATEGORIES = [
  'All Inflows',
  'GST Tax Tab',
  'Realized (Paid)',
  'Pending Receivables',
  'Sedans',
  'Compact SUVs',
  'SUVs',
  'Tourist Travellers'
];

const GST_SLABS = [
  { rate: 0, label: '0% (No GST)', sub: 'Exempt / Zero Tax' },
  { rate: 5, label: '5% GST', sub: '2.5% CGST + 2.5% SGST' },
  { rate: 12, label: '12% GST', sub: '6% CGST + 6% SGST' },
  { rate: 18, label: '18% GST', sub: '9% CGST + 9% SGST' }
];

let state = {
  authMode: 'login',
  activeEmail: '',
  activeMobile: '',
  authProvider: 'email',
  selectedSection: 'DASHBOARD',
  selectedInflowCategory: 'All Inflows',
  selectedVehicleTab: 0, // 0 = Vehicle Maintenance, 1 = Vehicle Documents
  selectedVehicleId: null,
  editingMaintenanceRecordId: null,
  selectedGstFilterTab: 'ALL', // 'ALL', '0', '5', '12', '18'
  selectedPaymentFilter: 'ALL', // 'ALL', 'Paid', 'Pending', or category name
  activeFormGstRate: 5,
  isFormOpen: false,
  editingBookingId: null,
  editingTripExpenseId: null,
  editingPaymentId: null,
  editingLeadId: null,
  editingVehicleId: null,
  editingDriverId: null,
  selectedDriverDocUploadId: null,
  driverFormDraftDocs: [],
  editingCustomerId: null,
  bookingHistorySearch: '',
  bookingHistoryStatus: 'ALL',
  bookingHistoryDatePreset: 'ALL',
  bookingHistoryFromDate: '',
  bookingHistoryToDate: '',
  bookingHistoryDateMenuOpen: false,
  bookingHistoryFiltersOpen: false,
  bookingHistoryVehicleFilter: 'ALL',
  bookingHistoryPaymentFilter: 'ALL',
  invoiceHistorySearch: '',
  invoiceHistoryDatePreset: 'ALL',
  invoiceHistoryFromDate: '',
  invoiceHistoryToDate: '',
  invoiceHistoryDateMenuOpen: false,
  invoiceHistoryStatus: 'ALL',
  invoiceHistoryVehicleFilter: 'ALL',
  invoiceHistoryPage: 1,
  tripExpensesTab: 'OVERVIEW',
  tripExpensesDatePreset: 'ALL',
  tripExpensesFromDate: '',
  tripExpensesToDate: '',
  tripExpensesDateMenuOpen: false,
  tripExpensesPage: 1,
  tripExpensesNotice: '',
  bookings: [],
  drivers: [],
  vehicles: [],
  leads: [],
  customers: [],
  payments: [],
  teamUsers: [],
  storageFiles: [],
  isTeamUserFormOpen: false,
  editingTeamUserId: null,
  teamUserFormError: '',
  reportFromDate: '',
  reportToDate: '',
  reportDatePreset: 'ALL',
  reportDateMenuOpen: false,
  reportOpenRowMenuId: '',
  accountsActiveTab: 'PNL',
  accountsFy: '',
  subscription: null,
  companyRegistration: null,
  selectedSubscriptionPlanId: 'MONTHLY_99',
  selectedPaymentMethod: 'UPI',
  companyRegistrationError: '',
  subscriptionError: '',
  subscriptionSuccess: '',
  settings: {
    agencyName: '',
    agencyGstin: '',
    defaultGstPercent: 5
  },
  cloudUid: '',
  cloudMode: false,
  pendingRemoteRender: false,
  cloudSyncStatus: {
    mode: 'local_only',
    hasPendingWrites: false,
    isFromCache: false,
    migratedCount: 0,
    lastError: ''
  }
};

const PAYMENT_CATEGORIES = [
  'EMI Payment',
  'Other Payments',
  'Vehicle Expenses',
  'Maintenance Expenses',
  'Office / Business Expenses',
  'Other Operational Expenses',
  'Salaries',
  'Rent',
  'Maintenance',
  'Advance',
  'Food & Beverages',
  'Other'
];

function todayDdMmYyyy() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function ddMmYyyyToIsoDate(rawVal) {
  const s = String(rawVal || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const dd = String(dmyMatch[1]).padStart(2, '0');
    const mm = String(dmyMatch[2]).padStart(2, '0');
    return `${dmyMatch[3]}-${mm}-${dd}`;
  }
  return '';
}

function isoDateToDdMmYyyy(rawVal) {
  const s = String(rawVal || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const dd = String(dmyMatch[1]).padStart(2, '0');
    const mm = String(dmyMatch[2]).padStart(2, '0');
    return `${dd}-${mm}-${dmyMatch[3]}`;
  }
  return s;
}

function parseDdMmYyyyToMs(rawVal) {
  const iso = ddMmYyyyToIsoDate(rawVal);
  if (!iso) return null;
  const parts = iso.split('-');
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
  return isNaN(dt.getTime()) ? null : dt.getTime();
}

function filterBookingsByReportDateRange(bookingsList, fromDate, toDate) {
  const fromMs = parseDdMmYyyyToMs(fromDate);
  const toMsRaw = parseDdMmYyyyToMs(toDate);
  const toMs = toMsRaw !== null ? toMsRaw + 86399999 : null;
  if (fromMs === null && toMs === null) return bookingsList;
  return bookingsList.filter(b => {
    const tripMs = parseDdMmYyyyToMs(b.tripDate);
    if (tripMs === null) return false;
    if (fromMs !== null && tripMs < fromMs) return false;
    if (toMs !== null && tripMs > toMs) return false;
    return true;
  });
}

function filterPaymentsByReportDateRange(paymentsList, fromDate, toDate) {
  const seen = new Set();
  const deduped = (paymentsList || []).filter(p => {
    if (!p) return false;
    const key = p.id || JSON.stringify([p.paymentDate, p.amount, p.paidTo, p.paymentCategory]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const fromMs = parseDdMmYyyyToMs(fromDate);
  const toMsRaw = parseDdMmYyyyToMs(toDate);
  const toMs = toMsRaw !== null ? toMsRaw + 86399999 : null;
  if (fromMs === null && toMs === null) return deduped;
  return deduped.filter(p => {
    const payMs = parseDdMmYyyyToMs(p.paymentDate);
    if (payMs === null) return false;
    if (fromMs !== null && payMs < fromMs) return false;
    if (toMs !== null && payMs > toMs) return false;
    return true;
  });
}

function formatLinkedTripLabel(booking) {
  if (!booking) return '';
  const route = [booking.pickupLocation, booking.dropLocation].filter(Boolean).join(' → ') || 'Trip';
  const dt = isoDateToDdMmYyyy(booking.tripDate) || booking.tripDate || '';
  return `${booking.customerName || 'Customer'} • ${route}${dt ? ` (${dt})` : ''}`;
}

function isIncomingCustomerReceiptWeb(payment) {
  const cat = String((payment && payment.paymentCategory) || '').trim().toLowerCase();
  if (!cat) return false;
  return (
    cat === 'customer receipt' ||
    cat === 'customer receipts' ||
    cat === 'customer payment' ||
    cat === 'customer payments' ||
    cat === 'incoming payment' ||
    cat === 'incoming payments' ||
    cat === 'incoming receipt' ||
    cat === 'booking receipt' ||
    cat === 'trip receipt' ||
    cat === 'advance received' ||
    cat === 'customer advance' ||
    cat === 'payment received' ||
    cat === 'client receipt' ||
    cat === 'receipt' ||
    cat === 'collection' ||
    cat === 'inflow' ||
    cat.includes('customer receipt') ||
    cat.includes('incoming payment') ||
    cat.includes('booking receipt') ||
    cat.includes('advance received') ||
    cat.includes('payment received')
  );
}

function classifyPaymentExpenseWeb(payment) {
  if (isIncomingCustomerReceiptWeb(payment)) return null;
  const cat = String((payment && payment.paymentCategory) || '').trim().toLowerCase();

  if (cat === 'emi payment' || cat === 'emi' || cat === 'emi payments' || cat.includes('emi')) {
    return { bucket: 'EMI_EXPENSES', operationalSubCategory: null };
  }

  if (
    cat === 'vehicle expense' ||
    cat === 'vehicle expenses' ||
    cat === 'vehicle' ||
    cat === 'vehicle insurance' ||
    cat === 'insurance' ||
    cat === 'permit' ||
    cat === 'road tax' ||
    cat === 'tyre' ||
    cat === 'tyres' ||
    cat === 'battery' ||
    cat.includes('vehicle expense')
  ) {
    return { bucket: 'OPERATIONAL_EXPENSES', operationalSubCategory: 'VEHICLE_EXPENSES' };
  }

  if (
    cat === 'maintenance' ||
    cat === 'maintenance expense' ||
    cat === 'maintenance expenses' ||
    cat === 'vehicle maintenance' ||
    cat === 'service' ||
    cat === 'repair' ||
    cat === 'repairs' ||
    cat === 'workshop' ||
    cat === 'spare parts' ||
    cat.includes('maintenance')
  ) {
    return { bucket: 'OPERATIONAL_EXPENSES', operationalSubCategory: 'MAINTENANCE_EXPENSES' };
  }

  if (
    cat === 'office / business expenses' ||
    cat === 'office/business expenses' ||
    cat === 'office & business expenses' ||
    cat === 'office expense' ||
    cat === 'office expenses' ||
    cat === 'business expense' ||
    cat === 'business expenses' ||
    cat === 'office' ||
    cat === 'office & misc' ||
    cat === 'salaries' ||
    cat === 'salary' ||
    cat === 'staff salary' ||
    cat === 'rent' ||
    cat === 'office rent' ||
    cat === 'food & beverages' ||
    cat === 'food' ||
    cat === 'utilities' ||
    cat === 'electricity' ||
    cat === 'internet' ||
    cat === 'marketing' ||
    cat === 'stationery' ||
    cat.includes('office') ||
    cat.includes('business expense')
  ) {
    return { bucket: 'OPERATIONAL_EXPENSES', operationalSubCategory: 'OFFICE_BUSINESS_EXPENSES' };
  }

  if (
    !cat ||
    cat === 'other' ||
    cat === 'other expense' ||
    cat === 'other expenses' ||
    cat === 'other operational' ||
    cat === 'other operational expense' ||
    cat === 'other operational expenses' ||
    cat === 'operational' ||
    cat === 'operational expense' ||
    cat === 'operational expenses' ||
    cat === 'misc' ||
    cat === 'miscellaneous' ||
    cat === 'general'
  ) {
    return { bucket: 'OPERATIONAL_EXPENSES', operationalSubCategory: 'OTHER_OPERATIONAL_EXPENSES' };
  }

  return { bucket: 'OTHER_PAYMENTS', operationalSubCategory: null };
}

const OPERATIONAL_SUB_LABELS = {
  VEHICLE_EXPENSES: 'Vehicle Expenses',
  MAINTENANCE_EXPENSES: 'Maintenance Expenses',
  OFFICE_BUSINESS_EXPENSES: 'Office / Business Expenses',
  OTHER_OPERATIONAL_EXPENSES: 'Other Operational Expenses'
};

function computeCategoryFinancialSummaryWeb(bookingsList, paymentsList, vehiclesList = [], allBookingsForLinking = null) {
  const seenBookings = new Set();
  const validBookings = (bookingsList || []).filter(b => {
    if (!b) return false;
    if (String(b.tripStatus || '').toLowerCase() === 'cancelled') return false;
    const key = b.id || `${b.tripDate}_${b.customerName}_${b.totalAmount}`;
    if (seenBookings.has(key)) return false;
    seenBookings.add(key);
    return true;
  });

  const bookingsById = new Map();
  (allBookingsForLinking || bookingsList || []).forEach(b => {
    if (b && b.id) bookingsById.set(b.id, b);
  });

  const seenPayments = new Set();
  const dedupPayments = (paymentsList || []).filter(p => {
    if (!p) return false;
    const key = p.id || `${p.paymentDate}_${p.paymentCategory}_${p.paidTo}_${p.amount}`;
    if (seenPayments.has(key)) return false;
    seenPayments.add(key);
    return true;
  });

  const seenVehicles = new Set();
  const dedupVehicles = (vehiclesList || []).filter(v => {
    if (!v) return false;
    const key = v.id || `${v.registrationNumber}_${v.modelName}_${v.maintenanceCost}`;
    if (seenVehicles.has(key)) return false;
    seenVehicles.add(key);
    return true;
  });

  const totalTripRevenue = validBookings.reduce((s, b) => s + Math.max(0, Number(b.totalAmount) || 0), 0);
  const realizedRevenue = validBookings
    .filter(b => String(b.paymentStatus || '').toLowerCase() === 'paid')
    .reduce((s, b) => s + Math.max(0, Number(b.totalAmount) || 0), 0);
  const pendingRevenue = validBookings
    .filter(b => String(b.paymentStatus || '').toLowerCase() !== 'paid')
    .reduce((s, b) => s + Math.max(0, Number(b.totalAmount) || 0), 0);
  const totalGstCollected = validBookings.reduce((s, b) => s + Math.max(0, Number(b.gstAmount) || 0), 0);

  let fuelSum = 0, bataSum = 0, tollSum = 0, parkingSum = 0, otherTripSum = 0;
  const historyItems = [];

  validBookings.forEach(b => {
    const f = Math.max(0, Number(b.fuelExpense) || 0);
    const db = Math.max(0, Number(b.driverBata) || 0);
    const tl = Math.max(0, Number(b.tollExpense) || 0);
    const pk = Math.max(0, Number(b.parkingExpense) || 0);
    const ot = Math.max(0, Number(b.otherExpense) || 0);
    fuelSum += f;
    bataSum += db;
    tollSum += tl;
    parkingSum += pk;
    otherTripSum += ot;

    const tripTotal = f + db + tl + pk + ot;
    const breakdownParts = [];
    if (tl > 0) breakdownParts.push(`Toll Gate: ${formatInr(tl)}`);
    if (db > 0) breakdownParts.push(`Driver Bata: ${formatInr(db)}`);
    if (pk > 0) breakdownParts.push(`Parking: ${formatInr(pk)}`);
    if (f > 0) breakdownParts.push(`Fuel: ${formatInr(f)}`);
    if (ot > 0) breakdownParts.push(`Other Trip: ${formatInr(ot)}`);

    const dateStr = isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-';
    const descParts = [
      `Driver: ${b.driverName || 'N/A'} • Vehicle: ${b.vehicleNumber || 'N/A'}`
    ];
    if (breakdownParts.length > 0) descParts.push(breakdownParts.join(' • '));
    if (b.expenseNotes && String(b.expenseNotes).trim()) descParts.push(`Notes: ${String(b.expenseNotes).trim()}`);

    historyItems.push({
      id: `trip_${b.id || `${dateStr}_${b.customerName}`}`,
      mainGroup: 'TRIP_EXPENSES',
      bucket: 'TRIP_EXPENSES',
      operationalSubCategory: null,
      categoryLabel: 'Trip Expenses',
      date: dateStr,
      dateMs: parseDdMmYyyyToMs(b.tripDate) || 0,
      title: `${b.customerName || 'Customer'} • ${b.pickupLocation || ''} → ${b.dropLocation || ''}`,
      description: descParts.join(' | '),
      breakdownText: breakdownParts.join(' • '),
      paymentMode: b.paymentChannel || 'Trip Form',
      paymentStatus: b.tripStatus || 'Completed',
      referenceNumber: '',
      linkedTripLabel: formatLinkedTripLabel(b),
      amount: tripTotal,
      sourceBooking: b,
      sourcePayment: null,
      sourceVehicle: null
    });
  });

  const tripExpenses = {
    fuel: fuelSum,
    driverBata: bataSum,
    tollGate: tollSum,
    parking: parkingSum,
    otherTrip: otherTripSum,
    total: fuelSum + bataSum + tollSum + parkingSum + otherTripSum
  };

  let emiExpenses = 0, emiCount = 0;
  let otherPaymentsTotal = 0, otherPaymentsCount = 0;
  const otherPaymentCategoryMap = new Map();
  let vehicleExpenses = 0, vehicleExpensesCount = 0;
  let maintenancePaymentExpenses = 0, maintenancePaymentCount = 0;
  let officeBusinessExpenses = 0, officeBusinessCount = 0;
  let otherOperationalExpenses = 0, otherOperationalCount = 0;
  let excludedReceiptsTotal = 0, excludedReceiptsCount = 0;

  dedupPayments.forEach(p => {
    const amt = Math.max(0, Number(p.amount) || 0);
    const classification = classifyPaymentExpenseWeb(p);
    if (!classification) {
      excludedReceiptsTotal += amt;
      excludedReceiptsCount += 1;
      return;
    }

    const { bucket, operationalSubCategory } = classification;
    const cleanCat = String(p.paymentCategory || '').trim() || 'Other Operational Expenses';

    if (bucket === 'EMI_EXPENSES') {
      emiExpenses += amt;
      emiCount += 1;
    } else if (bucket === 'OTHER_PAYMENTS') {
      otherPaymentsTotal += amt;
      otherPaymentsCount += 1;
      const prev = otherPaymentCategoryMap.get(cleanCat) || { count: 0, amount: 0 };
      otherPaymentCategoryMap.set(cleanCat, { count: prev.count + 1, amount: prev.amount + amt });
    } else if (bucket === 'OPERATIONAL_EXPENSES') {
      if (operationalSubCategory === 'VEHICLE_EXPENSES') {
        vehicleExpenses += amt;
        vehicleExpensesCount += 1;
      } else if (operationalSubCategory === 'MAINTENANCE_EXPENSES') {
        maintenancePaymentExpenses += amt;
        maintenancePaymentCount += 1;
      } else if (operationalSubCategory === 'OFFICE_BUSINESS_EXPENSES') {
        officeBusinessExpenses += amt;
        officeBusinessCount += 1;
      } else {
        otherOperationalExpenses += amt;
        otherOperationalCount += 1;
      }
    }

    const linkedBooking = p.bookingId ? bookingsById.get(p.bookingId) : null;
    const titleText = [cleanCat, String(p.paidTo || '').trim()].filter(Boolean).join(' — ') || cleanCat;
    const descPieces = [];
    if (p.paymentNotes && String(p.paymentNotes).trim()) descPieces.push(String(p.paymentNotes).trim());
    if (p.referenceNumber && String(p.referenceNumber).trim()) descPieces.push(`Ref: ${String(p.referenceNumber).trim()}`);

    const subLabel = operationalSubCategory ? OPERATIONAL_SUB_LABELS[operationalSubCategory] : '';
    let catBadge = 'Other Expenses';
    if (bucket === 'EMI_EXPENSES') {
      catBadge = 'Other Expenses • EMI Payments';
    } else if (bucket === 'OTHER_PAYMENTS') {
      catBadge = `Other Expenses • Other Payments (${cleanCat})`;
    } else if (bucket === 'OPERATIONAL_EXPENSES') {
      catBadge = cleanCat.toLowerCase() === subLabel.toLowerCase()
        ? `Other Expenses • ${subLabel}`
        : `Other Expenses • ${subLabel} (${cleanCat})`;
    }

    historyItems.push({
      id: `pay_${p.id || `${p.paymentDate}_${amt}_${cleanCat}`}`,
      mainGroup: 'OTHER_EXPENSES',
      bucket,
      operationalSubCategory,
      categoryLabel: catBadge,
      date: isoDateToDdMmYyyy(p.paymentDate) || p.paymentDate || '-',
      dateMs: parseDdMmYyyyToMs(p.paymentDate) || 0,
      title: titleText,
      description: descPieces.join(' • ') || cleanCat,
      breakdownText: '',
      paymentMode: p.paymentChannel || 'UPI',
      paymentStatus: p.paymentStatus || 'Paid',
      referenceNumber: String(p.referenceNumber || '').trim(),
      linkedTripLabel: linkedBooking ? formatLinkedTripLabel(linkedBooking) : '',
      amount: amt,
      sourceBooking: null,
      sourcePayment: p,
      sourceVehicle: null
    });
  });

  let vehicleMaintenanceExpenses = 0, vehicleMaintenanceCount = 0;
  dedupVehicles.forEach(v => {
    const mCost = Math.max(0, Number(v.maintenanceCost) || 0);
    if (mCost > 0) {
      vehicleMaintenanceExpenses += mCost;
      vehicleMaintenanceCount += 1;
      historyItems.push({
        id: `veh_${v.id || v.registrationNumber}`,
        mainGroup: 'OTHER_EXPENSES',
        bucket: 'OPERATIONAL_EXPENSES',
        operationalSubCategory: 'MAINTENANCE_EXPENSES',
        categoryLabel: 'Other Expenses • Maintenance Expenses (Fleet)',
        date: isoDateToDdMmYyyy(v.serviceDate) || v.serviceDate || '-',
        dateMs: parseDdMmYyyyToMs(v.serviceDate) || 0,
        title: `${v.modelName || 'Vehicle'} (${v.registrationNumber || 'N/A'})`,
        description: String(v.serviceNotes || '').trim() || 'Fleet vehicle maintenance & service cost',
        breakdownText: '',
        paymentMode: 'Fleet Record',
        paymentStatus: 'Recorded',
        referenceNumber: '',
        linkedTripLabel: '',
        amount: mCost,
        sourceBooking: null,
        sourcePayment: null,
        sourceVehicle: v
      });
    }
  });

  const otherPaymentCategoryBreakdown = Array.from(otherPaymentCategoryMap.entries())
    .map(([category, val]) => ({ category, count: val.count, amount: val.amount }))
    .sort((a, b) => b.amount - a.amount);

  const maintenanceExpensesTotal = maintenancePaymentExpenses + vehicleMaintenanceExpenses;
  const maintenanceTotalCount = maintenancePaymentCount + vehicleMaintenanceCount;
  const operationalExpensesTotal = vehicleExpenses + maintenanceExpensesTotal + officeBusinessExpenses + otherOperationalExpenses;
  const operationalExpensesCount = vehicleExpensesCount + maintenanceTotalCount + officeBusinessCount + otherOperationalCount;
  const totalOtherExpenses = emiExpenses + otherPaymentsTotal + operationalExpensesTotal;
  const totalTripExpenses = tripExpenses.total;
  const grandTotalExpenses = totalTripExpenses + totalOtherExpenses;
  const netProfit = totalTripRevenue - grandTotalExpenses - totalGstCollected;

  historyItems.sort((a, b) => (b.dateMs || 0) - (a.dateMs || 0));

  return {
    validBookingsCount: validBookings.length,
    totalTripRevenue,
    realizedRevenue,
    pendingRevenue,
    totalGstCollected,
    tripExpenses,
    totalTripExpenses,
    emiExpenses,
    emiCount,
    otherPaymentsTotal,
    otherPaymentsCount,
    otherPaymentCategoryBreakdown,
    vehicleExpenses,
    vehicleExpensesCount,
    maintenancePaymentExpenses,
    maintenancePaymentCount,
    vehicleMaintenanceExpenses,
    vehicleMaintenanceCount,
    maintenanceExpensesTotal,
    maintenanceTotalCount,
    officeBusinessExpenses,
    officeBusinessCount,
    otherOperationalExpenses,
    otherOperationalCount,
    operationalExpensesTotal,
    operationalExpensesCount,
    totalOtherExpenses,
    grandTotalExpenses,
    totalExpenses: grandTotalExpenses,
    excludedReceiptsTotal,
    excludedReceiptsCount,
    netProfit,
    historyItems
  };
}

function setExpenseCategoryFilter(bucketKey) {
  state.selectedExpenseCategoryFilter = bucketKey || 'ALL';
  renderApp();
}

function updateReportDateFilter(field, isoVal) {
  const formatted = isoDateToDdMmYyyy(isoVal);
  if (field === 'from') state.reportFromDate = formatted;
  if (field === 'to') state.reportToDate = formatted;
  renderApp();
}

function clearReportDateFilter() {
  state.reportFromDate = '';
  state.reportToDate = '';
  renderApp();
}

function parseTimeToParts12h(rawTime) {
  const raw = String(rawTime || '').trim().toUpperCase();
  let h24 = 9;
  let mins = 0;
  if (raw) {
    const isPm = raw.includes('PM');
    const isAm = raw.includes('AM');
    const cleaned = raw.replace(/AM|PM/g, '').trim();
    const parts = cleaned.split(':');
    const parsedH = parseInt(parts[0], 10);
    const parsedM = parseInt(parts[1], 10);
    if (!isNaN(parsedH)) {
      h24 = parsedH;
      if (isPm && h24 >= 1 && h24 <= 11) h24 += 12;
      if (isAm && h24 === 12) h24 = 0;
      h24 = Math.min(23, Math.max(0, h24));
    }
    if (!isNaN(parsedM)) {
      mins = Math.min(59, Math.max(0, parsedM));
    }
  }
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 === 0 ? 12 : (h24 > 12 ? h24 - 12 : h24);
  return {
    hour12: String(h12).padStart(2, '0'),
    minute: String(mins).padStart(2, '0'),
    ampm: ampm,
    hhmm24: `${String(h24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
  };
}

function syncWebTime12h(id) {
  const hEl = document.getElementById(`${id}-h12`);
  const mEl = document.getElementById(`${id}-min`);
  const apEl = document.getElementById(`${id}-ampm`);
  const hiddenEl = document.getElementById(id);
  if (!hEl || !mEl || !apEl || !hiddenEl) return;
  let h = parseInt(hEl.value, 10) || 12;
  const m = String(parseInt(mEl.value, 10) || 0).padStart(2, '0');
  const ap = apEl.value === 'PM' ? 'PM' : 'AM';
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  hiddenEl.value = `${String(h).padStart(2, '0')}:${m}`;
}

function renderWebTime12hPicker(id, rawTime) {
  const parts = parseTimeToParts12h(rawTime || '09:00');
  const hourOpts = Array.from({ length: 12 }, (_, idx) => {
    const val = String(idx + 1).padStart(2, '0');
    return `<option value="${val}" ${parts.hour12 === val ? 'selected' : ''}>${val}</option>`;
  }).join('');
  const minOpts = Array.from({ length: 60 }, (_, idx) => {
    const val = String(idx).padStart(2, '0');
    return `<option value="${val}" ${parts.minute === val ? 'selected' : ''}>${val}</option>`;
  }).join('');
  return `
    <div class="cbf-input-wrap" style="gap:4px; padding:0 8px;">
      <span class="cbf-icon">&#128337;</span>
      <input type="hidden" id="${id}" value="${parts.hhmm24}" />
      <select id="${id}-h12" aria-label="Hour" onchange="syncWebTime12h('${id}')" style="flex:1; min-width:46px; padding:10px 2px; border:none; background:transparent; font-weight:700; color:#0F172A;">
        ${hourOpts}
      </select>
      <span style="font-weight:800; color:#334155;">:</span>
      <select id="${id}-min" aria-label="Minute" onchange="syncWebTime12h('${id}')" style="flex:1; min-width:46px; padding:10px 2px; border:none; background:transparent; font-weight:700; color:#0F172A;">
        ${minOpts}
      </select>
      <select id="${id}-ampm" aria-label="AM or PM" onchange="syncWebTime12h('${id}')" style="flex:1; min-width:54px; padding:10px 2px; border:none; background:transparent; font-weight:800; color:#0A66EE;">
        <option value="AM" ${parts.ampm === 'AM' ? 'selected' : ''}>AM</option>
        <option value="PM" ${parts.ampm === 'PM' ? 'selected' : ''}>PM</option>
      </select>
    </div>
  `;
}

function formatInr(amount) {
  const num = Number(amount) || 0;
  return '₹' + num.toLocaleString('en-IN');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ==========================================================================
   ANDROID APP INVOICE HELPERS (buildInvoiceNumber, formatRsDecimal, amountToIndianWords)
   ========================================================================== */
function buildInvoiceNumber(booking) {
  const rawId = String(booking?.id || '');
  const digits = rawId.replace(/\D/g, '').slice(-2);
  let twoDigit = digits.length === 2 ? digits : '';
  if (!twoDigit) {
    const name = String(booking?.customerName || 'Client');
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = ((hash << 5) - hash) + name.charCodeAt(i);
      hash |= 0;
    }
    twoDigit = String(((Math.abs(hash) & 0x7FFF) % 89) + 10);
  }
  const rawPrefix = (state && state.companyRegistration && state.companyRegistration.invoicePrefix)
    ? String(state.companyRegistration.invoicePrefix).trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10)
    : '';
  const prefix = rawPrefix || 'INV';
  return `${prefix}-2026-1001-${twoDigit}`;
}

function formatRsDecimal(amount) {
  const num = Math.round(Number(amount) || 0);
  return 'Rs. ' + num.toLocaleString('en-IN') + '.00';
}

function amountToIndianWords(amount) {
  const num = Math.floor(Number(amount) || 0);
  if (num <= 0) return 'Rupees Zero Only';
  const units = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  function twoDigitsToWords(n) {
    if (n < 20) return units[n];
    const t = tens[Math.floor(n / 10)];
    const u = units[n % 10];
    return u ? `${t} ${u}` : t;
  }

  let rem = num;
  const parts = [];
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  const hundred = Math.floor(rem / 100);
  const lastTwo = rem % 100;

  if (crore > 0) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${units[hundred]} Hundred`);
  if (lastTwo > 0) parts.push(twoDigitsToWords(lastTwo));

  return `Rupees ${parts.join(' ')} Only`;
}

function getTaxiInvoiceLogoSvg() {
  const customLogo = state && state.companyRegistration && state.companyRegistration.companyLogoDataUrl;
  if (customLogo && typeof customLogo === 'string' && customLogo.startsWith('data:image/')) {
    return `<img src="${customLogo}" alt="Company Logo" style="width:48px;height:48px;object-fit:cover;border-radius:10px;display:block;" />`;
  }
  return `
    <svg width="48" height="48" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="12" fill="#1D63B8"/>
      <rect x="22" y="12" width="20" height="7" rx="3" fill="#F5B014"/>
      <path d="M12 34 L18 21 H46 L52 34 V47 C52 49 50 51 48 51 H45 C43 51 41 49 41 47 V45 H23 V47 C23 49 21 51 19 51 H16 C14 51 12 49 12 47 Z" fill="#FFFFFF"/>
      <path d="M19 24 L15 32 H49 L45 24 Z" fill="#1D63B8"/>
      <circle cx="19" cy="39" r="3.5" fill="#F5B014"/>
      <circle cx="45" cy="39" r="3.5" fill="#F5B014"/>
      <rect x="27" y="37" width="10" height="4" rx="2" fill="#1D63B8"/>
    </svg>
  `;
}

/* ==========================================================================
   EXACT ANDROID APP ROYAL-BLUE TAXI TAX INVOICE HTML GENERATOR
   ========================================================================== */
function renderAndroidInvoiceSheetHtml(b, includeInvoiceFooter = true) {
  const invoiceNo = buildInvoiceNumber(b);
  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();
  const displayPhone = (b.driverPhone || b.customerPhone || '+91 7670868036').trim();
  const rawCity = (b.pickupLocation || 'Vijayawada').trim();
  const displayCity = rawCity.includes(',') ? rawCity : `${rawCity}, Andhra Pradesh`;
  const formattedDate = b.tripDate || todayDdMmYyyy();

  const baseAmount = Math.max(0, Number(b.baseAmount) || 0);
  const tollCharges = Math.max(0, Number(b.tollCharges) || 0);
  const parkingCharges = Math.max(0, Number(b.parkingCharges) || 0);
  const gstAmount = Math.max(0, Number(b.gstAmount) || 0);
  const subTotal = baseAmount + tollCharges + parkingCharges;
  const totalAmount = Number(b.totalAmount) || (subTotal + gstAmount);
  const hasGst = gstAmount > 0;
  const effectiveGstRate = b.gstPercent !== undefined
    ? Number(b.gstPercent)
    : (hasGst && baseAmount > 0 ? Math.max(1, Math.round((gstAmount * 100) / baseAmount)) : 0);

  const pickupUpper = (b.pickupLocation || 'PICKUP').toUpperCase();
  const dropUpper = (b.dropLocation || 'DROP').toUpperCase();
  const distKm = Number(b.distanceKm) || 0;
  const vehicleLabel = (b.vehicleModel || b.vehicleCategory || 'Sedan').trim();
  const regNo = (b.vehicleNumber || 'N/A').trim();
  const driverLabel = (b.driverName || 'N/A').trim();
  const driverPhoneLabel = (b.driverPhone || 'N/A').trim();
  const payStatusUpper = String(b.paymentStatus || 'Paid').toUpperCase();
  const payChannel = b.paymentChannel || 'UPI';
  const isPaid = payStatusUpper === 'PAID';

  const parkingRowHtml = parkingCharges > 0 ? `
    <tr>
      <td style="text-align:center; width:44px; color:#475569;">3</td>
      <td>
        <div class="ati-desc-main">Parking &amp; Entry Charges</div>
        <div class="ati-desc-sub">Airport and terminal parking fee</div>
      </td>
      <td style="text-align:center; width:90px; color:#475569;">996412</td>
      <td style="text-align:right; width:130px; font-weight:800;">${formatRsDecimal(parkingCharges)}</td>
    </tr>
  ` : '';

  return `
    <div class="android-tax-invoice-sheet" id="printable-android-invoice"${includeInvoiceFooter ? ' data-pdf-type="invoice"' : ''}>
      <!-- 1. Top Royal-Blue Rounded Header Banner -->
      <div class="ati-header-banner">
        <div class="ati-header-left">
          <div class="ati-logo-box">
            ${getTaxiInvoiceLogoSvg()}
          </div>
          <div>
            <div class="ati-agency-name">${escapeHtml(displayAgency.toUpperCase())}</div>
            <div class="ati-agency-sub">${escapeHtml(displayCity)}</div>
            <div class="ati-agency-sub">Ph: ${escapeHtml(displayPhone)}${displayGstin ? ' &nbsp;|&nbsp; GSTIN: ' + escapeHtml(displayGstin) : ''}</div>
          </div>
        </div>
        <div class="ati-header-right">
          <span class="ati-yellow-badge">${includeInvoiceFooter ? 'TAX INVOICE' : 'BOOKING SUMMARY'}</span>
          <div class="ati-inv-no">${invoiceNo}</div>
          <div class="ati-inv-date">Date: ${formattedDate}</div>
        </div>
      </div>

      <!-- 2. Two Side-by-Side Rounded Info Boxes -->
      <div class="ati-info-grid">
        <div class="ati-info-box">
          <div class="ati-info-box-label">BILLED TO (PASSENGER)</div>
          <div class="ati-info-primary">${b.customerName || 'Passenger'}${b.companyName ? ' — ' + b.companyName : ''}</div>
          <div class="ati-info-secondary">Mobile: ${b.customerPhone || 'N/A'}</div>
          <div class="ati-info-secondary">Address: ${b.customerAddress || b.companyName || b.pickupLocation || 'N/A'}</div>
        </div>
        <div class="ati-info-box">
          <div class="ati-info-box-label">TRIP, VEHICLE &amp; DRIVER DETAILS</div>
          <div class="ati-info-primary">${pickupUpper} &nbsp;--&gt;&nbsp; ${dropUpper} (${distKm} KM)</div>
          <div class="ati-info-secondary" style="color:#0F172A;">Vehicle: ${vehicleLabel} &nbsp;|&nbsp; Reg No: ${regNo}</div>
          <div class="ati-info-secondary" style="color:#0F172A;">Driver: ${driverLabel} &nbsp;|&nbsp; Ph: ${driverPhoneLabel}</div>
          <div class="ati-info-secondary">Trip Details: ${b.tripPackage || 'One-Way Cab'}</div>
        </div>
      </div>

      <!-- 3. Fare Particulars Table -->
      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr>
              <th style="text-align:center; width:44px;">S.NO</th>
              <th>FARE PARTICULARS / DESCRIPTION</th>
              <th style="text-align:center; width:90px;">SAC CODE</th>
              <th style="text-align:right; width:130px;">AMOUNT (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="text-align:center; width:44px; color:#475569;">1</td>
              <td>
                <div class="ati-desc-main">Base Taxi Fare (One Way)</div>
                <div class="ati-desc-sub">Route: ${pickupUpper} to ${dropUpper} (${distKm} KM)</div>
              </td>
              <td style="text-align:center; width:90px; color:#475569;">996412</td>
              <td style="text-align:right; width:130px; font-weight:800;">${formatRsDecimal(baseAmount)}</td>
            </tr>
            <tr>
              <td style="text-align:center; width:44px; color:#475569;">2</td>
              <td>
                <div class="ati-desc-main">Tollgate &amp; Fastag Charges</div>
                <div class="ati-desc-sub">Highway and expressway toll plaza fee</div>
              </td>
              <td style="text-align:center; width:90px; color:#475569;">996412</td>
              <td style="text-align:right; width:130px; font-weight:800;">${formatRsDecimal(tollCharges)}</td>
            </tr>
            ${parkingRowHtml}
          </tbody>
        </table>
      </div>

      <!-- 4. Bottom Summary Section (Words Box on Left, SubTotal/GST/GrandTotal on Right) -->
      <div class="ati-summary-grid">
        <div class="ati-words-box">
          <div class="ati-words-title">TOTAL AMOUNT IN WORDS</div>
          <div class="ati-words-value">${amountToIndianWords(totalAmount)}</div>
          <div class="ati-pay-status" style="color:${isPaid ? '#16A34A' : '#D97706'};">
            Payment Status: ${payStatusUpper} (${payChannel})
          </div>
        </div>
        <div class="ati-totals-col">
          <div class="ati-total-row">
            <span>Sub Total:</span>
            <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(subTotal)}</span>
          </div>
          <div class="ati-total-row" style="font-size:10.5px; color:#64748B;">
            <span>GST (${effectiveGstRate}%):</span>
            <span>${formatRsDecimal(gstAmount)}</span>
          </div>
          <div class="ati-grand-total-bar">
            <span>GRAND TOTAL</span>
            <span>${formatRsDecimal(totalAmount)}</span>
          </div>
        </div>
      </div>

      ${includeInvoiceFooter ? `
      <!-- 5. Footer & Authorized Signatory (Invoice PDF Only) -->
      <div class="ati-footer-row">
        <div>
          <div style="font-size:11px; font-weight:800; color:#0F172A;">Thank you for riding with ${displayAgency}!</div>
          <div style="font-size:9.5px; color:#64748B; margin-top:2px;">This is a computer-generated tax invoice and does not require a physical seal.</div>
        </div>
        <div class="ati-signatory-box">
          <div style="font-size:11px; font-weight:800; color:#0F172A;">${b.driverName || displayAgency}</div>
          <div class="ati-signatory-line"></div>
          <div style="font-size:9.5px; color:#64748B;">Authorized Signatory</div>
        </div>
      </div>` : ''}
    </div>
  `;
}

/* ==========================================================================
   UNIVERSAL STANDALONE PDF GENERATOR & DOWNLOADER (ALL FORMS & INVOICES IN PDF)
   ========================================================================== */
function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function buildPdfBytesFromJpegDataUrl(jpegDataUrl, imgWidthPx, imgHeightPx) {
  const base64Data = jpegDataUrl.split(',')[1];
  const binaryStr = atob(base64Data);
  const imgBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    imgBytes[i] = binaryStr.charCodeAt(i);
  }

  // Standard A4 PDF Page (595.28 x 841.89 pt)
  const pageW = 595.28;
  const pageH = 841.89;
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteOffset = 0;

  function pushStr(str) {
    const bytes = enc.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  }

  function pushBytes(bytes) {
    chunks.push(bytes);
    byteOffset += bytes.length;
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets[1] = byteOffset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = byteOffset;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets[3] = byteOffset;
  pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  // 4: Image XObject (DCTDecode = JPEG)
  offsets[4] = byteOffset;
  pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5] = byteOffset;
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // XRef Table
  const xrefOffset = byteOffset;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const totalLen = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const pdfBuffer = new Uint8Array(totalLen);
  let pos = 0;
  for (const arr of chunks) {
    pdfBuffer.set(arr, pos);
    pos += arr.length;
  }
  return pdfBuffer;
}

function renderSheetHtmlToCanvasForPdf(docTitle, innerBodyHtml, preloadedImages = null, options = {}) {
  if (options && options.pdfTemplate === 'ACCOUNTS_PNL' && options.accountsData) {
    return renderAccountsPnlCanvasForPdf(options.accountsData);
  }
  if (options && options.pdfTemplate === 'ACCOUNTS_BALANCE_SHEET' && options.accountsData) {
    return renderAccountsBalanceSheetCanvasForPdf(options.accountsData);
  }
  const temp = document.createElement('div');
  temp.innerHTML = innerBodyHtml;
  const imgMap = preloadedImages instanceof Map ? preloadedImages : new Map();

  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Clean White A4 Sheet Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const padX = 64;
  const contentW = W - padX * 2;
  let curY = 56;

  // 1. Header Banner
  const agencyName = (temp.querySelector('.ati-agency-name')?.textContent || docTitle || 'APEX CABS').trim();
  const subEls = Array.from(temp.querySelectorAll('.ati-agency-sub')).map(el => el.textContent.trim()).filter(Boolean);
  const badgeText = (temp.querySelector('.ati-yellow-badge')?.textContent || 'CRM PDF').trim();
  const invNoText = (temp.querySelector('.ati-inv-no')?.textContent || '').trim();
  const invDateText = (temp.querySelector('.ati-inv-date')?.textContent || `Date: ${todayDdMmYyyy()}`).trim();

  const headerH = 148;
  drawRoundedRectPath(ctx, padX, curY, contentW, headerH, 18);
  ctx.fillStyle = '#1D63B8';
  ctx.fill();

  // Taxi Logo Box inside Header
  const logoX = padX + 26;
  const logoY = curY + 26;
  drawRoundedRectPath(ctx, logoX, logoY, 96, 96, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  drawRoundedRectPath(ctx, logoX + 10, logoY + 10, 76, 76, 14);
  ctx.fillStyle = '#1D63B8';
  ctx.fill();
  ctx.fillStyle = '#F5B014';
  ctx.fillRect(logoX + 34, logoY + 20, 28, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAXI', logoX + 48, logoY + 64);

  // Header Left Text
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 29px sans-serif';
  ctx.fillText(agencyName, logoX + 118, curY + 54);

  ctx.fillStyle = '#DBEAFE';
  ctx.font = 'bold 18px sans-serif';
  if (subEls[0]) ctx.fillText(subEls[0], logoX + 118, curY + 86);
  if (subEls[1]) ctx.fillText(subEls[1], logoX + 118, curY + 114);

  // Header Right Yellow Badge + Doc Number + Date
  const rightX = padX + contentW - 26;
  ctx.font = 'bold 17px sans-serif';
  const badgeW = Math.max(140, ctx.measureText(badgeText).width + 32);
  drawRoundedRectPath(ctx, rightX - badgeW, curY + 24, badgeW, 34, 8);
  ctx.fillStyle = '#F5B014';
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, rightX - badgeW / 2, curY + 47);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px sans-serif';
  if (invNoText) ctx.fillText(invNoText, rightX, curY + 90);
  ctx.fillStyle = '#DBEAFE';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(invDateText, rightX, curY + 120);

  curY += headerH + 26;

  // 2. Info Grid Boxes (if present, e.g., BILLED TO & TRIP/VEHICLE/DRIVER or Summary Box)
  const infoBoxes = Array.from(temp.querySelectorAll('.ati-info-grid .ati-info-box'));
  if (infoBoxes.length >= 2) {
    const gap = 20;
    const boxW = (contentW - gap) / 2;
    const boxH = 174;
    infoBoxes.slice(0, 2).forEach((box, idx) => {
      const bx = padX + idx * (boxW + gap);
      drawRoundedRectPath(ctx, bx, curY, boxW, boxH, 14);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#CBD5E1';
      ctx.stroke();

      const lbl = (box.querySelector('.ati-info-box-label')?.textContent || '').trim();
      const pri = (box.querySelector('.ati-info-primary')?.textContent || '').trim();
      const secs = Array.from(box.querySelectorAll('.ati-info-secondary')).map(s => s.textContent.trim());

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1D63B8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(lbl, bx + 20, curY + 32);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(pri.slice(0, 44), bx + 20, curY + 64);

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 17px sans-serif';
      if (secs[0]) ctx.fillText(secs[0].slice(0, 52), bx + 20, curY + 96);
      if (secs[1]) ctx.fillText(secs[1].slice(0, 52), bx + 20, curY + 124);
      if (secs[2]) ctx.fillText(secs[2].slice(0, 52), bx + 20, curY + 152);
    });
    curY += boxH + 26;
  } else {
    // Check if there is a single summary .ati-info-box (e.g., GST Statement or Financial Report)
    const singleInfoBox = temp.querySelector('.ati-info-box');
    if (singleInfoBox) {
      const rows = Array.from(singleInfoBox.querySelectorAll('.ati-total-row'));
      const boxH = 60 + rows.length * 42;
      drawRoundedRectPath(ctx, padX, curY, contentW, boxH, 14);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();

      const lbl = (singleInfoBox.querySelector('.ati-info-box-label')?.textContent || 'SUMMARY').trim();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1D63B8';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(lbl, padX + 20, curY + 34);

      let ry = curY + 70;
      rows.forEach(r => {
        const spans = r.querySelectorAll('span');
        const leftTxt = (spans[0]?.textContent || '').trim();
        const rightTxt = (spans[1]?.textContent || '').trim();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(leftTxt, padX + 20, ry);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(rightTxt, padX + contentW - 20, ry);
        ry += 38;
      });
      curY += boxH + 24;
    }
  }

  // 3. Main Particulars / Form Data Table (.ati-table)
  const hasDriverDocsSection = Boolean(temp.querySelector('.ati-driver-docs-section'));
  const tableEl = temp.querySelector('.ati-table');
  if (tableEl) {
    const ths = Array.from(tableEl.querySelectorAll('thead th')).map(th => th.textContent.trim());
    const trs = Array.from(tableEl.querySelectorAll('tbody tr'));
    const thH = hasDriverDocsSection ? 42 : 48;

    drawRoundedRectPath(ctx, padX, curY, contentW, thH, 10);
    ctx.fillStyle = '#1D63B8';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px sans-serif';

    const colCount = ths.length;
    const colPositions = colCount === 4
      ? [padX + 24, padX + 100, padX + contentW - 280, padX + contentW - 24]
      : colCount === 3
      ? [padX + 24, padX + 110, padX + contentW - 24]
      : ths.map((_, i) => padX + 20 + (i * (contentW - 40)) / Math.max(1, colCount - 1));

    ths.forEach((t, idx) => {
      ctx.textAlign = idx === colCount - 1 ? 'right' : 'left';
      ctx.fillText(t, colPositions[idx], curY + (hasDriverDocsSection ? 27 : 30));
    });
    curY += thH;

    trs.slice(0, 16).forEach((tr, rowIdx) => {
      const tds = Array.from(tr.querySelectorAll('td'));
      const hasSub = tr.querySelector('.ati-desc-sub') !== null;
      const rowH = hasDriverDocsSection ? (hasSub ? 56 : 42) : (hasSub ? 66 : 50);

      ctx.fillStyle = rowIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(padX, curY, contentW, rowH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, curY, contentW, rowH);

      tds.forEach((td, cIdx) => {
        const mainDesc = td.querySelector('.ati-desc-main');
        const subDesc = td.querySelector('.ati-desc-sub');
        const isLast = cIdx === tds.length - 1;
        const xPos = colPositions[Math.min(cIdx, colPositions.length - 1)];
        ctx.textAlign = isLast ? 'right' : 'left';

        if (mainDesc) {
          ctx.fillStyle = '#0F172A';
          ctx.font = hasDriverDocsSection ? 'bold 16px sans-serif' : 'bold 18px sans-serif';
          ctx.fillText(mainDesc.textContent.trim().slice(0, 56), xPos, curY + (subDesc ? 23 : (hasDriverDocsSection ? 27 : 32)));
          if (subDesc) {
            ctx.fillStyle = '#64748B';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText(subDesc.textContent.trim().slice(0, 68), xPos, curY + 44);
          }
        } else {
          ctx.fillStyle = isLast ? '#0F172A' : '#334155';
          ctx.font = hasDriverDocsSection ? 'bold 16px sans-serif' : 'bold 18px sans-serif';
          ctx.fillText(td.textContent.trim().slice(0, 62), xPos, curY + (hasDriverDocsSection ? 27 : 32));
        }
      });
      curY += rowH;
    });
    curY += hasDriverDocsSection ? 20 : 26;
  }

  // 3B. Driver Documents Visual Section (.ati-driver-docs-section)
  const driverDocsSection = temp.querySelector('.ati-driver-docs-section');
  if (driverDocsSection) {
    const docCards = Array.from(driverDocsSection.querySelectorAll('.ati-driver-doc-card'));
    const secTitle = (driverDocsSection.querySelector('.ati-driver-docs-title')?.textContent || 'UPLOADED DRIVER DOCUMENTS').trim();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1D63B8';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(secTitle, padX, curY + 18);
    curY += 32;

    if (docCards.length > 0) {
      const cols = 2;
      const gapX = 20;
      const gapY = 18;
      const cardW = (contentW - gapX) / cols;
      const rowCount = Math.ceil(Math.min(docCards.length, 4) / cols);
      const availH = Math.max(260, H - curY - 46);
      const cardH = Math.min(350, Math.floor((availH - gapY * Math.max(0, rowCount - 1)) / Math.max(1, rowCount)));

      docCards.slice(0, 4).forEach((card, idx) => {
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        const cx = padX + colIdx * (cardW + gapX);
        const cy = curY + rowIdx * (cardH + gapY);

        drawRoundedRectPath(ctx, cx, cy, cardW, cardH, 14);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#CBD5E1';
        ctx.stroke();

        const cardTitle = (card.getAttribute('data-doc-title') || card.querySelector('.ati-driver-doc-card-head span')?.textContent || 'Document').trim();
        const cardStatus = (card.getAttribute('data-doc-status') || card.querySelector('.ati-driver-doc-status')?.textContent || 'Uploaded').trim();
        const cardFile = (card.getAttribute('data-doc-file') || '').trim();
        const cardSub = (card.getAttribute('data-doc-sub') || '').trim();
        const isUploaded = /uploaded/i.test(cardStatus);

        // Card header title
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText(cardTitle.slice(0, 28), cx + 16, cy + 30);

        // Status pill
        ctx.font = 'bold 13px sans-serif';
        const pillText = isUploaded ? 'UPLOADED' : 'PENDING';
        const pillW = ctx.measureText(pillText).width + 24;
        drawRoundedRectPath(ctx, cx + cardW - pillW - 14, cy + 12, pillW, 26, 13);
        ctx.fillStyle = isUploaded ? '#DCFCE7' : '#FEF3C7';
        ctx.fill();
        ctx.fillStyle = isUploaded ? '#15803D' : '#B45309';
        ctx.textAlign = 'center';
        ctx.fillText(pillText, cx + cardW - pillW / 2 - 14, cy + 30);

        // Inner preview area
        const innerX = cx + 14;
        const innerY = cy + 48;
        const innerW = cardW - 28;
        const innerH = Math.max(90, cardH - 86);
        drawRoundedRectPath(ctx, innerX, innerY, innerW, innerH, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const imgEl = card.querySelector('img');
        const imgSrc = imgEl ? imgEl.getAttribute('src') : '';
        const loadedImg = imgSrc ? imgMap.get(imgSrc) : null;

        if (loadedImg && loadedImg.naturalWidth > 0 && loadedImg.naturalHeight > 0) {
          const padImg = 6;
          const boxW = innerW - padImg * 2;
          const boxH = innerH - padImg * 2;
          const scale = Math.min(boxW / loadedImg.naturalWidth, boxH / loadedImg.naturalHeight);
          const drawW = loadedImg.naturalWidth * scale;
          const drawH = loadedImg.naturalHeight * scale;
          const drawX = innerX + padImg + (boxW - drawW) / 2;
          const drawY = innerY + padImg + (boxH - drawH) / 2;
          ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
        } else {
          // Stylized document summary card inside PDF preview
          ctx.textAlign = 'center';
          ctx.fillStyle = isUploaded ? '#1D63B8' : '#94A3B8';
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText(isUploaded ? 'VERIFIED DOCUMENT ON FILE' : 'NOT UPLOADED YET', innerX + innerW / 2, innerY + innerH * 0.42);
          ctx.fillStyle = '#334155';
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText((cardSub || cardTitle).slice(0, 42), innerX + innerW / 2, innerY + innerH * 0.62);
        }

        // Bottom caption
        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 13px sans-serif';
        const footerNote = cardFile ? `File: ${cardFile}` : (cardSub || 'Awaiting document upload');
        ctx.fillText(footerNote.slice(0, 52), cx + 16, cy + cardH - 14);
      });

      curY += rowCount * (cardH + gapY) + 12;
    }
  }

  // 4. Bottom Summary Section (Words Box on Left, SubTotal/GST/GrandTotal on Right)
  const summaryGrid = temp.querySelector('.ati-summary-grid');
  if (summaryGrid) {
    const leftW = contentW * 0.54;
    const rightW = contentW * 0.43;
    const rightXStart = padX + contentW - rightW;
    const boxH = 140;

    drawRoundedRectPath(ctx, padX, curY, leftW, boxH, 12);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    const wordsTitle = (summaryGrid.querySelector('.ati-words-title')?.textContent || 'TOTAL AMOUNT IN WORDS').trim();
    const wordsVal = (summaryGrid.querySelector('.ati-words-value')?.textContent || '').trim();
    const payStat = (summaryGrid.querySelector('.ati-pay-status')?.textContent || '').trim();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(wordsTitle, padX + 18, curY + 32);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic bold 18px sans-serif';
    ctx.fillText(wordsVal.slice(0, 54), padX + 18, curY + 68);

    ctx.fillStyle = payStat.includes('PAID') ? '#16A34A' : '#D97706';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(payStat, padX + 18, curY + 108);

    // Totals Column
    const totalRows = Array.from(summaryGrid.querySelectorAll('.ati-totals-col .ati-total-row'));
    let ty = curY + 26;
    totalRows.forEach(tr => {
      const spans = tr.querySelectorAll('span');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText((spans[0]?.textContent || '').trim(), rightXStart + 8, ty);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.fillText((spans[1]?.textContent || '').trim(), padX + contentW - 8, ty);
      ty += 34;
    });

    const grandBar = summaryGrid.querySelector('.ati-grand-total-bar');
    if (grandBar) {
      const gSpans = grandBar.querySelectorAll('span');
      drawRoundedRectPath(ctx, rightXStart, curY + 86, rightW, 54, 10);
      ctx.fillStyle = '#1D63B8';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 21px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((gSpans[0]?.textContent || 'GRAND TOTAL').trim(), rightXStart + 18, curY + 120);
      ctx.textAlign = 'right';
      ctx.fillText((gSpans[1]?.textContent || '').trim(), padX + contentW - 18, curY + 120);
    }

    curY += boxH + 36;
  }

  // 5. Footer & Authorized Signatory — STRICTLY for Invoice PDFs only
  const isInvoicePdf = Boolean(temp.querySelector('[data-pdf-type="invoice"]'));
  if (isInvoicePdf) {
    const footerY = Math.max(curY + 20, H - 150);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footerY);
    ctx.lineTo(padX + contentW, footerY);
    ctx.stroke();

    const sigName = (temp.querySelector('.ati-signatory-box div')?.textContent || agencyName).trim();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`Thank you for riding with ${agencyName}!`, padX, footerY + 42);
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('This is a computer-generated tax invoice and does not require a physical seal.', padX, footerY + 70);

    ctx.textAlign = 'center';
    const sigCenterX = padX + contentW - 130;
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(sigName, sigCenterX, footerY + 36);
    ctx.strokeStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(sigCenterX - 110, footerY + 48);
    ctx.lineTo(sigCenterX + 110, footerY + 48);
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Authorized Signatory', sigCenterX, footerY + 72);
  }

  return canvas;
}

function measureUtf8ByteLength(value) {
  const str = typeof value === 'string' ? value : JSON.stringify(value == null ? '' : value);
  if (!str) return 0;
  try {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
  } catch (_) {}
  try {
    return unescape(encodeURIComponent(str)).length;
  } catch (_) {
    return str.length;
  }
}

function measureDataUrlByteSize(dataUrl) {
  const raw = String(dataUrl || '');
  if (!raw) return 0;
  const commaIdx = raw.indexOf(',');
  if (commaIdx < 0) return measureUtf8ByteLength(raw);
  const meta = raw.slice(0, commaIdx);
  const body = raw.slice(commaIdx + 1).trim();
  if (/;base64/i.test(meta)) {
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
  }
  return measureUtf8ByteLength(body);
}

function recordGeneratedStorageFile(entry) {
  if (!entry || !entry.fileKey) return;
  const sizeBytes = Math.max(0, Math.round(Number(entry.sizeBytes || 0)));
  if (sizeBytes <= 0) return;
  if (!Array.isArray(state.storageFiles)) state.storageFiles = [];
  const fileKey = String(entry.fileKey).trim();
  const nowIso = new Date().toISOString();
  const normalized = {
    fileKey,
    bookingRef: String(entry.bookingRef || '').trim(),
    fileName: String(entry.fileName || 'CRM_Document.pdf').trim(),
    category: String(entry.category || 'pdf').trim(),
    mimeType: String(entry.mimeType || 'application/pdf').trim(),
    sizeBytes,
    source: String(entry.source || 'web_crm_pdf').trim(),
    uploadedAt: entry.uploadedAt || nowIso,
    updatedAt: nowIso
  };
  const existingIdx = state.storageFiles.findIndex(f => String(f.fileKey || '') === fileKey);
  if (existingIdx >= 0) {
    normalized.uploadedAt = state.storageFiles[existingIdx].uploadedAt || normalized.uploadedAt;
    state.storageFiles[existingIdx] = normalized;
  } else {
    state.storageFiles.push(normalized);
  }
  persistLocalCacheOnly();
  syncSavedDataToMasterAdmin();
}

function preloadImagesFromSheetHtml(innerBodyHtml) {
  const temp = document.createElement('div');
  temp.innerHTML = innerBodyHtml || '';
  const srcs = Array.from(temp.querySelectorAll('img'))
    .map(el => el.getAttribute('src'))
    .filter(Boolean);
  const uniqueSrcs = Array.from(new Set(srcs));
  const map = new Map();
  if (uniqueSrcs.length === 0) return Promise.resolve(map);

  return Promise.all(uniqueSrcs.map(src => new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      map.set(src, img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = src;
  }))).then(() => map);
}

async function triggerStandaloneDocDownload(fileName, docTitle, innerBodyHtml, options = {}) {
  const cleanName = String(fileName || docTitle || 'CRM_Document').replace(/\.(html|pdf)$/i, '');
  const pdfFileName = `${cleanName}.pdf`;
  const preloadedImages = await preloadImagesFromSheetHtml(innerBodyHtml);
  const canvas = renderSheetHtmlToCanvasForPdf(docTitle, innerBodyHtml, preloadedImages, options);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const pdfBytes = buildPdfBytesFromJpegDataUrl(jpegDataUrl, canvas.width, canvas.height);

  try {
    const bookingRef = String((options && options.bookingRef) || '').trim();
    const fileKey = String((options && options.fileKey) || `pdf:${bookingRef ? bookingRef + ':' : ''}${pdfFileName.toLowerCase()}`);
    recordGeneratedStorageFile({
      fileKey,
      bookingRef,
      fileName: pdfFileName,
      category: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: pdfBytes.byteLength,
      source: 'web_crm_pdf'
    });
  } catch (_) {}

  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = pdfFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function normalizeMobile(raw) {
  return String(raw || '').replace(/\D/g, '').slice(-10);
}

function focusStepSection(stepElementId, tabBtn) {
  if (tabBtn && tabBtn.parentElement) {
    Array.from(tabBtn.parentElement.children).forEach(c => c.classList.remove('active'));
    tabBtn.classList.add('active');
  }
  const el = document.getElementById(stepElementId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const firstInput = el.querySelector('input, select, textarea');
    if (firstInput) firstInput.focus();
  }
}

/* ==========================================================================
   GST SELECT TAB COMPONENT (ALL 4 TABS SIDE BY SIDE)
   ========================================================================== */
function renderGstSelectTabsHtml(currentRate, onSelectFnName) {
  const numericRate = Number(currentRate) || 0;
  const tabs = GST_SLABS.map(s => {
    const isActive = numericRate === s.rate;
    return `
      <button type="button" class="gst-tab-option ${isActive ? 'active' : ''}" onclick="${onSelectFnName}(${s.rate})">
        <span class="gst-tab-rate">${s.label}</span>
        <span class="gst-tab-sub">${s.sub}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="gst-select-tabs-container">
      <div class="gst-select-header">
        <span class="gst-select-title">&#37; GST SELECT TAB (Side-by-Side Tax Slabs)</span>
        <span class="gst-select-badge" id="active-gst-badge">Selected: ${numericRate}% GST</span>
      </div>
      <div class="gst-tabs-grid">
        ${tabs}
      </div>
    </div>
  `;
}

/* ==========================================================================
   GOOGLE ACCOUNT & EMAIL + PASSWORD AUTHENTICATION
   ========================================================================== */
function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function isValidEmail(raw) {
  const email = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 150;
}

function generateWebSalt() {
  const bytes = new Uint8Array(16);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hashWebPassword(salt, password) {
  const text = `${salt}:${password}`;
  if (window.crypto && window.crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const buf = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash when subtle crypto is unavailable on non-HTTPS localhost
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ACCOUNTS) || '{}');
  } catch (_) {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

function getGoogleAccounts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.GOOGLE_ACCOUNTS) || '[]');
  } catch (_) {
    return [];
  }
}

function saveGoogleAccount(email, displayName) {
  const list = getGoogleAccounts().filter(a => a.email !== email);
  list.unshift({ email, displayName: displayName || email.split('@')[0] });
  localStorage.setItem(STORAGE_KEYS.GOOGLE_ACCOUNTS, JSON.stringify(list.slice(0, 6)));
}

function switchAuthTab(mode) {
  state.authMode = mode;
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  if (tabLogin) tabLogin.classList.toggle('active', mode === 'login');
  if (tabReg) tabReg.classList.toggle('active', mode === 'register');

  const confirmGroup = document.getElementById('confirm-password-group');
  if (confirmGroup) confirmGroup.style.display = mode === 'register' ? 'block' : 'none';

  const forgotRow = document.getElementById('forgot-password-row');
  if (forgotRow) forgotRow.style.display = mode === 'login' ? 'flex' : 'none';

  const headingEl = document.getElementById('auth-panel-heading');
  if (headingEl) headingEl.textContent = mode === 'login' ? 'Admin Login' : 'Agency Registration';

  const submitLabel = document.getElementById('auth-submit-label');
  if (submitLabel) {
    submitLabel.textContent = mode === 'login' ? 'Sign in' : 'Create Account';
  } else {
    const submitBtn = document.getElementById('auth-submit-btn');
    if (submitBtn) submitBtn.textContent = mode === 'login' ? 'Sign in' : 'Create Account';
  }
  hideAuthAlert();
}

function toggleAuthPasswordVisibility(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const reveal = input.type === 'password';
  input.type = reveal ? 'text' : 'password';
  if (btnEl) {
    btnEl.innerHTML = reveal
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
  }
}

function showAuthAlert(msg, type = 'error') {
  const el = document.getElementById('auth-alert');
  el.textContent = msg;
  el.className = `alert-banner ${type}`;
  el.style.display = 'block';
}

function hideAuthAlert() {
  const el = document.getElementById('auth-alert');
  if (el) el.style.display = 'none';
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  hideAuthAlert();
  const email = normalizeEmail(document.getElementById('auth-email').value);
  const password = document.getElementById('auth-password').value;
  const confirmPassword = document.getElementById('auth-confirm-password').value;
  const rememberEl = document.getElementById('auth-remember-me');
  const submitBtn = e.target && e.target.querySelector ? e.target.querySelector('button[type="submit"]') : null;
  const prevBtnText = submitBtn ? submitBtn.textContent : '';

  if (!isValidEmail(email)) {
    return showAuthAlert('Enter a valid email address.');
  }
  if (password.length < 6) {
    return showAuthAlert('Password must be at least 6 characters.');
  }

  try {
    if (rememberEl && rememberEl.checked) {
      localStorage.setItem('fleetcrm_remembered_email', email);
    } else {
      localStorage.removeItem('fleetcrm_remembered_email');
    }
  } catch (_) {}

  const setBusy = (busy, label) => {
    if (!submitBtn) return;
    submitBtn.disabled = busy;
    if (busy && label) submitBtn.textContent = label;
    else if (!busy) submitBtn.textContent = prevBtnText;
  };

  const accounts = getAccounts();
  const cloud = (typeof window !== 'undefined' && window.FleetCrmCloudSync) ? window.FleetCrmCloudSync : null;

  if (state.authMode === 'register') {
    if (password !== confirmPassword) {
      return showAuthAlert('Passwords do not match.');
    }
    if (accounts[email] && !cloud) {
      return showAuthAlert('An account with this email already exists. Click Admin Sign in instead.');
    }

    if (cloud && typeof cloud.registerWithEmail === 'function') {
      setBusy(true, 'Creating Cloud Account...');
      try {
        const cloudUser = await cloud.registerWithEmail(email, password);
        const salt = generateWebSalt();
        const hash = await hashWebPassword(salt, password);
        accounts[email] = { ...(accounts[email] || {}), salt, hash, provider: 'email' };
        saveAccounts(accounts);
        if (cloudUser) {
          await completeCloudGoogleLogin(cloudUser, 'email');
          return;
        }
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        if (code === 'auth/email-already-in-use') {
          setBusy(false);
          return showAuthAlert('An account with this email already exists. Click Admin Sign in instead.');
        }
        if (code === 'auth/invalid-email' || code === 'auth/weak-password') {
          setBusy(false);
          return showAuthAlert(err.message || 'Please check your email and password.');
        }
        if (code === 'auth/operation-not-allowed') {
          if (accounts[email]) {
            setBusy(false);
            return showAuthAlert('An account with this email already exists. Click Admin Sign in instead.');
          }
          const salt = generateWebSalt();
          const hash = await hashWebPassword(salt, password);
          accounts[email] = { salt, hash, provider: 'email' };
          saveAccounts(accounts);
          setBusy(false);
          completeAccountLogin(email, 'email');
          showStatusBanner('Note: Enable Email/Password sign-in in Firebase Console (or use Google Sign-In) for permanent cloud sync.');
          return;
        }
        setBusy(false);
        return showAuthAlert(err?.message || 'Could not create cloud account. Check your internet connection and try again.');
      } finally {
        setBusy(false);
      }
    }

    if (accounts[email]) {
      return showAuthAlert('An account with this email already exists. Click Admin Sign in instead.');
    }
    const salt = generateWebSalt();
    const hash = await hashWebPassword(salt, password);
    accounts[email] = { salt, hash, provider: 'email' };
    saveAccounts(accounts);
    completeAccountLogin(email, 'email');
    return;
  }

  // LOGIN MODE
  const entry = accounts[email];
  if (entry && String(entry.status || 'Active').toLowerCase() === 'inactive') {
    return showAuthAlert('Your account is inactive. Please contact your Administrator.');
  }

  if (cloud && typeof cloud.signInWithEmail === 'function') {
    setBusy(true, 'Signing in to Cloud...');
    try {
      const cloudUser = await cloud.signInWithEmail(email, password);
      if (entry && entry.mustChangePassword === true) {
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
          email,
          provider: 'email',
          pendingPasswordChange: true
        }));
        setBusy(false);
        showMandatoryPasswordChangeScreen(email);
        return;
      }
      if (cloudUser) {
        // Keep local cache account hash synced for offline continuity
        if (!entry) {
          const salt = generateWebSalt();
          const hash = await hashWebPassword(salt, password);
          accounts[email] = { salt, hash, provider: 'email' };
          saveAccounts(accounts);
        }
        await completeCloudGoogleLogin(cloudUser, 'email');
        return;
      }
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      const hasValidLocalMatch = entry && entry.hash && (await hashWebPassword(entry.salt || '', password)) === entry.hash;

      if (code === 'auth/operation-not-allowed') {
        setBusy(false);
        if (hasValidLocalMatch) {
          if (entry.mustChangePassword === true) {
            localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
              email,
              provider: 'email',
              pendingPasswordChange: true
            }));
            showMandatoryPasswordChangeScreen(email);
            return;
          }
          completeAccountLogin(email, 'email');
          showStatusBanner('Enable Email/Password sign-in in Firebase Console (or use Google Sign-In) for permanent cloud sync.');
          return;
        }
        return showAuthAlert('Email/Password cloud sign-in is disabled in Firebase Console. Please tap Continue with Google or check your credentials.');
      }

      if ((code === 'auth/user-not-found' || code === 'auth/invalid-credential') && hasValidLocalMatch && typeof cloud.registerWithEmail === 'function') {
        // Seamlessly upgrade legacy local-only email account to permanent Firebase Auth + Firestore
        try {
          const upgradedUser = await cloud.registerWithEmail(email, password);
          if (upgradedUser) {
            if (entry.mustChangePassword === true) {
              localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
                email,
                provider: 'email',
                pendingPasswordChange: true
              }));
              setBusy(false);
              showMandatoryPasswordChangeScreen(email);
              return;
            }
            await completeCloudGoogleLogin(upgradedUser, 'email');
            return;
          }
        } catch (upgradeErr) {
          const upCode = upgradeErr && upgradeErr.code ? String(upgradeErr.code) : '';
          if (upCode === 'auth/operation-not-allowed') {
            setBusy(false);
            completeAccountLogin(email, 'email');
            showStatusBanner('Enable Email/Password sign-in in Firebase Console (or use Google Sign-In) to sync local bookings to cloud.');
            return;
          }
          if (upCode === 'auth/email-already-in-use') {
            setBusy(false);
            return showAuthAlert('Incorrect email or password.');
          }
        }
      }

      if (code === 'auth/network-request-failed' && hasValidLocalMatch) {
        setBusy(false);
        completeAccountLogin(email, 'email');
        showStatusBanner('Signed in offline using cached bookings. Cloud sync will resume when online.');
        return;
      }

      setBusy(false);
      if (code === 'auth/user-not-found') {
        return showAuthAlert('Email not registered. Click Create Agency Account to register.');
      }
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        return showAuthAlert('Incorrect email or password.');
      }
      return showAuthAlert(err?.message || 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  // Fallback when Cloud Sync SDK is unavailable
  if (!entry) {
    return showAuthAlert('Email not registered. Click Create Agency Account to register.');
  }
  const actualHash = await hashWebPassword(entry.salt || '', password);
  if (!entry.hash || actualHash !== entry.hash) {
    return showAuthAlert('Incorrect email or password.');
  }
  if (entry.mustChangePassword === true) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
      email,
      provider: 'email',
      pendingPasswordChange: true
    }));
    showMandatoryPasswordChangeScreen(email);
    return;
  }
  completeAccountLogin(email, 'email');
}

function toggleInputPasswordVisibility(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  if (btnEl) {
    btnEl.textContent = isHidden ? 'Hide' : 'Show';
  }
}

function showForcePasswordAlert(msg, type = 'error') {
  const el = document.getElementById('force-pwd-alert');
  if (!el) return;
  el.textContent = msg;
  el.className = `alert-banner ${type}`;
  el.style.display = 'block';
}

function showMandatoryPasswordChangeScreen(email) {
  const cleanEmail = normalizeEmail(email);
  state.pendingPasswordChangeEmail = cleanEmail;
  state.activeEmail = cleanEmail;
  const authEl = document.getElementById('auth-view');
  const appEl = document.getElementById('app-view');
  if (authEl) authEl.style.display = 'none';
  if (appEl) appEl.style.display = 'none';

  let container = document.getElementById('force-password-view');
  if (!container && typeof document !== 'undefined' && document.body && document.createElement) {
    container = document.createElement('div');
    container.id = 'force-password-view';
    container.className = 'auth-wrapper';
    document.body.appendChild(container);
  }
  if (!container) return;

  container.style.display = 'flex';
  container.innerHTML = `
    <div class="auth-wave-header">
      <div class="auth-logo-box">&#128274;</div>
      <div class="auth-brand-title">Change Your Password</div>
      <div style="color:#E0F2FE; font-size:13px; margin-top:4px; z-index:2;">First-Login Security Setup</div>
    </div>
    <div class="auth-card" id="mandatory-password-change-card" style="max-width:480px;">
      <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:12px; padding:12px 14px; margin-bottom:14px;">
        <div style="font-size:13px; font-weight:800; color:var(--primary-blue);">Signed in as ${escapeHtml(cleanEmail)}</div>
        <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
          You logged in using an Administrator-assigned default password. Create a new personal password to access the CRM Dashboard.
        </div>
      </div>
      <div id="force-pwd-alert" class="alert-banner" style="display:none;"></div>
      <form id="force-password-form" autocomplete="off" onsubmit="submitMandatoryPasswordChange(event)">
        <div class="field-group">
          <label class="field-label" for="force-new-password">New Password *</label>
          <div class="input-box">
            <span class="input-icon">&#128274;</span>
            <input type="password" id="force-new-password" autocomplete="new-password" placeholder="Enter new password (min 6 chars)" required />
            <button type="button" class="btn-outlined" style="padding:4px 10px; font-size:11px; min-height:32px;" onclick="toggleInputPasswordVisibility('force-new-password', this)">Show</button>
          </div>
        </div>
        <div class="field-group" style="margin-top:10px;">
          <label class="field-label" for="force-confirm-password">Confirm Password *</label>
          <div class="input-box">
            <span class="input-icon">&#128274;</span>
            <input type="password" id="force-confirm-password" autocomplete="new-password" placeholder="Re-enter new password" required />
            <button type="button" class="btn-outlined" style="padding:4px 10px; font-size:11px; min-height:32px;" onclick="toggleInputPasswordVisibility('force-confirm-password', this)">Show</button>
          </div>
        </div>
        <button type="submit" id="force-change-pwd-btn" class="primary-submit-btn" style="margin-top:16px; background:var(--kpi-green-icon);">
          Update Password &amp; Open Dashboard
        </button>
        <button type="button" class="btn-outlined" style="width:100%; justify-content:center; margin-top:10px; min-height:44px;" onclick="signOutAccount()">
          Sign Out
        </button>
      </form>
    </div>
  `;
}

async function submitMandatoryPasswordChange(e) {
  if (e) e.preventDefault();
  const email = normalizeEmail(state.pendingPasswordChangeEmail || state.activeEmail || '');
  const newPwd = (document.getElementById('force-new-password')?.value || '');
  const confirmPwd = (document.getElementById('force-confirm-password')?.value || '');

  if (!isValidEmail(email)) {
    return showForcePasswordAlert('Invalid account session. Please sign in again.');
  }
  if (newPwd.length < 6) {
    return showForcePasswordAlert('New password must be at least 6 characters.');
  }
  if (newPwd !== confirmPwd) {
    return showForcePasswordAlert('New Password and Confirm Password do not match.');
  }

  const accounts = getAccounts();
  const entry = accounts[email];
  if (!entry) {
    return showForcePasswordAlert('Account not found. Please contact your Administrator.');
  }
  const sameAsDefaultHash = await hashWebPassword(entry.salt || '', newPwd);
  if (entry.hash && sameAsDefaultHash === entry.hash) {
    return showForcePasswordAlert('New password must be different from your default password.');
  }

  const newSalt = generateWebSalt();
  const newHash = await hashWebPassword(newSalt, newPwd);
  accounts[email] = {
    ...entry,
    salt: newSalt,
    hash: newHash,
    mustChangePassword: false
  };
  saveAccounts(accounts);

  // Sync the pending badge in the owner's saved teamUsers list
  if (entry.isTeamUser && entry.ownerEmail) {
    try {
      const ownerKey = normalizeEmail(entry.ownerEmail);
      const rawOwnerData = localStorage.getItem(STORAGE_KEYS.DATA_PREFIX + ownerKey);
      if (rawOwnerData) {
        const parsedOwner = JSON.parse(rawOwnerData);
        if (Array.isArray(parsedOwner.teamUsers)) {
          parsedOwner.teamUsers = parsedOwner.teamUsers.map(u =>
            normalizeEmail(u.email) === email ? { ...u, mustChangePassword: false } : u
          );
          localStorage.setItem(STORAGE_KEYS.DATA_PREFIX + ownerKey, JSON.stringify(parsedOwner));
        }
      }
    } catch (_) {}
  }

  state.pendingPasswordChangeEmail = '';
  const forceView = document.getElementById('force-password-view');
  if (forceView) {
    forceView.style.display = 'none';
    forceView.innerHTML = '';
  }
  completeAccountLogin(email, 'email');
  showStatusBanner('Password updated securely! Welcome to the CRM Dashboard.');
}

function isUserActivelyEditingForm() {
  const modalOpen = Boolean(document.getElementById('modal-backdrop')?.classList.contains('open'));
  if (state.isFormOpen || modalOpen) return true;
  const activeEl = document.activeElement;
  if (!activeEl) return false;
  const tag = String(activeEl.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function renderCloudSyncStatusBadge() {
  const slot = document.getElementById('cloud-sync-status-slot');
  if (!slot) return;
  const st = state.cloudSyncStatus || { mode: 'local_only' };
  const isCloud = Boolean(state.cloudMode && state.cloudUid);

  if (!isCloud) {
    slot.innerHTML = `
      <button type="button" id="cloud-sync-connect-pill" onclick="connectGoogleCloudSyncFromApp()" title="Sign in with Google to enable real-time two-way sync with Android" style="display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:999px; border:1px solid #F59E0B; background:#FFFBEB; color:#B45309; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap;">
        <span class="sync-pill-dot" style="width:8px; height:8px; border-radius:50%; background:#F59E0B; display:inline-block;"></span>
        <span class="sync-pill-desktop-label">Local Only &bull; Enable Cloud Sync</span>
        <span class="sync-pill-mobile-label">Sync Cloud</span>
      </button>
    `;
    return;
  }

  let dot = '#16A34A';
  let bg = '#ECFDF5';
  let border = '#86EFAC';
  let fg = '#15803D';
  let label = 'Cloud Live';

  if (st.mode === 'offline') {
    dot = '#D97706';
    bg = '#FFFBEB';
    border = '#FCD34D';
    fg = '#B45309';
    label = st.hasPendingWrites ? 'Offline \u2022 Queued' : 'Offline Cache';
  } else if (st.mode === 'syncing' || st.mode === 'connecting' || st.hasPendingWrites) {
    dot = '#0A66EE';
    bg = '#EFF6FF';
    border = '#93C5FD';
    fg = '#1D4ED8';
    label = 'Syncing...';
  } else if (st.mode === 'error') {
    dot = '#DC2626';
    bg = '#FEF2F2';
    border = '#FCA5A5';
    fg = '#B91C1C';
    label = 'Sync Retry';
  }

  const pendingNote = state.pendingRemoteRender
    ? `<button type="button" onclick="flushPendingRemoteRender()" style="margin-left:4px; padding:2px 7px; border-radius:999px; border:none; background:#0A66EE; color:#FFFFFF; font-size:10.5px; font-weight:800; cursor:pointer;">Refresh</button>`
    : '';

  slot.innerHTML = `
    <div id="cloud-sync-live-pill" title="Two-way real-time sync active with FleetCRM Android (${escapeHtml(state.activeEmail)})" style="display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:999px; border:1px solid ${border}; background:${bg}; color:${fg}; font-size:11.5px; font-weight:800; white-space:nowrap;">
      <span style="width:8px; height:8px; border-radius:50%; background:${dot}; display:inline-block;"></span>
      <span>${escapeHtml(label)}</span>
      ${pendingNote}
    </div>
  `;
}

function flushPendingRemoteRender() {
  state.pendingRemoteRender = false;
  if (state.activeEmail) {
    renderApp();
  }
}

function collectLocalMigrationCandidates(email, uid) {
  const keys = new Set();
  const cleanEmail = normalizeEmail(email);
  if (cleanEmail) keys.add(cleanEmail);
  if (state.workspaceKey) keys.add(normalizeEmail(state.workspaceKey));
  if (uid) keys.add(uid);

  const merged = {
    bookings: [],
    customers: [],
    drivers: [],
    vehicles: [],
    leads: [],
    payments: [],
    settings: null,
    companyRegistration: null,
    subscription: null
  };

  keys.forEach(k => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DATA_PREFIX + k);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'].forEach(col => {
        if (Array.isArray(parsed[col])) {
          merged[col].push(...parsed[col]);
        }
      });
      if (!merged.settings && parsed.settings && parsed.settings.agencyName) {
        merged.settings = parsed.settings;
      }
      if (!merged.companyRegistration && parsed.companyRegistration && parsed.companyRegistration.companyName) {
        merged.companyRegistration = parsed.companyRegistration;
      }
      if (parsed.subscription && Number(parsed.subscription.expiresAt || 0) > Number(merged.subscription?.expiresAt || 0)) {
        merged.subscription = parsed.subscription;
      }
    } catch (_) {}
  });

  // Include current in-memory state if user upgraded from local email session to Google Cloud Sync
  ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'].forEach(col => {
    if (Array.isArray(state[col]) && state[col].length > 0) {
      merged[col].push(...state[col]);
    }
  });
  if (!merged.settings && state.settings && state.settings.agencyName) {
    merged.settings = state.settings;
  }
  if (!merged.companyRegistration && state.companyRegistration) {
    merged.companyRegistration = state.companyRegistration;
  }
  if (state.subscription && Number(state.subscription.expiresAt || 0) > Number(merged.subscription?.expiresAt || 0)) {
    merged.subscription = state.subscription;
  }

  return merged;
}

function persistLocalCacheOnly() {
  const key = state.workspaceKey || state.activeEmail || state.activeMobile;
  if (!key) return;
  const payload = {
    bookings: state.bookings,
    drivers: state.drivers,
    vehicles: state.vehicles,
    leads: state.leads,
    customers: state.customers,
    payments: state.payments,
    teamUsers: state.teamUsers || [],
    storageFiles: Array.isArray(state.storageFiles) ? state.storageFiles : [],
    subscription: state.subscription,
    companyRegistration: state.companyRegistration,
    settings: state.settings
  };
  try {
    localStorage.setItem(STORAGE_KEYS.DATA_PREFIX + key, JSON.stringify(payload));
  } catch (_) {}
}

function applyRemoteCloudUpdate(event) {
  if (!event || !state.cloudMode) return;

  if (event.type === 'collection' && Array.isArray(event.records)) {
    const col = event.collectionName;
    if (['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'].includes(col)) {
      // Never wipe non-empty displayed local records with an empty cached snapshot
      if (event.fromCache && event.records.length === 0 && Array.isArray(state[col]) && state[col].length > 0) {
        return;
      }
      state[col] = event.records;
      persistLocalCacheOnly();
      if (isUserActivelyEditingForm()) {
        state.pendingRemoteRender = true;
        renderCloudSyncStatusBadge();
      } else {
        state.pendingRemoteRender = false;
        renderApp();
      }
    }
    return;
  }

  if (event.type === 'profile' && event.profile) {
    const p = event.profile;
    const hadActiveSub = hasActiveSubscriptionAccess();

    if (p.settings) {
      state.settings = {
        agencyName: p.settings.agencyName || state.settings.agencyName || '',
        agencyGstin: p.settings.agencyGstin || state.settings.agencyGstin || '',
        defaultGstPercent: Number.isFinite(Number(p.settings.defaultGstPercent))
          ? Number(p.settings.defaultGstPercent)
          : (Number(state.settings.defaultGstPercent) || 5)
      };
      state.activeFormGstRate = Number(state.settings.defaultGstPercent) || 0;
    }

    if (p.companyRegistration) {
      state.companyRegistration = {
        ...(state.companyRegistration || {}),
        ...p.companyRegistration
      };
      if (p.companyRegistration.selectedPlanId) {
        state.selectedSubscriptionPlanId = p.companyRegistration.selectedPlanId;
      }
      if (p.companyRegistration.paymentMethod) {
        state.selectedPaymentMethod = p.companyRegistration.paymentMethod;
      }
    }

    if (p.subscription) {
      const localExp = Number(state.subscription?.expiresAt || 0);
      const cloudExp = Number(p.subscription.expiresAt || 0);
      if (cloudExp >= localExp) {
        state.subscription = { ...p.subscription };
      }
    }

    persistLocalCacheOnly();
    const nowHasActiveSub = hasActiveSubscriptionAccess();
    if (!hadActiveSub && nowHasActiveSub && state.selectedSection === 'SUBSCRIPTION') {
      state.selectedSection = 'DASHBOARD';
      state.pendingRemoteRender = false;
      renderApp();
      return;
    }

    if (isUserActivelyEditingForm()) {
      state.pendingRemoteRender = true;
      renderCloudSyncStatusBadge();
    } else {
      state.pendingRemoteRender = false;
      renderApp();
    }
  }
}

let cloudLoginInFlightUid = '';
async function completeCloudGoogleLogin(firebaseUser, explicitProvider = '') {
  if (!firebaseUser || !firebaseUser.uid) return;
  if (cloudLoginInFlightUid === firebaseUser.uid) return;
  if (state.cloudUid === firebaseUser.uid && state.cloudMode && state.activeEmail) return;

  cloudLoginInFlightUid = firebaseUser.uid;
  try {
    const detectedProvider = explicitProvider || (
      firebaseUser.providerId === 'google.com' ||
      (Array.isArray(firebaseUser.providerData) && firebaseUser.providerData.some(p => p && p.providerId === 'google.com'))
        ? 'google'
        : 'email'
    );
    const cleanEmail = normalizeEmail(firebaseUser.email || `${firebaseUser.uid}@google.fleetcrm`);
    const displayName = firebaseUser.displayName || cleanEmail.split('@')[0];
    if (detectedProvider === 'google') {
      saveGoogleAccount(cleanEmail, displayName);
    }
    closeModal();

    // Capture any pre-existing local browser/WebView records BEFORE starting cloud snapshot stream
    const localCandidates = collectLocalMigrationCandidates(cleanEmail, firebaseUser.uid);

    state.cloudUid = firebaseUser.uid;
    state.cloudMode = true;
    completeAccountLogin(cleanEmail, detectedProvider);

    if (window.FleetCrmCloudSync) {
      // Safe idempotent migration FIRST so empty cloud snapshots can never race local-to-cloud uploads
      try {
        const migrated = await window.FleetCrmCloudSync.migrateLocalDataToCloud(
          firebaseUser.uid,
          cleanEmail,
          () => localCandidates
        );
        if (migrated > 0) {
          showStatusBanner(`Synced ${migrated} local record${migrated === 1 ? '' : 's'} safely to Cloud Database.`);
        }
      } catch (migErr) {
        console.warn('[FleetCRM] Local migration warning:', migErr);
      }

      window.FleetCrmCloudSync.startRealtimeSync(firebaseUser.uid, cleanEmail, {
        getCurrentState: () => state,
        onRemoteApply: applyRemoteCloudUpdate
      });
    }
  } finally {
    if (cloudLoginInFlightUid === firebaseUser.uid) {
      cloudLoginInFlightUid = '';
    }
  }
}

async function openGoogleSignInFlow() {
  hideAuthAlert();
  if (!window.FleetCrmCloudSync) {
    showAuthAlert('Cloud Sync SDK is still loading. Please wait a second and tap Continue with Google again.');
    return;
  }

  const btn = document.getElementById('google-signin-btn');
  const prevHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>Connecting Google Cloud Sync...</span>';
  }

  try {
    const user = await window.FleetCrmCloudSync.signInWithGoogle();
    if (user) {
      await completeCloudGoogleLogin(user);
    }
  } catch (err) {
    const code = err && err.code ? String(err.code) : '';
    let msg = 'Google Sign-In could not be completed. Please try again.';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      msg = 'Google Sign-In window was closed before completing sign-in.';
    } else if (code === 'auth/unauthorized-domain') {
      msg = 'This web domain is not authorized for Google Sign-In. Open FleetCRM at https://gen-lang-client-0585645862.web.app or localhost.';
    } else if (err && err.message) {
      msg = `Google Sign-In error: ${err.message}`;
    }
    showAuthAlert(msg);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = prevHtml;
    }
  }
}

async function connectGoogleCloudSyncFromApp() {
  if (!window.FleetCrmCloudSync) {
    showStatusBanner('Cloud Sync SDK is loading. Please try again in a moment.');
    return;
  }
  try {
    const user = await window.FleetCrmCloudSync.signInWithGoogle();
    if (user) {
      await completeCloudGoogleLogin(user);
      showStatusBanner(`Connected to real-time Cloud Sync (${user.email}). Android & Chrome now sync automatically.`);
    }
  } catch (err) {
    const msg = (err && err.code === 'auth/unauthorized-domain')
      ? 'Open FleetCRM on https://gen-lang-client-0585645862.web.app or localhost to connect Google Cloud Sync.'
      : (err?.message || 'Could not connect Google Cloud Sync.');
    showStatusBanner(msg);
  }
}

let cloudSyncBridgeInitialized = false;
function initCloudSyncBridge() {
  if (cloudSyncBridgeInitialized || !window.FleetCrmCloudSync) return;
  cloudSyncBridgeInitialized = true;

  window.FleetCrmCloudSync.onStatusChange((status) => {
    state.cloudSyncStatus = status;
    renderCloudSyncStatusBadge();
  });

  window.FleetCrmCloudSync.initAuthObserver(
    (firebaseUser) => {
      if (firebaseUser && firebaseUser.uid) {
        if (state.cloudUid !== firebaseUser.uid || !state.cloudMode) {
          completeCloudGoogleLogin(firebaseUser);
        }
      } else if (state.cloudMode) {
        // Signed out externally
        state.cloudUid = '';
        state.cloudMode = false;
        renderCloudSyncStatusBadge();
      }
    },
    applyRemoteCloudUpdate
  );
}

window.addEventListener('fleetcrm-cloud-sync-ready', () => {
  initCloudSyncBridge();
});

function completeAccountLogin(email, provider = 'email') {
  const cleanEmail = normalizeEmail(email);
  const accounts = getAccounts();
  const acctEntry = accounts[cleanEmail] || null;
  if (provider !== 'google' && acctEntry && String(acctEntry.status || 'Active').toLowerCase() === 'inactive') {
    signOutAccount();
    showAuthAlert('Your account is inactive. Please contact your Administrator.');
    return;
  }
  if (provider !== 'google' && acctEntry && acctEntry.mustChangePassword === true) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
      email: cleanEmail,
      provider: 'email',
      pendingPasswordChange: true
    }));
    showMandatoryPasswordChangeScreen(cleanEmail);
    return;
  }

  const workspaceKey = (acctEntry && acctEntry.isTeamUser && acctEntry.ownerEmail)
    ? normalizeEmail(acctEntry.ownerEmail)
    : cleanEmail;

  state.activeEmail = cleanEmail;
  state.activeMobile = cleanEmail;
  state.workspaceKey = workspaceKey;
  state.authProvider = provider || 'email';
  state.pendingPasswordChangeEmail = '';
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ email: cleanEmail, provider: state.authProvider }));
  loadUserData(workspaceKey);
  state.subscriptionError = '';
  state.subscriptionSuccess = '';
  const urlParams = (typeof window !== 'undefined' && window.location)
    ? new URLSearchParams(window.location.search || '')
    : null;
  const urlHash = (typeof window !== 'undefined' && window.location)
    ? String(window.location.hash || '').replace(/^#/, '').toLowerCase()
    : '';
  const requestedBookingView =
    (urlParams && ['booking', 'bookings', 'new-booking', 'booking-form'].includes((urlParams.get('section') || urlParams.get('view') || '').toLowerCase())) ||
    ['booking', 'bookings', 'new-booking', 'booking-form'].includes(urlHash);

  if (!hasActiveSubscriptionAccess()) {
    state.selectedSection = 'SUBSCRIPTION';
  } else if (requestedBookingView) {
    state.selectedSection = 'BOOKING_HISTORY';
    state.isFormOpen = true;
    state.editingBookingId = null;
  } else if (state.selectedSection === 'SUBSCRIPTION') {
    state.selectedSection = 'DASHBOARD';
  }
  const forceView = document.getElementById('force-password-view');
  if (forceView) forceView.style.display = 'none';
  document.getElementById('auth-view').style.display = 'none';
  document.getElementById('app-view').style.display = 'flex';
  renderApp();
  syncSavedDataToMasterAdmin();
}

function completeMobileLogin(identifier) {
  completeAccountLogin(identifier, 'email');
}

function signOutAccount() {
  if (window.FleetCrmCloudSync) {
    window.FleetCrmCloudSync.signOutCloud();
  }
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  state.activeEmail = '';
  state.activeMobile = '';
  state.workspaceKey = '';
  state.cloudUid = '';
  state.cloudMode = false;
  state.pendingRemoteRender = false;
  state.cloudSyncStatus = { mode: 'local_only', hasPendingWrites: false, isFromCache: false, migratedCount: 0, lastError: '' };
  state.pendingPasswordChangeEmail = '';
  state.authProvider = 'email';
  state.subscription = null;
  state.subscriptionError = '';
  state.subscriptionSuccess = '';
  const forceView = document.getElementById('force-password-view');
  if (forceView) {
    forceView.style.display = 'none';
    forceView.innerHTML = '';
  }
  closeMobileSidebar();
  document.getElementById('app-view').style.display = 'none';
  document.getElementById('auth-view').style.display = 'flex';
  const pwdEl = document.getElementById('auth-password');
  if (pwdEl) pwdEl.value = '';
}

function signOutMobile() {
  signOutAccount();
}

function openResetPasswordModal() {
  const currentEmail = document.getElementById('auth-email')?.value || '';
  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">EMAIL PASSWORD RESET</div>
        <div class="modal-title">Reset Password</div>
      </div>
      <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <form onsubmit="submitPasswordReset(event)">
      <div class="modal-body-scroll">
        <div class="step-card">
          <div class="step-card-body">
            <div class="field-group">
              <label class="field-label">Registered Email Address</label>
              <div class="input-box">
                <span class="input-icon">&#9993;</span>
                <input type="email" id="reset-email" value="${escapeHtml(currentEmail)}" placeholder="name@company.com" required />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label">New Password (min 6 chars)</label>
              <div class="input-box">
                <input type="password" id="reset-new-pwd" placeholder="Enter new password" required />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label">Confirm New Password</label>
              <div class="input-box">
                <input type="password" id="reset-confirm-pwd" placeholder="Confirm new password" required />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer-bar">
        <button type="submit" class="btn-save-green">Update Password</button>
        <button type="button" class="btn-cancel-outline" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

async function submitPasswordReset(e) {
  e.preventDefault();
  const email = normalizeEmail(document.getElementById('reset-email').value);
  const newPwd = document.getElementById('reset-new-pwd').value;
  const confirmPwd = document.getElementById('reset-confirm-pwd').value;
  const accounts = getAccounts();
  if (!isValidEmail(email) || !accounts[email]) {
    alert('Email address is not registered.');
    return;
  }
  if (newPwd.length < 6 || newPwd !== confirmPwd) {
    alert('Passwords must match and be at least 6 characters.');
    return;
  }
  const salt = generateWebSalt();
  const hash = await hashWebPassword(salt, newPwd);
  const existing = accounts[email] || {};
  accounts[email] = { ...existing, salt, hash, provider: 'email', mustChangePassword: false };
  saveAccounts(accounts);
  closeModal();
  switchAuthTab('login');
  document.getElementById('auth-email').value = email;
  showAuthAlert(`Password updated for ${email}. Please login.`, 'success');
}

/* ==========================================================================
   LOCAL USER DATA PERSISTENCE (SCOPED PER LOGGED-IN ACCOUNT EMAIL)
   ========================================================================== */
function loadUserData(accountKey) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DATA_PREFIX + accountKey);
    if (!raw) {
      state.bookings = [];
      state.drivers = [];
      state.vehicles = [];
      state.leads = [];
      state.customers = [];
      state.payments = [];
      state.teamUsers = [];
      state.storageFiles = [];
      state.subscription = null;
      state.companyRegistration = null;
      return;
    }
    const parsed = JSON.parse(raw);
    state.bookings = parsed.bookings || [];
    state.drivers = parsed.drivers || [];
    state.vehicles = parsed.vehicles || [];
    state.leads = parsed.leads || [];
    state.customers = parsed.customers || [];
    state.payments = parsed.payments || [];
    state.teamUsers = Array.isArray(parsed.teamUsers) ? parsed.teamUsers : [];
    state.storageFiles = Array.isArray(parsed.storageFiles) ? parsed.storageFiles : [];
    state.subscription = parsed.subscription || null;
    state.companyRegistration = parsed.companyRegistration || null;
    if (state.companyRegistration && state.companyRegistration.selectedPlanId) {
      state.selectedSubscriptionPlanId = state.companyRegistration.selectedPlanId;
    } else if (state.subscription && SUBSCRIPTION_PLANS.some(p => p.id === state.subscription.planId)) {
      state.selectedSubscriptionPlanId = state.subscription.planId;
    }
    if (state.companyRegistration && state.companyRegistration.paymentMethod) {
      state.selectedPaymentMethod = state.companyRegistration.paymentMethod;
    }
    state.settings = parsed.settings || { agencyName: '', agencyGstin: '', defaultGstPercent: 5 };
    state.activeFormGstRate = Number(state.settings.defaultGstPercent) || 0;
  } catch (_) {}
}

function saveUserData() {
  const key = state.workspaceKey || state.activeEmail || state.activeMobile;
  if (!key) return;
  persistLocalCacheOnly();
  if (state.cloudMode && state.cloudUid && window.FleetCrmCloudSync) {
    window.FleetCrmCloudSync.syncStateDiff(state);
  }
  syncSavedDataToMasterAdmin();
}

let masterAdminSyncTimer = null;
function buildWebStorageTelemetryPayload() {
  const customerDataBytes = (state.customers || []).reduce(
    (sum, c) => sum + measureUtf8ByteLength(c),
    0
  );

  const sanitizedDrivers = (state.drivers || []).map(drv => {
    const { uploadedDocs, ...rest } = drv || {};
    const docRefs = Array.isArray(uploadedDocs)
      ? uploadedDocs.map(({ dataUrl, ...meta }) => meta)
      : [];
    return { ...rest, uploadedDocs: docRefs };
  });
  const sanitizedReg = state.companyRegistration
    ? (() => {
        const { companyLogoDataUrl, ...rest } = state.companyRegistration;
        return rest;
      })()
    : null;

  const otherDbBytes =
    measureUtf8ByteLength(state.vehicles || []) +
    measureUtf8ByteLength(sanitizedDrivers) +
    measureUtf8ByteLength(state.leads || []) +
    measureUtf8ByteLength(state.payments || []) +
    measureUtf8ByteLength(state.teamUsers || []) +
    measureUtf8ByteLength(state.settings || {}) +
    (sanitizedReg ? measureUtf8ByteLength(sanitizedReg) : 0);

  const fileMap = new Map();
  const addUniqueFile = (item) => {
    if (!item || !item.file_key) return;
    const key = String(item.file_key).trim();
    const sizeBytes = Math.max(0, Math.round(Number(item.size_bytes || 0)));
    if (!key || sizeBytes <= 0) return;
    if (!fileMap.has(key)) {
      fileMap.set(key, { ...item, file_key: key, size_bytes: sizeBytes });
    }
  };

  (Array.isArray(state.storageFiles) ? state.storageFiles : []).forEach((f, idx) => {
    addUniqueFile({
      file_key: String(f.fileKey || `stored-file:${idx}`),
      booking_ref: String(f.bookingRef || '').trim(),
      file_name: String(f.fileName || 'Document.pdf'),
      file_category: String(f.category || 'pdf'),
      mime_type: String(f.mimeType || 'application/pdf'),
      size_bytes: Number(f.sizeBytes || 0),
      source: String(f.source || 'web_crm_pdf'),
      uploaded_at: f.uploadedAt || new Date().toISOString()
    });
  });

  (state.drivers || []).forEach((drv, dIdx) => {
    const docs = Array.isArray(drv && drv.uploadedDocs) ? drv.uploadedDocs : [];
    docs.forEach((doc, docIdx) => {
      const exactBytes = Number(doc.sizeBytes || 0) > 0
        ? Number(doc.sizeBytes)
        : (doc.dataUrl ? measureDataUrlByteSize(doc.dataUrl) : Math.max(0, Math.round(Number(doc.sizeKb || 0) * 1024)));
      const mime = String(doc.mimeType || '').toLowerCase();
      const name = String(doc.fileName || doc.docLabel || 'driver_document');
      const isPdf = mime.includes('pdf') || /\.pdf$/i.test(name);
      const isOther = mime.startsWith('image/') && String(doc.docKey || '').toLowerCase() === 'selfie';
      addUniqueFile({
        file_key: `driver-doc:${drv.id || dIdx}:${doc.id || docIdx}`,
        booking_ref: '',
        file_name: name,
        file_category: isPdf ? 'pdf' : (isOther ? 'other_file' : 'document'),
        mime_type: doc.mimeType || '',
        size_bytes: exactBytes,
        source: 'web_crm_driver_doc',
        uploaded_at: doc.uploadedAt || new Date().toISOString()
      });
    });
  });

  if (state.companyRegistration && state.companyRegistration.companyLogoDataUrl) {
    const logoBytes = measureDataUrlByteSize(state.companyRegistration.companyLogoDataUrl);
    if (logoBytes > 0) {
      addUniqueFile({
        file_key: 'company-logo',
        booking_ref: '',
        file_name: state.companyRegistration.companyLogoName || 'company_logo.png',
        file_category: 'other_file',
        mime_type: 'image/png',
        size_bytes: logoBytes,
        source: 'web_crm_logo',
        uploaded_at: state.companyRegistration.registeredAt
          ? new Date(Number(state.companyRegistration.registeredAt)).toISOString()
          : new Date().toISOString()
      });
    }
  }

  return {
    storage: {
      customer_data_bytes: customerDataBytes,
      other_db_bytes: otherDbBytes
    },
    storage_files: Array.from(fileMap.values())
  };
}

function syncSavedDataToMasterAdmin() {
  const reg = state.companyRegistration || null;
  const email = ((reg && reg.businessEmail) || state.activeEmail || '').trim().toLowerCase();
  if (!email || !email.includes('@')) return;
  if (masterAdminSyncTimer) clearTimeout(masterAdminSyncTimer);
  masterAdminSyncTimer = setTimeout(() => {
    try {
      const bookingsPayload = (state.bookings || []).map((b, idx) => {
        const bookingDate = b.tripDate || new Date().toISOString().slice(0, 10);
        return {
          ref: String(b.id || `WEB-${idx + 1}`),
          customer_name: b.customerName || 'Customer',
          route: [b.pickupLocation, b.dropLocation].filter(Boolean).join(' -> ') || b.tripPackage || 'Trip',
          amount_inr: Number(b.totalAmount || b.baseAmount || 0),
          status: b.tripStatus || 'Active',
          booking_date: bookingDate,
          data_size_bytes: measureUtf8ByteLength(b)
        };
      });

      const telemetry = buildWebStorageTelemetryPayload();
      const firstCustomerPhone = (reg && reg.mobileNumber) || (state.customers || []).find(c => c.phone)?.phone || '';
      const resolvedCompany = (reg && reg.companyName) || (state.settings && state.settings.agencyName) || '';
      const resolvedOwner = (reg && reg.ownerName) || resolvedCompany || email.split('@')[0];
      const resolvedGstin = (reg && reg.gstin) || (state.settings && state.settings.agencyGstin) || '';
      const addrParts = [reg && reg.companyAddress, reg && reg.cityState, resolvedGstin ? `GSTIN: ${resolvedGstin}` : ''].filter(Boolean);
      const subPayload = state.subscription ? {
        plan_id: state.subscription.planId || '',
        plan_name: state.subscription.planName || '',
        price_inr: Number(state.subscription.priceInr || 0),
        is_trial: Boolean(state.subscription.isTrial),
        coupon_code: state.subscription.couponCode || '',
        activated_at: Number(state.subscription.activatedAt || Date.now()),
        expires_at: Number(state.subscription.expiresAt || Date.now())
      } : null;

      fetch('/api/sync/crm-snapshot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          source: 'travel_crm_website',
          full_sync: true,
          email,
          owner_name: resolvedOwner,
          company_name: resolvedCompany,
          mobile_number: firstCustomerPhone,
          address: addrParts.join(' | '),
          subscription: subPayload,
          bookings: bookingsPayload,
          storage: telemetry.storage,
          storage_files: telemetry.storage_files,
          stats: {
            bookings_count: (state.bookings || []).length,
            customers_count: (state.customers || []).length,
            vehicles_count: (state.vehicles || []).length,
            drivers_count: (state.drivers || []).length,
            leads_count: (state.leads || []).length,
            payments_count: (state.payments || []).length
          }
        })
      }).catch(() => {});
    } catch (_) {}
  }, 500);
}

function hasActiveSubscriptionAccess() {
  return !!(state.subscription && Number(state.subscription.expiresAt) > Date.now());
}

function formatSubscriptionRemaining(expiresAt) {
  const diff = Number(expiresAt) - Date.now();
  if (diff <= 0) return 'Expired';
  const totalMinutes = Math.floor(diff / (60 * 1000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;
  if (days >= 1) return `${days}d ${hours}h remaining`;
  if (hours >= 1) return `${hours}h ${mins}m remaining`;
  return `${Math.max(1, mins)}m remaining`;
}

function formatSubscriptionExpiryDate(expiresAt) {
  try {
    const d = new Date(Number(expiresAt));
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (_) {
    return '';
  }
}

function applyTrialCoupon(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('sub-coupon-input');
  const code = (input ? input.value : '').trim();
  if (!code) {
    state.subscriptionError = 'Please enter coupon code Demo1day to activate your 1-day free trial.';
    state.subscriptionSuccess = '';
    renderApp();
    return;
  }
  if (code.toLowerCase() !== TRIAL_COUPON_CODE.toLowerCase()) {
    state.subscriptionError = 'Invalid coupon code. Enter Demo1day to unlock your 1-day free trial.';
    state.subscriptionSuccess = '';
    renderApp();
    return;
  }
  const now = Date.now();
  state.subscription = {
    planId: 'TRIAL_1_DAY',
    planName: '1-Day Free Trial (Demo1day)',
    priceInr: 0,
    isTrial: true,
    couponCode: TRIAL_COUPON_CODE,
    activatedAt: now,
    expiresAt: now + ONE_DAY_MS
  };
  state.subscriptionError = '';
  state.subscriptionSuccess = '1-Day Free Trial activated with coupon Demo1day! You now have full SaaS platform access for 24 hours.';
  saveUserData();
  state.selectedSection = 'DASHBOARD';
  renderApp();
}

function selectSubscriptionPlanForRegistration(planId, shouldScroll) {
  const plan = SUBSCRIPTION_PLANS.find(p => p.id === planId);
  if (!plan) return;
  state.selectedSubscriptionPlanId = plan.id;
  state.companyRegistrationError = '';
  state.subscriptionError = '';
  state.subscriptionSuccess = `${plan.name} (₹${plan.priceInr}) selected. Complete the Company Registration Form below and click Register & Pay.`;
  renderApp();
  if (shouldScroll) {
    const formCard = document.getElementById('company-registration-form-card');
    if (formCard && typeof formCard.scrollIntoView === 'function') {
      formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

function selectRegistrationPaymentMethod(method) {
  state.selectedPaymentMethod = method || 'UPI';
  renderApp();
}

function handleCompanyLogoUpload(prefix, inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    const rawDataUrl = String((ev && ev.target && ev.target.result) || '');
    if (!rawDataUrl.startsWith('data:image/')) return;
    const applyLogoDataUrl = (finalUrl) => {
      const hidden = document.getElementById(`${prefix}-logo-data`);
      if (hidden) hidden.value = finalUrl;
      const preview = document.getElementById(`${prefix}-logo-preview`);
      if (preview) {
        preview.innerHTML = `<img src="${finalUrl}" alt="Company Logo" style="width:100%;height:100%;object-fit:cover;border-radius:12px;display:block;" />`;
      }
      const removeBtn = document.getElementById(`${prefix}-logo-remove-btn`);
      if (removeBtn) removeBtn.style.display = 'inline-flex';
    };
    if (typeof Image !== 'undefined' && typeof document !== 'undefined') {
      const img = new Image();
      img.onload = function() {
        try {
          const maxDim = 240;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            applyLogoDataUrl(canvas.toDataURL('image/png'));
            return;
          }
        } catch (_) {}
        applyLogoDataUrl(rawDataUrl);
      };
      img.onerror = function() { applyLogoDataUrl(rawDataUrl); };
      img.src = rawDataUrl;
    } else {
      applyLogoDataUrl(rawDataUrl);
    }
  };
  reader.readAsDataURL(file);
}

function removeCompanyLogo(prefix) {
  const hidden = document.getElementById(`${prefix}-logo-data`);
  if (hidden) hidden.value = '';
  const fileInput = document.getElementById(`${prefix}-logo-file`);
  if (fileInput) fileInput.value = '';
  const preview = document.getElementById(`${prefix}-logo-preview`);
  if (preview) {
    preview.innerHTML = `<div style="text-align:center;color:#0F766E;font-size:11px;font-weight:700;">&#128247;<br/>Logo</div>`;
  }
  const removeBtn = document.getElementById(`${prefix}-logo-remove-btn`);
  if (removeBtn) removeBtn.style.display = 'none';
}

function updateInvoicePrefixPreview(prefix) {
  const inp = document.getElementById(`${prefix}-invoice-prefix`);
  const prevEl = document.getElementById(`${prefix}-invoice-preview`);
  if (!inp || !prevEl) return;
  const cleaned = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);
  if (inp.value !== cleaned) inp.value = cleaned;
  const yr = new Date().getFullYear();
  prevEl.textContent = `${cleaned || 'INV'}-${yr}-1001`;
}

function selectRegistrationGstRate(prefix, rate) {
  const hidden = document.getElementById(`${prefix}-gst-slab`);
  if (hidden) hidden.value = String(rate);
  const holder = document.getElementById(`${prefix}-gst-tabs-holder`);
  if (holder) {
    holder.innerHTML = [0, 5, 12, 18].map(r => {
      const active = Number(rate) === r;
      return `
        <button
          type="button"
          onclick="selectRegistrationGstRate('${prefix}', ${r})"
          style="flex:1; min-width:64px; padding:9px 10px; border-radius:10px; cursor:pointer; font-weight:800; font-size:12.5px; border:1.5px solid ${active ? '#D97706' : '#FDE68A'}; background:${active ? '#D97706' : '#FFFBEB'}; color:${active ? '#FFFFFF' : '#92400E'};"
        >GST ${r}%</button>
      `;
    }).join('');
  }
}

function collectTravelCompanyRegistrationFromDom(prefix) {
  const val = (id) => String((document.getElementById(`${prefix}-${id}`) || {}).value || '').trim();
  const companyName = val('company-name');
  const businessType = val('business-type') || 'Tours & Travels';
  const fleetSize = val('fleet-size').replace(/\D/g, '').slice(0, 5);
  const website = val('website');
  const ownerName = val('owner-name');
  const ownerDesignation = val('owner-designation') || 'Proprietor';
  const ownerPhone = val('owner-phone');
  const companyAddress = val('company-address');
  const city = val('city');
  const stateName = val('state');
  const pincode = val('pincode').replace(/\D/g, '').slice(0, 6);
  const cityState = [city, stateName].filter(Boolean).join(', ');
  const mobileNumber = val('mobile-number');
  const alternatePhone = val('alternate-phone');
  const businessEmail = val('business-email');
  const whatsappNumber = val('whatsapp-number');
  const gstin = val('gstin').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
  const panNumber = val('pan-number').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  const defaultGstPercent = Math.max(0, Math.min(28, Number(val('gst-slab')) || 0));
  const invoicePrefix = val('invoice-prefix').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);
  const companyLogoDataUrl = val('logo-data');

  const digits = mobileNumber.replace(/\D/g, '');
  let err = '';
  if (!companyName) err = 'Please enter your Travel Agency / Company Name.';
  else if (!ownerName) err = 'Please enter the Owner Full Name.';
  else if (!companyAddress) err = 'Please enter your Office Street Address.';
  else if (!city) err = 'Please enter your Office City.';
  else if (!stateName) err = 'Please enter your Office State.';
  else if (digits.length < 10) err = 'Please enter a valid 10-digit Primary Contact Number.';
  else if (!businessEmail || !businessEmail.includes('@') || !businessEmail.includes('.')) err = 'Please enter a valid Business Email Address.';
  else if (!invoicePrefix) err = 'Please enter an Invoice Prefix (e.g. INV, RT, STC).';

  return {
    error: err,
    data: {
      companyName,
      businessType,
      fleetSize,
      website,
      ownerName,
      ownerDesignation,
      ownerPhone,
      companyAddress,
      city,
      state: stateName,
      pincode,
      cityState,
      mobileNumber,
      alternatePhone,
      businessEmail,
      whatsappNumber,
      gstin,
      panNumber,
      defaultGstPercent,
      invoicePrefix: invoicePrefix || 'INV',
      companyLogoDataUrl
    }
  };
}

function submitCompanyRegistrationAndPay(e) {
  if (e) e.preventDefault();
  const collected = collectTravelCompanyRegistrationFromDom('reg');
  const planId = state.selectedSubscriptionPlanId || SUBSCRIPTION_PLANS[0].id;
  const paymentMethod = state.selectedPaymentMethod || 'UPI';

  if (collected.error) {
    state.companyRegistrationError = collected.error;
    state.subscriptionSuccess = '';
    renderApp();
    return;
  }

  const plan = SUBSCRIPTION_PLANS.find(p => p.id === planId) || SUBSCRIPTION_PLANS[0];
  const now = Date.now();
  const data = collected.data;
  state.companyRegistration = {
    ...data,
    paymentMethod,
    selectedPlanId: plan.id,
    registeredAt: now
  };
  state.settings = {
    ...(state.settings || { defaultGstPercent: 5 }),
    agencyName: data.companyName,
    agencyGstin: data.gstin,
    defaultGstPercent: data.defaultGstPercent
  };
  state.activeFormGstRate = data.defaultGstPercent;
  state.subscription = {
    planId: plan.id,
    planName: plan.name,
    priceInr: plan.priceInr,
    isTrial: false,
    couponCode: '',
    activatedAt: now,
    expiresAt: now + plan.durationDays * ONE_DAY_MS
  };
  state.companyRegistrationError = '';
  state.subscriptionError = '';
  state.subscriptionSuccess = `Travel Company "${data.companyName}" registered and ${plan.name} (₹${plan.priceInr}) paid via ${paymentMethod}!`;
  saveUserData();
  state.selectedSection = 'DASHBOARD';
  renderApp();
}

function activateSubscriptionPlan(planId) {
  selectSubscriptionPlanForRegistration(planId, true);
}

function showStatusBanner() {
  const banner = document.getElementById('status-banner');
  if (banner) banner.style.display = 'none';
}

function hideStatusBanner() {
  const banner = document.getElementById('status-banner');
  if (banner) banner.style.display = 'none';
}

function closeMobileSidebar() {
  const sb = document.getElementById('crm-sidebar');
  const bd = document.getElementById('mobile-sidebar-backdrop');
  if (sb) sb.classList.remove('mobile-open');
  if (bd) bd.classList.remove('open');
  if (document.body) document.body.classList.remove('mobile-drawer-open');
}

function toggleMobileSidebar() {
  const sb = document.getElementById('crm-sidebar');
  const bd = document.getElementById('mobile-sidebar-backdrop');
  if (!sb) return;
  const isCompact = window.innerWidth <= 900 && !document.body.classList.contains('desktop-webpage-mode');
  if (isCompact) {
    const shouldOpen = !sb.classList.contains('mobile-open');
    if (shouldOpen) {
      renderSidebar();
      sb.scrollTop = 0;
    }
    sb.classList.toggle('mobile-open', shouldOpen);
    if (bd) bd.classList.toggle('open', shouldOpen);
    document.body.classList.toggle('mobile-drawer-open', shouldOpen);
  } else {
    sb.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function selectSection(sectionId) {
  closeMobileSidebar();
  if (!hasActiveSubscriptionAccess() && sectionId !== 'SUBSCRIPTION') {
    state.selectedSection = 'SUBSCRIPTION';
    state.subscriptionError = 'Platform access is locked. Enter coupon code Demo1day for a 1-day free trial or choose a subscription plan below.';
    state.isFormOpen = false;
    closeModal();
    renderApp();
    return;
  }
  state.selectedSection = sectionId;
  state.subscriptionError = '';
  state.isFormOpen = false;
  state.editingBookingId = null;
  state.editingTripExpenseId = null;
  state.editingPaymentId = null;
  state.editingLeadId = null;
  state.editingVehicleId = null;
  state.editingDriverId = null;
  state.editingCustomerId = null;
  closeModal();
  renderApp();
}

function closeInlineForm() {
  state.isFormOpen = false;
  state.editingBookingId = null;
  state.editingTripExpenseId = null;
  state.editingPaymentId = null;
  state.editingLeadId = null;
  state.editingVehicleId = null;
  state.editingDriverId = null;
  state.editingCustomerId = null;
  renderApp();
}

function resetEditingStateAndFocusForm() {
  state.isFormOpen = true;
  state.editingBookingId = null;
  state.editingTripExpenseId = null;
  state.editingPaymentId = null;
  state.editingLeadId = null;
  state.editingVehicleId = null;
  state.editingDriverId = null;
  state.editingCustomerId = null;
  renderApp();
  const formCard = document.querySelector('.cab-booking-dark-card, .inline-webpage-form-card');
  if (formCard) {
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = formCard.querySelector('input');
    if (firstInput) firstInput.focus();
  }
}

/* ==========================================================================
   MAIN RENDERING ENGINE (SIDEBAR ON LEFT + ACTIVE FORM ON RIGHT SIDE)
   ========================================================================== */
function renderApp() {
  if (!hasActiveSubscriptionAccess() && state.selectedSection !== 'SUBSCRIPTION') {
    state.selectedSection = 'SUBSCRIPTION';
  }
  renderSidebar();
  const isDashboard = state.selectedSection === 'DASHBOARD';
  const companyName = getResolvedCompanyName();
  document.getElementById('module-wave-backdrop').style.display = isDashboard ? 'none' : 'block';
  const topHeadingEl = document.getElementById('dashboard-top-heading');
  if (topHeadingEl) {
    topHeadingEl.style.display = isDashboard ? 'block' : 'none';
    topHeadingEl.innerHTML = companyName
      ? `<span>Dashboard View</span> <span id="dashboard-view-company-name" class="dashboard-view-company-pill" style="display:block; font-size:14px; font-weight:800; color:#0A66EE; margin-top:2px;">${escapeHtml(companyName)}</span>`
      : 'Dashboard View';
  }
  document.getElementById('module-top-car-icon').style.display = isDashboard ? 'none' : 'block';
  renderCloudSyncStatusBadge();

  const container = document.getElementById('section-content');
  let sectionHtml = '';
  switch (state.selectedSection) {
    case 'DASHBOARD':
      sectionHtml = renderDashboardSection();
      break;
    case 'LEADS':
      sectionHtml = renderLeadsSection();
      break;
    case 'BOOKING_HISTORY':
      sectionHtml = renderBookingHistorySection();
      break;
    case 'INVOICES_BILLING':
      sectionHtml = renderInvoicesSection();
      break;
    case 'GST_TAX':
      sectionHtml = renderGstTaxSection();
      break;
    case 'VEHICLES_MAINTENANCE':
      sectionHtml = renderVehiclesSection();
      break;
    case 'DRIVER_ROSTER':
      sectionHtml = renderDriversSection();
      break;
    case 'TRIP_EXPENSES':
      sectionHtml = renderTripExpensesSection();
      break;
    case 'PAYMENTS':
      sectionHtml = renderPaymentsSection();
      break;
    case 'CUSTOMERS_ACCOUNTS':
      sectionHtml = renderCustomersSection();
      break;
    case 'USER_ROLES':
      sectionHtml = renderSettingsSection();
      break;
    case 'REPORTS_EXPORT':
      sectionHtml = renderReportsSection();
      break;
    case 'ACCOUNTS':
      sectionHtml = renderAccountsSection();
      break;
    case 'SUBSCRIPTION':
      sectionHtml = renderSubscriptionSection();
      break;
    case 'SYSTEM_SETTINGS':
      sectionHtml = renderSettingsSection();
      break;
  }
  const reminderBannerHtml = hasActiveSubscriptionAccess() ? renderLeadAlarmBannersHtml() : '';
  container.innerHTML = reminderBannerHtml + sectionHtml;
}

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav-container');
  const isLocked = !hasActiveSubscriptionAccess();
  const companyName = getResolvedCompanyName();
  const companyBrandHtml = companyName
    ? `
      <div id="sidebar-company-badge" class="sidebar-company-badge" style="margin:0 0 10px 0; padding:10px 12px; border-radius:12px; background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.24);">
        <div class="sidebar-company-badge-title" style="color:#FFFFFF; font-size:13.5px; font-weight:800; line-height:1.3; word-break:break-word;">${escapeHtml(companyName)}</div>
        <div class="sidebar-company-badge-sub" style="color:#BAE6FD; font-size:10px; font-weight:700; margin-top:2px;">Dashboard Overview</div>
      </div>
    `
    : '';
  const mobileLogoutHtml = `
    <button type="button" class="sidebar-mobile-logout-btn" onclick="signOutAccount()">
      <span>&#8618;</span>
      <span>Sign Out</span>
    </button>
  `;
  nav.innerHTML = companyBrandHtml + SECTIONS.map((sec, idx) => {
    const isSelected = state.selectedSection === sec.id || (sec.id === 'SYSTEM_SETTINGS' && state.selectedSection === 'USER_ROLES');
    let badge = '';
    if (isLocked && sec.id !== 'SUBSCRIPTION') {
      badge = `<span style="margin-left:auto; font-size:12px; opacity:0.65;" title="Locked until trial or subscription is active">&#128274;</span>`;
    } else if (sec.id === 'DRIVER_ROSTER' && state.drivers.length > 0) {
      badge = `<span class="sidebar-badge">${state.drivers.length}</span>`;
    }
    return `
      <button class="sidebar-nav-item ${isSelected ? 'active' : ''}" onclick="selectSection('${sec.id}')">
        <span class="sidebar-nav-icon" style="color:${isSelected ? '#FFFFFF' : sec.tint};">${sec.icon}</span>
        <span>${sec.title}</span>
        ${badge}
      </button>
      ${idx < SECTIONS.length - 1 && !isSelected ? '<div class="sidebar-divider"></div>' : ''}
    `;
  }).join('') + mobileLogoutHtml;
}

function renderModuleHeader(title, actionLabel, onActionClickJs) {
  const actionBtn = actionLabel
    ? `<button class="module-primary-action-btn" onclick="${onActionClickJs}"><span>&#43;</span> <span>${actionLabel}</span></button>`
    : '';
  return `
    <div class="module-header-row">
      <div class="module-header-left">
        <button class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <h2 class="module-header-title">${title}</h2>
      </div>
      ${actionBtn}
    </div>
  `;
}

/* ==========================================================================
   1. DASHBOARD OVERVIEW (12 VIBRANT GRADIENT WAVE KPI CARDS)
   ========================================================================== */
function renderDashboardSection() {
  const totalBookingsCount = state.bookings.length;
  const completedBookingsCount = state.bookings.filter(b => b.tripStatus === 'Completed').length;
  const canceledTripsCount = state.bookings.filter(b => b.tripStatus === 'Cancelled').length;
  const valid = state.bookings.filter(b => b.tripStatus !== 'Cancelled');
  const today = todayDdMmYyyy();
  const todaysRevenue = valid
    .filter(b => b.tripDate === today && b.paymentStatus === 'Paid')
    .reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
  const monthlyRevenue = valid
    .filter(b => b.paymentStatus === 'Paid')
    .reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
  const dashSummary = computeCategoryFinancialSummaryWeb(
    valid,
    state.payments || [],
    state.vehicles || [],
    state.bookings || []
  );
  const totalRevenue = dashSummary.totalTripRevenue;
  const pendingRevenue = dashSummary.pendingRevenue;
  const totalGst = dashSummary.totalGstCollected;
  const totalExpenses = dashSummary.totalExpenses;
  const netProfit = dashSummary.netProfit;

  const kpis = [
    {
      title: 'Leads', value: state.leads.length, sub: 'Inquiries pipeline', badge: 'Leads →', section: 'LEADS',
      grad: 'linear-gradient(135deg,#D97706,#F59E0B,#FBBF24)', icon: '&#128222;',
      mBg: '#FEF7E0', mColor: '#B45309',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="5.6" y1="5.6" x2="9.2" y2="9.2"/><line x1="14.8" y1="14.8" x2="18.4" y2="18.4"/><line x1="18.4" y1="5.6" x2="14.8" y2="9.2"/><line x1="9.2" y1="14.8" x2="5.6" y2="18.4"/></svg>'
    },
    {
      title: 'Totals Bookings', value: totalBookingsCount, sub: 'Saved bookings', badge: 'Open →', section: 'BOOKING_HISTORY',
      grad: 'linear-gradient(135deg,#0058DF,#008BF8,#29B6F6)', icon: '&#128197;',
      mBg: '#EAF4FF', mColor: '#0A66EE',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"><path d="M5 3.5a.5.5 0 0 1 .8-.4l1.7 1.3 1.5-1.3a.5.5 0 0 1 .7 0l1.5 1.3 1.6-1.3a.5.5 0 0 1 .7 0l1.5 1.3 1.7-1.3a.5.5 0 0 1 .8.4v17a.5.5 0 0 1-.8.4l-1.7-1.3-1.5 1.3a.5.5 0 0 1-.7 0l-1.5-1.3-1.6 1.3a.5.5 0 0 1-.7 0L7.5 19.6 5.8 20.9a.5.5 0 0 1-.8-.4v-17Zm3.5 4.5h7v1.8h-7V8Zm0 3.3h7v1.8h-7v-1.8Zm0 3.3h5v1.8h-5v-1.8Z"/></svg>'
    },
    {
      title: 'Completed Bookings', value: completedBookingsCount, sub: 'Finished trips', badge: 'Completed →', section: 'BOOKING_HISTORY',
      grad: 'linear-gradient(135deg,#128822,#28BC29,#4ADE80)', icon: '&#9989;',
      mBg: '#ECFDF3', mColor: '#16A34A',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="12" r="10"/><path d="M7.6 12.4l2.9 2.9 5.9-6.2" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      title: 'Canceled Trips', value: canceledTripsCount, sub: 'Cancelled bookings', badge: 'Canceled →', section: 'BOOKING_HISTORY',
      grad: 'linear-gradient(135deg,#C8194E,#EE426B,#FB7185)', icon: '&#10060;',
      mBg: '#FFF1F2', mColor: '#DC2626',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="12" r="10"/><path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round"/></svg>'
    },
    { title: 'Total Drivers', value: state.drivers.length, sub: 'Active drivers', badge: 'Drivers →', section: 'DRIVER_ROSTER', grad: 'linear-gradient(135deg,#5A14D1,#833CE2,#A265F2)', icon: '&#129706;', mobileHide: true },
    { title: 'Total Vehicles', value: state.vehicles.length, sub: 'Registered vehicles', badge: 'Fleet →', section: 'VEHICLES_MAINTENANCE', grad: 'linear-gradient(135deg,#E56700,#F69608,#FFC115)', icon: '&#128663;', mobileHide: true },
    {
      title: 'Total Customers', value: state.customers.length, sub: 'Saved clients', badge: 'Customers →', section: 'CUSTOMERS_ACCOUNTS',
      grad: 'linear-gradient(135deg,#007590,#00A8C6,#22D3EE)', icon: '&#128101;',
      mBg: '#ECFEFF', mColor: '#0E7490',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="9.2" cy="8.5" r="3.1"/><path d="M3.2 18.2c0-2.9 2.7-4.9 6-4.9s6 2 6 4.9v.8h-12v-.8Z"/><circle cx="16.4" cy="9.4" r="2.4"/><path d="M16.2 13.7c2.7 0 4.6 1.5 4.6 3.8v1.5h-4.1c0-2-.5-3.7-1.6-5.2.3-.1.7-.1 1.1-.1Z"/></svg>'
    },
    {
      title: 'Todays Revenue', value: formatInr(todaysRevenue), sub: today, badge: 'Revenue →', section: 'REPORTS_EXPORT',
      grad: 'linear-gradient(135deg,#005AE0,#0099F7,#38BDF8)', icon: '&#128176;',
      mBg: '#EAF5FF', mColor: '#0A66EE',
      mSvg: '<span style="font-size:23px; font-weight:900; line-height:1;">&#8377;</span>'
    },
    {
      title: 'Monthly Revenue', value: formatInr(monthlyRevenue), sub: 'Collected inflows', badge: 'Monthly →', section: 'REPORTS_EXPORT',
      grad: 'linear-gradient(135deg,#6512D6,#9338EA,#C084FC)', icon: '&#128200;',
      mBg: '#F3EEFF', mColor: '#7C3AED',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 16 9 10 13 14 21 6"/><polyline points="16 6 21 6 21 11"/></svg>'
    },
    {
      title: 'Pending Payment', value: formatInr(pendingRevenue), sub: 'Receivables', badge: 'Payments →', section: 'PAYMENTS',
      grad: 'linear-gradient(135deg,#E53A24,#F55D3B,#FF8A65)', icon: '&#9203;',
      mBg: '#FEF7E0', mColor: '#D97706',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 22a2.2 2.2 0 0 0 2.15-1.7h-4.3A2.2 2.2 0 0 0 12 22Zm6.5-5.2V11c0-3.4-2-6.1-5.2-6.8V3.5a1.3 1.3 0 0 0-2.6 0v.7C7.5 4.9 5.5 7.6 5.5 11v5.8L4 18.3v.9h16v-.9l-1.5-1.5Z"/></svg>'
    },
    {
      title: 'Net Profit', value: formatInr(netProfit), sub: 'After all expenses & GST', badge: 'Profit →', section: 'REPORTS_EXPORT',
      grad: 'linear-gradient(135deg,#0D9B5C,#10B981,#4ADE80)', icon: '&#128184;',
      mBg: '#ECFDF5', mColor: '#059669',
      mSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 16 9 10 13 14 21 6"/><polyline points="16 6 21 6 21 11"/></svg>'
    },
    {
      title: 'Gst Details', value: formatInr(totalGst), sub: 'Tax (' + (state.settings.defaultGstPercent || 0) + '% Slab)', badge: 'GST Tab →', section: 'GST_TAX',
      grad: 'linear-gradient(135deg,#158228,#2AB034,#4ADE80)', icon: '&#37;',
      mBg: '#ECFDF3', mColor: '#158228',
      mSvg: '<span style="font-size:21px; font-weight:900; line-height:1;">&#37;</span>'
    }
  ];

  const kpiCardsHtml = kpis.map(k => `
    <div class="kpi-wave-card ${k.mobileHide ? 'kpi-mobile-hide' : ''}" style="background:${k.grad};" onclick="selectSection('${k.section}')">
      <div class="kpi-card-top">
        <span class="kpi-card-title">${k.title}</span>
        <span class="kpi-icon-badge" style="color:#0A66EE;">${k.icon}</span>
      </div>
      <div class="kpi-card-value-row">
        <div class="kpi-card-value">${k.value}</div>
        ${k.mSvg ? `<span class="kpi-mobile-icon-tile" style="background:${k.mBg}; color:${k.mColor};" aria-hidden="true">${k.mSvg}</span>` : ''}
      </div>
      <div class="kpi-card-bottom">
        <span class="kpi-subtext">${k.sub}</span>
        <span class="kpi-pill">${k.badge}</span>
      </div>
    </div>
  `).join('');

  const filteredBookings = valid;
  const filteredGross = totalRevenue;
  const filteredRealized = dashSummary.realizedRevenue;
  const filteredPending = pendingRevenue;
  const filteredGst = totalGst;
  const filteredTotalExp = totalExpenses;
  const filteredOutflows = filteredGst + filteredTotalExp;
  const filteredNetCashflow = netProfit;

  const safeDiv = filteredGross > 0 ? filteredGross : 1;
  const paidPct = filteredGross > 0 ? Math.min(100, Math.round((filteredRealized / safeDiv) * 100)) : 0;
  const pendingPct = filteredGross > 0 ? Math.min(100, Math.round((filteredPending / safeDiv) * 100)) : 0;
  const outflowPct = filteredGross > 0 ? Math.min(100, Math.round((filteredOutflows / safeDiv) * 100)) : 0;
  const netMarginPct = filteredGross > 0 ? Math.round((filteredNetCashflow / safeDiv) * 100) : 0;

  // Fleet Category Revenue Breakdown Bars
  const fleetCategories = [
    { label: 'Sedan Cabs', match: b => b.vehicleCategory === 'Sedan' || b.vehicleCategory === 'Sedans', color: '#0A66EE' },
    { label: 'Compact SUVs', match: b => b.vehicleCategory === 'Compact SUVs', color: '#0EA5E9' },
    { label: 'SUV Cabs', match: b => b.vehicleCategory === 'SUVs', color: '#8B5CF6' },
    { label: 'Tourist Travellers', match: b => b.vehicleCategory === 'Tourist Travellers', color: '#10B981' }
  ];
  const fleetBarsHtml = fleetCategories.map(fc => {
    const items = filteredBookings.filter(fc.match);
    const amt = items.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const pct = filteredGross > 0 ? Math.min(100, Math.round((amt / safeDiv) * 100)) : 0;
    return `
      <div class="rcm-bar-row">
        <div class="rcm-bar-meta">
          <span>${fc.label} <span style="color:var(--text-secondary);">(${items.length} Trips)</span></span>
          <span>${formatInr(amt)} (${pct}%)</span>
        </div>
        <div class="rcm-bar-track">
          <div class="rcm-bar-fill" style="width:${Math.max(pct, amt > 0 ? 6 : 0)}%; background:${fc.color};"></div>
        </div>
      </div>
    `;
  }).join('');

  // Payment Channel Cashflow Split Bars
  const paymentChannels = [
    { label: 'UPI Transfers', ch: 'UPI', color: '#16A34A' },
    { label: 'Cash Collections', ch: 'Cash', color: '#0A66EE' },
    { label: 'Bank Transfer (NEFT/IMPS)', ch: 'Bank Transfer', color: '#7C3AED' },
    { label: 'Corporate Credit', ch: 'Corporate Credit', color: '#F59E0B' }
  ];
  const channelBarsHtml = paymentChannels.map(pc => {
    const items = filteredBookings.filter(b => b.paymentChannel === pc.ch);
    const amt = items.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const pct = filteredGross > 0 ? Math.min(100, Math.round((amt / safeDiv) * 100)) : 0;
    return `
      <div class="rcm-bar-row">
        <div class="rcm-bar-meta">
          <span>${pc.label} <span style="color:var(--text-secondary);">(${items.length} Trips)</span></span>
          <span>${formatInr(amt)} (${pct}%)</span>
        </div>
        <div class="rcm-bar-track">
          <div class="rcm-bar-fill" style="width:${Math.max(pct, amt > 0 ? 6 : 0)}%; background:${pc.color};"></div>
        </div>
      </div>
    `;
  }).join('');

  const reportHtml = renderRevenuePerformanceReportHtml(valid, state.vehicles || [], state.payments || [], today);
  return `
    <div class="kpi-grid">${kpiCardsHtml}</div>
    ${reportHtml}
  `;
}

function parseReportDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  const parts = s.split(/[-/]/);
  if (parts.length !== 3) return null;
  let d, m, y;
  if (parts[0].length === 4) {
    y = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10);
    d = parseInt(parts[2], 10);
  } else {
    d = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10);
    y = parseInt(parts[2], 10);
  }
  if (!d || !m || !y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7; // Mon=0..Sun=6
  return { d, m, y, dow };
}

function formatCompactInrWeb(amount, shortSuffix) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  const absVal = Math.abs(num);
  if (absVal >= 10000000) {
    return `${sign}₹${(absVal / 10000000).toFixed(2)} ${shortSuffix ? 'Cr' : 'Crore'}`;
  }
  if (absVal >= 100000) {
    const l = absVal / 100000;
    return `${sign}₹${l >= 10 ? l.toFixed(1) : l.toFixed(2)} ${shortSuffix ? 'L' : 'Lakh'}`;
  }
  return formatInr(num);
}

function formatBarInrWeb(amount) {
  const absVal = Math.abs(Number(amount) || 0);
  if (absVal >= 10000000) return `₹${(absVal / 10000000).toFixed(2)}Cr`;
  if (absVal >= 100000) return `₹${(absVal / 100000).toFixed(1)}L`;
  if (absVal >= 1000) return `₹${(absVal / 1000).toFixed(1)}K`;
  return `₹${absVal}`;
}

function getBookingTripExpensesTotal(b) {
  if (!b) return 0;
  return Math.max(0, Number(b.fuelExpense) || 0)
    + Math.max(0, Number(b.driverBata) || 0)
    + Math.max(0, Number(b.tollExpense) || 0)
    + Math.max(0, Number(b.parkingExpense) || 0)
    + Math.max(0, Number(b.otherExpense) || 0);
}

function buildWebExpenseSlices(summary) {
  const tripAmt = summary.totalTripExpenses;
  const emiAmt = summary.emiExpenses;
  const otherPayAmt = summary.otherPaymentsTotal;
  const operAmt = summary.operationalExpensesTotal;
  const total = tripAmt + emiAmt + otherPayAmt + operAmt;
  const pct = v => (total > 0 ? Math.round((v / total) * 100) : 0);

  return [
    { label: 'Trip Expenses', amount: tripAmt, pct: pct(tripAmt), color: '#EA580C' },
    { label: 'EMI Payments', amount: emiAmt, pct: pct(emiAmt), color: '#7C3AED' },
    { label: 'Other Payments', amount: otherPayAmt, pct: pct(otherPayAmt), color: '#1D63B8' },
    { label: 'Operational Exp.', amount: operAmt, pct: pct(operAmt), color: '#0D9488' }
  ];
}

function renderRevenuePerformanceReportHtml(validBookings, vehicles, payments, todayStr) {
  const now = new Date();
  const td = parseReportDate(todayStr) || { d: now.getDate(), m: now.getMonth() + 1, y: now.getFullYear(), dow: (now.getDay() + 6) % 7 };
  const bDates = validBookings.map(b => ({ b, dt: parseReportDate(b.tripDate) }));
  const pDates = (payments || []).map(p => ({ p, dt: parseReportDate(p.paymentDate) }));
  const overallSummary = computeCategoryFinancialSummaryWeb(validBookings, payments || [], vehicles || [], state.bookings || validBookings);

  const calcMargin = (net, rev) => (rev > 0 ? ((net / rev) * 100).toFixed(1) : '0.0');
  const calcGrowth = (curr, prev) => {
    const val = prev > 0 ? ((curr - prev) / prev) * 100 : (curr > 0 ? 100 : 0);
    return `${val > 0 ? '+' : ''}${val.toFixed(1)}%`;
  };
  const miniCatLine = s =>
    `Trip: ${formatCompactInrWeb(s.totalTripExpenses, true)} • EMI: ${formatCompactInrWeb(s.emiExpenses, true)} • Other Pay: ${formatCompactInrWeb(s.otherPaymentsTotal, true)} • Oper: ${formatCompactInrWeb(s.operationalExpensesTotal, true)}`;

  // Daily (strict category engine)
  const dailyB = bDates.filter(x => x.dt && x.dt.d === td.d && x.dt.m === td.m && x.dt.y === td.y).map(x => x.b);
  const dailyP = pDates.filter(x => x.dt && x.dt.d === td.d && x.dt.m === td.m && x.dt.y === td.y).map(x => x.p);
  const dailyV = (vehicles || []).filter(v => {
    const sd = parseReportDate(v.serviceDate);
    return sd && sd.d === td.d && sd.m === td.m && sd.y === td.y;
  });
  const dailySummary = computeCategoryFinancialSummaryWeb(dailyB, dailyP, dailyV, state.bookings || validBookings);
  const dailyRev = dailySummary.totalTripRevenue;
  const dailyExp = dailySummary.totalExpenses;
  const dailyNet = dailySummary.netProfit;
  const prevDay = new Date(td.y, td.m - 1, td.d - 1);
  const prevDayRev = bDates.filter(x => x.dt && x.dt.d === prevDay.getDate() && x.dt.m === prevDay.getMonth() + 1 && x.dt.y === prevDay.getFullYear())
    .reduce((s, x) => s + (Number(x.b.totalAmount) || 0), 0);
  const dailyOutstation = dailyB.filter(b => /outstation|round/i.test(b.tripPackage || '') || (Number(b.distanceKm) || 0) >= 80).length;
  const dailyLocal = Math.max(0, dailyB.length - dailyOutstation);

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const daySums = [0, 0, 0, 0, 0, 0, 0];
  bDates.forEach(x => { if (x.dt && x.dt.y === td.y && x.dt.m === td.m) daySums[x.dt.dow] += (Number(x.b.totalAmount) || 0); });
  if (daySums.every(v => v === 0)) {
    bDates.forEach(x => { if (x.dt) daySums[x.dt.dow] += (Number(x.b.totalAmount) || 0); });
  }
  const maxDayRev = Math.max(1, ...daySums);
  const dailyBarsHtml = dayNames.map((name, i) => {
    const val = daySums[i];
    const hPct = val > 0 ? Math.max(16, Math.round((val / maxDayRev) * 100)) : 8;
    const color = val > 0 ? (i === 4 || i === 5 ? '#389891' : '#76BDB7') : '#E5EDF2';
    return `
      <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:86px;">
        <div style="font-size:9px; font-weight:700; color:#1E293B; margin-bottom:3px;">${val > 0 ? formatBarInrWeb(val) : '0'}</div>
        <div style="width:74%; height:${Math.round(hPct * 0.54)}px; background:${color}; border-radius:4px 4px 0 0;"></div>
        <div style="font-size:10px; color:#475569; margin-top:4px;">${name}</div>
      </div>
    `;
  }).join('');

  const dailySlices = buildWebExpenseSlices(dailySummary);
  const dailyExpBarsHtml = dailySlices.map(sl => `
    <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
      <span style="width:94px; font-size:11px; color:#334155; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${sl.label}</span>
      <div style="flex:1; height:10px; background:#E5EDF2; border-radius:999px; overflow:hidden;">
        <div style="width:${sl.pct > 0 ? Math.max(8, sl.pct) : 0}%; height:100%; background:${sl.color}; border-radius:999px;"></div>
      </div>
      <span style="min-width:74px; text-align:right; font-size:10.5px; font-weight:800; color:#0F172A;">${formatCompactInrWeb(sl.amount, true)} (${sl.pct}%)</span>
    </div>
  `).join('');

  // Monthly (strict category engine)
  const monthlyB = bDates.filter(x => x.dt && x.dt.m === td.m && x.dt.y === td.y).map(x => x.b);
  const monthlyP = pDates.filter(x => x.dt && x.dt.m === td.m && x.dt.y === td.y).map(x => x.p);
  const monthlyV = (vehicles || []).filter(v => {
    const sd = parseReportDate(v.serviceDate);
    return sd && sd.m === td.m && sd.y === td.y;
  });
  const monthlySummary = computeCategoryFinancialSummaryWeb(monthlyB, monthlyP, monthlyV, state.bookings || validBookings);
  const monthlyRev = monthlySummary.totalTripRevenue;
  const monthlyExp = monthlySummary.totalExpenses;
  const monthlyNet = monthlySummary.netProfit;
  const prevMo = new Date(td.y, td.m - 2, 1);
  const prevMoRev = bDates.filter(x => x.dt && x.dt.m === prevMo.getMonth() + 1 && x.dt.y === prevMo.getFullYear())
    .reduce((s, x) => s + (Number(x.b.totalAmount) || 0), 0);
  const monthlyAvgDay = Math.round(monthlyB.length / Math.max(1, td.d));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthSums = Array(12).fill(0);
  bDates.forEach(x => { if (x.dt && x.dt.y === td.y) monthSums[x.dt.m - 1] += (Number(x.b.totalAmount) || 0); });
  const maxMoRev = Math.max(1, ...monthSums);
  let peakMoIdx = -1;
  monthSums.forEach((val, idx) => {
    if (val > 0 && (peakMoIdx === -1 || val > monthSums[peakMoIdx])) peakMoIdx = idx;
  });
  const moSvgW = 300, moSvgH = 74;
  const moPoints = monthSums.map((val, i) => {
    const x = i * (moSvgW / 12) + (moSvgW / 24);
    const bh = val > 0 ? Math.max(8, (val / maxMoRev) * 58) : 4;
    const y = moSvgH - bh;
    return { x, y, bh, val, i };
  });
  const moBarsSvg = moPoints.map(pt => {
    const fill = pt.val <= 0 ? '#E5EDF2' : (pt.i === peakMoIdx ? '#67BFA6' : (pt.i === 11 ? '#6D9FD4' : '#A9C7E8'));
    return `<rect x="${(pt.x - 7).toFixed(1)}" y="${pt.y.toFixed(1)}" width="14" height="${pt.bh.toFixed(1)}" rx="2.5" fill="${fill}" />`;
  }).join('');
  const moPolyline = moPoints.map(pt => `${pt.x.toFixed(1)},${Math.max(8, pt.y).toFixed(1)}`).join(' ');
  const moDotsSvg = moPoints.map(pt =>
    `<circle cx="${pt.x.toFixed(1)}" cy="${Math.max(8, pt.y).toFixed(1)}" r="2.6" fill="#285685" />`
  ).join('');

  const monthlySlices = buildWebExpenseSlices(monthlySummary);
  const pieTotal = monthlySlices.reduce((s, x) => s + x.amount, 0);
  let pieAcc = 0;
  const pieGradientStops = pieTotal > 0
    ? monthlySlices.map(sl => {
        const start = (pieAcc / pieTotal) * 100;
        pieAcc += sl.amount;
        const end = (pieAcc / pieTotal) * 100;
        return `${sl.color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
      }).join(', ')
    : '#E5EDF2 0% 100%';
  const pieLegendHtml = monthlySlices.map(sl => `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11px; font-weight:700; color:#1E293B; margin-bottom:4px;">
      <span style="display:flex; align-items:center; gap:6px;"><span style="width:9px; height:9px; border-radius:50%; background:${sl.color}; display:inline-block;"></span>${sl.label}</span>
      <span>${formatCompactInrWeb(sl.amount, true)} (${sl.pct}%)</span>
    </div>
  `).join('');

  // Yearly (strict category engine)
  const yearlyB = bDates.filter(x => !x.dt || x.dt.y === td.y).map(x => x.b);
  const yearlyP = pDates.filter(x => !x.dt || x.dt.y === td.y).map(x => x.p);
  const yearlySummary = computeCategoryFinancialSummaryWeb(yearlyB, yearlyP, vehicles || [], state.bookings || validBookings);
  const yearlyRev = yearlySummary.totalTripRevenue;
  const yearlyExp = yearlySummary.totalExpenses;
  const yearlyNet = yearlySummary.netProfit;
  const prevYrRev = bDates.filter(x => x.dt && x.dt.y === td.y - 1).reduce((s, x) => s + (Number(x.b.totalAmount) || 0), 0);

  let segOut = 0, segAir = 0, segLoc = 0, segCorp = 0;
  yearlyB.forEach(b => {
    const amt = Number(b.totalAmount) || 0;
    const pkg = (b.tripPackage || '').toLowerCase();
    const rt = `${b.pickupLocation || ''} ${b.dropLocation || ''}`.toLowerCase();
    if (pkg.includes('outstation') || pkg.includes('round') || (Number(b.distanceKm) || 0) >= 80) segOut += amt;
    else if (rt.includes('airport') || pkg.includes('drop')) segAir += amt;
    else if ((b.companyName || '').trim() || /tourist/i.test(b.vehicleCategory || '')) segCorp += amt;
    else segLoc += amt;
  });
  const segTotal = segOut + segAir + segLoc + segCorp;
  const maxSeg = Math.max(1, segOut, segAir, segLoc, segCorp);
  const segList = [
    { label: 'Intercity Outstation', amt: segOut, color: '#28527A', darkText: false },
    { label: 'Airport Transfers', amt: segAir, color: '#4981B2', darkText: false },
    { label: 'Local Rentals', amt: segLoc, color: '#83B1D3', darkText: false },
    { label: 'Corporate / Tours', amt: segCorp, color: '#BBD2E4', darkText: true }
  ];
  const segBarsHtml = segList.map(sg => {
    const pct = segTotal > 0 ? Math.round((sg.amt / segTotal) * 100) : 0;
    const hPx = sg.amt > 0 ? Math.max(20, Math.round((sg.amt / maxSeg) * 56)) : 12;
    const txtColor = (sg.amt <= 0 || sg.darkText) ? '#1E293B' : '#FFFFFF';
    return `
      <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:102px;">
        <div style="font-size:9.5px; font-weight:800; color:#0F172A; margin-bottom:3px;">${formatBarInrWeb(sg.amt)}</div>
        <div style="width:80%; height:${hPx}px; background:${sg.amt > 0 ? sg.color : '#E5EDF2'}; border-radius:5px 5px 0 0; display:flex; align-items:center; justify-content:center; color:${txtColor}; font-size:10px; font-weight:800;">${pct}%</div>
        <div style="font-size:9px; color:#475569; text-align:center; margin-top:4px; line-height:1.15;">${sg.label}</div>
      </div>
    `;
  }).join('');

  // YoY Quarterly Trend SVG (Emerald Green)
  const qSums = [0, 0, 0, 0];
  bDates.forEach(x => { if (x.dt && x.dt.y === td.y) qSums[Math.floor((x.dt.m - 1) / 3)] += (Number(x.b.totalAmount) || 0); });
  const yoyPts = [
    { label: 'Prev Yr', val: prevYrRev },
    { label: 'Q1', val: qSums[0] },
    { label: 'Q2', val: qSums[1] },
    { label: 'Q3', val: qSums[2] },
    { label: 'Q4', val: qSums[3] }
  ];
  const maxYoy = Math.max(1, ...yoyPts.map(p => p.val));
  const yoyW = 240, yoyH = 68;
  const yoyCoords = yoyPts.map((pt, idx) => {
    const x = 14 + idx * ((yoyW - 28) / 4);
    const y = pt.val > 0 ? (yoyH - 10 - (pt.val / maxYoy) * 46) : (yoyH - 10);
    return { x, y, label: pt.label };
  });
  const yoyLine = yoyCoords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const yoyArea = `${yoyCoords[0].x.toFixed(1)},${yoyH - 6} ${yoyLine} ${yoyCoords[yoyCoords.length - 1].x.toFixed(1)},${yoyH - 6}`;
  const yoyDots = yoyCoords.map(c => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#1D9A6C" stroke="#FFF" stroke-width="1.5" />`).join('');

  const metricBox = (icon, tint, cardBg, cardBorder, title, value, sub) => `
    <div style="background:${cardBg}; border:1px solid ${cardBorder}; border-radius:12px; padding:12px; display:flex; align-items:center; gap:10px;">
      <div style="width:40px; height:40px; border-radius:10px; background:${tint}1F; color:${tint}; display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0;">${icon}</div>
      <div style="min-width:0;">
        <div style="font-size:11.5px; color:#334155; font-weight:600;">${title}</div>
        <div style="font-size:18px; font-weight:800; color:#0F172A; line-height:1.2;">${value}</div>
        <div style="font-size:10.5px; color:#475569; margin-top:2px;">${sub}</div>
      </div>
    </div>
  `;

  const profitBox = (title, value, margin, cardBg, cardBorder, marginLabel = 'Margin') => `
    <div style="background:${cardBg}; border:1px solid ${cardBorder}; border-radius:12px; padding:16px 12px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;">
      <div style="font-size:12.5px; font-weight:700; color:#1E293B;">${title}</div>
      <div style="font-size:25px; font-weight:800; color:#0F172A; margin:6px 0 4px;">${value}</div>
      <div style="font-size:12px; font-weight:600; color:#475569;">(${margin}% ${marginLabel})</div>
    </div>
  `;

  const bandHeader = (icon, title, pillBg, accentColor) => `
    <div style="display:flex; align-items:center; background:${pillBg}73;">
      <div style="background:${pillBg}; padding:10px 16px; border-radius:0 0 14px 0; color:#0F172A; font-weight:800; font-size:13px; letter-spacing:0.2px; display:flex; align-items:center; gap:8px;">
        <span style="color:${accentColor};">${icon}</span>
        <span>${title}</span>
      </div>
      <div style="flex:1; height:3.5px; background:${accentColor}; border-radius:999px; margin:0 14px 0 10px;"></div>
    </div>
  `;

  const otherPaymentCatChipsHtml = overallSummary.otherPaymentCategoryBreakdown.length === 0
    ? '<span style="font-size:11px; color:#64748B;">No other payment entries recorded yet.</span>'
    : overallSummary.otherPaymentCategoryBreakdown.map(pc => `
        <span style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:8px; background:#EFF6FF; border:1px solid #BFDBFE; font-size:11px; font-weight:700; color:#1E40AF;">
          ${escapeHtml(pc.category)} (${pc.count}): <strong>${formatInr(pc.amount)}</strong>
        </span>
      `).join('');

  const categoryBreakdownCardHtml = `
    <div class="crm-white-card" style="padding:0; overflow:hidden; border:1.5px solid #CBD9F3;">
      ${bandHeader('&#128202;', 'CATEGORY-WISE TRAVEL REVENUE PERFORMANCE BREAKDOWN (8 SEPARATE TOTALS)', '#E8F1FD', '#1D63B8')}
      <div style="padding:16px;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:10px; margin-bottom:14px;">
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:#1E40AF;">Total Trip Revenue</div>
            <div style="font-size:19px; font-weight:900; color:#0F172A; margin-top:3px;">${formatInr(overallSummary.totalTripRevenue)}</div>
            <div style="font-size:10.5px; color:#475569; margin-top:2px;">${overallSummary.validBookingsCount} Trips &bull; Paid: ${formatCompactInrWeb(overallSummary.realizedRevenue, true)}</div>
          </div>
          <div style="background:#FFF7ED; border:1px solid #FDBA74; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:#C2410C;">A. Total Trip Expenses</div>
            <div style="font-size:19px; font-weight:900; color:#EA580C; margin-top:3px;">${formatInr(overallSummary.totalTripExpenses)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">Trip Form Only (Toll, Bata, Park, Fuel, Other)</div>
          </div>
          <div style="background:#F5F3FF; border:1px solid #DDD6FE; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:#6D28D9;">B1. Total EMI Expenses</div>
            <div style="font-size:19px; font-weight:900; color:#7C3AED; margin-top:3px;">${formatInr(overallSummary.emiExpenses)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">${overallSummary.emiCount} EMI Entries</div>
          </div>
          <div style="background:#EEF2FF; border:1px solid #C7D2FE; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:#3730A3;">B2. Total Other Payments</div>
            <div style="font-size:19px; font-weight:900; color:#1D63B8; margin-top:3px;">${formatInr(overallSummary.otherPaymentsTotal)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">${overallSummary.otherPaymentsCount} Payment Entries</div>
          </div>
          <div style="background:#F0FDFA; border:1px solid #99F6E4; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:#0F766E;">B3. Total Operational Expenses</div>
            <div style="font-size:19px; font-weight:900; color:#0D9488; margin-top:3px;">${formatInr(overallSummary.operationalExpensesTotal)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">Vehicle, Maint, Office/Business &amp; Other</div>
          </div>
          <div style="background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:800; color:#334155;">B. Total Other Expenses</div>
            <div style="font-size:19px; font-weight:900; color:#0F172A; margin-top:3px;">${formatInr(overallSummary.totalOtherExpenses)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">EMI + Other Payments + Operational</div>
          </div>
          <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:800; color:#B91C1C;">Grand Total Expenses</div>
            <div style="font-size:19px; font-weight:900; color:#DC2626; margin-top:3px;">${formatInr(overallSummary.grandTotalExpenses)}</div>
            <div style="font-size:10.5px; color:#64748B; margin-top:2px;">Trip Expenses + Other Expenses</div>
          </div>
          <div style="background:${overallSummary.netProfit >= 0 ? '#ECFDF5' : '#FEF2F2'}; border:1.5px solid ${overallSummary.netProfit >= 0 ? '#6EE7B7' : '#FCA5A5'}; border-radius:12px; padding:12px;">
            <div style="font-size:11px; font-weight:800; color:${overallSummary.netProfit >= 0 ? '#047857' : '#B91C1C'};">Net Profit</div>
            <div style="font-size:19px; font-weight:900; color:${overallSummary.netProfit >= 0 ? '#059669' : '#DC2626'}; margin-top:3px;">${formatInr(overallSummary.netProfit)}</div>
            <div style="font-size:10.5px; color:#475569; margin-top:2px;">Margin: ${calcMargin(overallSummary.netProfit, overallSummary.totalTripRevenue)}%${overallSummary.totalGstCollected > 0 ? ` &bull; GST: ${formatCompactInrWeb(overallSummary.totalGstCollected, true)}` : ''}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
          <div style="background:#FFFBF5; border:1px solid #FED7AA; border-radius:10px; padding:12px;">
            <div style="font-size:12px; font-weight:800; color:#C2410C; margin-bottom:8px;">A. Trip Expenses Breakdown (Trip Form Amounts Only)</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <span style="padding:4px 9px; border-radius:8px; background:#FFEDD5; font-size:11px; font-weight:700; color:#9A3412;">Toll Gate: <strong>${formatInr(overallSummary.tripExpenses.tollGate)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#FFEDD5; font-size:11px; font-weight:700; color:#9A3412;">Driver Bata: <strong>${formatInr(overallSummary.tripExpenses.driverBata)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#FFEDD5; font-size:11px; font-weight:700; color:#9A3412;">Parking: <strong>${formatInr(overallSummary.tripExpenses.parking)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#FFEDD5; font-size:11px; font-weight:700; color:#9A3412;">Fuel: <strong>${formatInr(overallSummary.tripExpenses.fuel)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#FFEDD5; font-size:11px; font-weight:700; color:#9A3412;">Other Trip: <strong>${formatInr(overallSummary.tripExpenses.otherTrip)}</strong></span>
            </div>
          </div>
          <div style="background:#F0FDFA; border:1px solid #99F6E4; border-radius:10px; padding:12px;">
            <div style="font-size:12px; font-weight:800; color:#0F766E; margin-bottom:8px;">B. Operational Expenses Sub-Categories</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <span style="padding:4px 9px; border-radius:8px; background:#CCFBF1; font-size:11px; font-weight:700; color:#115E59;">Vehicle (${overallSummary.vehicleExpensesCount}): <strong>${formatInr(overallSummary.vehicleExpenses)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#CCFBF1; font-size:11px; font-weight:700; color:#115E59;">Maintenance (${overallSummary.maintenanceTotalCount}): <strong>${formatInr(overallSummary.maintenanceExpensesTotal)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#CCFBF1; font-size:11px; font-weight:700; color:#115E59;">Office/Business (${overallSummary.officeBusinessCount}): <strong>${formatInr(overallSummary.officeBusinessExpenses)}</strong></span>
              <span style="padding:4px 9px; border-radius:8px; background:#CCFBF1; font-size:11px; font-weight:700; color:#115E59;">Other Oper. (${overallSummary.otherOperationalCount}): <strong>${formatInr(overallSummary.otherOperationalExpenses)}</strong></span>
            </div>
            <div style="font-size:11px; font-weight:700; color:#1D63B8; margin-top:8px; margin-bottom:4px;">Other Payments Breakdown:</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">${otherPaymentCatChipsHtml}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  return `
    <div id="revenue-performance-report" style="display:flex; flex-direction:column; gap:16px; margin-top:16px;">
      <!-- Report Header -->
      <div class="crm-white-card" style="padding:16px 18px; border:1px solid #DCE5EC; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div>
          <div style="font-size:18px; font-weight:900; color:#0F172A; letter-spacing:0.3px; line-height:1.25;">
            DAILY, MONTHLY &amp; YEARLY TRAVEL REVENUE &amp; PERFORMANCE REPORT
          </div>
          <div style="font-size:12px; color:#475569; margin-top:4px; font-weight:600;">
            Category-Wise Travel Business Financial Analytics &bull; Zero Expense Mixing &bull; FY ${td.y}
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <div style="width:42px; height:42px; border-radius:11px; background:#EEF5FC; border:1px solid #D6E6F5; display:flex; align-items:center; justify-content:center; font-size:20px;">&#128652;</div>
          <div style="width:42px; height:42px; border-radius:11px; background:#E7F7F0; border:1px solid #BBE7D4; display:flex; align-items:center; justify-content:center; font-size:20px;">&#128200;</div>
        </div>
      </div>

      ${categoryBreakdownCardHtml}

      <!-- 1) DAILY BAND (Mint-Teal) -->
      <div class="crm-white-card" style="padding:0; overflow:hidden; border:1px solid #DCE5EC;">
        ${bandHeader('&#128197;', '1) DAILY BOOKINGS, REVENUE &amp; EXPENSES', '#E3F4F1', '#349890')}
        <div style="padding:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
            ${metricBox('&#128652;', '#349890', '#F2F8F8', '#DFECEB', 'Daily Bookings', `${dailyB.length} Trips`, `Growth: ${calcGrowth(dailyRev, prevDayRev)} &bull; Local: ${dailyLocal}, Outstation: ${dailyOutstation}`)}
            ${metricBox('&#8377;', '#349890', '#F2F8F8', '#DFECEB', 'Daily Revenue', formatCompactInrWeb(dailyRev, false), 'Gross fare earnings')}
            ${metricBox('&#129534;', '#349890', '#F2F8F8', '#DFECEB', 'Daily Expenses', formatCompactInrWeb(dailyExp, false), miniCatLine(dailySummary))}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:12px;">
            ${profitBox('Daily Net Profit:', formatCompactInrWeb(dailyNet, false), calcMargin(dailyNet, dailyRev), '#EEF6F6', '#DFECEB', 'Margin')}
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:8px;">Daily Revenue Trend (Mon - Sun)</div>
              <div style="display:flex; gap:4px; align-items:flex-end;">${dailyBarsHtml}</div>
            </div>
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:8px;">Daily Expenses by Category:</div>
              ${dailyExpBarsHtml}
            </div>
          </div>
        </div>
      </div>

      <!-- 2) MONTHLY BAND (Ice-Blue) -->
      <div class="crm-white-card" style="padding:0; overflow:hidden; border:1px solid #DCE5EC;">
        ${bandHeader('&#128198;', '2) MONTHLY BOOKINGS, REVENUE &amp; EXPENSES', '#E4EFFA', '#4480B8')}
        <div style="padding:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
            ${metricBox('&#128205;', '#4480B8', '#F2F6FB', '#DFEAF5', 'Monthly Bookings', `${monthlyB.length} Trips`, `${calcGrowth(monthlyRev, prevMoRev)} MoM &bull; Avg ${monthlyAvgDay} / day`)}
            ${metricBox('&#128202;', '#4480B8', '#F2F6FB', '#DFEAF5', 'Monthly Revenue', formatCompactInrWeb(monthlyRev, false), 'Avg. monthly gross')}
            ${metricBox('&#128188;', '#4480B8', '#F2F6FB', '#DFEAF5', 'Monthly Expenses', formatCompactInrWeb(monthlyExp, false), miniCatLine(monthlySummary))}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:12px;">
            ${profitBox('Monthly Net Profit:', formatCompactInrWeb(monthlyNet, false), calcMargin(monthlyNet, monthlyRev), '#EEF4FA', '#DFEAF5', 'Margin')}
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:6px;">Monthly Revenue &amp; Booking Trend</div>
              <svg viewBox="0 0 ${moSvgW} ${moSvgH}" style="width:100%; height:74px; display:block;">
                ${moBarsSvg}
                <polyline fill="none" stroke="#285685" stroke-width="2.2" points="${moPolyline}" />
                ${moDotsSvg}
              </svg>
              <div style="display:flex; justify-content:space-between; font-size:8.5px; color:#475569; margin-top:3px;">
                ${monthNames.map(m => `<span>${m}</span>`).join('')}
              </div>
            </div>
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:10px;">Monthly Expense Share by Category</div>
              <div style="display:flex; align-items:center; gap:14px;">
                <div style="width:76px; height:76px; border-radius:50%; background:conic-gradient(${pieGradientStops}); border:2px solid #FFFFFF; box-shadow:0 0 0 1px #DCE5EC; flex-shrink:0;"></div>
                <div style="flex:1;">${pieLegendHtml}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 3) YEARLY BAND + COMPARISON TABLE (Mint-Emerald) -->
      <div class="crm-white-card" style="padding:0; overflow:hidden; border:1px solid #DCE5EC;">
        ${bandHeader('&#128200;', '3) YEARLY BOOKINGS, REVENUE &amp; EXPENSES', '#E2F5EC', '#1D9A6C')}
        <div style="padding:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
            ${metricBox('&#127941;', '#1D9A6C', '#F1F8F5', '#DDF0E7', 'Yearly Bookings', `${yearlyB.length} Trips`, `${calcGrowth(yearlyRev, prevYrRev)} YoY &bull; Outstation &amp; Local`)}
            ${metricBox('&#127942;', '#1D9A6C', '#F1F8F5', '#DDF0E7', 'Yearly Revenue', formatCompactInrWeb(yearlyRev, false), 'Total gross travel earnings')}
            ${metricBox('&#128188;', '#DF6B52', '#F1F8F5', '#DDF0E7', 'Yearly Expenses', formatCompactInrWeb(yearlyExp, false), miniCatLine(yearlySummary))}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:12px;">
            ${profitBox('Yearly Net Profit:', formatCompactInrWeb(yearlyNet, false), calcMargin(yearlyNet, yearlyRev), '#EEF7F3', '#DDF0E7', 'Net Margin')}
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:8px;">Yearly Travel Segment Revenue</div>
              <div style="display:flex; gap:6px; align-items:flex-end;">${segBarsHtml}</div>
            </div>
            <div style="background:#FFF; border:1px solid #DCE5EC; border-radius:12px; padding:12px;">
              <div style="font-size:12px; font-weight:800; color:#0F172A; margin-bottom:8px;">Annual YoY Revenue Growth: ${calcGrowth(yearlyRev, prevYrRev)}</div>
              <svg viewBox="0 0 ${yoyW} ${yoyH}" style="width:100%; height:68px; display:block;">
                <polygon points="${yoyArea}" fill="rgba(29,154,108,0.16)" />
                <polyline fill="none" stroke="#1D9A6C" stroke-width="2.8" stroke-linecap="round" points="${yoyLine}" />
                ${yoyDots}
              </svg>
              <div style="display:flex; justify-content:space-between; font-size:9.5px; color:#475569; margin-top:3px;">
                ${yoyPts.map(p => `<span>${p.label}</span>`).join('')}
              </div>
            </div>
          </div>

          <!-- Summary Table -->
          <div style="margin-top:16px; overflow-x:auto; border:1px solid #DCE5EC; border-radius:10px;">
            <table style="width:100%; border-collapse:collapse; font-size:12px; min-width:540px;">
              <thead>
                <tr style="background:#EDF2F7; color:#0F172A; border-bottom:1px solid #DCE5EC;">
                  <th style="text-align:left; padding:10px 12px; font-weight:800;">Period / Metric</th>
                  <th style="text-align:center; padding:10px 8px; font-weight:800;">Bookings (Trips)</th>
                  <th style="text-align:center; padding:10px 8px; font-weight:800;">Revenue (&#8377;)</th>
                  <th style="text-align:center; padding:10px 8px; font-weight:800;">Expenses (&#8377;)</th>
                  <th style="text-align:center; padding:10px 8px; font-weight:800;">Net Profit (&#8377;)</th>
                  <th style="text-align:center; padding:10px 8px; font-weight:800;">Growth Rate</th>
                </tr>
              </thead>
              <tbody>
                <tr style="background:#FFFFFF; border-bottom:1px solid #DCE5EC;">
                  <td style="padding:10px 12px; font-weight:700; color:#0F172A;">Daily Average</td>
                  <td style="text-align:center; padding:10px 8px;">${dailyB.length}</td>
                  <td style="text-align:center; padding:10px 8px;">${formatCompactInrWeb(dailyRev, true)}</td>
                  <td style="text-align:center; padding:10px 8px;">${formatCompactInrWeb(dailyExp, true)}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700; color:#0F172A;">${formatCompactInrWeb(dailyNet, true)}</td>
                  <td style="text-align:center; padding:10px 8px;">${calcGrowth(dailyRev, prevDayRev)}</td>
                </tr>
                <tr style="background:#F2F6FB; border-bottom:1px solid #DCE5EC;">
                  <td style="padding:10px 12px; font-weight:700; color:#0F172A;">Monthly Average</td>
                  <td style="text-align:center; padding:10px 8px;">${monthlyB.length}</td>
                  <td style="text-align:center; padding:10px 8px;">${formatCompactInrWeb(monthlyRev, true)}</td>
                  <td style="text-align:center; padding:10px 8px;">${formatCompactInrWeb(monthlyExp, true)}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700; color:#0F172A;">${formatCompactInrWeb(monthlyNet, true)}</td>
                  <td style="text-align:center; padding:10px 8px;">${calcGrowth(monthlyRev, prevMoRev)}</td>
                </tr>
                <tr style="background:#EEF7F3;">
                  <td style="padding:10px 12px; font-weight:800; color:#0F172A;">Yearly Total</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700;">${yearlyB.length}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700;">${formatCompactInrWeb(yearlyRev, true)}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700;">${formatCompactInrWeb(yearlyExp, true)}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:800; color:#0F172A;">${formatCompactInrWeb(yearlyNet, true)}</td>
                  <td style="text-align:center; padding:10px 8px; font-weight:700;">${calcGrowth(yearlyRev, prevYrRev)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function setInflowCategory(cat) {
  state.selectedInflowCategory = cat;
  renderApp();
}

/* ==========================================================================
   2. CAB BOOKING FORM (MATCHING UPLOADED SCREENSHOT) + BOOKING HISTORY & INVOICES
   ========================================================================== */
const CAB_OPTIONS = [
  { category: 'Sedan', label: 'Sedan Cab - Swift Dzire / Amaze / Aura', models: ['Swift Dzire', 'Amaze', 'Aura'], perKm: 14, hr4: 1200, hr8: 2200, hr10: 2700, dayPkg: 3500 },
  { category: 'Compact SUVs', label: 'Compact SUV - Fronx / Brezza / Venue', models: ['Fronx', 'Brezza', 'Venue'], perKm: 16, hr4: 1500, hr8: 2600, hr10: 3200, dayPkg: 4200 },
  { category: 'SUVs', label: 'SUV Cab - Ertiga / Carens / Innova / Innova Crysta', models: ['Ertiga', 'Carens', 'Innova', 'Innova Crysta'], perKm: 22, hr4: 2200, hr8: 3800, hr10: 4600, dayPkg: 6000 },
  { category: 'Tourist Travellers', label: 'Tourist Traveller - Tempo Traveller (12/17 Seater)', models: ['Tempo Traveller 12 Seater', 'Tempo Traveller 17 Seater', 'Force Urbania'], perKm: 28, hr4: 3000, hr8: 5200, hr10: 6400, dayPkg: 8500 }
];

const TRIP_DETAIL_PACKAGES = [
  'One-Way Cab',
  'Round Trip',
  'Local Package',
  '4 Hours Rental',
  '8 Hours Rental',
  '10 Hours Rental',
  'Day Package',
  'Airport Transfer',
  'Outstation Package'
];

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const REMINDER_REPEAT_MS = 30 * 60 * 1000;
const LEAD_ALARM_OFFSETS_MIN = [120, 90, 60, 30, 0];
const LEAD_ALARM_CATCHUP_GRACE_MS = 15 * 60 * 1000;
const LEAD_ALARM_STORAGE_KEYS = {
  DEVICE_ID: 'fleetcrm_lead_alarm_device_id_v1',
  SCHEDULES: 'fleetcrm_lead_alarms_v1',
  DELIVERED: 'fleetcrm_lead_alarms_delivered_v1',
  RINGING: 'fleetcrm_lead_alarms_ringing_v1'
};

let bookingReminderIntervalId = null;
const webLeadAlarmTimers = new Map();
let webLeadAlarmAudioCtx = null;
let webLeadAlarmBeepInterval = null;
let webLeadAlarmSwReg = null;
let webLeadAlarmChannel = null;

function getOrCreateWebDeviceId() {
  try {
    let id = localStorage.getItem(LEAD_ALARM_STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      const rand = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      id = `web_${rand}`;
      localStorage.setItem(LEAD_ALARM_STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
  } catch (_) {
    return 'web_fallback_device';
  }
}

function loadWebLeadAlarmSchedules() {
  try {
    const raw = localStorage.getItem(LEAD_ALARM_STORAGE_KEYS.SCHEDULES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveWebLeadAlarmSchedules(list) {
  try {
    localStorage.setItem(LEAD_ALARM_STORAGE_KEYS.SCHEDULES, JSON.stringify(Array.isArray(list) ? list : []));
  } catch (_) {}
}

function loadWebDeliveredSlotKeys() {
  try {
    const raw = localStorage.getItem(LEAD_ALARM_STORAGE_KEYS.DELIVERED);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (_) {
    return new Set();
  }
}

function saveWebDeliveredSlotKeys(keySet) {
  try {
    const arr = Array.from(keySet || []).slice(-500);
    localStorage.setItem(LEAD_ALARM_STORAGE_KEYS.DELIVERED, JSON.stringify(arr));
  } catch (_) {}
}

function loadWebRingingLeadAlarms() {
  try {
    const raw = localStorage.getItem(LEAD_ALARM_STORAGE_KEYS.RINGING);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveWebRingingLeadAlarms(list) {
  try {
    localStorage.setItem(LEAD_ALARM_STORAGE_KEYS.RINGING, JSON.stringify(Array.isArray(list) ? list : []));
  } catch (_) {}
}

function buildLeadAlarmSlotKey(leadId, bookingMs, offsetMin) {
  return `${leadId}_${bookingMs}_${offsetMin}`;
}

function leadAlarmOffsetBadge(offsetMin) {
  switch (Number(offsetMin)) {
    case 120: return '2h Before';
    case 90: return '1h 30m Before';
    case 60: return '1h Before';
    case 30: return '30m Before';
    case 0: return 'BOOKING NOW';
    default: return `${offsetMin}m Before`;
  }
}

function leadAlarmOffsetDescription(offsetMin) {
  switch (Number(offsetMin)) {
    case 120: return '2 hours before booking';
    case 90: return '1 hour 30 minutes before booking';
    case 60: return '1 hour before booking';
    case 30: return '30 minutes before booking';
    case 0: return 'Exact booking time — Now!';
    default: return `${offsetMin} min before booking`;
  }
}

function parseLeadDateTimeToMs(travelDateTime) {
  const clean = String(travelDateTime || '').trim().replace(/\s+/g, ' ');
  if (!clean) return null;
  const parts = clean.split(' ');
  const datePart = parts[0] || '';
  const timePart = parts.slice(1).join(' ').trim();

  let day, month, year;
  const dmy = datePart.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  const ymd = datePart.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (dmy) {
    day = parseInt(dmy[1], 10);
    month = parseInt(dmy[2], 10) - 1;
    year = parseInt(dmy[3], 10);
  } else if (ymd) {
    year = parseInt(ymd[1], 10);
    month = parseInt(ymd[2], 10) - 1;
    day = parseInt(ymd[3], 10);
  } else {
    return null;
  }

  let hh = 9;
  let mm = 0;
  if (timePart) {
    const m12 = timePart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    const m24 = timePart.match(/^(\d{1,2}):(\d{2})$/);
    if (m12) {
      let h12 = parseInt(m12[1], 10) % 12;
      if (m12[3].toUpperCase() === 'PM') h12 += 12;
      hh = h12;
      mm = Math.min(59, Math.max(0, parseInt(m12[2], 10)));
    } else if (m24) {
      hh = Math.min(23, Math.max(0, parseInt(m24[1], 10)));
      mm = Math.min(59, Math.max(0, parseInt(m24[2], 10)));
    } else {
      return null;
    }
  }
  const dt = new Date(year, month, day, hh, mm, 0, 0);
  return isNaN(dt.getTime()) ? null : dt.getTime();
}

function clearWebLeadAlarmTimersForLead(leadId) {
  const handles = webLeadAlarmTimers.get(leadId);
  if (Array.isArray(handles)) {
    handles.forEach(h => { try { clearTimeout(h); } catch (_) {} });
  }
  webLeadAlarmTimers.delete(leadId);
}

function broadcastLeadAlarmSync(msg) {
  try {
    if (webLeadAlarmChannel) webLeadAlarmChannel.postMessage(msg);
  } catch (_) {}
}

function playSingleMobileAlarmPulse() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!webLeadAlarmAudioCtx) {
      webLeadAlarmAudioCtx = new AudioCtx();
    }
    if (webLeadAlarmAudioCtx.state === 'suspended') {
      webLeadAlarmAudioCtx.resume().catch(() => {});
    }
    const now = webLeadAlarmAudioCtx.currentTime;
    [0, 0.22, 0.44].forEach((offset, idx) => {
      const osc = webLeadAlarmAudioCtx.createOscillator();
      const gain = webLeadAlarmAudioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx % 2 === 0 ? 880 : 1175, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);
      osc.connect(gain);
      gain.connect(webLeadAlarmAudioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  } catch (_) {}
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([500, 200, 500, 200, 700]);
    }
  } catch (_) {}
}

function startWebLeadAlarmSound() {
  stopWebLeadAlarmSound();
  playSingleMobileAlarmPulse();
  webLeadAlarmBeepInterval = setInterval(() => {
    playSingleMobileAlarmPulse();
  }, 1400);
}

function stopWebLeadAlarmSound() {
  if (webLeadAlarmBeepInterval) {
    clearInterval(webLeadAlarmBeepInterval);
    webLeadAlarmBeepInterval = null;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch (_) {}
}

function initWebLeadAlarmInfra() {
  getOrCreateWebDeviceId();
  if (!webLeadAlarmChannel && typeof BroadcastChannel !== 'undefined') {
    try {
      webLeadAlarmChannel = new BroadcastChannel('fleetcrm_lead_alarm_sync');
      webLeadAlarmChannel.onmessage = (ev) => {
        const msg = ev && ev.data;
        if (!msg || !msg.type) return;
        if (msg.type === 'LEAD_ALARM_CANCEL_ALL' && msg.leadId) {
          clearWebLeadAlarmTimersForLead(msg.leadId);
          const rem = loadWebRingingLeadAlarms().filter(a => a.leadId !== msg.leadId);
          saveWebRingingLeadAlarms(rem);
          if (rem.length === 0) stopWebLeadAlarmSound();
          if (state.activeEmail && !state.isFormOpen) renderApp();
        } else if (msg.type === 'LEAD_ALARM_STOP' && msg.leadId) {
          const rem = loadWebRingingLeadAlarms().filter(a => a.leadId !== msg.leadId);
          saveWebRingingLeadAlarms(rem);
          if (rem.length === 0) stopWebLeadAlarmSound();
          if (state.activeEmail && !state.isFormOpen) renderApp();
        } else if (msg.type === 'LEAD_ALARM_CLAIMED') {
          if (state.activeEmail && !state.isFormOpen) renderApp();
        }
      };
    } catch (_) {}
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    try {
      const proto = (typeof window !== 'undefined' && window.location && window.location.protocol) || '';
      if (proto === 'http:' || proto === 'https:') {
        navigator.serviceWorker.register('./sw.js').then((reg) => {
          webLeadAlarmSwReg = reg;
        }).catch(() => {});
      }
      if (!window.__leadAlarmSwMsgBound) {
        window.__leadAlarmSwMsgBound = true;
        navigator.serviceWorker.addEventListener('message', (ev) => {
          const data = ev && ev.data;
          if (!data || !data.type) return;
          if (data.type === 'LEAD_ALARM_STOP' && data.leadId) {
            stopRingingLeadAlarmWeb(data.leadId);
          } else if (data.type === 'LEAD_ALARM_CANCEL_ALL' && data.leadId) {
            cancelLeadAlarmsWeb(data.leadId, 'Cancelled from notification', false);
          }
        });
      }
    } catch (_) {}
  }

  if (typeof document !== 'undefined' && !window.__leadAlarmVisBound) {
    window.__leadAlarmVisBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkDueLeadAlarmsWeb();
      }
    });
  }
}

function scheduleLeadAlarmsWeb(lead, createdViaNewLeadForm = false, nowMs = Date.now()) {
  if (!createdViaNewLeadForm || !lead || !lead.id) return null;
  const bookingMs = parseLeadDateTimeToMs(lead.travelDateTime);
  if (!bookingMs) return null;

  clearWebLeadAlarmTimersForLead(lead.id);
  const localDeviceId = getOrCreateWebDeviceId();
  const deliveredSet = loadWebDeliveredSlotKeys();

  const slots = LEAD_ALARM_OFFSETS_MIN.map(offsetMin => {
    const triggerAtMs = bookingMs - (offsetMin * 60 * 1000);
    const slotKey = buildLeadAlarmSlotKey(lead.id, bookingMs, offsetMin);
    const alreadyPast = triggerAtMs < (nowMs - 60000);
    return {
      offsetMinutes: offsetMin,
      triggerAtMs,
      slotKey,
      delivered: alreadyPast || deliveredSet.has(slotKey)
    };
  });

  const schedule = {
    leadId: lead.id,
    clientName: lead.clientName || 'Customer',
    clientPhone: lead.clientPhone || '',
    pickupLocation: lead.pickupLocation || '',
    dropLocation: lead.dropLocation || '',
    tripType: lead.tripType || 'One-Way Cab',
    travelDateTime: lead.travelDateTime || '',
    bookingEpochMillis: bookingMs,
    originDeviceId: localDeviceId,
    createdViaNewLeadForm: true,
    active: true,
    cancelledReason: '',
    slots
  };

  const all = loadWebLeadAlarmSchedules().filter(s => s.leadId !== lead.id);
  all.push(schedule);
  saveWebLeadAlarmSchedules(all);

  armWebLeadAlarmTimersForSchedule(schedule, nowMs);
  return schedule;
}

function armWebLeadAlarmTimersForSchedule(schedule, nowMs = Date.now()) {
  if (!schedule || !schedule.active || !schedule.createdViaNewLeadForm) return;
  if (schedule.originDeviceId !== getOrCreateWebDeviceId()) return;
  clearWebLeadAlarmTimersForLead(schedule.leadId);
  const deliveredSet = loadWebDeliveredSlotKeys();
  const handles = [];
  (schedule.slots || []).forEach(slot => {
    if (slot.delivered || deliveredSet.has(slot.slotKey)) return;
    const delayMs = slot.triggerAtMs - nowMs;
    if (delayMs >= -LEAD_ALARM_CATCHUP_GRACE_MS && delayMs <= 2147483647) {
      const wait = Math.max(250, delayMs);
      const h = setTimeout(() => {
        triggerLeadAlarmSlotWeb(schedule.leadId, slot.offsetMinutes, slot.slotKey);
      }, wait);
      handles.push(h);
    }
  });
  if (handles.length > 0) {
    webLeadAlarmTimers.set(schedule.leadId, handles);
  }
}

function cancelLeadAlarmsWeb(leadId, reason = 'Cancelled', removeRecord = false) {
  if (!leadId) return;
  clearWebLeadAlarmTimersForLead(leadId);

  const remRinging = loadWebRingingLeadAlarms().filter(a => a.leadId !== leadId);
  saveWebRingingLeadAlarms(remRinging);
  if (remRinging.length === 0) {
    stopWebLeadAlarmSound();
  }

  let all = loadWebLeadAlarmSchedules();
  if (removeRecord) {
    all = all.filter(s => s.leadId !== leadId);
  } else {
    all = all.map(s => s.leadId === leadId ? {
      ...s,
      active: false,
      cancelledReason: reason,
      slots: (s.slots || []).map(sl => ({ ...sl, delivered: true }))
    } : s);
  }
  saveWebLeadAlarmSchedules(all);
  broadcastLeadAlarmSync({ type: 'LEAD_ALARM_CANCEL_ALL', leadId, reason });
  if (state.activeEmail && !state.isFormOpen) {
    renderApp();
  }
}

function triggerLeadAlarmSlotWeb(leadId, offsetMinutes, slotKey, nowMs = Date.now()) {
  const all = loadWebLeadAlarmSchedules();
  const idx = all.findIndex(s => s.leadId === leadId);
  if (idx === -1) return false;
  const schedule = all[idx];
  const localDeviceId = getOrCreateWebDeviceId();

  // Strict scope & origin-device guard: ONLY active New Lead Form schedules on this origin device
  if (!schedule.active || !schedule.createdViaNewLeadForm || schedule.originDeviceId !== localDeviceId) {
    clearWebLeadAlarmTimersForLead(leadId);
    return false;
  }

  const resolvedKey = slotKey || buildLeadAlarmSlotKey(leadId, schedule.bookingEpochMillis, offsetMinutes);
  const deliveredSet = loadWebDeliveredSlotKeys();
  if (deliveredSet.has(resolvedKey)) {
    return false; // Deduplicated: already fired
  }

  // Atomically claim slotKey in persisted registry
  deliveredSet.add(resolvedKey);
  saveWebDeliveredSlotKeys(deliveredSet);

  const updatedSlots = (schedule.slots || []).map(sl =>
    (sl.slotKey === resolvedKey || Number(sl.offsetMinutes) === Number(offsetMinutes))
      ? { ...sl, delivered: true }
      : sl
  );
  const stillHasPending = updatedSlots.some(sl => !sl.delivered);
  all[idx] = {
    ...schedule,
    slots: updatedSlots,
    active: stillHasPending
  };
  saveWebLeadAlarmSchedules(all);

  // Record ringing alarm item for top mobile-alarm banner
  const ringingItem = {
    leadId: schedule.leadId,
    slotKey: resolvedKey,
    offsetMinutes: Number(offsetMinutes),
    clientName: schedule.clientName,
    clientPhone: schedule.clientPhone,
    pickupLocation: schedule.pickupLocation,
    dropLocation: schedule.dropLocation,
    tripType: schedule.tripType,
    travelDateTime: schedule.travelDateTime,
    bookingEpochMillis: schedule.bookingEpochMillis,
    triggeredAtMs: nowMs
  };
  const ringingList = loadWebRingingLeadAlarms().filter(a => a.leadId !== schedule.leadId && a.slotKey !== resolvedKey);
  ringingList.unshift(ringingItem);
  saveWebRingingLeadAlarms(ringingList);

  // Play mobile alarm sound + vibration
  startWebLeadAlarmSound();

  // Deliver background-capable OS notification with deterministic tag for dedup
  const badge = leadAlarmOffsetBadge(offsetMinutes);
  const desc = leadAlarmOffsetDescription(offsetMinutes);
  const routeText = [schedule.pickupLocation, schedule.dropLocation].filter(Boolean).join(' → ');
  const title = `Lead Booking Alarm • ${badge}`;
  const body = `${schedule.clientName}${schedule.clientPhone ? ' (' + schedule.clientPhone + ')' : ''} • ${schedule.travelDateTime} (${desc})${routeText ? ' • ' + routeText : ''}`;
  const notifOptions = {
    body,
    tag: `lead-alarm-${resolvedKey}`,
    renotify: false,
    requireInteraction: true,
    vibrate: [600, 250, 600, 250, 800],
    data: { leadId: schedule.leadId, offsetMinutes: Number(offsetMinutes), slotKey: resolvedKey },
    actions: [
      { action: 'stop', title: 'Stop Alarm' },
      { action: 'cancel_all', title: 'Cancel All Alarms' }
    ]
  };

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      if (webLeadAlarmSwReg && typeof webLeadAlarmSwReg.showNotification === 'function') {
        webLeadAlarmSwReg.showNotification(title, notifOptions).catch(() => {
          try { new Notification(title, { body, tag: notifOptions.tag, requireInteraction: true }); } catch (_) {}
        });
      } else {
        new Notification(title, { body, tag: notifOptions.tag, requireInteraction: true });
      }
    } catch (_) {}
  }

  broadcastLeadAlarmSync({ type: 'LEAD_ALARM_CLAIMED', leadId: schedule.leadId, offsetMinutes: Number(offsetMinutes), slotKey: resolvedKey });
  if (state.activeEmail && !state.isFormOpen) {
    renderApp();
  }
  return true;
}

function stopRingingLeadAlarmWeb(leadId) {
  const remaining = loadWebRingingLeadAlarms().filter(a => a.leadId !== leadId);
  saveWebRingingLeadAlarms(remaining);
  if (remaining.length === 0) {
    stopWebLeadAlarmSound();
  }
  broadcastLeadAlarmSync({ type: 'LEAD_ALARM_STOP', leadId });
  if (state.activeEmail && !state.isFormOpen) {
    renderApp();
  }
}

function checkDueLeadAlarmsWeb(nowMs = Date.now()) {
  const localDeviceId = getOrCreateWebDeviceId();
  const schedules = loadWebLeadAlarmSchedules();
  const deliveredSet = loadWebDeliveredSlotKeys();
  schedules.forEach(schedule => {
    if (!schedule || !schedule.active || !schedule.createdViaNewLeadForm || schedule.originDeviceId !== localDeviceId) return;
    if (!webLeadAlarmTimers.has(schedule.leadId)) {
      armWebLeadAlarmTimersForSchedule(schedule, nowMs);
    }
    (schedule.slots || []).forEach(slot => {
      if (!slot.delivered && !deliveredSet.has(slot.slotKey)) {
        if (nowMs >= slot.triggerAtMs && (nowMs - slot.triggerAtMs) <= LEAD_ALARM_CATCHUP_GRACE_MS) {
          triggerLeadAlarmSlotWeb(schedule.leadId, slot.offsetMinutes, slot.slotKey, nowMs);
        }
      }
    });
  });
  return loadWebRingingLeadAlarms();
}

function getWebLeadAlarmScheduleForLead(leadId) {
  if (!leadId) return null;
  return loadWebLeadAlarmSchedules().find(s => s.leadId === leadId) || null;
}

function getWebLeadAlarmPendingCount(schedule, nowMs = Date.now()) {
  if (!schedule || !schedule.active || !schedule.createdViaNewLeadForm) return 0;
  const deliveredSet = loadWebDeliveredSlotKeys();
  return (schedule.slots || []).filter(sl => !sl.delivered && !deliveredSet.has(sl.slotKey) && sl.triggerAtMs >= (nowMs - 60000)).length;
}

function capitalizeFirstAlphabet(val) {
  if (typeof val !== 'string' || !val) return val;
  return val.replace(/^([^a-zA-Z]*)([a-z])/, (_, prefix, ch) => prefix + ch.toUpperCase());
}

function installGlobalAutoCapitalization() {
  if (window.__autoCapInstalled) return;
  window.__autoCapInstalled = true;
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
    if (el.readOnly || el.disabled) return;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (el.tagName === 'INPUT' && !['text', 'search', ''].includes(type)) return;
    const idLower = (el.id || '').toLowerCase();
    if (idLower.includes('email') || idLower.includes('pass') || idLower.includes('pwd') || idLower.includes('coupon')) return;

    const prev = el.value;
    if (!prev) return;
    let next = prev;
    if (idLower.endsWith('-veh-no') || idLower.endsWith('-reg') || idLower.includes('gstin') || idLower.endsWith('-lic')) {
      next = prev.toUpperCase();
    } else {
      next = capitalizeFirstAlphabet(prev);
    }
    if (next !== prev) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = next;
      if (typeof start === 'number' && typeof end === 'number') {
        try { el.setSelectionRange(start, end); } catch (_) {}
      }
    }
  }, true);
}

function normalizeTripPackageWeb(raw) {
  const s = String(raw || '').trim();
  if (!s || /^only drop$/i.test(s)) return 'One-Way Cab';
  if (/12/i.test(s) && /hour|hr/i.test(s)) return 'Local Package';
  return TRIP_DETAIL_PACKAGES.includes(s) ? s : 'One-Way Cab';
}

function getCabOptionByCategory(cat) {
  const s = String(cat || '');
  return CAB_OPTIONS.find(c => c.category === s)
    || CAB_OPTIONS.find(c => c.label === s)
    || CAB_OPTIONS[0];
}

function renderCabModelChipsHtml(category, currentModel, targetInputId, chipsContainerId) {
  const spec = getCabOptionByCategory(category);
  const curLower = String(currentModel || '').trim().toLowerCase();
  return `
    <div id="${chipsContainerId}" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
      ${spec.models.map(m => {
        const active = curLower === m.toLowerCase();
        return `<button type="button" onclick="selectVehicleModelChip('${targetInputId}', '${chipsContainerId}', '${spec.category}', '${m.replace(/'/g, "\\'")}')" style="padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer; border:1px solid ${active ? '#0058DF' : '#CBD5E1'}; background:${active ? '#0058DF' : '#EFF6FF'}; color:${active ? '#FFFFFF' : '#1E293B'};">${m}</button>`;
      }).join('')}
    </div>
  `;
}

function selectVehicleModelChip(targetInputId, chipsContainerId, category, modelName) {
  const input = document.getElementById(targetInputId);
  if (input) input.value = modelName;
  const container = document.getElementById(chipsContainerId);
  if (container && container.parentElement) {
    container.outerHTML = renderCabModelChipsHtml(category, modelName, targetInputId, chipsContainerId);
  }
}

function defaultPickupTime24h() {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  return `${hh}:00`;
}

function formatPickupTime12h(hhmm) {
  const parts = parseTimeToParts12h(hhmm || '09:00');
  return `${parts.hour12}:${parts.minute} ${parts.ampm}`;
}

function parseBookingPickupMs(tripDate, pickupTime) {
  const raw = String(tripDate || '').trim();
  if (!raw) return null;
  let day, month, year;
  const m1 = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  const m2 = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m1) {
    day = parseInt(m1[1], 10); month = parseInt(m1[2], 10) - 1; year = parseInt(m1[3], 10);
  } else if (m2) {
    year = parseInt(m2[1], 10); month = parseInt(m2[2], 10) - 1; day = parseInt(m2[3], 10);
  } else {
    return null;
  }
  const tParts = String(pickupTime || '09:00').split(':');
  const hh = Math.min(23, Math.max(0, parseInt(tParts[0], 10) || 9));
  const mm = Math.min(59, Math.max(0, parseInt(tParts[1], 10) || 0));
  const dt = new Date(year, month, day, hh, mm, 0, 0);
  return isNaN(dt.getTime()) ? null : dt.getTime();
}

function formatReminderCountdown(pickupMs, nowMs = Date.now()) {
  const diffMin = Math.floor((pickupMs - nowMs) / 60000);
  if (diffMin > 60) {
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return m > 0 ? `In ${h}h ${m}m` : `In ${h}h`;
  }
  if (diffMin > 0) return `In ${diffMin} min`;
  if (diffMin === 0) return 'Pickup Now';
  return `Pickup passed ${Math.abs(diffMin)} min ago`;
}

function requestBrowserNotificationPermission() {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try { Notification.requestPermission().then(() => renderApp()); } catch (_) {}
  }
}

function startBookingReminderTicker() {
  initWebLeadAlarmInfra();
  if (bookingReminderIntervalId) clearInterval(bookingReminderIntervalId);
  checkDueLeadAlarmsWeb();
  bookingReminderIntervalId = setInterval(() => {
    checkDueLeadAlarmsWeb();
  }, 15000);
}

function renderLeadAlarmBannersHtml() {
  const ringing = loadWebRingingLeadAlarms();
  if (ringing.length === 0) return '';
  const needNotifPerm = typeof Notification !== 'undefined' && Notification.permission === 'default';
  return `
    <div id="lead-alarm-banner-list" style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
      ${ringing.map(a => {
        const badge = leadAlarmOffsetBadge(a.offsetMinutes);
        const detail = leadAlarmOffsetDescription(a.offsetMinutes);
        const route = [a.pickupLocation, a.dropLocation].filter(Boolean).join(' → ');
        return `
          <div style="background:#FEF2F2; border:2px solid #DC2626; border-radius:16px; padding:14px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; box-shadow:0 6px 18px rgba(220,38,38,0.2);">
            <div style="display:flex; align-items:flex-start; gap:12px; flex:1; min-width:220px;">
              <div style="width:42px; height:42px; border-radius:12px; background:#DC2626; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0;">&#9200;</div>
              <div>
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                  <strong style="color:#B91C1C; font-size:13px; letter-spacing:0.4px;">LEAD BOOKING ALARM</strong>
                  <span style="background:#DC2626; color:#FFFFFF; font-size:11px; font-weight:800; padding:2px 9px; border-radius:999px;">${badge}</span>
                </div>
                <div style="font-size:14.5px; font-weight:800; color:#0F172A; margin-top:3px;">
                  ${escapeHtml(a.clientName || 'Customer')}${a.clientPhone ? ' • ' + escapeHtml(a.clientPhone) : ''}
                </div>
                <div style="font-size:12.5px; font-weight:700; color:#991B1B; margin-top:2px;">
                  Booking Time: ${escapeHtml(a.travelDateTime || '')} (${detail})
                </div>
                ${route ? `<div style="font-size:12px; color:#475569; margin-top:2px;">Route: ${escapeHtml(route)} • ${escapeHtml(a.tripType || 'One-Way Cab')}</div>` : ''}
              </div>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
              ${needNotifPerm ? `<button type="button" onclick="requestBrowserNotificationPermission()" style="padding:10px 12px; border-radius:10px; border:1px solid #DC2626; background:#FFFFFF; color:#B91C1C; font-size:12px; font-weight:700; cursor:pointer;">Enable Alarm Alerts</button>` : ''}
              <button type="button" onclick="stopRingingLeadAlarmWeb('${a.leadId}')" style="padding:10px 16px; border-radius:10px; border:none; background:#DC2626; color:#FFFFFF; font-size:13px; font-weight:800; cursor:pointer;">&#128263; Stop Alarm</button>
              <button type="button" onclick="cancelLeadAlarmsWeb('${a.leadId}', 'Cancelled by user', false)" style="padding:10px 14px; border-radius:10px; border:1.5px solid #DC2626; background:#FFFFFF; color:#B91C1C; font-size:12.5px; font-weight:800; cursor:pointer;">&#128277; Cancel All Alarms</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function buildBookingFormFieldsHtml(existing = {}, isInvoiceForm = false, prefix = 'bk') {
  const currentRate = existing.gstPercent !== undefined ? Number(existing.gstPercent) : 0;
  const initDist = Number(existing.distanceKm) || 0;
  const initBase = Number(existing.baseAmount) || 0;
  const initToll = Number(existing.tollCharges) || 0;
  const initParking = Number(existing.parkingCharges) || 0;
  const initSubTotal = initBase + initToll + initParking;
  const initGst = existing.gstAmount !== undefined ? Number(existing.gstAmount) : Math.round((initSubTotal * currentRate) / 100);
  const initTotal = initSubTotal + initGst;
  const activeTripPkg = normalizeTripPackageWeb(existing.tripPackage);
  const activeCabSpec = getCabOptionByCategory(existing.vehicleCategory);
  const initPickupTime = existing.pickupTime || defaultPickupTime24h();

  // Strictly load each expense field from its own saved value (empty = 0; never split, duplicated, or added from other fields)
  const initFuelNum = Math.max(0, Number(existing.fuelExpense) || 0);
  const initFuelVal = initFuelNum > 0 ? String(initFuelNum) : '';
  const initBata = Math.max(0, Number(existing.driverBata) || 0);
  const initTollExp = Math.max(0, Number(existing.tollExpense) || 0);
  const initParkExp = Math.max(0, Number(existing.parkingExpense) || 0);
  const initOtherExp = Math.max(0, Number(existing.otherExpense) || 0);
  const initTotalExpenses = initFuelNum + initBata + initTollExp + initParkExp + initOtherExp;
  const initNetProfit = initTotal - initTotalExpenses - initGst;
  const canSaveInit = true;

  const cabSelectOptions = CAB_OPTIONS.map(c => `
    <option value="${c.category}" ${activeCabSpec.category === c.category ? 'selected' : ''}>${c.label}</option>
  `).join('');

  const tripPackageOptions = TRIP_DETAIL_PACKAGES.map(pkg =>
    `<option value="${pkg}" ${activeTripPkg === pkg ? 'selected' : ''}>${pkg}</option>`
  ).join('');

  const driverDatalistOptions = state.drivers.map(d =>
    `<option value="${d.name}">${d.phone ? d.phone : ''}${d.assignedVehicle ? ' • ' + d.assignedVehicle : ''}</option>`
  ).join('');

  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <!-- Top Header -->
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">${isInvoiceForm ? '&#129534;' : '&#128662;'}</span>
            <span>${isInvoiceForm ? (existing.id ? 'Edit Invoice Form' : 'Generate New Invoice Form') : (existing.id ? 'Edit Booking & Trip Expenses' : 'New Booking — Booking Details & Trip Expenses')}</span>
          </div>
          <div class="cbf-subtitle">${isInvoiceForm ? 'Fill customer, vehicle, driver, and fare details to generate and save an invoice.' : 'Complete the Booking Details Form and Trip Expenses Form below.'}</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadFormEntry('${isInvoiceForm ? 'invoice' : 'booking'}', '${prefix}')">&#11015; Download PDF</button>
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; ${isInvoiceForm ? 'Back to Invoices History' : 'Back to Booking History'}</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitBookingForm(event, '${existing.id || ''}', '${prefix}')">
        <input type="hidden" id="${prefix}-gst" value="${initGst}" />
        <input type="hidden" id="${prefix}-expense" value="${isInvoiceForm ? getBookingTripExpensesTotal(existing) : initTotalExpenses}" />

        <div id="${prefix}-validation-error" style="display:none; margin-bottom:14px; padding:10px 14px; border-radius:10px; background:#FEE2E2; border:1px solid #F87171; color:#B91C1C; font-size:12.5px; font-weight:700;"></div>

        ${!isInvoiceForm ? `
          <div id="${prefix}-booking-details-header" style="margin-bottom:14px; padding:12px 14px; border-radius:10px; background:#EFF6FF; border:1.5px solid #93C5FD; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:14.5px; font-weight:800; color:#0F172A;">1. Booking Details Form</div>
              <div style="font-size:11.5px; color:#1E3A8A; font-weight:600;">Enter cab selection, customer details, pickup/drop locations, vehicle, driver, and fare details.</div>
            </div>
            <span style="font-size:11px; font-weight:800; color:#FFFFFF; background:#0A66EE; padding:4px 10px; border-radius:999px;">STEP 1 OF 2</span>
          </div>
        ` : ''}

        <!-- Row 1: Select Cab | Pickup Date | Pickup Time -->
        <div class="cbf-grid-3" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Select Cab</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128663;</span>
              <select id="${prefix}-category" onchange="onCabSelectionChange('${prefix}')">
                ${cabSelectOptions}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Pickup Date (Calendar)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="date" id="${prefix}-date" value="${ddMmYyyyToIsoDate(existing.tripDate || todayDdMmYyyy())}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Pickup Time (12-Hr AM/PM)</label>
            ${renderWebTime12hPicker(`${prefix}-time`, initPickupTime)}
          </div>
        </div>

        <!-- Row 2: Customer Name | Company Name (Beside Customer Name) | Customer Address | Phone Number -->
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Customer Name</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128100;</span>
              <input type="text" id="${prefix}-customer" placeholder="Enter customer name" value="${existing.customerName || ''}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Company Name</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#127970;</span>
              <input type="text" id="${prefix}-company" placeholder="Enter company name" value="${existing.companyName || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Customer Address</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128205;</span>
              <input type="text" id="${prefix}-address" placeholder="Enter customer address" value="${existing.customerAddress || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Phone Number</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128222;</span>
              <input type="tel" id="${prefix}-phone" placeholder="Enter phone number" value="${existing.customerPhone || ''}" required />
            </div>
          </div>
        </div>

        <!-- Row 3: Pickup Location & Drop-off Location -->
        <div class="cbf-grid-2">
          <div>
            <label class="cbf-label">Pickup Location</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon green">&#128205;</span>
              <input type="text" id="${prefix}-pickup" placeholder="Where should we pick?" value="${existing.pickupLocation || ''}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Drop-off Location</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon red">&#10148;</span>
              <input type="text" id="${prefix}-drop" placeholder="Where are you heading?" value="${existing.dropLocation || ''}" required />
            </div>
          </div>
        </div>

        <!-- Row 4: Trip Details | Vehicle Model | Vehicle Reg. No. | Driver Name | Driver Phone Number -->
        <div class="cbf-grid-5">
          <div>
            <label class="cbf-label">Trip Details</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128662;</span>
              <select id="${prefix}-trip-package" onchange="recalcBookingGst('${prefix}')">
                ${tripPackageOptions}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Vehicle Model</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128663;</span>
              <input type="text" id="${prefix}-veh-model" placeholder="" value="${existing.vehicleModel || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Vehicle Reg. No.</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128661;</span>
              <input type="text" id="${prefix}-veh-no" placeholder="" value="${existing.vehicleNumber || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Driver Name</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#9784;</span>
              <input type="text" id="${prefix}-driver" list="${prefix}-driver-datalist" placeholder="Enter or select driver" value="${existing.driverName || ''}" oninput="onDriverSelectionChange('${prefix}')" />
              <datalist id="${prefix}-driver-datalist">${driverDatalistOptions}</datalist>
            </div>
          </div>
          <div>
            <label class="cbf-label">Driver Phone Number</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128222;</span>
              <input type="tel" id="${prefix}-driver-phone" placeholder="Enter driver phone" value="${existing.driverPhone || ''}" />
            </div>
          </div>
        </div>

        <!-- Row 5: Estimated Distance (Km) | Base Fare | Tolls Charges | Parking Charges -->
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label cyan">&#128739; Estimated Distance (Km)</label>
            <div class="cbf-input-wrap cyan-border">
              <span class="cbf-icon cyan">&#128205;</span>
              <input type="number" step="0.1" id="${prefix}-distance" placeholder="0" value="${initDist}" oninput="recalcBookingGst('${prefix}')" />
              <span class="cbf-suffix-tag">KM</span>
            </div>
          </div>
          <div>
            <label class="cbf-label green">&#8377; Base Fare (₹)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon green">&#8377;</span>
              <input type="number" id="${prefix}-base" placeholder="Enter base fare" value="${initBase || ''}" oninput="recalcBookingGst('${prefix}')" required />
            </div>
          </div>
          <div>
            <label class="cbf-label amber">&#8377; Tolls Charges (₹)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-toll" placeholder="0" value="${initToll || ''}" oninput="recalcBookingGst('${prefix}')" />
            </div>
          </div>
          <div>
            <label class="cbf-label">&#8377; Parking Charges (₹)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-parking" placeholder="0" value="${initParking || ''}" oninput="recalcBookingGst('${prefix}')" />
            </div>
          </div>
        </div>

        <!-- Row 6: GST Billing Option | Payment Status | Payment Channel | Trip Status -->
        <div class="cbf-grid-4">
          <div>
            <label class="cbf-label">GST Billing Option</label>
            <div class="cbf-input-wrap">
              <select id="${prefix}-gst-percent" onchange="recalcBookingGst('${prefix}')">
                <option value="0" ${currentRate === 0 ? 'selected' : ''}>Without GST (0%)</option>
                <option value="5" ${currentRate === 5 ? 'selected' : ''}>With GST (5%)</option>
                <option value="12" ${currentRate === 12 ? 'selected' : ''}>With GST (12%)</option>
                <option value="18" ${currentRate === 18 ? 'selected' : ''}>With GST (18%)</option>
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Payment Status</label>
            <div class="cbf-input-wrap">
              <select id="${prefix}-pay-status">
                <option value="Paid" ${existing.paymentStatus === 'Paid' ? 'selected' : ''}>Paid</option>
                <option value="Pending" ${existing.paymentStatus === 'Pending' ? 'selected' : ''}>Pending</option>
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Payment Channel</label>
            <div class="cbf-input-wrap">
              <select id="${prefix}-pay-channel">
                ${['UPI', 'Cash', 'Bank Transfer', 'Corporate Credit'].map(ch => `<option value="${ch}" ${existing.paymentChannel === ch ? 'selected' : ''}>${ch}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Trip Status</label>
            <div class="cbf-input-wrap">
              <select id="${prefix}-trip-status">
                ${['Completed', 'Ongoing', 'Upcoming', 'Cancelled'].map(st => {
                  const defaultSt = existing.id ? (existing.tripStatus || 'Completed') : 'Completed';
                  return `<option value="${st}" ${defaultSt === st ? 'selected' : ''}>${st}</option>`;
                }).join('')}
              </select>
            </div>
          </div>
        </div>

        <!-- Row 7: 4-Column Summary Metrics Box -->
        <div class="cbf-summary-box" id="${prefix}-live-total-box">
          <div class="cbf-sum-col">
            <div class="cbf-sum-label">Est. Distance</div>
            <div class="cbf-sum-val" id="${prefix}-sum-dist">${initDist.toFixed(1)} km</div>
          </div>
          <div class="cbf-sum-col center">
            <div class="cbf-sum-label">Subtotal (Without GST)</div>
            <div class="cbf-sum-val" id="${prefix}-sum-sub">${formatRsDecimal(initSubTotal)}</div>
          </div>
          <div class="cbf-sum-col center">
            <div class="cbf-sum-label" id="${prefix}-sum-gst-label">GST (${currentRate}%)</div>
            <div class="cbf-sum-val cyan" id="${prefix}-sum-gst">${formatRsDecimal(initGst)} (${currentRate}%)</div>
          </div>
          <div class="cbf-sum-col right">
            <div class="cbf-sum-label" id="${prefix}-sum-total-label">${currentRate > 0 ? 'Est. Total Fare (Incl. GST)' : 'Est. Total Fare (No GST)'}</div>
            <div class="cbf-sum-val gold" id="${prefix}-sum-total">${formatRsDecimal(initTotal)}</div>
          </div>
        </div>

        ${!isInvoiceForm ? `
          <!-- Form 2: Integrated Trip Expenses Form (Sharp, Opaque & Consistent with Booking Details Form) -->
          <div id="${prefix}-trip-expenses-section" style="margin-top:18px; padding:16px; border-radius:14px; background:#FFFFFF; border:1.5px solid #CBD9F3; box-shadow:none; opacity:1;">
            <div style="margin-bottom:14px; padding:12px 14px; border-radius:10px; background:#FFF7ED; border:1.5px solid #FB923C; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-size:14.5px; font-weight:800; color:#9A3412;">2. Trip Expenses Form</div>
              </div>
              <span style="font-size:11px; font-weight:800; color:#FFFFFF; background:#EA580C; padding:4px 10px; border-radius:999px;">STEP 2 OF 2</span>
            </div>

            <div class="cbf-grid-5" style="margin-bottom:12px;">
              <div>
                <label class="cbf-label amber">&#9981; Fuel Expenses (&#8377;)</label>
                <div class="cbf-input-wrap" style="border:1.5px solid #EA580C; background:#F8FAFC;">
                  <span class="cbf-icon">&#8377;</span>
                  <input type="number" id="${prefix}-exp-fuel" min="0" placeholder="0" value="${escapeHtml(initFuelVal)}" oninput="recalcBookingTripExpenses('${prefix}', true)" />
                </div>
              </div>
              <div>
                <label class="cbf-label">Driver Bata / Allowance (&#8377;)</label>
                <div class="cbf-input-wrap">
                  <span class="cbf-icon">&#8377;</span>
                  <input type="number" id="${prefix}-exp-bata" min="0" placeholder="0" value="${initBata || ''}" oninput="recalcBookingTripExpenses('${prefix}', true)" />
                </div>
              </div>
              <div>
                <label class="cbf-label">Toll Gate / FASTag Expense (&#8377;)</label>
                <div class="cbf-input-wrap">
                  <span class="cbf-icon">&#8377;</span>
                  <input type="number" id="${prefix}-exp-toll" min="0" placeholder="0" value="${initTollExp || ''}" oninput="recalcBookingTripExpenses('${prefix}', true)" />
                </div>
              </div>
              <div>
                <label class="cbf-label">Parking / Permit Expense (&#8377;)</label>
                <div class="cbf-input-wrap">
                  <span class="cbf-icon">&#8377;</span>
                  <input type="number" id="${prefix}-exp-parking" min="0" placeholder="0" value="${initParkExp || ''}" oninput="recalcBookingTripExpenses('${prefix}', true)" />
                </div>
              </div>
              <div>
                <label class="cbf-label">Other / Misc Expense (&#8377;)</label>
                <div class="cbf-input-wrap">
                  <span class="cbf-icon">&#8377;</span>
                  <input type="number" id="${prefix}-exp-other" min="0" placeholder="0" value="${initOtherExp || ''}" oninput="recalcBookingTripExpenses('${prefix}', true)" />
                </div>
              </div>
            </div>

            <div class="cbf-grid-2" style="margin-bottom:4px;">
              <div>
                <label class="cbf-label">Trip Expense Notes / Remarks</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-exp-notes" placeholder="Optional fuel receipt / allowance remarks" value="${escapeHtml(existing.expenseNotes || '')}" />
                </div>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; border-radius:10px; background:#F8FAFC; border:1.5px solid #CBD9F3;">
                <div>
                  <div style="font-size:11px; color:#475569; font-weight:800; text-transform:uppercase;">Total Trip Expenses</div>
                  <div style="font-size:16px; font-weight:800; color:#C2410C;" id="${prefix}-sum-trip-exp">${formatRsDecimal(initTotalExpenses)}</div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:11px; color:#475569; font-weight:800; text-transform:uppercase;">Est. Net Trip Profit</div>
                  <div style="font-size:16px; font-weight:800; color:${initNetProfit >= 0 ? '#15803D' : '#DC2626'};" id="${prefix}-sum-net-profit">${formatRsDecimal(initNetProfit)}</div>
                </div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Row 8: Bottom Action Bar -->
        <div class="cbf-bottom-actions">
          <button type="submit" id="${prefix}-save-booking-btn" class="cbf-submit-yellow-btn">
            <span>&#10004;</span>
            <span>${isInvoiceForm ? (existing.id ? 'Update Invoice' : 'Save Invoice') : (existing.id ? 'Update Booking' : 'Save Booking')}</span>
          </button>
          <button type="button" class="btn-download-blue" style="min-height:48px; flex:0.45;" onclick="downloadFormEntry('${isInvoiceForm ? 'invoice' : 'booking'}', '${prefix}')">&#11015; Download PDF</button>
          <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">
            <span>&#8635;</span>
            <span>Reset</span>
          </button>
        </div>
      </form>
    </div>
  `;
}

function scrollToBookingHistoryCards() {
  const listEl = document.getElementById('booking-history-cards-anchor');
  if (listEl) {
    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    selectSection('BOOKING_HISTORY');
  }
}

function onCabSelectionChange(prefix) {
  recalcBookingGst(prefix);
}

function onVehicleFormCabChange(prefix) {
  const cat = document.getElementById(`${prefix}-category`)?.value || 'Sedan';
  const match = getCabOptionByCategory(cat);
  const modelEl = document.getElementById(`${prefix}-model`);
  const chipsEl = document.getElementById(`${prefix}-model-chips`);
  if (modelEl && modelEl.value && !match.models.includes(modelEl.value)) {
    modelEl.value = '';
  }
  if (chipsEl) {
    chipsEl.outerHTML = renderCabModelChipsHtml(match.category, modelEl ? modelEl.value : '', `${prefix}-model`, `${prefix}-model-chips`);
  }
}

function onDriverSelectionChange(prefix) {
  const drvInput = document.getElementById(`${prefix}-driver`);
  if (!drvInput) return;
  const val = drvInput.value.trim().toLowerCase();
  const matched = state.drivers.find(d => (d.name || '').toLowerCase() === val);
  if (matched) {
    const phoneEl = document.getElementById(`${prefix}-driver-phone`);
    if (phoneEl && matched.phone) phoneEl.value = matched.phone;
  }
}

window.selectBookingGstRate_bk = function(rate) {
  setBookingGstRateForPrefix('bk', rate);
};
window.selectBookingGstRate_modal_bk = function(rate) {
  setBookingGstRateForPrefix('modal_bk', rate);
};

function setBookingGstRateForPrefix(prefix, rate) {
  state.activeFormGstRate = rate;
  const pctEl = document.getElementById(`${prefix}-gst-percent`);
  if (pctEl) pctEl.value = String(rate);
  recalcBookingGst(prefix);
}

function recalcBookingGst(prefix) {
  const dist = Math.max(0, Number(document.getElementById(`${prefix}-distance`)?.value) || 0);
  const base = Math.max(0, Number(document.getElementById(`${prefix}-base`)?.value) || 0);
  const toll = Math.max(0, Number(document.getElementById(`${prefix}-toll`)?.value) || 0);
  const parking = Math.max(0, Number(document.getElementById(`${prefix}-parking`)?.value) || 0);
  const rate = Math.max(0, Number(document.getElementById(`${prefix}-gst-percent`)?.value) || 0);

  const subTotal = base + toll + parking;
  const gst = Math.round((subTotal * rate) / 100);
  const gstInput = document.getElementById(`${prefix}-gst`);
  if (gstInput) gstInput.value = gst;
  updateLiveTotalDisplay(prefix, dist, subTotal, gst, rate);
  recalcBookingTripExpenses(prefix);
}

function recalcBookingTripExpenses(prefix = 'bk', fromExpenseInput = false) {
  const fuelInput = document.getElementById(`${prefix}-exp-fuel`);
  if (!fuelInput) return;

  const fuel = Math.max(0, Number(fuelInput.value) || 0);
  const bata = Math.max(0, Number(document.getElementById(`${prefix}-exp-bata`)?.value) || 0);
  const tollExp = Math.max(0, Number(document.getElementById(`${prefix}-exp-toll`)?.value) || 0);
  const parkExp = Math.max(0, Number(document.getElementById(`${prefix}-exp-parking`)?.value) || 0);
  const otherExp = Math.max(0, Number(document.getElementById(`${prefix}-exp-other`)?.value) || 0);
  const totalTripExpenses = fuel + bata + tollExp + parkExp + otherExp;

  const hiddenExpEl = document.getElementById(`${prefix}-expense`);
  if (hiddenExpEl) hiddenExpEl.value = String(totalTripExpenses);

  const base = Math.max(0, Number(document.getElementById(`${prefix}-base`)?.value) || 0);
  const toll = Math.max(0, Number(document.getElementById(`${prefix}-toll`)?.value) || 0);
  const parking = Math.max(0, Number(document.getElementById(`${prefix}-parking`)?.value) || 0);
  const gst = Math.max(0, Number(document.getElementById(`${prefix}-gst`)?.value) || 0);
  const gross = base + toll + parking + gst;
  const netProfit = gross - totalTripExpenses - gst;

  const expValEl = document.getElementById(`${prefix}-sum-trip-exp`);
  const netValEl = document.getElementById(`${prefix}-sum-net-profit`);
  if (expValEl) expValEl.textContent = formatRsDecimal(totalTripExpenses);
  if (netValEl) {
    netValEl.textContent = formatRsDecimal(netProfit);
    if (netValEl.style) netValEl.style.color = netProfit >= 0 ? '#15803D' : '#DC2626';
  }

  const saveBtn = document.getElementById(`${prefix}-save-booking-btn`);
  if (saveBtn) {
    saveBtn.disabled = false;
    if (saveBtn.style) saveBtn.style.display = '';
  }

  const errEl = document.getElementById(`${prefix}-validation-error`);
  if (errEl && errEl.style && fromExpenseInput) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }
}

function recalcBookingTotalManual(prefix) {
  recalcBookingGst(prefix);
}

function updateLiveTotalDisplay(prefix, dist, subTotal, gst, rate) {
  const total = subTotal + gst;
  const distEl = document.getElementById(`${prefix}-sum-dist`);
  const subEl = document.getElementById(`${prefix}-sum-sub`);
  const gstLabelEl = document.getElementById(`${prefix}-sum-gst-label`);
  const gstEl = document.getElementById(`${prefix}-sum-gst`);
  const totalLabelEl = document.getElementById(`${prefix}-sum-total-label`);
  const totalEl = document.getElementById(`${prefix}-sum-total`);
  const billingTagEl = document.getElementById(`${prefix}-billing-mode-tag`);

  if (distEl) distEl.textContent = `${Number(dist || 0).toFixed(1)} km`;
  if (subEl) subEl.textContent = formatRsDecimal(subTotal);
  if (gstLabelEl) gstLabelEl.textContent = `GST (${rate}%)`;
  if (gstEl) gstEl.textContent = `${formatRsDecimal(gst)} (${rate}%)`;
  if (totalLabelEl) totalLabelEl.textContent = rate > 0 ? 'Est. Total Fare (Incl. GST)' : 'Est. Total Fare (No GST)';
  if (totalEl) totalEl.textContent = formatRsDecimal(total);
  if (billingTagEl) {
    billingTagEl.innerHTML = `&#9881; ${rate > 0 ? `Tax Invoice Billing (${rate}% GST)` : 'Standard Billing (No Tax)'}`;
  }
}

function getBookingHistoryBucket(b) {
  const s = String((b && b.tripStatus) || '').trim().toLowerCase();
  if (s === 'completed') return 'Completed';
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled';
  if (s === 'upcoming' || s === 'scheduled') return 'Upcoming';
  return 'Ongoing';
}

function formatSingularVehicleCategory(cat) {
  const val = String(cat || '').trim();
  if (val === 'Sedans') return 'Sedan';
  if (val === 'Compact SUVs') return 'Compact SUV';
  if (val === 'SUVs') return 'SUV';
  if (val === 'Tourist Travellers') return 'Tourist Traveller';
  return val || 'Sedan';
}

function getBookingHistoryDateRange() {
  const preset = state.bookingHistoryDatePreset || 'ALL';
  const now = new Date();
  const fmtIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const fmtPretty = (iso) => {
    const ms = parseDdMmYyyyToMs(iso);
    if (ms === null) return iso;
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };
  if (preset === 'THIS_MONTH') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const sIso = fmtIso(start);
    const eIso = fmtIso(end);
    return { from: sIso, to: eIso, label: `${fmtPretty(sIso)} – ${fmtPretty(eIso)}` };
  }
  if (preset === 'LAST_15') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);
    const sIso = fmtIso(start);
    const eIso = fmtIso(now);
    return { from: sIso, to: eIso, label: `${fmtPretty(sIso)} – ${fmtPretty(eIso)}` };
  }
  if (preset === 'CUSTOM' && (state.bookingHistoryFromDate || state.bookingHistoryToDate)) {
    const fromLabel = state.bookingHistoryFromDate ? fmtPretty(state.bookingHistoryFromDate) : 'Start';
    const toLabel = state.bookingHistoryToDate ? fmtPretty(state.bookingHistoryToDate) : 'End';
    return {
      from: state.bookingHistoryFromDate || '',
      to: state.bookingHistoryToDate || '',
      label: `${fromLabel} – ${toLabel}`
    };
  }
  return { from: '', to: '', label: 'All Dates' };
}

function getBookingsMatchingSearchAndDate() {
  const q = String(state.bookingHistorySearch || '').trim().toLowerCase();
  const range = getBookingHistoryDateRange();
  const fromMs = range.from ? parseDdMmYyyyToMs(range.from) : null;
  const toMsRaw = range.to ? parseDdMmYyyyToMs(range.to) : null;
  const toMs = toMsRaw !== null ? toMsRaw + 86399999 : null;
  const vehFilter = state.bookingHistoryVehicleFilter || 'ALL';
  const payFilter = state.bookingHistoryPaymentFilter || 'ALL';

  return state.bookings.filter(b => {
    if (fromMs !== null || toMs !== null) {
      const tripMs = parseDdMmYyyyToMs(b.tripDate);
      if (tripMs === null) return false;
      if (fromMs !== null && tripMs < fromMs) return false;
      if (toMs !== null && tripMs > toMs) return false;
    }
    if (vehFilter !== 'ALL' && String(b.vehicleCategory || '') !== vehFilter) {
      return false;
    }
    if (payFilter !== 'ALL' && String(b.paymentStatus || '') !== payFilter) {
      return false;
    }
    if (!q) return true;
    const invNo = buildInvoiceNumber(b).toLowerCase();
    const haystack = [
      b.id,
      invNo,
      b.customerName,
      b.companyName,
      b.customerPhone,
      b.customerAddress,
      b.pickupLocation,
      b.dropLocation,
      b.tripPackage,
      b.vehicleCategory,
      b.vehicleModel,
      b.vehicleNumber,
      b.driverName,
      b.driverPhone
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

function renderBookingVehicleSvg(category) {
  const cat = String(category || '').toLowerCase();
  if (cat.includes('traveller')) {
    return `<svg width="86" height="54" viewBox="0 0 96 58" fill="none" aria-hidden="true">
      <rect x="8" y="14" width="76" height="29" rx="7" fill="#E2E8F0" stroke="#64748B" stroke-width="2"/>
      <path d="M68 14h10l7 11v18H68V14z" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
      <rect x="14" y="19" width="14" height="9" rx="2" fill="#BAE6FD" stroke="#64748B" stroke-width="1.3"/>
      <rect x="32" y="19" width="14" height="9" rx="2" fill="#BAE6FD" stroke="#64748B" stroke-width="1.3"/>
      <rect x="50" y="19" width="14" height="9" rx="2" fill="#BAE6FD" stroke="#64748B" stroke-width="1.3"/>
      <circle cx="25" cy="44" r="7" fill="#1E293B"/><circle cx="25" cy="44" r="3" fill="#CBD5E1"/>
      <circle cx="71" cy="44" r="7" fill="#1E293B"/><circle cx="71" cy="44" r="3" fill="#CBD5E1"/>
    </svg>`;
  }
  if (cat.includes('suv')) {
    return `<svg width="86" height="54" viewBox="0 0 96 58" fill="none" aria-hidden="true">
      <path d="M12 37l4-13 13-9h35l13 9 7 4v11H12v-2z" fill="#E2E8F0" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>
      <path d="M29 17h16v8H24l5-8zM49 17h13l8 8H49v-8z" fill="#BAE6FD" stroke="#64748B" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="26" cy="41" r="7.5" fill="#1E293B"/><circle cx="26" cy="41" r="3.2" fill="#CBD5E1"/>
      <circle cx="70" cy="41" r="7.5" fill="#1E293B"/><circle cx="70" cy="41" r="3.2" fill="#CBD5E1"/>
    </svg>`;
  }
  return `<svg width="88" height="54" viewBox="0 0 96 58" fill="none" aria-hidden="true">
    <path d="M10 38l5-9 13-11h31l15 11 11 4v8H10v-3z" fill="#F1F5F9" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>
    <path d="M29 20h15v8H23l6-8zM48 20h10l10 8H48v-8z" fill="#BAE6FD" stroke="#64748B" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M77 33h7v4h-7z" fill="#FDE68A"/>
    <circle cx="26" cy="41" r="7.2" fill="#1E293B"/><circle cx="26" cy="41" r="3" fill="#E2E8F0"/>
    <circle cx="70" cy="41" r="7.2" fill="#1E293B"/><circle cx="70" cy="41" r="3" fill="#E2E8F0"/>
  </svg>`;
}

function renderBookingHistoryTabsHtml(baseList) {
  const activeStatus = state.bookingHistoryStatus || 'ALL';
  const counts = {
    ALL: baseList.length,
    Completed: baseList.filter(b => getBookingHistoryBucket(b) === 'Completed').length,
    Ongoing: baseList.filter(b => getBookingHistoryBucket(b) === 'Ongoing').length,
    Upcoming: baseList.filter(b => getBookingHistoryBucket(b) === 'Upcoming').length,
    Cancelled: baseList.filter(b => getBookingHistoryBucket(b) === 'Cancelled').length
  };
  const tabs = [
    {
      id: 'ALL',
      label: `All Bookings (${counts.ALL})`,
      icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`
    },
    {
      id: 'Completed',
      label: `Completed (${counts.Completed})`,
      icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`
    },
    {
      id: 'Ongoing',
      label: `Ongoing (${counts.Ongoing})`,
      icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>`
    },
    {
      id: 'Upcoming',
      label: `Upcoming (${counts.Upcoming})`,
      icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>`
    },
    {
      id: 'Cancelled',
      label: `Cancelled (${counts.Cancelled})`,
      icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>`
    }
  ];
  return tabs.map(t => `
    <button type="button" class="bh-tab-pill ${activeStatus === t.id ? 'active' : ''}" onclick="setBookingHistoryStatus('${t.id}')">
      ${t.icon}
      <span>${t.label}</span>
    </button>
  `).join('');
}

function renderBookingHistoryCardHtml(b) {
  const bucket = getBookingHistoryBucket(b);
  const statusClass = bucket === 'Completed'
    ? 'completed'
    : bucket === 'Cancelled'
      ? 'cancelled'
      : bucket === 'Upcoming'
        ? 'upcoming'
        : 'ongoing';
  const statusLabel = bucket === 'Ongoing' && String(b.tripStatus || '').toLowerCase() === 'active'
    ? 'Ongoing'
    : escapeHtml(b.tripStatus || bucket);
  const singularCat = escapeHtml(formatSingularVehicleCategory(b.vehicleCategory));
  const modelText = b.vehicleModel ? ` • ${escapeHtml(b.vehicleModel)}` : '';
  const companyText = b.companyName ? ` — ${escapeHtml(b.companyName)}` : '';
  const displayDate = escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '—');
  const displayPickup = escapeHtml(b.pickupTime ? formatPickupTime12h(b.pickupTime) : '12:00 AM');
  const totalExpVal = getBookingTripExpensesTotal(b);
  const gstLabel = Number(b.gstPercent) > 0 ? `GST (${Number(b.gstPercent)}%)` : 'GST';
  const isPaid = String(b.paymentStatus || '').toLowerCase() === 'paid';

  const mobileVehicleLabel = b.vehicleModel
    ? `${escapeHtml(b.vehicleModel)}${singularCat ? ' (' + singularCat + ')' : ''}`
    : singularCat || 'Sedan';
  const mobilePaymentLabel = isPaid
    ? `Paid${b.paymentChannel ? ' • ' + escapeHtml(b.paymentChannel) : ''}`
    : `Unpaid${b.paymentChannel ? ' • ' + escapeHtml(b.paymentChannel) : ''}`;
  const statusIconSvg = bucket === 'Completed'
    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-1.1 14.3-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4Z"/></svg>`
    : bucket === 'Cancelled'
      ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm3.5 12.1-1.4 1.4L12 13.4l-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1Z"/></svg>`
      : bucket === 'Upcoming'
        ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`
        : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>`;
  const customerPhoneText = b.customerPhone ? String(b.customerPhone).trim() : '';
  const driverPhoneText = b.driverPhone ? String(b.driverPhone).trim() : '';
  const vehRegText = b.vehicleNumber ? String(b.vehicleNumber).trim() : '';

  return `
    <div class="bh-card">
      <div class="bh-card-desktop">
        <div class="bh-card-top">
          <div class="bh-card-main-left">
            <div class="bh-vehicle-thumb">
              ${renderBookingVehicleSvg(b.vehicleCategory)}
            </div>
            <div class="bh-card-info">
              <div class="bh-title-line">
                <h3 class="bh-card-title">${escapeHtml(b.customerName || 'Customer')}${companyText} (${singularCat}${modelText})</h3>
                <span class="bh-status-pill ${statusClass}">${statusLabel}</span>
                <span class="bh-payment-pill ${isPaid ? 'paid' : 'pending'}" title="Click to toggle Paid / Pending" onclick="toggleBookingPayment('${b.id}')">${escapeHtml(b.paymentStatus || 'Pending')} (${escapeHtml(b.paymentChannel || 'UPI')})</span>
              </div>
              <div class="bh-route-line">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#DC2626" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>
                <span>${escapeHtml(b.pickupLocation || 'Pickup')}</span>
                <span>&#8594;</span>
                <span>${escapeHtml(b.dropLocation || 'Drop')}</span>
                <span class="bh-package-pill">${escapeHtml(b.tripPackage || 'Outstation Package')}</span>
              </div>
              <div class="bh-meta-line">
                <span class="bh-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
                  <span>Customer Address: <strong>${escapeHtml(b.customerAddress || 'N/A')}</strong></span>
                </span>
                <span class="bh-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M3.5 15l6.5-2M20.5 15L14 13"/></svg>
                  <span>Driver: <strong>${escapeHtml(b.driverName || 'Auto Assigned')}${b.driverPhone ? ' (' + escapeHtml(b.driverPhone) + ')' : ''}</strong></span>
                </span>
                <span class="bh-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg>
                  <span>Vehicle: <strong>${b.vehicleModel ? escapeHtml(b.vehicleModel) + ' - ' : ''}${escapeHtml(b.vehicleNumber || 'N/A')}</strong></span>
                </span>
              </div>
            </div>
          </div>
          <div class="bh-card-datetime">
            <div class="bh-datetime-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              <span>Date: <strong>${displayDate}</strong></span>
            </div>
            <div class="bh-datetime-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              <span>Pickup: <strong>${displayPickup}</strong></span>
            </div>
          </div>
        </div>

        <div class="bh-metrics-strip">
          <div class="bh-metric-tile">
            <div class="bh-metric-icon">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 10l9-6 9 6v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9z"/><path d="M7 14h10"/></svg>
            </div>
            <div>
              <div class="bh-metric-label">Base Fare</div>
              <div class="bh-metric-value">${formatInr(b.baseAmount)}</div>
            </div>
          </div>

          <div class="bh-metric-tile">
            <div class="bh-metric-icon slate">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M4 20V8l4-3v15M20 20V8l-4-3v15M8 10h8M8 14h8"/></svg>
            </div>
            <div>
              <div class="bh-metric-label">Toll</div>
              <div class="bh-metric-value">${formatInr(b.tollCharges)}</div>
            </div>
          </div>

          <div class="bh-metric-tile">
            <div class="bh-metric-icon slate">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 17V8h4a3 3 0 0 1 0 6H9"/></svg>
            </div>
            <div>
              <div class="bh-metric-label">Parking</div>
              <div class="bh-metric-value">${formatInr(b.parkingCharges || 0)}</div>
            </div>
          </div>

          <div class="bh-metric-tile">
            <div class="bh-metric-icon slate">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M4 4h16v16l-3-2-2 2-3-2-3 2-2-2-3 2V4z"/><path d="M9 10h6M9 14h4"/></svg>
            </div>
            <div>
              <div class="bh-metric-label">${gstLabel}</div>
              <div class="bh-metric-value">${formatInr(b.gstAmount)}</div>
            </div>
          </div>

          <div class="bh-metric-tile expenses" onclick="openTripExpenseEditor('${b.id}')" title="Click to edit trip expenses">
            <div class="bh-metric-icon red">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M6 3h12v18l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5V3z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>
            </div>
            <div>
              <div class="bh-metric-label">Trip Expenses</div>
              <div class="bh-metric-value">${formatInr(totalExpVal)}</div>
            </div>
          </div>
        </div>

        <div class="bh-actions-row">
          <button type="button" class="bh-btn-primary" onclick="downloadBookingInvoiceDoc('${b.id}')">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
            <span>Download Invoice PDF</span>
          </button>
          ${bucket !== 'Completed' && bucket !== 'Cancelled' ? `
            <button type="button" class="btn-green-filled" style="padding:8px 13px; border-radius:9px; font-size:12.5px;" onclick="setBookingStatus('${b.id}', 'Completed')">
              <span>&#10003; Mark Completed</span>
            </button>
          ` : ''}
          <button type="button" class="bh-btn-outline" onclick="openBookingModal('${b.id}', false)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            <span>Edit Details</span>
          </button>
          <button type="button" class="bh-btn-outline" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
            <span>View Trip Details</span>
          </button>
          <button type="button" class="bh-btn-outline" onclick="openTripExpenseEditor('${b.id}')">
            <span style="font-weight:800;">&#8377;</span>
            <span>Edit Expenses</span>
          </button>
          <button type="button" class="bh-btn-delete" onclick="deleteBooking('${b.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div class="bh-card-mobile">
        <div class="bh-mob-header">
          <div class="bh-mob-vehicle-thumb">
            ${renderBookingVehicleSvg(b.vehicleCategory)}
          </div>
          <div class="bh-mob-header-body">
            <div class="bh-mob-title-row">
              <h3 class="bh-mob-customer-name">${escapeHtml(b.customerName || 'Customer')}${b.companyName ? `<span class="bh-mob-company">${companyText}</span>` : ''}</h3>
              <span class="bh-mob-status-pill ${statusClass}">
                ${statusIconSvg}
                <span>${statusLabel}</span>
              </span>
            </div>
            <div class="bh-mob-meta-stack">
              <div class="bh-mob-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2.1" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                <span>Date: <strong>${displayDate}</strong></span>
              </div>
              <div class="bh-mob-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#64748B" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm3.6 13.4-4.6-2.7V7h1.8v4.7l3.7 2.2Z"/></svg>
                <span>Pickup: <strong>${displayPickup}</strong></span>
              </div>
              <div class="bh-mob-meta-row bh-mob-vehicle-line">
                <span class="bh-mob-dot" aria-hidden="true">&#8226;</span>
                <strong>${mobileVehicleLabel}</strong>
                <button type="button" class="bh-mob-pay-pill ${isPaid ? 'paid' : 'unpaid'}" onclick="toggleBookingPayment('${b.id}')" title="Tap to toggle payment status">
                  ${mobilePaymentLabel}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="bh-mob-route-row">
          <div class="bh-mob-route-points">
            <span class="bh-mob-point">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#EF4444" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>
              <span>${escapeHtml(b.pickupLocation || 'Pickup')}</span>
            </span>
            <span class="bh-mob-arrow" aria-hidden="true">&#8594;</span>
            <span class="bh-mob-point">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#2563EB" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>
              <span>${escapeHtml(b.dropLocation || 'Drop')}</span>
            </span>
          </div>
          <span class="bh-mob-trip-type">${escapeHtml(b.tripPackage || 'One-Way')}</span>
        </div>

        <div class="bh-mob-fare-box">
          <div class="bh-mob-fare-grid">
            <div class="bh-mob-fare-col">
              <div class="bh-mob-fare-lbl">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><path d="M9 4h6a2 2 0 0 1 2 2v1h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2V6a2 2 0 0 1 2-2Zm0 3h6V6H9v1Zm3 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg>
                <span>Base Fare</span>
              </div>
              <div class="bh-mob-fare-val">${formatInr(b.baseAmount)}</div>
            </div>
            <div class="bh-mob-fare-col">
              <div class="bh-mob-fare-lbl">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><path d="M4 5h16v3H4V5Zm2 4h3v11H6V9Zm9 0h3v11h-3V9Zm-6 2h6v3H9v-3Z"/></svg>
                <span>Toll</span>
              </div>
              <div class="bh-mob-fare-val">${formatInr(b.tollCharges)}</div>
            </div>
            <div class="bh-mob-fare-col">
              <div class="bh-mob-fare-lbl">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4.2a3.2 3.2 0 0 1 0 6.4H11V17H9Zm2-5.4h2a1.4 1.4 0 0 0 0-2.8h-2v2.8Z" fill="#FFFFFF"/></svg>
                <span>Parking</span>
              </div>
              <div class="bh-mob-fare-val">${formatInr(b.parkingCharges || 0)}</div>
            </div>
          </div>
        </div>

        <div class="bh-mob-gst-exp-row">
          <div class="bh-mob-gst-card">
            <div class="bh-mob-badge purple" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h14v18l-2.3-1.6-2.4 1.6-2.3-1.6-2.3 1.6-2.4-1.6L5 21V3Zm4 5v2h6V8H9Zm0 4v2h6v-2H9Zm0 4v2h4v-2H9Z"/></svg>
            </div>
            <div class="bh-mob-ge-copy">
              <div class="bh-mob-ge-label">${gstLabel}</div>
              <div class="bh-mob-ge-value">${formatInr(b.gstAmount)}</div>
            </div>
          </div>
          <button type="button" class="bh-mob-exp-card" onclick="openTripExpenseEditor('${b.id}')" title="Tap to edit trip expenses">
            <div class="bh-mob-badge red" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h14v18l-2.3-1.6-2.4 1.6-2.3-1.6-2.3 1.6-2.4-1.6L5 21V3Zm4 5v2h6V8H9Zm0 4v2h6v-2H9Zm0 4v2h4v-2H9Z"/></svg>
            </div>
            <div class="bh-mob-ge-copy">
              <div class="bh-mob-ge-label red">Trip Expenses</div>
              <div class="bh-mob-ge-value red">${formatInr(totalExpVal)}</div>
            </div>
          </button>
        </div>

        <div class="bh-mob-parties">
          <div class="bh-mob-party">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
            <div class="bh-mob-party-text">
              <div>Customer: <strong>${escapeHtml(b.customerName || 'N/A')}</strong>${customerPhoneText ? ` <span class="bh-mob-phone">(${escapeHtml(customerPhoneText)})</span>` : ''}</div>
              ${b.customerAddress ? `<div class="bh-mob-party-sub">${escapeHtml(b.customerAddress)}</div>` : ''}
            </div>
          </div>
          <div class="bh-mob-party">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>
            <div class="bh-mob-party-text">
              <div>Driver: <strong>${escapeHtml(b.driverName || 'Auto Assigned')}</strong>${driverPhoneText ? ` <span class="bh-mob-phone">(${escapeHtml(driverPhoneText)})</span>` : ''}</div>
              ${vehRegText ? `<div class="bh-mob-party-sub">Vehicle Reg: <strong>${escapeHtml(vehRegText)}</strong></div>` : ''}
            </div>
          </div>
        </div>

        <div class="bh-mob-actions">
          <button type="button" class="bh-mob-btn-primary" onclick="downloadBookingInvoiceDoc('${b.id}')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
            <span>Download Invoice PDF</span>
          </button>
          ${bucket !== 'Completed' && bucket !== 'Cancelled' ? `
            <button type="button" class="bh-mob-btn-complete" onclick="setBookingStatus('${b.id}', 'Completed')">
              <span>&#10003; Mark Completed</span>
            </button>
          ` : ''}
          <div class="bh-mob-btn-grid">
            <button type="button" class="bh-mob-btn-outline" onclick="openBookingModal('${b.id}', false)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              <span>Edit Details</span>
            </button>
            <button type="button" class="bh-mob-btn-outline" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
              <span>View Trip Details</span>
            </button>
            <button type="button" class="bh-mob-btn-outline" onclick="openTripExpenseEditor('${b.id}')">
              <span style="font-weight:800;">&#8377;</span>
              <span>Edit Expenses</span>
            </button>
            <button type="button" class="bh-mob-btn-delete" onclick="deleteBooking('${b.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderBookingHistoryCardsHtml(baseList) {
  const activeStatus = state.bookingHistoryStatus || 'ALL';
  const filtered = activeStatus === 'ALL'
    ? baseList
    : baseList.filter(b => getBookingHistoryBucket(b) === activeStatus);

  if (state.bookings.length === 0) {
    return `<div class="crm-white-card" style="text-align:center; padding:26px;">No saved bookings yet. Click <strong>+ New Booking</strong> at the top right to open the Cab Booking Form.</div>`;
  }
  if (filtered.length === 0) {
    return `<div class="crm-white-card" style="text-align:center; padding:26px;">No bookings match your selected status, search, or date filters. <button type="button" class="btn-outlined" style="margin-left:8px;" onclick="resetBookingHistoryFilters()">Reset Filters</button></div>`;
  }
  return filtered.map(renderBookingHistoryCardHtml).join('');
}

function updateBookingHistoryResultsOnly() {
  const baseList = getBookingsMatchingSearchAndDate();
  const tabsEl = document.getElementById('booking-history-tabs-anchor');
  const cardsEl = document.getElementById('booking-history-cards-anchor');
  if (tabsEl) tabsEl.innerHTML = renderBookingHistoryTabsHtml(baseList);
  if (cardsEl) cardsEl.innerHTML = renderBookingHistoryCardsHtml(baseList);
}

function onBookingHistorySearchInput(value) {
  state.bookingHistorySearch = value;
  updateBookingHistoryResultsOnly();
}

function setBookingHistoryStatus(status) {
  state.bookingHistoryStatus = status;
  state.bookingHistoryDateMenuOpen = false;
  renderApp();
}

function toggleBookingHistoryFilters() {
  state.bookingHistoryFiltersOpen = !state.bookingHistoryFiltersOpen;
  state.bookingHistoryDateMenuOpen = false;
  renderApp();
}

function setBookingHistoryVehicleFilter(value) {
  state.bookingHistoryVehicleFilter = value || 'ALL';
  renderApp();
}

function setBookingHistoryPaymentFilter(value) {
  state.bookingHistoryPaymentFilter = value || 'ALL';
  renderApp();
}

function toggleBookingHistoryDateMenu() {
  state.bookingHistoryDateMenuOpen = !state.bookingHistoryDateMenuOpen;
  renderApp();
}

function setBookingHistoryDatePreset(preset) {
  state.bookingHistoryDatePreset = preset;
  if (preset !== 'CUSTOM') {
    state.bookingHistoryDateMenuOpen = false;
  }
  renderApp();
}

function applyBookingHistoryCustomDates() {
  const fromEl = document.getElementById('bh-custom-from');
  const toEl = document.getElementById('bh-custom-to');
  state.bookingHistoryFromDate = fromEl ? fromEl.value : '';
  state.bookingHistoryToDate = toEl ? toEl.value : '';
  state.bookingHistoryDatePreset = 'CUSTOM';
  state.bookingHistoryDateMenuOpen = false;
  renderApp();
}

function resetBookingHistoryFilters() {
  state.bookingHistorySearch = '';
  state.bookingHistoryStatus = 'ALL';
  state.bookingHistoryDatePreset = 'ALL';
  state.bookingHistoryFromDate = '';
  state.bookingHistoryToDate = '';
  state.bookingHistoryVehicleFilter = 'ALL';
  state.bookingHistoryPaymentFilter = 'ALL';
  state.bookingHistoryDateMenuOpen = false;
  renderApp();
}

function escapeJsSingleQuotedAttr(value) {
  const jsEscaped = String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return jsEscaped
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeBookingNum(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? '').replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatBookingDateSafe(rawVal) {
  if (!rawVal) return '';
  if (rawVal instanceof Date && !Number.isNaN(rawVal.getTime())) {
    const dd = String(rawVal.getDate()).padStart(2, '0');
    const mm = String(rawVal.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${rawVal.getFullYear()}`;
  }
  const s = String(rawVal).trim();
  if (!s) return '';
  return isoDateToDdMmYyyy(s) || s;
}

function findBookingByAnyId(bookingId) {
  const list = Array.isArray(state?.bookings) ? state.bookings : [];
  if (list.length === 0) return null;
  const exact = list.find(item => item && item.id === bookingId);
  if (exact) return exact;
  const needle = String(bookingId ?? '').trim();
  if (!needle) return null;
  return list.find(item => {
    if (!item) return false;
    if (String(item.id ?? '').trim() === needle) return true;
    if (item.bookingId && String(item.bookingId).trim() === needle) return true;
    if (item.tripId && String(item.tripId).trim() === needle) return true;
    try {
      if (buildInvoiceNumber(item) === needle) return true;
    } catch (_) {}
    return false;
  }) || null;
}

function renderTripDetailsFallbackModal(titleText, messageText) {
  openModal(`
    <div class="modal-wave-header">
      <div class="tdm-header-copy">
        <div class="tdm-title">${escapeHtml(titleText || 'Trip Details')}</div>
      </div>
      <button type="button" class="back-white-btn" onclick="closeModal()" title="Close" aria-label="Close">&#10005;</button>
    </div>
    <div class="modal-body-scroll tdm-body">
      <div class="tdm-error-card">
        <div class="tdm-error-title">${escapeHtml(titleText || 'Unable to display trip details')}</div>
        <div class="tdm-error-text">${escapeHtml(messageText || 'The selected trip record could not be found. Please return and try again.')}</div>
        <button type="button" class="bh-btn-primary" onclick="closeModal()">Close</button>
      </div>
    </div>
  `);
}

function openBookingTripDetailsModal(bookingId) {
  try {
    const b = findBookingByAnyId(bookingId);
    if (!b) {
      renderTripDetailsFallbackModal(
        'Trip Record Not Found',
        'No matching booking record was found for the selected trip. Please refresh the list and try again.'
      );
      return;
    }

    const idAttr = escapeJsSingleQuotedAttr(b.id);
    const invNo = String(b.invoiceNumber || '').trim() || buildInvoiceNumber(b);
    const tripIdText = String(b.bookingId || b.tripId || b.id || '').trim();
    const customerName = String(b.customerName || '').trim();
    const customerPhone = String(b.customerPhone || '').trim();
    const customerAddress = String(b.customerAddress || '').trim();
    const pickupLoc = String(b.pickupLocation || '').trim();
    const dropLoc = String(b.dropLocation || '').trim();
    const tripPackage = String(b.tripPackage || '').trim();
    const displayDate = formatBookingDateSafe(b.tripDate);
    const rawPickupTime = String(b.pickupTime || '').trim();
    const displayPickup = rawPickupTime ? formatPickupTime12h(rawPickupTime) : '';
    const rawDropTime = String(b.dropTime || b.drop_time || b.returnTime || '').trim();
    const displayDropTime = rawDropTime ? formatPickupTime12h(rawDropTime) : '';
    const distKm = safeBookingNum(b.distanceKm);

    const vehParts = [
      String(b.vehicleCategory || '').trim(),
      String(b.vehicleModel || '').trim()
    ].filter(Boolean);
    const vehName = vehParts.join(' • ');
    const vehReg = String(b.vehicleNumber || '').trim();
    const driverName = String(b.driverName || '').trim();
    const driverPhone = String(b.driverPhone || '').trim();

    const baseAmt = Math.max(0, safeBookingNum(b.baseAmount));
    const tollAmt = Math.max(0, safeBookingNum(b.tollCharges));
    const parkingAmt = Math.max(0, safeBookingNum(b.parkingCharges));
    const gstPct = Math.max(0, safeBookingNum(b.gstPercent));
    const gstAmt = Math.max(0, safeBookingNum(b.gstAmount));
    const fuelExp = Math.max(0, safeBookingNum(b.fuelExpense));
    const bataExp = Math.max(0, safeBookingNum(b.driverBata));
    const tollExp = Math.max(0, safeBookingNum(b.tollExpense));
    const parkingExp = Math.max(0, safeBookingNum(b.parkingExpense));
    const otherExp = Math.max(0, safeBookingNum(b.otherExpense));
    const itemExpSum = fuelExp + bataExp + tollExp + parkingExp + otherExp;
    const totalExpVal = Math.max(itemExpSum, Math.max(0, safeBookingNum(b.expenseAmount)));
    const rawTotal = safeBookingNum(b.totalAmount);
    const totalAmt = rawTotal > 0 ? rawTotal : (baseAmt + tollAmt + parkingAmt + gstAmt);
    const netProfit = totalAmt - totalExpVal - gstAmt;

    const tripStatus = String(b.tripStatus || '').trim();
    const tripStatusCls = /completed/i.test(tripStatus) ? 'green' : /cancel/i.test(tripStatus) ? 'red' : 'blue';
    const paymentStatus = String(b.paymentStatus || '').trim();
    const paymentChannel = String(b.paymentChannel || '').trim();
    const payStatusCls = /^paid$/i.test(paymentStatus) ? 'green' : 'amber';
    const expNotes = String(b.expenseNotes || '').trim();

    const routeLine = pickupLoc && dropLoc
      ? `${escapeHtml(pickupLoc)} &#8594; ${escapeHtml(dropLoc)}`
      : escapeHtml(pickupLoc || dropLoc || '');

    const metaParts = [];
    if (tripPackage) metaParts.push(`<span>${escapeHtml(tripPackage)}</span>`);
    if (displayDate) metaParts.push(`<span>Date: <strong>${escapeHtml(displayDate)}</strong></span>`);
    if (displayPickup) metaParts.push(`<span>Pickup: <strong>${escapeHtml(displayPickup)}</strong></span>`);
    if (displayDropTime) metaParts.push(`<span>Drop: <strong>${escapeHtml(displayDropTime)}</strong></span>`);
    if (distKm > 0) metaParts.push(`<span>Distance: <strong>${escapeHtml(distKm)} km</strong></span>`);

    const infoCards = [];
    if (tripIdText || invNo) {
      infoCards.push(`
        <div class="tdm-info-card">
          <div class="tdm-info-label">Booking / Invoice ID</div>
          <div class="tdm-info-value">${escapeHtml(invNo || tripIdText)}</div>
          ${tripIdText && tripIdText !== invNo ? `<div class="tdm-info-sub">Trip ID: ${escapeHtml(tripIdText)}</div>` : ''}
        </div>
      `);
    }
    if (customerName || customerPhone || customerAddress) {
      infoCards.push(`
        <div class="tdm-info-card">
          <div class="tdm-info-label">Customer Details</div>
          ${customerName ? `<div class="tdm-info-value">${escapeHtml(customerName)}</div>` : ''}
          ${customerPhone ? `<div class="tdm-info-sub">${escapeHtml(customerPhone)}</div>` : ''}
          ${customerAddress ? `<div class="tdm-info-sub">${escapeHtml(customerAddress)}</div>` : ''}
        </div>
      `);
    }
    if (vehName || vehReg) {
      infoCards.push(`
        <div class="tdm-info-card">
          <div class="tdm-info-label">Vehicle Details</div>
          ${vehName ? `<div class="tdm-info-value">${escapeHtml(vehName)}</div>` : ''}
          ${vehReg ? `<div class="tdm-info-sub">Reg: ${escapeHtml(vehReg)}</div>` : ''}
        </div>
      `);
    }
    if (driverName || driverPhone) {
      infoCards.push(`
        <div class="tdm-info-card">
          <div class="tdm-info-label">Driver Details</div>
          ${driverName ? `<div class="tdm-info-value">${escapeHtml(driverName)}</div>` : ''}
          ${driverPhone ? `<div class="tdm-info-sub">${escapeHtml(driverPhone)}</div>` : ''}
        </div>
      `);
    }

    const breakdownParts = [];
    if (fuelExp > 0) breakdownParts.push(`Fuel ${formatInr(fuelExp)}`);
    if (bataExp > 0) breakdownParts.push(`Driver Bata ${formatInr(bataExp)}`);
    if (tollExp > 0) breakdownParts.push(`Toll Gate ${formatInr(tollExp)}`);
    if (parkingExp > 0) breakdownParts.push(`Parking ${formatInr(parkingExp)}`);
    if (otherExp > 0) breakdownParts.push(`Other ${formatInr(otherExp)}`);

    const subHeaderParts = [invNo, customerName].filter(Boolean);

    openModal(`
      <div class="modal-wave-header">
        <div class="tdm-header-copy">
          <div class="tdm-title">Trip Details &amp; Financial Summary</div>
          ${subHeaderParts.length ? `<div class="tdm-sub">${escapeHtml(subHeaderParts.join(' • '))}</div>` : ''}
        </div>
        <button type="button" class="back-white-btn" onclick="closeModal()" title="Close" aria-label="Close">&#10005;</button>
      </div>
      <div class="modal-body-scroll tdm-body">
        ${(routeLine || metaParts.length || tripStatus || paymentStatus) ? `
          <div class="tdm-route-card">
            <div class="tdm-route-top">
              ${routeLine ? `<div class="tdm-route-line">${routeLine}</div>` : `<div class="tdm-route-line">Trip Summary</div>`}
              <div class="tdm-badges">
                ${tripStatus ? `<span class="status-badge ${tripStatusCls}">${escapeHtml(tripStatus)}</span>` : ''}
                ${paymentStatus ? `<span class="status-badge ${payStatusCls}">${escapeHtml(paymentStatus + (paymentChannel ? ' • ' + paymentChannel : ''))}</span>` : ''}
              </div>
            </div>
            ${metaParts.length ? `<div class="tdm-route-meta">${metaParts.join('')}</div>` : ''}
          </div>
        ` : ''}

        ${infoCards.length ? `<div class="tdm-info-grid">${infoCards.join('')}</div>` : ''}

        <div class="tdm-metrics-grid">
          <div class="bh-metric-tile"><div><div class="bh-metric-label">Base Fare</div><div class="bh-metric-value">${formatInr(baseAmt)}</div></div></div>
          <div class="bh-metric-tile"><div><div class="bh-metric-label">Toll Charges</div><div class="bh-metric-value">${formatInr(tollAmt)}</div></div></div>
          <div class="bh-metric-tile"><div><div class="bh-metric-label">Parking Charges</div><div class="bh-metric-value">${formatInr(parkingAmt)}</div></div></div>
          <div class="bh-metric-tile"><div><div class="bh-metric-label">${gstPct > 0 ? `GST (${escapeHtml(gstPct)}%)` : 'GST'}</div><div class="bh-metric-value">${formatInr(gstAmt)}</div></div></div>
          <div class="bh-metric-tile expenses" onclick="openTripExpenseEditor('${idAttr}')"><div><div class="bh-metric-label">Additional / Trip Expenses</div><div class="bh-metric-value">${formatInr(totalExpVal)}</div></div></div>
          <div class="bh-metric-tile total"><div><div class="bh-metric-label">Total Amount</div><div class="bh-metric-value">${formatInr(totalAmt)}</div></div></div>
          ${totalAmt > 0 ? `<div class="bh-metric-tile profit"><div><div class="bh-metric-label">Net Profit</div><div class="bh-metric-value">${formatInr(netProfit)}</div></div></div>` : ''}
        </div>

        ${(breakdownParts.length || expNotes) ? `
          <div class="tdm-breakdown-box">
            ${breakdownParts.length ? `<div><strong>Expense Breakdown:</strong> ${breakdownParts.join(' • ')}</div>` : ''}
            ${expNotes ? `<div style="margin-top:${breakdownParts.length ? '4px' : '0'};"><strong>Notes:</strong> ${escapeHtml(expNotes)}</div>` : ''}
          </div>
        ` : ''}

        <div class="tdm-actions">
          ${tripStatus && !/completed|cancel/i.test(tripStatus)
            ? `<button type="button" class="btn-green-filled" onclick="closeModal(); setBookingStatus('${idAttr}','Completed');">&#10003; Mark Completed</button>`
            : ''}
          <button type="button" class="bh-btn-outline" onclick="openTripExpenseEditor('${idAttr}')">&#8377; Edit Trip Expenses</button>
          <button type="button" class="bh-btn-primary" onclick="downloadBookingInvoiceDoc('${idAttr}')">&#11015; Download Invoice PDF</button>
          <button type="button" class="bh-btn-outline" onclick="closeModal()">Close</button>
        </div>
      </div>
    `);
  } catch (err) {
    console.error('openBookingTripDetailsModal error:', err);
    renderTripDetailsFallbackModal(
      'Unable to Display Trip Details',
      'Some data in this trip record could not be formatted. Please close and try opening another record.'
    );
  }
}
window.openBookingTripDetailsModal = openBookingTripDetailsModal;

function renderBookingHistorySection() {
  const editingObj = state.bookings.find(b => b.id === state.editingBookingId) || {};
  const inlineForm = state.isFormOpen ? buildBookingFormFieldsHtml(editingObj, false, 'bk') : '';
  const baseList = getBookingsMatchingSearchAndDate();
  const dateRange = getBookingHistoryDateRange();
  const datePreset = state.bookingHistoryDatePreset || 'ALL';
  const hasExtraFilters =
    (state.bookingHistoryVehicleFilter && state.bookingHistoryVehicleFilter !== 'ALL') ||
    (state.bookingHistoryPaymentFilter && state.bookingHistoryPaymentFilter !== 'ALL');

  const header = `
    <div class="bh-hero-bar">
      <div class="bh-hero-left">
        <button type="button" class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <div class="bh-hero-icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
        </div>
        <div>
          <h2 class="bh-hero-title">Booking History</h2>
          <div class="bh-hero-breadcrumb">Home &rsaquo; Bookings &rsaquo; Booking History</div>
        </div>
      </div>

      <div class="bh-hero-controls">
        <div class="bh-search-wrap">
          <span class="bh-search-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          </span>
          <input
            id="bh-search-input"
            type="search"
            class="bh-search-input"
            placeholder="Search by Customer, Booking ID, Vehicle, Route..."
            value="${escapeHtml(state.bookingHistorySearch || '')}"
            oninput="onBookingHistorySearchInput(this.value)"
          />
        </div>
        <button
          type="button"
          class="bh-filter-square-btn ${state.bookingHistoryFiltersOpen || hasExtraFilters ? 'active' : ''}"
          title="Filter by Vehicle or Payment Status"
          onclick="toggleBookingHistoryFilters()"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>
        </button>
        <button type="button" class="bh-new-booking-btn" onclick="openBookingModal(null, false)">
          <span>&#43;</span>
          <span>New Booking</span>
        </button>
      </div>
    </div>

    <div class="bh-filter-panel">
      <div class="bh-filter-bar-row">
        <div id="booking-history-tabs-anchor" class="bh-tabs-group">
          ${renderBookingHistoryTabsHtml(baseList)}
        </div>

        <div class="bh-date-dropdown-wrap">
          <button type="button" class="bh-date-btn" onclick="toggleBookingHistoryDateMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2.1"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>${escapeHtml(dateRange.label)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
          </button>

          ${state.bookingHistoryDateMenuOpen ? `
            <div class="bh-date-popover">
              <button type="button" class="bh-date-opt-btn ${datePreset === 'ALL' ? 'active' : ''}" onclick="setBookingHistoryDatePreset('ALL')">All Dates</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'THIS_MONTH' ? 'active' : ''}" onclick="setBookingHistoryDatePreset('THIS_MONTH')">This Month</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'LAST_15' ? 'active' : ''}" onclick="setBookingHistoryDatePreset('LAST_15')">Last 15 Days</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'CUSTOM' ? 'active' : ''}" onclick="setBookingHistoryDatePreset('CUSTOM')">Custom Range</button>

              ${datePreset === 'CUSTOM' ? `
                <div class="bh-date-custom-grid">
                  <div>
                    <label for="bh-custom-from">From</label>
                    <input id="bh-custom-from" type="date" value="${escapeHtml(state.bookingHistoryFromDate || '')}" />
                  </div>
                  <div>
                    <label for="bh-custom-to">To</label>
                    <input id="bh-custom-to" type="date" value="${escapeHtml(state.bookingHistoryToDate || '')}" />
                  </div>
                  <button type="button" class="bh-btn-primary" style="grid-column:1 / -1; justify-content:center;" onclick="applyBookingHistoryCustomDates()">Apply Range</button>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>

      ${state.bookingHistoryFiltersOpen ? `
        <div class="bh-extra-filters-row">
          <select class="bh-extra-select" onchange="setBookingHistoryVehicleFilter(this.value)" aria-label="Filter by vehicle category">
            <option value="ALL" ${(state.bookingHistoryVehicleFilter || 'ALL') === 'ALL' ? 'selected' : ''}>All Vehicle Categories</option>
            <option value="Sedans" ${state.bookingHistoryVehicleFilter === 'Sedans' ? 'selected' : ''}>Sedans</option>
            <option value="Compact SUVs" ${state.bookingHistoryVehicleFilter === 'Compact SUVs' ? 'selected' : ''}>Compact SUVs</option>
            <option value="SUVs" ${state.bookingHistoryVehicleFilter === 'SUVs' ? 'selected' : ''}>SUVs</option>
            <option value="Tourist Travellers" ${state.bookingHistoryVehicleFilter === 'Tourist Travellers' ? 'selected' : ''}>Tourist Travellers</option>
          </select>
          <select class="bh-extra-select" onchange="setBookingHistoryPaymentFilter(this.value)" aria-label="Filter by payment status">
            <option value="ALL" ${(state.bookingHistoryPaymentFilter || 'ALL') === 'ALL' ? 'selected' : ''}>All Payment Status</option>
            <option value="Paid" ${state.bookingHistoryPaymentFilter === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Pending" ${state.bookingHistoryPaymentFilter === 'Pending' ? 'selected' : ''}>Pending</option>
          </select>
          ${hasExtraFilters || state.bookingHistorySearch || datePreset !== 'ALL' || state.bookingHistoryStatus !== 'ALL' ? `
            <button type="button" class="bh-btn-outline" style="height:34px;" onclick="resetBookingHistoryFilters()">Reset Filters</button>
          ` : ''}
        </div>
      ` : ''}
    </div>
  `;

  const historyList = `<div id="booking-history-cards-anchor">${renderBookingHistoryCardsHtml(baseList)}</div>`;
  return header + inlineForm + historyList;
}

function getInvoiceHistoryDateRange() {
  const preset = state.invoiceHistoryDatePreset || 'ALL';
  const now = new Date();
  const fmtIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const fmtPretty = (iso) => {
    const ms = parseDdMmYyyyToMs(iso);
    if (ms === null) return iso;
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };
  if (preset === 'THIS_MONTH') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const sIso = fmtIso(start);
    const eIso = fmtIso(end);
    return { from: sIso, to: eIso, label: `${fmtPretty(sIso)} – ${fmtPretty(eIso)}` };
  }
  if (preset === 'LAST_15') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);
    const sIso = fmtIso(start);
    const eIso = fmtIso(now);
    return { from: sIso, to: eIso, label: `${fmtPretty(sIso)} – ${fmtPretty(eIso)}` };
  }
  if (preset === 'CUSTOM' && (state.invoiceHistoryFromDate || state.invoiceHistoryToDate)) {
    const fromLabel = state.invoiceHistoryFromDate ? fmtPretty(state.invoiceHistoryFromDate) : 'Start';
    const toLabel = state.invoiceHistoryToDate ? fmtPretty(state.invoiceHistoryToDate) : 'End';
    return {
      from: state.invoiceHistoryFromDate || '',
      to: state.invoiceHistoryToDate || '',
      label: `${fromLabel} – ${toLabel}`
    };
  }
  return { from: '', to: '', label: 'All Dates' };
}

function getFilteredInvoicesList() {
  const q = String(state.invoiceHistorySearch || '').trim().toLowerCase();
  const range = getInvoiceHistoryDateRange();
  const fromMs = range.from ? parseDdMmYyyyToMs(range.from) : null;
  const toMsRaw = range.to ? parseDdMmYyyyToMs(range.to) : null;
  const toMs = toMsRaw !== null ? toMsRaw + 86399999 : null;
  const statusFilter = state.invoiceHistoryStatus || 'ALL';
  const vehFilter = state.invoiceHistoryVehicleFilter || 'ALL';

  return state.bookings.filter(b => {
    if (fromMs !== null || toMs !== null) {
      const tripMs = parseDdMmYyyyToMs(b.tripDate);
      if (tripMs === null) return false;
      if (fromMs !== null && tripMs < fromMs) return false;
      if (toMs !== null && tripMs > toMs) return false;
    }
    if (statusFilter === 'Paid' && String(b.paymentStatus || '').toLowerCase() !== 'paid') return false;
    if (statusFilter === 'Pending' && String(b.paymentStatus || '').toLowerCase() === 'paid') return false;
    if (statusFilter.startsWith('TRIP:')) {
      const targetTrip = statusFilter.slice(5);
      if (getBookingHistoryBucket(b) !== targetTrip) return false;
    }
    if (vehFilter !== 'ALL' && String(b.vehicleCategory || '') !== vehFilter) return false;

    if (!q) return true;
    const invNo = buildInvoiceNumber(b).toLowerCase();
    const haystack = [
      b.id,
      invNo,
      b.customerName,
      b.companyName,
      b.customerPhone,
      b.customerAddress,
      b.pickupLocation,
      b.dropLocation,
      b.tripPackage,
      b.vehicleCategory,
      b.vehicleModel,
      b.vehicleNumber,
      b.driverName,
      b.driverPhone
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

function renderInvoiceHistoryTableAreaHtml() {
  const filtered = getFilteredInvoicesList();
  const totalCount = filtered.length;
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(Math.max(1, Number(state.invoiceHistoryPage) || 1), totalPages);
  state.invoiceHistoryPage = currentPage;

  if (state.bookings.length === 0) {
    return `
      <div class="ih-table-card">
        <div class="ih-empty-box">
          No saved invoice records yet. Click <strong>+ Generate New Invoice</strong> above to create an invoice.
        </div>
      </div>
    `;
  }

  if (totalCount === 0) {
    return `
      <div class="ih-table-card">
        <div class="ih-empty-box">
          No invoices match the current search or filter criteria.
          <div style="margin-top:10px;">
            <button type="button" class="ih-act-btn outline" style="width:auto; display:inline-flex;" onclick="resetInvoiceHistoryFilters()">Reset Filters</button>
          </div>
        </div>
      </div>
    `;
  }

  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);
  const startNum = startIdx + 1;
  const endNum = startIdx + pageRows.length;

  const rowsHtml = pageRows.map((b, idx) => {
    const invNo = buildInvoiceNumber(b);
    const displayDate = isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '—';
    const tripBucket = getBookingHistoryBucket(b);
    const tripStatusLabel = b.tripStatus || tripBucket || 'Completed';
    const singularCat = escapeHtml(formatSingularVehicleCategory(b.vehicleCategory));
    const modelDash = b.vehicleModel ? ` - ${escapeHtml(b.vehicleModel)}` : '';
    const isPaid = String(b.paymentStatus || '').toLowerCase() === 'paid';
    const gstPct = Number(b.gstPercent) || 0;
    const pkgText = `${escapeHtml(b.tripPackage || 'Outstation Package')} (${Number(b.distanceKm) || 0} km)`;

    return `
      <tr>
        <td class="ih-row-num">${startIdx + idx + 1}</td>
        <td>
          <div class="ih-inv-cell">
            <div class="ih-doc-icon-box" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>
            </div>
            <div>
              <div class="ih-inv-no">${escapeHtml(invNo)}</div>
              <div class="ih-inv-date">Date: ${escapeHtml(displayDate)}</div>
              <span class="ih-trip-chip">Trip: ${escapeHtml(tripStatusLabel)}</span>
            </div>
          </div>
        </td>
        <td>
          <div class="ih-stack">
            <div class="ih-detail-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span><strong>${escapeHtml(b.customerName || 'Customer')}</strong>${b.companyName ? ` (${escapeHtml(b.companyName)})` : ''}</span>
            </div>
            <div class="ih-detail-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              <span>${escapeHtml(b.customerPhone || 'N/A')}</span>
            </div>
            <div class="ih-detail-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#DC2626" stroke="#DC2626" stroke-width="1.6"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
              <span><strong>${escapeHtml(b.pickupLocation || 'Pickup')}</strong> &#8594; <strong>${escapeHtml(b.dropLocation || 'Drop')}</strong></span>
            </div>
            <span class="ih-pkg-chip">${pkgText}</span>
          </div>
        </td>
        <td>
          <div class="ih-stack">
            <div class="ih-detail-line">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
              <span>Vehicle: <strong>${singularCat}${modelDash}</strong><br/><span class="ih-sub-paren">(${escapeHtml(b.vehicleNumber || 'N/A')})</span></span>
            </div>
            <div class="ih-detail-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span>Driver: <strong>${escapeHtml(b.driverName || 'Auto Assigned')}</strong>${b.driverPhone ? `<br/><span class="ih-sub-paren">(${escapeHtml(b.driverPhone)})</span>` : ''}</span>
            </div>
          </div>
        </td>
        <td>
          <div class="ih-amount-total ${isPaid ? 'paid' : 'pending'}">${formatInr(b.totalAmount)}</div>
          <div class="ih-amount-grid">
            <span class="ih-amount-lbl">Base Fare:</span><span class="ih-amount-val">${formatInr(b.baseAmount)}</span>
            <span class="ih-amount-lbl">Toll:</span><span class="ih-amount-val">${formatInr(b.tollCharges)}</span>
            <span class="ih-amount-lbl">Parking:</span><span class="ih-amount-val">${formatInr(b.parkingCharges || 0)}</span>
            <span class="ih-amount-lbl">GST (${gstPct}%):</span><span class="ih-amount-val">${formatInr(b.gstAmount)}</span>
          </div>
        </td>
        <td class="ih-status-cell">
          <button
            type="button"
            class="ih-status-pill ${isPaid ? 'paid' : 'pending'}"
            onclick="toggleBookingPayment('${b.id}')"
            title="Click to toggle Paid / Pending"
          >
            ${isPaid
              ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="#16A34A"><circle cx="12" cy="12" r="10"/><path d="m8.5 12.2 2.3 2.3 4.7-4.8" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Paid</span>`
              : `<svg width="14" height="14" viewBox="0 0 24 24" fill="#D97706"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg><span>Pending</span>`}
          </button>
        </td>
        <td>
          <div class="ih-actions-col">
            <button type="button" class="ih-act-btn primary" onclick="downloadBookingInvoiceDoc('${b.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
              <span>Download PDF</span>
            </button>
            <button type="button" class="ih-act-btn outline" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
              <span>View Trip Details</span>
            </button>
            <button type="button" class="ih-act-btn outline" onclick="openBookingModal('${escapeJsSingleQuotedAttr(b.id)}', true)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              <span>Edit Details</span>
            </button>
            <button type="button" class="ih-act-btn danger" onclick="deleteBooking('${escapeJsSingleQuotedAttr(b.id)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
              <span>Delete</span>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  const pageNums = [];
  for (let p = 1; p <= totalPages; p += 1) {
    pageNums.push(`
      <button type="button" class="ih-page-btn ${p === currentPage ? 'active' : ''}" onclick="setInvoiceHistoryPage(${p})">${p}</button>
    `);
  }

  return `
    <div class="ih-table-card">
      <div class="ih-table-wrap">
        <table class="ih-table">
          <thead>
            <tr>
              <th class="ih-col-num">#</th>
              <th>Invoice Details</th>
              <th>Customer &amp; Trip Details</th>
              <th>Vehicle &amp; Driver</th>
              <th>Amount</th>
              <th class="ih-col-status">Status</th>
              <th class="ih-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
      <div class="ih-table-footer">
        <div class="ih-footer-summary">Showing ${startNum} to ${endNum} of ${totalCount} ${totalCount === 1 ? 'invoice' : 'invoices'}</div>
        <div class="ih-pagination">
          <button type="button" class="ih-page-btn" ${currentPage <= 1 ? 'disabled' : ''} onclick="setInvoiceHistoryPage(${currentPage - 1})">&lsaquo; Previous</button>
          ${pageNums.join('')}
          <button type="button" class="ih-page-btn" ${currentPage >= totalPages ? 'disabled' : ''} onclick="setInvoiceHistoryPage(${currentPage + 1})">Next &rsaquo;</button>
        </div>
      </div>
    </div>
  `;
}

function updateInvoiceHistoryResultsOnly() {
  const anchor = document.getElementById('invoice-history-table-anchor');
  if (anchor) {
    anchor.innerHTML = renderInvoiceHistoryTableAreaHtml();
  }
}

function onInvoiceHistorySearchInput(value) {
  state.invoiceHistorySearch = value;
  state.invoiceHistoryPage = 1;
  updateInvoiceHistoryResultsOnly();
}

function toggleInvoiceHistoryDateMenu() {
  state.invoiceHistoryDateMenuOpen = !state.invoiceHistoryDateMenuOpen;
  renderApp();
}

function setInvoiceHistoryDatePreset(preset) {
  state.invoiceHistoryDatePreset = preset;
  state.invoiceHistoryPage = 1;
  if (preset !== 'CUSTOM') {
    state.invoiceHistoryDateMenuOpen = false;
  }
  renderApp();
}

function applyInvoiceHistoryCustomDates() {
  const fromEl = document.getElementById('ih-custom-from');
  const toEl = document.getElementById('ih-custom-to');
  state.invoiceHistoryFromDate = fromEl ? fromEl.value : '';
  state.invoiceHistoryToDate = toEl ? toEl.value : '';
  state.invoiceHistoryDatePreset = 'CUSTOM';
  state.invoiceHistoryDateMenuOpen = false;
  state.invoiceHistoryPage = 1;
  renderApp();
}

function setInvoiceHistoryStatusFilter(val) {
  state.invoiceHistoryStatus = val || 'ALL';
  state.invoiceHistoryPage = 1;
  renderApp();
}

function setInvoiceHistoryVehicleFilter(val) {
  state.invoiceHistoryVehicleFilter = val || 'ALL';
  state.invoiceHistoryPage = 1;
  renderApp();
}

function setInvoiceHistoryPage(page) {
  state.invoiceHistoryPage = Math.max(1, Number(page) || 1);
  updateInvoiceHistoryResultsOnly();
}

function resetInvoiceHistoryFilters() {
  state.invoiceHistorySearch = '';
  state.invoiceHistoryDatePreset = 'ALL';
  state.invoiceHistoryFromDate = '';
  state.invoiceHistoryToDate = '';
  state.invoiceHistoryDateMenuOpen = false;
  state.invoiceHistoryStatus = 'ALL';
  state.invoiceHistoryVehicleFilter = 'ALL';
  state.invoiceHistoryPage = 1;
  renderApp();
}

function renderInvoicesSection() {
  const editingObj = state.bookings.find(b => b.id === state.editingBookingId) || {};
  const inlineForm = state.isFormOpen ? buildBookingFormFieldsHtml(editingObj, true, 'bk') : '';
  const dateRange = getInvoiceHistoryDateRange();
  const datePreset = state.invoiceHistoryDatePreset || 'ALL';
  const curStatus = state.invoiceHistoryStatus || 'ALL';
  const curVehicle = state.invoiceHistoryVehicleFilter || 'ALL';

  const header = `
    <div class="ih-hero-bar">
      <div class="ih-hero-left">
        <button type="button" class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <div class="ih-hero-icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>
        </div>
        <div>
          <h2 class="ih-hero-title">Invoices History</h2>
          <div class="ih-hero-breadcrumb">Home &rsaquo; Invoices &rsaquo; Invoices History</div>
        </div>
      </div>
    </div>

    <div class="ih-toolbar-card">
      <div class="ih-search-wrap">
        <span class="ih-search-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        </span>
        <input
          id="ih-search-input"
          type="search"
          class="ih-search-input"
          placeholder="Search by Invoice No., Customer, Vehicle, Route..."
          value="${escapeHtml(state.invoiceHistorySearch || '')}"
          oninput="onInvoiceHistorySearchInput(this.value)"
        />
      </div>

      <div class="ih-filter-controls">
        <div class="ih-date-dropdown-wrap">
          <button type="button" class="ih-filter-pill-btn" onclick="toggleInvoiceHistoryDateMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>${escapeHtml(dateRange.label)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
          </button>

          ${state.invoiceHistoryDateMenuOpen ? `
            <div class="bh-date-popover">
              <button type="button" class="bh-date-opt-btn ${datePreset === 'ALL' ? 'active' : ''}" onclick="setInvoiceHistoryDatePreset('ALL')">All Dates</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'THIS_MONTH' ? 'active' : ''}" onclick="setInvoiceHistoryDatePreset('THIS_MONTH')">This Month</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'LAST_15' ? 'active' : ''}" onclick="setInvoiceHistoryDatePreset('LAST_15')">Last 15 Days</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'CUSTOM' ? 'active' : ''}" onclick="setInvoiceHistoryDatePreset('CUSTOM')">Custom Range</button>

              ${datePreset === 'CUSTOM' ? `
                <div class="bh-date-custom-grid">
                  <div>
                    <label for="ih-custom-from">From</label>
                    <input id="ih-custom-from" type="date" value="${escapeHtml(state.invoiceHistoryFromDate || '')}" />
                  </div>
                  <div>
                    <label for="ih-custom-to">To</label>
                    <input id="ih-custom-to" type="date" value="${escapeHtml(state.invoiceHistoryToDate || '')}" />
                  </div>
                  <button type="button" class="bh-btn-primary" style="grid-column:1 / -1; justify-content:center;" onclick="applyInvoiceHistoryCustomDates()">Apply Range</button>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <div class="ih-select-pill-wrap">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><path d="M9 12l2 2 4-4"/><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <select class="ih-select-pill" onchange="setInvoiceHistoryStatusFilter(this.value)" aria-label="Filter by status">
            <option value="ALL" ${curStatus === 'ALL' ? 'selected' : ''}>All Status</option>
            <option value="Paid" ${curStatus === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Pending" ${curStatus === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="TRIP:Completed" ${curStatus === 'TRIP:Completed' ? 'selected' : ''}>Trip: Completed</option>
            <option value="TRIP:Ongoing" ${curStatus === 'TRIP:Ongoing' ? 'selected' : ''}>Trip: Ongoing</option>
            <option value="TRIP:Upcoming" ${curStatus === 'TRIP:Upcoming' ? 'selected' : ''}>Trip: Upcoming</option>
            <option value="TRIP:Cancelled" ${curStatus === 'TRIP:Cancelled' ? 'selected' : ''}>Trip: Cancelled</option>
          </select>
        </div>

        <div class="ih-select-pill-wrap">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
          <select class="ih-select-pill" onchange="setInvoiceHistoryVehicleFilter(this.value)" aria-label="Filter by vehicle">
            <option value="ALL" ${curVehicle === 'ALL' ? 'selected' : ''}>All Vehicles</option>
            <option value="Sedans" ${curVehicle === 'Sedans' ? 'selected' : ''}>Sedans</option>
            <option value="Compact SUVs" ${curVehicle === 'Compact SUVs' ? 'selected' : ''}>Compact SUVs</option>
            <option value="SUVs" ${curVehicle === 'SUVs' ? 'selected' : ''}>SUVs</option>
            <option value="Tourist Travellers" ${curVehicle === 'Tourist Travellers' ? 'selected' : ''}>Tourist Travellers</option>
          </select>
        </div>

        <button type="button" class="ih-new-btn" onclick="openBookingModal(null, true)">
          <span>&#43;</span>
          <span>Generate New Invoice</span>
        </button>
      </div>
    </div>
  `;

  const tableArea = `<div id="invoice-history-table-anchor">${renderInvoiceHistoryTableAreaHtml()}</div>`;
  return header + inlineForm + tableArea;
}

function selectDefaultGstRateFromGstPage(rate) {
  state.settings.defaultGstPercent = rate;
  state.activeFormGstRate = rate;
  saveUserData();
  renderApp();
  showStatusBanner(`Default GST Select Tab updated to ${rate}% GST.`);
}

function renderGstTaxSection() {
  const taxable = state.bookings.filter(b => b.tripStatus !== 'Cancelled');
  const totalRevenue = taxable.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
  const totalGst = taxable.reduce((s, b) => s + (Number(b.gstAmount) || 0), 0);
  const cgst = Math.round(totalGst / 2);
  const sgst = totalGst - cgst;
  const slabPct = Number(state.settings.defaultGstPercent) || 5;
  const halfPct = Number((slabPct / 2).toFixed(2));

  const tableRowsHtml = taxable.length === 0
    ? `<tr><td colspan="7" style="text-align:center; padding:28px 16px; color:#64748B;">No GST records found yet. Save a booking to view GST tax details.</td></tr>`
    : taxable.map((b, idx) => {
        const bGst = Number(b.gstAmount) || 0;
        const bCgst = Math.round(bGst / 2);
        const bSgst = bGst - bCgst;
        const rowSlab = Number(b.gstPercent);
        const showCustomSlabNote = Number.isFinite(rowSlab) && rowSlab > 0 && rowSlab !== slabPct;
        return `
          <tr>
            <td class="gt-row-num">${idx + 1}</td>
            <td>
              <div class="gt-trip-cell">
                <div class="gt-car-badge" aria-hidden="true">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
                </div>
                <div>
                  <div class="gt-trip-name">${escapeHtml(b.customerName || 'Customer')} (${escapeHtml(b.tripDate || '')})</div>
                  <div class="gt-trip-meta">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    <span>${escapeHtml(b.pickupLocation || '')} &#8594; ${escapeHtml(b.dropLocation || '')}</span>
                  </div>
                  <div class="gt-trip-meta">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span>Address: ${escapeHtml(b.customerAddress || 'N/A')}</span>
                  </div>
                </div>
              </div>
            </td>
            <td class="gt-num-cell"><div class="gt-num-val green">${formatInr(b.totalAmount)}</div></td>
            <td class="gt-num-cell"><div class="gt-num-val blue">${formatInr(bCgst)}</div></td>
            <td class="gt-num-cell"><div class="gt-num-val blue">${formatInr(bSgst)}</div></td>
            <td class="gt-num-cell">
              <div class="gt-num-val green">${formatInr(bGst)}</div>
              ${showCustomSlabNote ? `<div class="gt-slab-sub">(${rowSlab}% slab)</div>` : ''}
            </td>
            <td class="gt-action-cell">
              <button type="button" class="gt-row-pdf-btn" onclick="downloadBookingInvoiceDoc('${b.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>
                <span>GST Details PDF</span>
              </button>
            </td>
          </tr>
        `;
      }).join('');

  return `
    <div class="gt-hero-bar">
      <div class="gt-hero-left">
        <button type="button" class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <div class="gt-hero-icon-tile" aria-hidden="true">%</div>
        <div>
          <h2 class="gt-hero-title">GST Tax Details</h2>
          <div class="gt-hero-breadcrumb">Home &rsaquo; Tax &amp; Compliance &rsaquo; GST Tax Details</div>
        </div>
      </div>

      <button type="button" class="gt-hero-primary-btn" onclick="downloadGstStatementDoc()">
        <span>&#43;</span>
        <span>Download GST Details PDF</span>
      </button>
    </div>

    <div class="gt-summary-header-card">
      <div class="gt-sh-title-row">
        <span class="gt-sh-percent" aria-hidden="true">%</span>
        <h3 class="gt-sh-title">GST Tax Details</h3>
      </div>
      <div class="gt-sh-sub">Summary of Total Collected Revenue, Total Collected CGST, Total Collected SGST, and Collected Net GST</div>
      <div class="gt-sh-actions">
        <button type="button" class="gt-btn-primary" onclick="downloadGstStatementDoc()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Download GST Details PDF</span>
        </button>
        <button type="button" class="gt-btn-outline" onclick="window.print()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          <span>Print GST Statement</span>
        </button>
      </div>
    </div>

    <div class="gt-sheet-card">
      <div class="gt-table-wrap">
        <table class="gt-table">
          <thead>
            <tr>
              <th style="width:46px;">#</th>
              <th class="gt-col-details">Trip / Booking Details</th>
              <th>Collected Revenue</th>
              <th>CGST (${halfPct}%)</th>
              <th>SGST (${halfPct}%)</th>
              <th>Net GST (${slabPct}%)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>

      <div class="gt-footer-bar">
        <div class="gt-footer-primary">
          <div class="gt-footer-icon-badge" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          </div>
          <span class="gt-footer-rev-lbl">Total Collected Revenue:</span>
          <span class="gt-footer-rev-val">${formatInr(totalRevenue)}</span>
        </div>

        <div class="gt-footer-taxes">
          <div class="gt-footer-tax-item">
            <span>Net GST (${slabPct}%):</span>
            <strong>${formatInr(totalGst)}</strong>
          </div>
          <div class="gt-footer-tax-item">
            <span>CGST (${halfPct}%):</span>
            <strong>${formatInr(cgst)}</strong>
          </div>
          <div class="gt-footer-tax-item">
            <span>SGST (${halfPct}%):</span>
            <strong>${formatInr(sgst)}</strong>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   3. VEHICLES MAINTENANCE (ALL DETAILS IN ONE UNIFIED FORM & DOWNLOAD)
   ========================================================================== */
function buildVehicleFormHtml(existing = {}, isMaint = false, prefix = 'vh') {
  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#128663;</span>
            <span>${existing.id ? 'Edit Vehicle &amp; Maintenance Details' : 'Vehicle &amp; Maintenance Details Form'}</span>
          </div>
          <div class="cbf-subtitle">Enter vehicle identification, odometer, service schedule, and next service note in one form.</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadFormEntry('vehicle', '${prefix}')">&#11015; Download Vehicle PDF</button>
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Vehicles</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitVehicleForm(event, '${existing.id || ''}', '${prefix}')">
        <!-- Row 1: Select Cab | Vehicle Model | Vehicle Reg. No. | Mfg Year -->
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Select Cab</label>
            <div class="cbf-input-wrap">
              <select id="${prefix}-category" onchange="onVehicleFormCabChange('${prefix}')">
                ${CAB_OPTIONS.map(c => `<option value="${c.category}" ${getCabOptionByCategory(existing.category).category === c.category ? 'selected' : ''}>${c.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Vehicle Model *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128663;</span>
              <input type="text" id="${prefix}-model" placeholder="" value="${existing.modelName || ''}" required />
            </div>
            ${renderCabModelChipsHtml(getCabOptionByCategory(existing.category).category, existing.modelName || '', `${prefix}-model`, `${prefix}-model-chips`)}
          </div>
          <div>
            <label class="cbf-label">Vehicle Reg. No. *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128661;</span>
              <input type="text" id="${prefix}-reg" placeholder="" value="${existing.registrationNumber || ''}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Mfg Year</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="text" id="${prefix}-year" placeholder="YYYY" value="${existing.manufacturingYear || ''}" />
            </div>
          </div>
        </div>

        <!-- Row 2: Running Odometer (KM) | Present Service Date | Present Service KM | Service Cost (₹) -->
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Running Odometer (KM)</label>
            <div class="cbf-input-wrap">
              <input type="number" id="${prefix}-run-km" placeholder="Odometer KM" value="${existing.presentRunningKilometers || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Present Service Date (Calendar)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="date" id="${prefix}-srv-date" value="${ddMmYyyyToIsoDate(existing.serviceDate || todayDdMmYyyy())}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Present Service KM</label>
            <div class="cbf-input-wrap">
              <input type="number" id="${prefix}-srv-km" placeholder="Service KM" value="${existing.serviceKilometers || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Service Cost (&#8377;)</label>
            <div class="cbf-input-wrap">
              <input type="number" id="${prefix}-cost" placeholder="Cost (₹)" value="${existing.maintenanceCost || ''}" />
            </div>
          </div>
        </div>

        <!-- Row 3: Next Service Date | Next Service KM -->
        <div class="cbf-grid-2" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Next Service Date (Calendar)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="date" id="${prefix}-next-date" value="${ddMmYyyyToIsoDate(existing.nextServiceDate || '')}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Next Service KM</label>
            <div class="cbf-input-wrap">
              <input type="number" id="${prefix}-next-km" placeholder="Next KM" value="${existing.nextServiceKilometers || ''}" />
            </div>
          </div>
        </div>

        <!-- Row 4: Next Service Note -->
        <div class="cbf-row">
          <label class="cbf-label">Next Service Note (Parts changed / upcoming maintenance note)</label>
          <div class="cbf-input-wrap cbf-textarea-wrap">
            <textarea id="${prefix}-next-note" rows="2" placeholder="Next Service Note (Parts changed / upcoming maintenance note)">${existing.partsChanged || ''}</textarea>
          </div>
        </div>

        <!-- Bottom Action Bar -->
        <div class="cbf-bottom-actions">
          <button type="submit" class="cbf-submit-yellow-btn">
            <span>&#128190;</span>
            <span>${existing.id ? 'Update Vehicle Record' : 'Save Vehicle Record'}</span>
          </button>
          <button type="button" class="btn-download-blue" style="min-height:48px; flex:0.45;" onclick="downloadFormEntry('vehicle', '${prefix}')">&#11015; Download Vehicle PDF</button>
          <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">&#8635; Reset</button>
        </div>
      </form>
    </div>
  `;
}

const VEHICLE_SERVICE_PRESETS = [
  'General Service (Oil, Filters, Checkup)',
  'Engine Oil & Filter Change',
  'Brake Pads & Clutch Service',
  'AC Gas & Cooling Service',
  'Wheel Alignment & Tyres',
  'Battery Replacement',
  'Major Overhaul / Repair',
  'Other Maintenance'
];

const VEHICLE_DOC_META = [
  {
    key: 'RC',
    title: 'RC (Registration Certificate)',
    banner: 'REGISTRATION CERTIFICATE',
    previewCls: 'rc',
    iconColorCls: 'blue',
    iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`
  },
  {
    key: 'INSURANCE',
    title: 'Insurance',
    banner: 'VEHICLE INSURANCE POLICY',
    previewCls: 'ins',
    iconColorCls: 'blue',
    iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`
  },
  {
    key: 'FITNESS',
    title: 'Fitness Certificate',
    banner: 'FITNESS CERTIFICATE',
    previewCls: 'fit',
    iconColorCls: 'blue',
    iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>`
  },
  {
    key: 'POLLUTION',
    title: 'Pollution Certificate (PUC)',
    banner: 'POLLUTION UNDER CONTROL',
    previewCls: 'puc',
    iconColorCls: 'green',
    iconSvg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`
  }
];

function getSelectedVehicleRecord() {
  if (!Array.isArray(state.vehicles) || state.vehicles.length === 0) return null;
  const match = state.vehicles.find(v => v.id === state.selectedVehicleId);
  return match || state.vehicles[0];
}

function setSelectedVehicleId(vehId) {
  state.selectedVehicleId = vehId || null;
  state.editingMaintenanceRecordId = null;
  renderApp();
}

function setVehicleTab(tabIdx) {
  state.selectedVehicleTab = 0;
  state.isFormOpen = false;
  renderApp();
  if (Number(tabIdx) === 1) {
    const docsEl = document.getElementById('vm-docs-section');
    if (docsEl) docsEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function getVehicleServiceHistoryList(v) {
  if (!v) return [];
  if (Array.isArray(v.serviceHistory) && v.serviceHistory.length > 0) {
    return v.serviceHistory;
  }
  if (v.serviceDate || Number(v.maintenanceCost) > 0 || v.partsChanged || Number(v.serviceKilometers) > 0) {
    return [{
      id: 'legacy_' + (v.id || '0'),
      serviceDate: v.serviceDate || todayDdMmYyyy(),
      odometerKm: Number(v.serviceKilometers) || Number(v.presentRunningKilometers) || 0,
      serviceDetails: 'General Service (Oil, Filters, Checkup)',
      cost: Number(v.maintenanceCost) || 0,
      note: v.partsChanged || '',
      isLegacyFallback: true
    }];
  }
  return [];
}

function syncVehicleSummaryFromHistory(v) {
  if (!v) return;
  const list = Array.isArray(v.serviceHistory) ? v.serviceHistory : [];
  if (list.length === 0) {
    v.maintenanceCost = 0;
    v.serviceDate = '';
    v.serviceKilometers = 0;
    v.partsChanged = '';
    return;
  }
  const sorted = list.slice().sort((a, b) => {
    const msA = parseDdMmYyyyToMs(a.serviceDate) || 0;
    const msB = parseDdMmYyyyToMs(b.serviceDate) || 0;
    return msB - msA;
  });
  const latest = sorted[0];
  v.maintenanceCost = list.reduce((s, r) => s + (Math.max(0, Number(r.cost) || 0)), 0);
  v.serviceDate = latest.serviceDate || v.serviceDate || '';
  v.serviceKilometers = Number(latest.odometerKm) || 0;
  v.partsChanged = latest.note || latest.serviceDetails || '';
  const maxKm = Math.max(Number(v.presentRunningKilometers) || 0, ...list.map(r => Number(r.odometerKm) || 0));
  if (maxKm > 0) v.presentRunningKilometers = maxKm;
}

function submitInlineMaintenanceRecord(e, vehId) {
  e.preventDefault();
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;

  const runningKmRaw = String(document.getElementById('vm-rec-running-km')?.value ?? '').trim();
  const runningOdometerKm = runningKmRaw !== '' ? Math.max(0, Number(runningKmRaw) || 0) : null;
  const dateIso = document.getElementById('vm-rec-date')?.value || '';
  const serviceDate = isoDateToDdMmYyyy(dateIso) || todayDdMmYyyy();
  const odometerKm = Math.max(0, Number(document.getElementById('vm-rec-km')?.value) || 0);
  const cost = Math.max(0, Number(document.getElementById('vm-rec-cost')?.value) || 0);
  const note = String(document.getElementById('vm-rec-note')?.value || '').trim();

  let history = Array.isArray(v.serviceHistory) && v.serviceHistory.length > 0
    ? v.serviceHistory.slice()
    : getVehicleServiceHistoryList(v).map(item => ({ ...item, isLegacyFallback: false }));

  const editId = state.editingMaintenanceRecordId;
  if (editId) {
    const idx = history.findIndex(r => r.id === editId);
    if (idx >= 0) {
      const existingDetails = history[idx].serviceDetails || VEHICLE_SERVICE_PRESETS[0];
      history[idx] = { ...history[idx], serviceDate, odometerKm, serviceDetails: existingDetails, cost, note, isLegacyFallback: false };
    } else {
      history.unshift({ id: 'srv_' + Date.now(), serviceDate, odometerKm, serviceDetails: VEHICLE_SERVICE_PRESETS[0], cost, note });
    }
  } else {
    history.unshift({ id: 'srv_' + Date.now(), serviceDate, odometerKm, serviceDetails: VEHICLE_SERVICE_PRESETS[0], cost, note });
  }

  v.serviceHistory = history;
  syncVehicleSummaryFromHistory(v);
  if (runningOdometerKm !== null) {
    v.presentRunningKilometers = runningOdometerKm;
  }
  state.editingMaintenanceRecordId = null;
  saveUserData();
  showStatusBanner(editId ? 'Maintenance record updated.' : 'Maintenance record saved.');
  renderApp();
}

function editMaintenanceRecord(vehId, recId) {
  state.selectedVehicleId = vehId;
  state.editingMaintenanceRecordId = recId;
  renderApp();
  const panel = document.getElementById('vm-record-form-card');
  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const runKmEl = document.getElementById('vm-rec-running-km');
  if (runKmEl) runKmEl.focus();
}

function clearInlineMaintenanceForm() {
  state.editingMaintenanceRecordId = null;
  renderApp();
}

function deleteMaintenanceRecord(vehId, recId) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  const current = getVehicleServiceHistoryList(v);
  const next = current.filter(r => r.id !== recId).map(r => ({ ...r, isLegacyFallback: false }));
  v.serviceHistory = next;
  syncVehicleSummaryFromHistory(v);
  if (state.editingMaintenanceRecordId === recId) {
    state.editingMaintenanceRecordId = null;
  }
  saveUserData();
  showStatusBanner('Maintenance record deleted.');
  renderApp();
}

function viewMaintenanceRecordDoc(vehId, recId) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  const rec = getVehicleServiceHistoryList(v).find(r => r.id === recId);
  if (!rec) return;
  const rows = [
    { label: 'Vehicle Model & Reg No.', value: `${v.modelName || 'Vehicle'} (${v.registrationNumber || 'N/A'})` },
    { label: 'Service Date', value: rec.serviceDate || 'N/A' },
    { label: 'Odometer Reading', value: `${Number(rec.odometerKm) || 0} km` },
    { label: 'Service Details', value: rec.serviceDetails || 'N/A' },
    { label: 'Maintenance Cost', value: formatRsDecimal(rec.cost || 0) },
    { label: 'Service Note / Parts Changed', value: rec.note || 'Not specified' },
    { label: 'Next Scheduled Service', value: `${v.nextServiceDate || 'Not set'} (${Number(v.nextServiceKilometers) || 0} km)` }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('SERVICE RECORD', `${v.modelName} (${v.registrationNumber})`, 'Vehicle Maintenance Service Entry', rows);
  openPreviewSheetModal(`Service Record — ${v.registrationNumber}`, sheetHtml, `Service_${v.registrationNumber}_${rec.serviceDate || 'Record'}.pdf`);
}

function getVehicleDocStatusInfo(v, docKey) {
  const docsMap = (v && v.vehicleDocs && typeof v.vehicleDocs === 'object') ? v.vehicleDocs : {};
  const fileObj = docsMap[docKey] || null;
  let metaLine = '';
  let hasFieldData = false;

  if (docKey === 'RC') {
    hasFieldData = Boolean(v && v.registrationNumber);
    metaLine = v && v.registrationNumber ? `Reg: ${v.registrationNumber}` : 'Not added';
  } else if (docKey === 'INSURANCE') {
    hasFieldData = Boolean(v && (v.insuranceDetails || v.insuranceExpiryDate));
    metaLine = (v && v.insuranceExpiryDate)
      ? `Exp: ${v.insuranceExpiryDate}`
      : (v && v.insuranceDetails ? v.insuranceDetails : 'Not added');
  } else if (docKey === 'FITNESS') {
    hasFieldData = Boolean(v && v.fitnessExpiryDate);
    metaLine = v && v.fitnessExpiryDate ? `Exp: ${v.fitnessExpiryDate}` : 'Not added';
  } else if (docKey === 'POLLUTION') {
    hasFieldData = Boolean(v && v.pollutionExpiryDate);
    metaLine = v && v.pollutionExpiryDate ? `Exp: ${v.pollutionExpiryDate}` : 'Not added';
  }

  const isUploaded = Boolean((fileObj && (fileObj.dataUrl || fileObj.fileName)) || hasFieldData);
  return { fileObj, isUploaded, metaLine };
}

function handleVehicleDocFileUpload(vehId, docKey, inputEl) {
  const v = state.vehicles.find(x => x.id === vehId);
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!v || !file) return;
  if (!v.vehicleDocs || typeof v.vehicleDocs !== 'object') v.vehicleDocs = {};
  const meta = VEHICLE_DOC_META.find(m => m.key === docKey) || VEHICLE_DOC_META[0];
  const record = {
    docKey,
    docLabel: meta.title,
    fileName: file.name || `${docKey.toLowerCase()}_doc`,
    mimeType: file.type || '',
    sizeKb: Math.max(1, Math.round((Number(file.size) || 0) / 1024)),
    uploadedAt: todayDdMmYyyy(),
    dataUrl: ''
  };

  const commit = () => {
    v.vehicleDocs[docKey] = record;
    saveUserData();
    showStatusBanner(`${meta.title} uploaded for ${v.registrationNumber || v.modelName}.`);
    renderApp();
  };

  if (typeof FileReader !== 'undefined' && (Number(file.size) || 0) <= 450 * 1024) {
    const reader = new FileReader();
    reader.onload = () => {
      record.dataUrl = typeof reader.result === 'string' ? reader.result : '';
      commit();
    };
    reader.onerror = commit;
    reader.readAsDataURL(file);
  } else {
    commit();
  }
  if (inputEl) inputEl.value = '';
}

function removeVehicleDocFile(vehId, docKey) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v || !v.vehicleDocs) return;
  delete v.vehicleDocs[docKey];
  saveUserData();
  renderApp();
}

function viewVehicleDocumentItem(vehId, docKey) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  const meta = VEHICLE_DOC_META.find(m => m.key === docKey) || VEHICLE_DOC_META[0];
  const info = getVehicleDocStatusInfo(v, docKey);

  if (info.fileObj && info.fileObj.dataUrl && String(info.fileObj.mimeType || '').startsWith('image/')) {
    openModal(`
      <div class="modal-wave-header">
        <div>
          <div class="modal-badge-pill">VEHICLE DOCUMENT PREVIEW</div>
          <div class="modal-title">${escapeHtml(meta.title)} — ${escapeHtml(v.registrationNumber || '')}</div>
        </div>
        <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
      </div>
      <div class="modal-body-scroll" style="text-align:center;">
        <img src="${info.fileObj.dataUrl}" alt="${escapeHtml(meta.title)}" style="max-width:100%; max-height:420px; border-radius:12px; border:1px solid #CBD5E1;" />
        <div style="margin-top:10px; font-size:12.5px; color:#334155;">${escapeHtml(info.fileObj.fileName)} (${info.fileObj.sizeKb || 1} KB) • ${escapeHtml(info.metaLine)}</div>
      </div>
      <div class="modal-footer-bar">
        <button type="button" class="btn-download-blue" onclick="downloadVehicleDocumentItem('${v.id}', '${docKey}')">&#11015; Download Document</button>
        <button type="button" class="btn-cancel-outline" onclick="closeModal()">Close</button>
      </div>
    `);
    return;
  }

  const rows = [
    { label: 'Document Type', value: meta.title },
    { label: 'Vehicle Model & Reg No.', value: `${v.modelName || 'Vehicle'} (${v.registrationNumber || 'N/A'})` },
    { label: 'Category & Mfg Year', value: `${v.category || 'Sedan'} | ${v.manufacturingYear || 'N/A'}` },
    { label: 'Document Status', value: info.isUploaded ? 'Uploaded / Recorded' : 'Pending Upload' },
    { label: 'Reference / Expiry Info', value: info.metaLine || 'N/A' },
    { label: 'Uploaded File', value: info.fileObj ? `${info.fileObj.fileName} (${info.fileObj.uploadedAt || ''})` : 'Digital record only (no file attached)' }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml(meta.banner, `${v.modelName} (${v.registrationNumber})`, meta.title, rows);
  openPreviewSheetModal(`${meta.title} — ${v.registrationNumber}`, sheetHtml, `${docKey}_${v.registrationNumber || 'Vehicle'}.pdf`);
}

function downloadVehicleDocumentItem(vehId, docKey) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  const meta = VEHICLE_DOC_META.find(m => m.key === docKey) || VEHICLE_DOC_META[0];
  const info = getVehicleDocStatusInfo(v, docKey);

  if (info.fileObj && info.fileObj.dataUrl) {
    const link = document.createElement('a');
    link.href = info.fileObj.dataUrl;
    link.download = info.fileObj.fileName || `${docKey}_${v.registrationNumber || 'vehicle'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showStatusBanner(`Downloaded ${meta.title}.`);
    return;
  }

  const rows = [
    { label: 'Document Type', value: meta.title },
    { label: 'Vehicle Model & Reg No.', value: `${v.modelName || 'Vehicle'} (${v.registrationNumber || 'N/A'})` },
    { label: 'Category & Mfg Year', value: `${v.category || 'Sedan'} | ${v.manufacturingYear || 'N/A'}` },
    { label: 'Reference / Expiry Info', value: info.metaLine || 'N/A' },
    { label: 'Insurance Details', value: v.insuranceDetails || 'N/A' }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml(meta.banner, `${v.modelName} (${v.registrationNumber})`, meta.title, rows);
  triggerStandaloneDocDownload(`${docKey}_${v.registrationNumber || 'Vehicle'}.pdf`, `${meta.title} - ${v.registrationNumber}`, sheetHtml);
}

function submitVehicleDocumentsForm(e, vehId) {
  e.preventDefault();
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;

  const regVal = document.getElementById('vdoc-reg')?.value.trim();
  if (regVal) v.registrationNumber = regVal;
  v.insuranceDetails = document.getElementById('vdoc-ins-details')?.value.trim() || '';
  v.insuranceExpiryDate = isoDateToDdMmYyyy(document.getElementById('vdoc-ins-exp')?.value.trim() || '');
  v.fitnessExpiryDate = isoDateToDdMmYyyy(document.getElementById('vdoc-fit-exp')?.value.trim() || '');
  v.pollutionExpiryDate = isoDateToDdMmYyyy(document.getElementById('vdoc-pol-exp')?.value.trim() || '');

  saveUserData();
  state.selectedVehicleTab = 0;
  closeModal();
  showStatusBanner(`Vehicle documents updated for ${v.modelName} (${v.registrationNumber}).`);
  renderApp();
}

function openVehicleDocsModal(vehId) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">VEHICLE DOCUMENTS</div>
        <div class="modal-title">${escapeHtml(v.modelName || 'Vehicle')} (${escapeHtml(v.registrationNumber || 'N/A')})</div>
      </div>
      <button type="button" class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <form autocomplete="off" onsubmit="submitVehicleDocumentsForm(event, '${v.id}')">
      <div class="modal-body-scroll">
        <div class="vm-doc-form-grid">
          <div class="vm-doc-upload-box">
            <strong>1. RC (Registration Certificate)</strong>
            <div>
              <label class="vm-field-lbl" for="vdoc-reg">Registration Number *</label>
              <input id="vdoc-reg" type="text" class="vm-input" value="${escapeHtml(v.registrationNumber || '')}" required />
            </div>
            <label class="vm-file-drop-label">
              <span>&#128194; Upload RC Image / PDF</span>
              <input type="file" accept="image/*,.pdf" style="display:none;" onchange="handleVehicleDocFileUpload('${v.id}', 'RC', this)" />
            </label>
          </div>

          <div class="vm-doc-upload-box">
            <strong>2. Insurance</strong>
            <div>
              <label class="vm-field-lbl" for="vdoc-ins-details">Policy / Provider Details</label>
              <input id="vdoc-ins-details" type="text" class="vm-input" placeholder="Policy No. / Insurer" value="${escapeHtml(v.insuranceDetails || '')}" />
            </div>
            <div>
              <label class="vm-field-lbl" for="vdoc-ins-exp">Insurance Expiry Date</label>
              <input id="vdoc-ins-exp" type="date" class="vm-input" value="${ddMmYyyyToIsoDate(v.insuranceExpiryDate || '')}" />
            </div>
            <label class="vm-file-drop-label">
              <span>&#128194; Upload Insurance Image / PDF</span>
              <input type="file" accept="image/*,.pdf" style="display:none;" onchange="handleVehicleDocFileUpload('${v.id}', 'INSURANCE', this)" />
            </label>
          </div>

          <div class="vm-doc-upload-box">
            <strong>3. Fitness Certificate</strong>
            <div>
              <label class="vm-field-lbl" for="vdoc-fit-exp">Fitness Expiry Date</label>
              <input id="vdoc-fit-exp" type="date" class="vm-input" value="${ddMmYyyyToIsoDate(v.fitnessExpiryDate || '')}" />
            </div>
            <label class="vm-file-drop-label">
              <span>&#128194; Upload Fitness Certificate Image / PDF</span>
              <input type="file" accept="image/*,.pdf" style="display:none;" onchange="handleVehicleDocFileUpload('${v.id}', 'FITNESS', this)" />
            </label>
          </div>

          <div class="vm-doc-upload-box">
            <strong>4. Pollution Certificate (PUC)</strong>
            <div>
              <label class="vm-field-lbl" for="vdoc-pol-exp">PUC Expiry Date</label>
              <input id="vdoc-pol-exp" type="date" class="vm-input" value="${ddMmYyyyToIsoDate(v.pollutionExpiryDate || '')}" />
            </div>
            <label class="vm-file-drop-label">
              <span>&#128194; Upload Pollution (PUC) Image / PDF</span>
              <input type="file" accept="image/*,.pdf" style="display:none;" onchange="handleVehicleDocFileUpload('${v.id}', 'POLLUTION', this)" />
            </label>
          </div>
        </div>
      </div>
      <div class="modal-footer-bar">
        <button type="submit" class="vm-primary-btn">&#128190; Save Document Details</button>
        <button type="button" class="vm-outline-btn" onclick="closeModal()">Close</button>
      </div>
    </form>
  `);
}

function renderVehicleDocumentsGridHtml(v) {
  return `
    <div class="vm-docs-grid">
      ${VEHICLE_DOC_META.map(meta => {
        const info = getVehicleDocStatusInfo(v, meta.key);
        const isImg = Boolean(info.fileObj && info.fileObj.dataUrl && String(info.fileObj.mimeType || '').startsWith('image/'));
        return `
          <div class="vm-doc-card">
            <div class="vm-doc-head">
              <span class="vm-doc-icon ${meta.iconColorCls}" aria-hidden="true">${meta.iconSvg}</span>
              <div>
                <div class="vm-doc-title">${meta.title}</div>
                <div class="vm-doc-badge ${info.isUploaded ? 'uploaded' : 'pending'}">
                  ${info.isUploaded ? '&#10003; Uploaded' : '&#9675; Pending'}
                </div>
              </div>
            </div>

            <div class="vm-doc-preview ${meta.previewCls}">
              ${isImg
                ? `<img src="${info.fileObj.dataUrl}" alt="${escapeHtml(meta.title)}" />`
                : `
                  <div class="vm-doc-mini-banner">${meta.banner}</div>
                  <div class="vm-doc-mini-meta">${escapeHtml(info.fileObj && info.fileObj.fileName ? info.fileObj.fileName : info.metaLine)}</div>
                `
              }
            </div>

            <div class="vm-doc-actions">
              <button type="button" class="vm-doc-btn view" onclick="viewVehicleDocumentItem('${v.id}', '${meta.key}')">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>View</span>
              </button>
              <button type="button" class="vm-doc-btn" onclick="downloadVehicleDocumentItem('${v.id}', '${meta.key}')">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>Download</span>
              </button>
            </div>

            <div class="vm-doc-card-tools">
              <label class="vm-doc-btn upload" title="Upload or replace ${escapeHtml(meta.title)}">
                <span>&#128194; ${info.fileObj ? 'Update' : 'Upload'}</span>
                <input type="file" accept="image/*,.pdf" style="display:none;" onchange="handleVehicleDocFileUpload('${v.id}', '${meta.key}', this)" />
              </label>
              ${info.fileObj ? `<button type="button" class="vm-doc-btn remove" title="Remove uploaded file" onclick="removeVehicleDocFile('${v.id}', '${meta.key}')">&#128465;</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderVehiclesSection() {
  const editingObj = state.vehicles.find(v => v.id === state.editingVehicleId) || {};
  const inlineForm = state.isFormOpen ? buildVehicleFormHtml(editingObj, false, 'vh') : '';
  const selectedVehicle = getSelectedVehicleRecord();

  const heroBar = `
    <div class="vm-hero-bar">
      <div class="vm-hero-left">
        <button type="button" class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <div class="vm-hero-icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
        </div>
        <div>
          <h2 class="vm-hero-title">Vehicle Maintenance</h2>
          <div class="vm-hero-breadcrumb">Home &rsaquo; Vehicles &rsaquo; Vehicle Maintenance</div>
        </div>
      </div>
    </div>
  `;

  if (!selectedVehicle) {
    return heroBar + inlineForm + `
      <div class="vm-card" style="text-align:center; padding:32px 20px;">
        <div style="font-size:16px; font-weight:800; color:#0F172A; margin-bottom:6px;">No Vehicles Added Yet</div>
        <div style="font-size:13px; color:#475569; margin-bottom:16px;">Add your first fleet vehicle to track service history, odometer readings, and RC/Insurance/Fitness/PUC documents.</div>
        <button type="button" class="vm-primary-btn" onclick="openVehicleModal(null, false)">&#43; Add Vehicle Maintenance</button>
      </div>
    `;
  }

  const historyList = getVehicleServiceHistoryList(selectedVehicle);
  const editingRec = historyList.find(r => r.id === state.editingMaintenanceRecordId) || null;
  const formRunningKmVal = selectedVehicle.presentRunningKilometers ?? '';
  const formDateIso = ddMmYyyyToIsoDate((editingRec && editingRec.serviceDate) || selectedVehicle.serviceDate || todayDdMmYyyy());
  const formKmVal = editingRec ? editingRec.odometerKm : (selectedVehicle.serviceKilometers || selectedVehicle.presentRunningKilometers || '');
  const formCostVal = editingRec ? editingRec.cost : '';
  const formNoteVal = editingRec ? (editingRec.note || '') : '';

  const historyRowsHtml = historyList.length === 0
    ? `<tr><td colspan="7" style="text-align:center; padding:22px; color:#64748B;">No service history recorded yet for this vehicle. Add a record above and click <strong>Save Maintenance</strong>.</td></tr>`
    : historyList.map((rec, idx) => `
        <tr>
          <td style="font-weight:700;">${idx + 1}</td>
          <td style="white-space:nowrap;">${escapeHtml(rec.serviceDate || 'N/A')}</td>
          <td>${Number(rec.odometerKm) || 0}</td>
          <td>${escapeHtml(rec.serviceDetails || 'General Service')}</td>
          <td style="font-weight:800;">${(Number(rec.cost) || 0).toLocaleString('en-IN')}</td>
          <td>${escapeHtml(rec.note || '—')}</td>
          <td style="text-align:center;">
            <div class="vm-row-actions">
              <button type="button" class="vm-icon-act-btn" title="View Service Record" onclick="viewMaintenanceRecordDoc('${selectedVehicle.id}', '${escapeHtml(rec.id)}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button type="button" class="vm-icon-act-btn" title="Edit Maintenance Record" onclick="editMaintenanceRecord('${selectedVehicle.id}', '${escapeHtml(rec.id)}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              </button>
              <button type="button" class="vm-icon-act-btn danger" title="Delete Maintenance Record" onclick="deleteMaintenanceRecord('${selectedVehicle.id}', '${escapeHtml(rec.id)}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `).join('');

  return heroBar + inlineForm + `
    <div class="vm-card">
      <div class="vm-card-header">
        <div class="vm-card-title-group">
          <span class="vm-card-title-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
          </span>
          <h3 class="vm-card-title">Vehicle Maintenance</h3>
        </div>

        <div class="vm-card-header-actions">
          ${state.vehicles.length > 1 ? `
            <div class="vm-vehicle-select-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0A66EE" stroke-width="2.1"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg>
              <select class="vm-vehicle-select" onchange="setSelectedVehicleId(this.value)" aria-label="Switch fleet vehicle">
                ${state.vehicles.map(item => `<option value="${item.id}" ${item.id === selectedVehicle.id ? 'selected' : ''}>${escapeHtml(item.modelName)} (${escapeHtml(item.registrationNumber)})</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <button type="button" class="vm-primary-btn" onclick="openVehicleModal(null, false)">
            <span>&#43;</span>
            <span>Add Vehicle Maintenance</span>
          </button>
        </div>
      </div>

      <div class="vm-vehicle-banner">
        <div class="vm-thumb-box">
          ${renderBookingVehicleSvg(selectedVehicle.category)}
        </div>

        <div>
          <div class="vm-veh-heading-line">
            <span class="vm-veh-name">${escapeHtml(selectedVehicle.modelName || 'Vehicle')} (${escapeHtml(selectedVehicle.registrationNumber || 'N/A')})</span>
            <span class="vm-veh-brand-mark" title="${escapeHtml(selectedVehicle.category || 'Sedan')}">&#9670;</span>
          </div>
          <div class="vm-veh-sub">${escapeHtml(formatSingularVehicleCategory(selectedVehicle.category || 'Sedan'))} &nbsp;|&nbsp; Mfg Year: ${escapeHtml(selectedVehicle.manufacturingYear || 'N/A')}</div>
          <div class="vm-veh-odo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2.1"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>
            <span>Odometer: ${Number(selectedVehicle.presentRunningKilometers) || 0} km</span>
          </div>
          <div class="vm-veh-quick-links">
            <button type="button" class="vm-mini-link-btn" onclick="downloadSingleVehicleDoc('${selectedVehicle.id}')">&#11015; Vehicle PDF</button>
            <button type="button" class="vm-mini-link-btn" onclick="openVehicleModal('${selectedVehicle.id}', false)">&#9998; Edit Vehicle</button>
            <button type="button" class="vm-mini-link-btn danger" onclick="deleteVehicle('${selectedVehicle.id}')">&#128465; Delete</button>
          </div>
        </div>

        <div class="vm-service-stat last">
          <div class="vm-stat-top">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>Last Service</span>
          </div>
          <div class="vm-stat-date">${escapeHtml(selectedVehicle.serviceDate || 'Not set')}</div>
          <div class="vm-stat-km-pill">(${Number(selectedVehicle.serviceKilometers) || 0} km)</div>
        </div>

        <div class="vm-service-stat next">
          <div class="vm-stat-top">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>Next Service</span>
          </div>
          <div class="vm-stat-date">${escapeHtml(selectedVehicle.nextServiceDate || 'Not set')}</div>
          <div class="vm-stat-km-pill">(${Number(selectedVehicle.nextServiceKilometers) || 0} km)</div>
        </div>
      </div>

      <div class="vm-record-panel" id="vm-record-form-card">
        <div class="vm-record-panel-title">
          <span>Add / Edit Maintenance Record</span>
          ${editingRec ? `<span class="vm-editing-chip">Editing Existing Record</span>` : ''}
        </div>

        <form autocomplete="off" onsubmit="submitInlineMaintenanceRecord(event, '${selectedVehicle.id}')">
          <div class="vm-record-grid">
            <div>
              <label class="vm-field-lbl" for="vm-rec-running-km">Running Odometer (KM)</label>
              <input id="vm-rec-running-km" type="number" class="vm-input" placeholder="169000" value="${escapeHtml(String(formRunningKmVal))}" />
            </div>
            <div>
              <label class="vm-field-lbl" for="vm-rec-date">Present Service Date <span class="req">*</span></label>
              <input id="vm-rec-date" type="date" class="vm-input" value="${formDateIso}" required />
            </div>
            <div>
              <label class="vm-field-lbl" for="vm-rec-km">Present Service Kilometer (KM) <span class="req">*</span></label>
              <input id="vm-rec-km" type="number" class="vm-input" placeholder="168500" value="${escapeHtml(String(formKmVal))}" required />
            </div>
            <div>
              <label class="vm-field-lbl" for="vm-rec-cost">Service Cost (&#8377;)</label>
              <input id="vm-rec-cost" type="number" class="vm-input" placeholder="3500" value="${escapeHtml(String(formCostVal))}" />
            </div>
          </div>

          <div class="vm-record-note-row">
            <label class="vm-field-lbl" for="vm-rec-note">Service Note</label>
            <textarea id="vm-rec-note" class="vm-textarea" rows="2" placeholder="Engine oil, Oil filter, Air filter changed">${escapeHtml(formNoteVal)}</textarea>
          </div>

          <div class="vm-docs-embedded" id="vm-docs-section">
            <div class="vm-docs-embedded-head">
              <div class="vm-docs-embedded-title">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>
                <span>Vehicle Documents</span>
              </div>
              <button type="button" class="vm-outline-btn" style="height:32px; padding:0 11px; font-size:12px;" onclick="openVehicleDocsModal('${selectedVehicle.id}')">
                &#43; Add / Update Documents
              </button>
            </div>
            ${renderVehicleDocumentsGridHtml(selectedVehicle)}
          </div>

          <div class="vm-record-actions">
            <button type="submit" class="vm-primary-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              <span>${editingRec ? 'Update Maintenance' : 'Save Maintenance'}</span>
            </button>
            <button type="button" class="vm-outline-btn" onclick="clearInlineMaintenanceForm()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              <span>Clear</span>
            </button>
          </div>
        </form>
      </div>

      <div>
        <div class="vm-history-heading">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F172A" stroke-width="2.1"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>
          <span>Service History</span>
        </div>

        <div class="vm-history-table-wrap">
          <table class="vm-history-table">
            <thead>
              <tr>
                <th style="width:44px;">#</th>
                <th>Service Date</th>
                <th>Odometer (km)</th>
                <th>Service Details</th>
                <th>Cost (&#8377;)</th>
                <th>Service Note</th>
                <th class="center" style="width:128px;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${historyRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   4. LEADS, DRIVER ROSTER, TRIP EXPENSES, CUSTOMERS, USER ROLES, REPORTS, SETTINGS
   ========================================================================== */
function toggleLeadFormCollapse(prefix = 'ld') {
  const bodyEl = document.getElementById(`${prefix}-collapsible-body`);
  const btnEl = document.getElementById(`${prefix}-collapse-btn`);
  if (!bodyEl) return;
  const isHidden = bodyEl.style.display === 'none';
  bodyEl.style.display = isHidden ? 'block' : 'none';
  if (btnEl) {
    btnEl.innerHTML = isHidden ? '&#94; Collapse' : '&#8964; Expand';
  }
}

function scrollToLeadSubSection(secId) {
  const el = document.getElementById(secId);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function buildLeadFormHtml(prefix = 'ld', existing = {}) {
  const tripTypes = TRIP_DETAIL_PACKAGES.slice();
  const vehiclePrefs = CAB_OPTIONS.map(c => c.label);
  const leadStatuses = [
    'New (Fresh Inquiry)',
    'Follow-Up Pending',
    'Quotation Sent',
    'Confirmed / Converted',
    'Lost / Closed'
  ];
  const priorities = [
    'Medium',
    'High (Urgent)',
    'Low'
  ];
  const leadSources = [
    'Direct Phone Call',
    'WhatsApp Inquiry',
    'Walk-In Office',
    'Website Booking',
    'Driver Referral',
    'Hotel / Travel Desk',
    'Corporate Client Referral',
    'Existing Customer',
    'Social Media / Google Ads'
  ];
  const commissionStatuses = [
    'None (No Commission)',
    'Pending Payout',
    'Approved',
    'Paid / Settled'
  ];

  const rawLeadTripType = existing.tripType || 'One-Way Cab';
  const selTripType = (/12/i.test(rawLeadTripType) && /hour|hr/i.test(rawLeadTripType))
    ? 'Local Package'
    : (tripTypes.includes(rawLeadTripType) ? rawLeadTripType : 'One-Way Cab');
  const selVehiclePref = getCabOptionByCategory(existing.preferredCategory).label;
  const selStatus = existing.status || 'New (Fresh Inquiry)';
  const selPriority = existing.priority || 'Medium';
  const selSource = existing.source || 'Direct Phone Call';
  const selCommStatus = existing.commissionStatus || 'None (No Commission)';

  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <!-- Top Header -->
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-lead-icon-box">&#9998;</span>
            <span>${existing.id ? 'Edit Customer Lead Entry' : 'New Customer Lead Entry'}</span>
          </div>
          <div class="cbf-subtitle">Fill customer details and attribution reference</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadFormEntry('lead', '${prefix}')">&#11015; Download Lead PDF</button>
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Leads</button>
        </div>
      </div>

      <div id="${prefix}-collapsible-body">
        <!-- Top Section Pill Tabs (Both sections shown below in ONE unified form) -->
        <div class="cbf-lead-pills-bar">
          <button type="button" class="cbf-lead-section-pill active" onclick="scrollToLeadSubSection('${prefix}-sec-info')">
            <span>&#128100;</span>
            <span>1. Lead Information</span>
          </button>
          <button type="button" class="cbf-lead-section-pill active" onclick="scrollToLeadSubSection('${prefix}-sec-ref')">
            <span>&#10150;</span>
            <span>2. Reference &amp; Referral Details</span>
          </button>
        </div>

        <form autocomplete="off" onsubmit="submitLeadForm(event, '${prefix}', '${existing.id || ''}')">
          <!-- SECTION 1: 1. Lead Information -->
          <div id="${prefix}-sec-info" class="cbf-lead-section-block">
            <div class="cbf-lead-section-heading">
              <span>&#128100;</span>
              <span>1. Lead Information</span>
            </div>

            <!-- Row 1: Customer / Lead Name * | Mobile / WhatsApp Number * | Customer Address | Email Address (Optional) -->
            <div class="cbf-grid-4" style="margin-bottom:15px;">
              <div class="cbf-field">
                <label class="cbf-label">Customer / Lead Name *</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-name" placeholder="e.g. Ramesh Kumar" value="${existing.clientName || ''}" required />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Mobile / WhatsApp Number *</label>
                <div class="cbf-input-wrap">
                  <input type="tel" id="${prefix}-phone" placeholder="e.g. +91 98480 12345" value="${existing.clientPhone || ''}" required />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Customer Address</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-address" placeholder="e.g. MG Road, Vijayawada" value="${existing.customerAddress || ''}" />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Email Address (Optional)</label>
                <div class="cbf-input-wrap">
                  <input type="email" id="${prefix}-email" placeholder="e.g. ramesh@example.com" value="${existing.clientEmail || ''}" />
                </div>
              </div>
            </div>

            <!-- Row 2: Service / Trip Type | Vehicle Preference | Estimated / Quoted Fare (₹) -->
            <div class="cbf-grid-3">
              <div class="cbf-field">
                <label class="cbf-label">Service / Trip Type</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-trip-type">
                    ${tripTypes.map(t => `<option value="${t}" ${selTripType === t ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Vehicle Preference</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-vehicle-pref">
                    ${vehiclePrefs.map(v => `<option value="${v}" ${selVehiclePref === v ? 'selected' : ''}>${v}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Estimated / Quoted Fare (&#8377;)</label>
                <div class="cbf-input-wrap">
                  <input type="number" id="${prefix}-quote" min="0" placeholder="e.g. 3500" value="${existing.quotedAmount !== undefined ? existing.quotedAmount : ''}" />
                </div>
              </div>
            </div>

            <!-- Row 3: Pickup Location / City * | Drop-off Destination * | Travel Date * | Travel Time (12-Hr AM/PM) * -->
            <div class="cbf-grid-4">
              <div class="cbf-field">
                <label class="cbf-label">Pickup Location / City *</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-pickup" placeholder="e.g. Benz Circle, Vijayawada" value="${existing.pickupLocation || (existing.routeSummary ? existing.routeSummary.split(' to ')[0] : '') || ''}" required />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Drop-off Destination *</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-drop" placeholder="e.g. Hyderabad Airport (RGIA)" value="${existing.dropLocation || (existing.routeSummary && existing.routeSummary.includes(' to ') ? existing.routeSummary.split(' to ')[1] : '') || ''}" required />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Travel Date (Calendar) *</label>
                <div class="cbf-input-wrap">
                  <span class="cbf-icon">&#128197;</span>
                  <input type="date" id="${prefix}-travel-date" value="${ddMmYyyyToIsoDate(String(existing.travelDateTime || '').trim().split(' ')[0] || todayDdMmYyyy())}" required />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Travel Time (12-Hr AM/PM) *</label>
                ${renderWebTime12hPicker(`${prefix}-travel-time`, String(existing.travelDateTime || '').trim().split(' ').slice(1).join(' ') || '09:00 AM')}
              </div>
            </div>

            <div style="margin:6px 0 12px 0; padding:10px 12px; border-radius:10px; background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; font-size:12px; font-weight:700;">
              &#9200; ${existing.id
                ? 'Auto-Alarm Notice: Changing the booking date or time will automatically cancel all pending alarms for this lead.'
                : 'Auto-Alarm Enabled: Saving this new lead schedules mobile-style alarm alerts at 2h, 1h 30m, 1h, 30m before, and at the exact booking time.'}
            </div>

            <!-- Row 4: Lead Status | Priority Level | Passengers Count -->
            <div class="cbf-grid-3">
              <div class="cbf-field">
                <label class="cbf-label">Lead Status</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-status">
                    ${leadStatuses.map(s => `<option value="${s}" ${selStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Priority Level</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-priority">
                    ${priorities.map(p => `<option value="${p}" ${selPriority === p ? 'selected' : ''}>${p}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Passengers Count</label>
                <div class="cbf-input-wrap">
                  <input type="number" id="${prefix}-passengers" min="1" placeholder="1" value="${existing.passengersCount || 1}" />
                </div>
              </div>
            </div>

            <!-- Row 5: Customer Requirements & Trip Notes -->
            <div class="cbf-row">
              <label class="cbf-label">Customer Requirements &amp; Trip Notes</label>
              <div class="cbf-input-wrap cbf-textarea-wrap">
                <textarea id="${prefix}-notes" rows="3" placeholder="e.g. AC cab, luggage assistance needed, morning 5 AM pickup...">${existing.tripNotes || ''}</textarea>
              </div>
            </div>
          </div>

          <!-- SECTION 2 (IN THE SAME FORM): 2. Reference & Referral Details -->
          <div id="${prefix}-sec-ref" class="cbf-lead-section-block cbf-lead-section-divider">
            <div class="cbf-lead-section-heading">
              <span>&#10150;</span>
              <span>2. Reference &amp; Referral Details</span>
            </div>

            <!-- Row 6: Referral / Lead Source * | Referrer / Agent Full Name | Referrer Contact Number -->
            <div class="cbf-grid-3">
              <div class="cbf-field">
                <label class="cbf-label">Referral / Lead Source *</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-source" required>
                    ${leadSources.map(src => `<option value="${src}" ${selSource === src ? 'selected' : ''}>${src}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Referrer / Agent Full Name</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-referrer-name" placeholder="e.g. K. Ramesh (Driver) / Hotel Gateway" value="${existing.referrerName || ''}" />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Referrer Contact Number</label>
                <div class="cbf-input-wrap">
                  <input type="tel" id="${prefix}-referrer-phone" placeholder="e.g. +91 98481 12233" value="${existing.referrerPhone || ''}" />
                </div>
              </div>
            </div>

            <!-- Row 7: Referrer Organization / Hotel / Agency | Referral Commission / Incentive | Commission Status -->
            <div class="cbf-grid-3">
              <div class="cbf-field">
                <label class="cbf-label">Referrer Organization / Hotel / Agency</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-referrer-org" placeholder="e.g. The Gateway Hotel MG Road" value="${existing.referrerOrganization || ''}" />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Referral Commission / Incentive</label>
                <div class="cbf-input-wrap">
                  <input type="text" id="${prefix}-commission" placeholder="e.g. &#8377;300 or 5%" value="${existing.referralCommission || ''}" />
                </div>
              </div>
              <div class="cbf-field">
                <label class="cbf-label">Commission Status</label>
                <div class="cbf-input-wrap">
                  <select id="${prefix}-commission-status">
                    ${commissionStatuses.map(cs => `<option value="${cs}" ${selCommStatus === cs ? 'selected' : ''}>${cs}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            <!-- Row 8: Reference Notes & Relationship Details -->
            <div class="cbf-row">
              <label class="cbf-label">Reference Notes &amp; Relationship Details</label>
              <div class="cbf-input-wrap cbf-textarea-wrap">
                <textarea id="${prefix}-ref-notes" rows="3" placeholder="e.g. Referred by regular corporate customer. Promised &#8377;300 incentive on successful trip completion...">${existing.referenceNotes || ''}</textarea>
              </div>
            </div>
          </div>

          <!-- Bottom Action Row: Reset + Download Lead PDF + Save Lead Entry -->
          <div class="cbf-bottom-actions cbf-lead-footer-actions">
            <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">&#8635; Reset</button>
            <button type="button" class="cbf-reset-btn" onclick="downloadFormEntry('lead', '${prefix}')">&#11015; Download Lead PDF</button>
            <button type="submit" class="cbf-submit-yellow-btn" style="flex:0 1 240px;">
              <span>&#128190;</span>
              <span>${existing.id ? 'Update Lead Entry' : 'Save Lead Entry'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderLeadsSection() {
  const header = renderModuleHeader('Leads & Inquiries Pipeline', 'New Customer Lead Entry', 'openLeadModal()');
  const editingObj = state.leads.find(l => l.id === state.editingLeadId) || {};
  const inlineForm = state.isFormOpen ? buildLeadFormHtml('ld', editingObj) : '';
  if (state.leads.length === 0) {
    return header + inlineForm + `<div class="crm-white-card" style="text-align:center; padding:20px;">No saved travel leads yet. Click <strong>+ New Customer Lead Entry</strong> at the top right to open the lead form.</div>`;
  }
  return header + inlineForm + state.leads.map(l => {
    const alarmSched = getWebLeadAlarmScheduleForLead(l.id);
    const pendingSlots = getWebLeadAlarmPendingCount(alarmSched);
    const isAlarmArmed = Boolean(alarmSched && alarmSched.active && pendingSlots > 0);
    const alarmBanner = alarmSched ? `
      <div style="margin:8px 0 10px 0; padding:9px 12px; border-radius:10px; background:${isAlarmArmed ? '#FEF2F2' : '#F1F5F9'}; border:1px solid ${isAlarmArmed ? '#FCA5A5' : '#CBD5E1'}; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
        <div style="font-size:12px; font-weight:700; color:${isAlarmArmed ? '#B91C1C' : '#475569'};">
          ${isAlarmArmed
            ? `&#9200; Alarm Active (${pendingSlots} reminders: 2h, 1h 30m, 1h, 30m, Exact)`
            : alarmSched.cancelledReason
              ? `&#128277; Alarms Cancelled (${escapeHtml(alarmSched.cancelledReason)})`
              : '&#128277; All scheduled alarms delivered'}
        </div>
        ${isAlarmArmed ? `<button type="button" onclick="cancelLeadAlarmsWeb('${l.id}', 'Cancelled by user', false)" style="padding:5px 10px; border-radius:8px; border:1px solid #DC2626; background:#FFFFFF; color:#DC2626; font-size:11.5px; font-weight:800; cursor:pointer;">Cancel Alarms</button>` : ''}
      </div>
    ` : '';
    return `
    <div class="crm-white-card">
      <div class="card-header-line">
        <div class="card-title-group">
          <div class="blue-icon-tile">&#128100;</div>
          <div>
            <div class="card-main-heading">${l.clientName} ${l.priority ? `<span style="font-size:11px; color:var(--primary-blue);">(${l.priority})</span>` : ''}</div>
            <div class="card-route-sub">${l.clientPhone}${l.clientEmail ? ' • ' + l.clientEmail : ''} • Source: ${l.source || 'Direct Phone Call'}</div>
          </div>
        </div>
        <span class="status-badge blue">${l.status || 'New (Fresh Inquiry)'}</span>
      </div>
      <div class="meta-info-list">
        <div class="meta-info-item"><span class="icon">&#128205;</span>Customer Address: ${l.customerAddress || 'N/A'}</div>
        <div class="meta-info-item"><span class="icon">&#128663;</span>${l.tripType || 'One-Way Cab'} • ${l.preferredCategory || 'AC Sedan'} (${l.passengersCount || 1} Pax)</div>
        <div class="meta-info-item"><span class="icon">&#128197;</span>Travel: ${l.travelDateTime || 'N/A'}</div>
        ${l.referrerName || l.referrerOrganization ? `<div class="meta-info-item"><span class="icon">&#10150;</span>Ref: ${l.referrerName || ''} ${l.referrerOrganization ? '(' + l.referrerOrganization + ')' : ''} ${l.referralCommission ? '• Comm: ' + l.referralCommission + ' [' + (l.commissionStatus || 'None') + ']' : ''}</div>` : ''}
      </div>
      <div class="icy-summary-box">
        <div>
          <div style="font-weight:800; color:var(--text-primary);">Route: ${l.pickupLocation && l.dropLocation ? `${l.pickupLocation} → ${l.dropLocation}` : l.routeSummary}</div>
          ${l.tripNotes ? `<div class="icy-breakdown-text">Notes: ${l.tripNotes}</div>` : ''}
        </div>
        <div class="icy-total-text">Quote: ${formatInr(l.quotedAmount)}</div>
      </div>
      ${alarmBanner}
      <div class="card-actions-row">
        <button class="btn-green-filled" onclick="convertLeadToBooking('${l.id}')">&#10003; Convert to Booking</button>
        <button class="btn-blue-filled" onclick="downloadSingleLeadDoc('${l.id}')">&#11015; Download Lead PDF</button>
        <button class="btn-outlined" onclick="openLeadModal('${l.id}')">&#9998; Edit Lead</button>
        <button class="btn-outlined danger" onclick="deleteLead('${l.id}')">&#128465; Delete</button>
      </div>
    </div>
  `;
  }).join('');
}

const DRIVER_DOC_UPLOAD_TYPES = [
  { key: 'SELFIE', label: 'Driver Selfie / Photo', accept: 'image/*', icon: '&#128247;' },
  { key: 'DL', label: 'Driving License (DL)', accept: 'application/pdf,image/*', icon: '&#128196;' },
  { key: 'AADHAR', label: 'Aadhar Card', accept: 'application/pdf,image/*', icon: '&#128179;' },
  { key: 'BADGE', label: 'Police Verification / Badge', accept: 'application/pdf,image/*', icon: '&#128737;' }
];

function getDriverCodeLabel(driver, fallbackIdx = 0) {
  if (driver && driver.driverCode) return String(driver.driverCode).trim();
  const idx = Math.max(0, state.drivers.findIndex(d => driver && d.id === driver.id));
  const num = (idx >= 0 ? idx : fallbackIdx) + 1;
  return `DRV${String(num).padStart(3, '0')}`;
}

function summarizeDriverDocsWeb(docs) {
  const list = Array.isArray(docs) ? docs : [];
  const selfie = list.find(item => item.docKey === 'SELFIE');
  const otherDocs = list.filter(item => item.docKey !== 'SELFIE');
  return {
    selfiePhotoUri: selfie ? `Selfie Uploaded (${selfie.fileName})` : '',
    documentsUploaded: otherDocs.map(item => `${item.docLabel} (${item.fileName})`).join(', ')
  };
}

function getDriverDocsListWeb(driver) {
  if (!driver) return [];
  if (Array.isArray(driver.uploadedDocs)) return driver.uploadedDocs;
  const fallback = [];
  if (driver.selfiePhotoUri) {
    fallback.push({
      id: 'legacy_selfie',
      docKey: 'SELFIE',
      docLabel: 'Driver Selfie / Photo',
      fileName: driver.selfiePhotoUri,
      uploadedAt: todayDdMmYyyy(),
      dataUrl: ''
    });
  }
  if (driver.documentsUploaded) {
    String(driver.documentsUploaded).split(',').map(s => s.trim()).filter(Boolean).forEach((entry, idx) => {
      const low = entry.toLowerCase();
      let inferredKey = 'BADGE';
      let inferredLabel = 'Police Verification / Badge';
      if (low.includes('license') || low.includes('dl')) {
        inferredKey = 'DL';
        inferredLabel = 'Driving License (DL)';
      } else if (low.includes('aadhar') || low.includes('aadhaar')) {
        inferredKey = 'AADHAR';
        inferredLabel = 'Aadhar Card';
      }
      fallback.push({
        id: 'legacy_doc_' + idx,
        docKey: inferredKey,
        docLabel: inferredLabel,
        fileName: entry,
        uploadedAt: todayDdMmYyyy(),
        dataUrl: ''
      });
    });
  }
  return fallback;
}

function selectDriverForDocUpload(driverId, shouldScroll = false) {
  state.selectedDriverDocUploadId = driverId || null;
  renderApp();
  if (shouldScroll) {
    const sectionEl = document.getElementById('driver-documents-upload-section');
    if (sectionEl && typeof sectionEl.scrollIntoView === 'function') {
      sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

function attachDriverDocRecordWeb(driverId, docRecord, isFormDraft = false) {
  if (isFormDraft) {
    if (!Array.isArray(state.driverFormDraftDocs)) state.driverFormDraftDocs = [];
    if (['SELFIE', 'DL', 'AADHAR', 'BADGE'].includes(docRecord.docKey)) {
      state.driverFormDraftDocs = state.driverFormDraftDocs.filter(d => d.docKey !== docRecord.docKey);
    }
    state.driverFormDraftDocs.push(docRecord);
    renderApp();
    return;
  }
  const drv = state.drivers.find(d => d.id === driverId);
  if (!drv) return;
  let nextDocs = getDriverDocsListWeb(drv).slice();
  if (['SELFIE', 'DL', 'AADHAR', 'BADGE'].includes(docRecord.docKey)) {
    nextDocs = nextDocs.filter(d => d.docKey !== docRecord.docKey);
  }
  nextDocs.push(docRecord);
  const summary = summarizeDriverDocsWeb(nextDocs);
  drv.uploadedDocs = nextDocs;
  drv.selfiePhotoUri = summary.selfiePhotoUri;
  drv.documentsUploaded = summary.documentsUploaded;
  saveUserData();
  renderApp();
}

function readDriverFileAsCompactDataUrl(file, callback) {
  if (!file || typeof FileReader === 'undefined') {
    callback('');
    return;
  }
  const mime = String(file.type || '').toLowerCase();
  const isImage = mime.startsWith('image/');
  const reader = new FileReader();
  reader.onload = function () {
    const rawResult = typeof reader.result === 'string' ? reader.result : '';
    if (!rawResult) {
      callback('');
      return;
    }
    if (isImage && (Number(file.size) || 0) > 220 * 1024) {
      const img = new Image();
      img.onload = function () {
        try {
          const maxDim = 960;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          callback(c.toDataURL('image/jpeg', 0.78));
        } catch (_) {
          callback(rawResult.length <= 450 * 1024 ? rawResult : '');
        }
      };
      img.onerror = function () {
        callback(rawResult.length <= 450 * 1024 ? rawResult : '');
      };
      img.src = rawResult;
    } else if ((Number(file.size) || 0) <= 450 * 1024) {
      callback(rawResult);
    } else {
      callback('');
    }
  };
  reader.onerror = function () {
    callback('');
  };
  reader.readAsDataURL(file);
}

function handleDriverDocFileUpload(driverId, docKey, inputEl, isFormDraft = false) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const typeMeta = DRIVER_DOC_UPLOAD_TYPES.find(t => t.key === docKey) || DRIVER_DOC_UPLOAD_TYPES[3];
  const baseRecord = {
    id: 'ddoc_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    docKey: typeMeta.key,
    docLabel: typeMeta.label,
    fileName: file.name || 'document',
    mimeType: file.type || '',
    sizeBytes: Math.max(0, Number(file.size) || 0),
    sizeKb: Math.max(1, Math.round((Number(file.size) || 0) / 1024)),
    uploadedAt: todayDdMmYyyy(),
    dataUrl: ''
  };

  readDriverFileAsCompactDataUrl(file, dataUrl => {
    baseRecord.dataUrl = dataUrl || '';
    attachDriverDocRecordWeb(driverId, baseRecord, isFormDraft);
  });
  if (inputEl) inputEl.value = '';
}

function removeDriverUploadedDoc(driverId, docId, isFormDraft = false) {
  if (isFormDraft) {
    state.driverFormDraftDocs = (state.driverFormDraftDocs || []).filter(d => d.id !== docId);
    renderApp();
    return;
  }
  const drv = state.drivers.find(d => d.id === driverId);
  if (!drv) return;
  const nextDocs = getDriverDocsListWeb(drv).filter(d => d.id !== docId);
  const summary = summarizeDriverDocsWeb(nextDocs);
  drv.uploadedDocs = nextDocs;
  drv.selfiePhotoUri = summary.selfiePhotoUri;
  drv.documentsUploaded = summary.documentsUploaded;
  saveUserData();
  renderApp();
}

function viewOrDownloadDriverDoc(driverId, docId, isFormDraft = false) {
  const list = isFormDraft
    ? (state.driverFormDraftDocs || [])
    : getDriverDocsListWeb(state.drivers.find(d => d.id === driverId));
  const docItem = list.find(d => d.id === docId);
  if (!docItem) return;
  if (docItem.dataUrl) {
    const link = document.createElement('a');
    link.href = docItem.dataUrl;
    link.download = docItem.fileName || 'driver_document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    alert(`Document recorded: ${docItem.docLabel} — ${docItem.fileName} (${docItem.sizeKb || 1} KB, uploaded ${docItem.uploadedAt || ''})`);
  }
}

function previewDriverDocModal(driverId, docKey) {
  const drv = state.drivers.find(d => d.id === driverId);
  if (!drv) return;
  const docsList = getDriverDocsListWeb(drv);
  const docItem = docsList.find(d => d.docKey === docKey);
  const slotMeta = DRIVER_DOC_UPLOAD_TYPES.find(t => t.key === docKey) || DRIVER_DOC_UPLOAD_TYPES[3];

  if (!docItem) {
    const inputEl = document.getElementById(`roster-doc-input-${drv.id}-${docKey}`);
    if (inputEl) inputEl.click();
    return;
  }

  const isImg = Boolean(docItem.dataUrl && String(docItem.dataUrl).startsWith('data:image/'));
  const previewBody = isImg
    ? `<div style="text-align:center; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:12px; padding:12px;"><img src="${docItem.dataUrl}" alt="${escapeHtml(slotMeta.label)}" style="max-width:100%; max-height:460px; border-radius:8px; object-fit:contain;" /></div>`
    : renderDriverDocCardGraphicHtml(drv, slotMeta, docItem, true);

  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">DRIVER DOCUMENT VIEWER</div>
        <div class="modal-title">${escapeHtml(slotMeta.label)} — ${escapeHtml(drv.name || 'Driver')}</div>
      </div>
      <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <div class="modal-body-scroll">
      ${previewBody}
      <div style="margin-top:12px; padding:12px; border-radius:10px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:13px; color:#334155;">
        <div><strong>File Name:</strong> ${escapeHtml(docItem.fileName || 'Document')}</div>
        <div><strong>Uploaded Date:</strong> ${escapeHtml(docItem.uploadedAt || todayDdMmYyyy())} &nbsp;•&nbsp; <strong>Driver ID:</strong> ${escapeHtml(getDriverCodeLabel(drv))}</div>
      </div>
    </div>
    <div class="modal-footer-bar">
      ${docItem.dataUrl ? `<button type="button" class="btn-save-green" onclick="viewOrDownloadDriverDoc('${escapeHtml(drv.id)}', '${escapeHtml(docItem.id)}', false)">&#11015; Download Original File</button>` : ''}
      <button type="button" class="btn-download-blue" onclick="closeModal(); downloadSingleDriverDoc('${escapeHtml(drv.id)}')">&#11015; Download Driver PDF</button>
      <button type="button" class="btn-cancel-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function getDriverDocSlotIconSvg(docKey) {
  switch (docKey) {
    case 'SELFIE':
      return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
    case 'DL':
      return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M14 10h5M14 14h5"/></svg>`;
    case 'AADHAR':
      return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 2a7 7 0 0 0-7 7c0 4 2 7 4 9"/><path d="M19 9a7 7 0 0 0-7-7"/><path d="M9 11a3 3 0 0 1 6 0c0 3-1 6-3 8"/><path d="M12 11v6"/></svg>`;
    default:
      return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`;
  }
}

function renderDriverDocCardGraphicHtml(driver, slotMeta, docRecord, largePreview = false) {
  const heightStyle = largePreview ? 'min-height:220px; padding:18px;' : 'width:100%; height:100%; padding:8px;';
  const driverName = escapeHtml(driver?.name || 'Driver');
  const dlNo = escapeHtml(driver?.licenseNumber || 'DL Pending');
  const aadharNo = escapeHtml(driver?.aadharNumber || 'Aadhar Pending');

  if (!docRecord) {
    return `
      <label for="roster-doc-input-${escapeHtml(driver.id)}-${slotMeta.key}" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; width:100%; height:100%; cursor:pointer; color:#64748B; text-align:center; padding:10px;">
        <span style="color:#94A3B8;">${getDriverDocSlotIconSvg(slotMeta.key)}</span>
        <span style="font-size:11.5px; font-weight:700;">No file uploaded</span>
        <span style="font-size:11px; font-weight:800; color:#0A66EE;">Click to Upload</span>
      </label>
    `;
  }

  if (docRecord.dataUrl && String(docRecord.dataUrl).startsWith('data:image/')) {
    return `<img src="${docRecord.dataUrl}" alt="${escapeHtml(slotMeta.label)}" />`;
  }

  if (slotMeta.key === 'SELFIE') {
    return `
      <div style="${heightStyle} display:flex; flex-direction:column; align-items:center; justify-content:center; background:linear-gradient(135deg,#E0F2FE,#EFF6FF); text-align:center;">
        <div style="width:52px; height:52px; border-radius:50%; background:#1D63B8; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:900; margin-bottom:6px;">${escapeHtml((driver?.name || 'D').charAt(0).toUpperCase())}</div>
        <div style="font-size:11.5px; font-weight:800; color:#0F172A;">${driverName}</div>
        <div style="font-size:10px; font-weight:700; color:#1D63B8;">Photo / Selfie On File</div>
      </div>
    `;
  }

  if (slotMeta.key === 'DL') {
    return `
      <div style="${heightStyle} display:flex; flex-direction:column; justify-content:space-between; background:linear-gradient(135deg,#EEF6FF 0%,#DBEAFE 100%); border-radius:8px; color:#0F172A;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1.5px solid #93C5FD; padding-bottom:4px;">
          <span style="font-size:9.5px; font-weight:900; color:#1E3A8A;">DRIVING LICENCE</span>
          <span style="font-size:8.5px; font-weight:800; background:#1D4ED8; color:#FFF; padding:1px 5px; border-radius:4px;">LMV</span>
        </div>
        <div style="font-size:10.5px; font-weight:800; color:#0F172A; line-height:1.35;">
          <div>DL No: <span style="color:#1D4ED8;">${dlNo}</span></div>
          <div>Name: ${driverName}</div>
        </div>
        <div style="font-size:9px; font-weight:700; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(docRecord.fileName || 'DL Document')}</div>
      </div>
    `;
  }

  if (slotMeta.key === 'AADHAR') {
    return `
      <div style="${heightStyle} display:flex; flex-direction:column; justify-content:space-between; background:linear-gradient(180deg,#FFF7ED 0%,#FFFFFF 50%,#ECFDF5 100%); border-radius:8px; color:#0F172A;">
        <div style="border-top:3px solid #F97316; border-bottom:2px solid #16A34A; padding:3px 0; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:9.5px; font-weight:900; color:#0F172A;">GOVERNMENT OF INDIA</span>
          <span style="font-size:8.5px; font-weight:900; color:#DC2626;">AADHAAR</span>
        </div>
        <div style="text-align:center;">
          <div style="font-size:10.5px; font-weight:800; color:#334155;">${driverName}</div>
          <div style="font-size:12.5px; font-weight:900; color:#0F172A; letter-spacing:0.04em; margin-top:2px;">${aadharNo}</div>
        </div>
        <div style="font-size:9px; font-weight:700; color:#475569; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(docRecord.fileName || 'Aadhar Card')}</div>
      </div>
    `;
  }

  return `
    <div style="${heightStyle} display:flex; flex-direction:column; justify-content:space-between; background:linear-gradient(135deg,#EFF6FF 0%,#E0F2FE 100%); border-radius:8px; color:#0F172A;">
      <div style="background:#1D63B8; color:#FFFFFF; padding:3px 7px; border-radius:5px; font-size:9px; font-weight:900; text-align:center;">POLICE VERIFICATION CERTIFICATE</div>
      <div style="font-size:10.5px; font-weight:800; line-height:1.35;">
        <div>Name: ${driverName}</div>
        <div>ID: <span style="color:#15803D;">Verified On File</span></div>
      </div>
      <div style="font-size:9px; font-weight:700; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(docRecord.fileName || 'Verification File')}</div>
    </div>
  `;
}

function buildDriverDocsUploadPanelHtml(targetDriverId, docsList, isFormDraft = false) {
  const safeId = escapeHtml(targetDriverId || 'draft');
  const docs = Array.isArray(docsList) ? docsList : [];
  const uploadedChipsHtml = docs.length === 0
    ? `<div style="font-size:12px; color:#64748B;">No documents uploaded yet. Choose Selfie, Driving License (DL), Aadhar Card, or Badge / Police Verification files below.</div>`
    : `<div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:6px;">
        ${docs.map(doc => `
          <div style="display:inline-flex; align-items:center; gap:6px; padding:6px 10px; border-radius:9px; background:${doc.docKey === 'SELFIE' ? '#ECFDF5' : '#EFF6FF'}; border:1px solid ${doc.docKey === 'SELFIE' ? '#A7F3D0' : '#BFDBFE'}; font-size:12px; color:#0F172A; font-weight:700;">
            <span>${escapeHtml(doc.docLabel)}: ${escapeHtml(doc.fileName)}</span>
            ${doc.dataUrl ? `<button type="button" onclick="viewOrDownloadDriverDoc('${safeId}', '${escapeHtml(doc.id)}', ${isFormDraft})" style="border:none; background:#1D4ED8; color:#FFFFFF; border-radius:6px; padding:2px 7px; font-size:11px; cursor:pointer; font-weight:700;">Download</button>` : ''}
            <button type="button" onclick="removeDriverUploadedDoc('${safeId}', '${escapeHtml(doc.id)}', ${isFormDraft})" style="border:none; background:transparent; color:#DC2626; font-weight:900; font-size:14px; cursor:pointer; padding:0 3px;" title="Remove document">&times;</button>
          </div>
        `).join('')}
      </div>`;

  return `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:10px; margin-top:10px;">
      ${DRIVER_DOC_UPLOAD_TYPES.map(t => {
        const inputId = `drv-doc-input-${isFormDraft ? 'draft' : safeId}-${t.key}`;
        return `
          <label for="${inputId}" style="display:flex; align-items:center; gap:8px; padding:10px 12px; border-radius:10px; border:1.5px dashed #3B82F6; background:#F8FAFC; color:#0F172A; font-size:12.5px; font-weight:700; cursor:pointer;">
            <span style="font-size:16px;">${t.icon}</span>
            <span style="flex:1;">Upload ${t.label}</span>
            <input type="file" id="${inputId}" accept="${t.accept}" style="display:none;" onchange="handleDriverDocFileUpload('${safeId}', '${t.key}', this, ${isFormDraft})" />
          </label>
        `;
      }).join('')}
    </div>
    <div style="margin-top:10px; padding:10px 12px; border-radius:10px; background:#F1F5F9; border:1px solid #CBD5E1;">
      <div style="font-size:12px; font-weight:800; color:#1E293B;">Uploaded Driver Documents (${docs.length})</div>
      ${uploadedChipsHtml}
    </div>
  `;
}

function buildDriverFormHtml(existing = {}, prefix = 'dr') {
  const draftDocs = Array.isArray(state.driverFormDraftDocs) ? state.driverFormDraftDocs : getDriverDocsListWeb(existing);
  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#129706;</span>
            <span>${existing.id ? 'Edit Driver Details' : 'Driver Details Form'}</span>
          </div>
          <div class="cbf-subtitle">Enter driver name, mobile number, residential address, driving license, Aadhar card, assigned vehicle, and upload driver documents in one form.</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadFormEntry('driver', '${prefix}')">&#11015; Download Driver PDF</button>
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Drivers</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitDriverForm(event, '${existing.id || ''}', '${prefix}')">
        <div class="cbf-grid-3">
          <div>
            <label class="cbf-label">Driver Full Name *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128100;</span>
              <input type="text" id="${prefix}-name" placeholder="Driver Full Name" value="${escapeHtml(existing.name || '')}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Mobile Number *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128222;</span>
              <input type="tel" id="${prefix}-phone" placeholder="Mobile Number" value="${escapeHtml(existing.phone || '')}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Assigned Vehicle (Model &amp; Reg No)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128663;</span>
              <input type="text" id="${prefix}-veh" placeholder="" value="${escapeHtml(existing.assignedVehicle || '')}" />
            </div>
          </div>
        </div>

        <div class="cbf-grid-3">
          <div>
            <label class="cbf-label">Driving License No.</label>
            <div class="cbf-input-wrap">
              <input type="text" id="${prefix}-lic" placeholder="DL Number" value="${escapeHtml(existing.licenseNumber || '')}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Aadhar Card No.</label>
            <div class="cbf-input-wrap">
              <input type="text" id="${prefix}-aadhar" placeholder="Aadhar Number" value="${escapeHtml(existing.aadharNumber || '')}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Address</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128205;</span>
              <input type="text" id="${prefix}-address" placeholder="Enter residential address" value="${escapeHtml(existing.address || '')}" />
            </div>
          </div>
        </div>

        <div style="margin-top:14px; padding:14px; border-radius:12px; background:#FFFFFF; border:1.5px solid #93C5FD;">
          <div style="font-size:14px; font-weight:800; color:#0F172A;">&#128194; Driver Documents Upload Section</div>
          <div style="font-size:12px; color:#475569; margin-top:2px;">Upload Driver Selfie / Photo, Driving License (DL), Aadhar Card, and Police Verification / Badge documents.</div>
          ${buildDriverDocsUploadPanelHtml(existing.id || 'draft', draftDocs, true)}
        </div>

        <div class="cbf-bottom-actions">
          <button type="submit" class="cbf-submit-yellow-btn">
            <span>&#128190;</span>
            <span>${existing.id ? 'Update Driver' : 'Save Driver'}</span>
          </button>
          <button type="button" class="btn-download-blue" style="min-height:48px; flex:0.45;" onclick="downloadFormEntry('driver', '${prefix}')">&#11015; Download Driver PDF</button>
          <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">&#8635; Reset</button>
        </div>
      </form>
    </div>
  `;
}

function renderDriversSection() {
  const editingObj = state.drivers.find(d => d.id === state.editingDriverId) || {};
  const inlineForm = state.isFormOpen ? buildDriverFormHtml(editingObj, 'dr') : '';

  const heroBar = `
    <div class="dr-hero-bar">
      <div class="dr-hero-crumbs">
        <button type="button" class="dr-hero-home-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>
        </button>
        <span>Driver Master</span>
        <span style="opacity:0.75;">&rsaquo;</span>
        <span>Driver Details</span>
      </div>
      <button type="button" class="dr-hero-add-btn" onclick="openDriverModal()">
        <span>&#43;</span>
        <span>Add Driver</span>
      </button>
    </div>
  `;

  if (state.drivers.length === 0) {
    return heroBar + inlineForm + `
      <div class="dr-workspace-card" style="text-align:center; padding:32px 20px;">
        <div style="font-size:17px; font-weight:800; color:#0F172A; margin-bottom:6px;">No Saved Drivers Yet</div>
        <div style="font-size:13.5px; color:#475569; margin-bottom:16px;">Add your first driver to upload Selfie, Driving License (DL), Aadhar Card, and Police Verification documents and download their PDF dossier.</div>
        <button type="button" class="dr-btn-primary" onclick="openDriverModal()">&#43; Add Driver &amp; Upload Docs</button>
      </div>
    `;
  }

  const activeIdx = Math.max(0, state.drivers.findIndex(d => d.id === state.selectedDriverDocUploadId));
  const activeDriver = state.drivers[activeIdx] || state.drivers[0];
  const driverDocs = getDriverDocsListWeb(activeDriver);
  const driverCode = getDriverCodeLabel(activeDriver, activeIdx);
  const selfieDoc = driverDocs.find(doc => doc.docKey === 'SELFIE') || null;
  const dlDoc = driverDocs.find(doc => doc.docKey === 'DL') || null;
  const aadharDoc = driverDocs.find(doc => doc.docKey === 'AADHAR') || null;
  const badgeDoc = driverDocs.find(doc => doc.docKey === 'BADGE') || null;

  const avatarHtml = selfieDoc && selfieDoc.dataUrl && String(selfieDoc.dataUrl).startsWith('data:image/')
    ? `<img src="${selfieDoc.dataUrl}" alt="${escapeHtml(activeDriver.name || 'Driver')}" />`
    : `<span class="dr-avatar-initials">${escapeHtml((activeDriver.name || 'D').charAt(0).toUpperCase())}</span>`;

  const uploadTilesHtml = DRIVER_DOC_UPLOAD_TYPES.map(t => {
    const inputId = `roster-doc-input-${escapeHtml(activeDriver.id)}-${t.key}`;
    return `
      <label class="dr-upload-tile" for="${inputId}">
        <span class="dr-upload-tile-icon">${getDriverDocSlotIconSvg(t.key)}</span>
        <span>Upload ${escapeHtml(t.label)}</span>
        <input type="file" id="${inputId}" accept="${t.accept}" style="display:none;" onchange="handleDriverDocFileUpload('${escapeHtml(activeDriver.id)}', '${t.key}', this, false)" />
      </label>
    `;
  }).join('');

  const docCardsHtml = DRIVER_DOC_UPLOAD_TYPES.map(slotMeta => {
    const docRecord = driverDocs.find(doc => doc.docKey === slotMeta.key) || null;
    const isUploaded = Boolean(docRecord);
    return `
      <div class="dr-doc-card">
        <div class="dr-doc-card-head">
          <div class="dr-doc-card-title-wrap">
            <span class="dr-doc-card-icon">${getDriverDocSlotIconSvg(slotMeta.key)}</span>
            <span class="dr-doc-card-title">${escapeHtml(slotMeta.label)}</span>
          </div>
          <div class="dr-doc-card-actions">
            <button type="button" class="dr-circle-icon-btn" title="${isUploaded ? 'View Document' : 'Upload Document'}" onclick="previewDriverDocModal('${escapeHtml(activeDriver.id)}', '${slotMeta.key}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            ${isUploaded ? `
              <button type="button" class="dr-circle-icon-btn danger" title="Remove Document" onclick="removeDriverUploadedDoc('${escapeHtml(activeDriver.id)}', '${escapeHtml(docRecord.id)}', false)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
              </button>
            ` : ''}
          </div>
        </div>
        <div class="dr-uploaded-badge ${isUploaded ? '' : 'pending'}">
          <span>${isUploaded ? '&#10003; Uploaded' : '&#9675; Pending'}</span>
        </div>
        <div class="dr-doc-preview-frame">
          ${renderDriverDocCardGraphicHtml(activeDriver, slotMeta, docRecord, false)}
        </div>
        ${docRecord ? `<div class="dr-doc-filename-bar" title="${escapeHtml(docRecord.fileName || '')}">${escapeHtml(docRecord.fileName || slotMeta.label)}</div>` : ''}
      </div>
    `;
  }).join('');

  const summaryStatusParts = [
    `Selfie: ${selfieDoc ? 'Uploaded' : 'Not uploaded'}`,
    `Driving License (DL): ${dlDoc ? 'Uploaded' : 'Not uploaded'}`,
    `Aadhar Card: ${aadharDoc ? 'Uploaded' : 'Not uploaded'}`
  ];
  if (badgeDoc) {
    summaryStatusParts.push('Police Verification / Badge: Uploaded');
  }

  const rosterSwitcherHtml = state.drivers.length > 1
    ? `
      <div class="dr-roster-switcher-card">
        <div style="font-size:13.5px; font-weight:800; color:#0F172A;">All Fleet Drivers (${state.drivers.length})</div>
        <div class="dr-roster-chips">
          ${state.drivers.map((drv, idx) => `
            <button type="button" class="dr-roster-pill ${drv.id === activeDriver.id ? 'active' : ''}" onclick="selectDriverForDocUpload('${escapeHtml(drv.id)}')">
              <span>${escapeHtml(getDriverCodeLabel(drv, idx))}</span>
              <span>•</span>
              <span>${escapeHtml(drv.name || 'Unnamed')}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `
    : '';

  return heroBar + inlineForm + `
    <div class="dr-workspace-card" id="driver-documents-upload-section">
      <div class="dr-title-row">
        <div class="dr-title-left">
          <button type="button" class="dr-back-circle-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
          <h2 class="dr-page-heading">Driver Details</h2>
        </div>
      </div>

      <div class="dr-profile-banner">
        <div class="dr-avatar-box">${avatarHtml}</div>
        <div>
          <div class="dr-profile-name">${escapeHtml(activeDriver.name || 'Unnamed Driver')}</div>
          <div class="dr-profile-phone-line">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0A66EE" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span>${escapeHtml(activeDriver.phone || 'N/A')}</span>
          </div>
        </div>
        <div class="dr-meta-divider"></div>
        <div class="dr-meta-item">
          <div class="dr-meta-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21M3.6 9.5L9.7 11.2M20.4 9.5L14.3 11.2"/></svg>
          </div>
          <div>
            <div class="dr-meta-label">Driver ID</div>
            <div class="dr-meta-value">${escapeHtml(driverCode)}</div>
          </div>
        </div>
        <div class="dr-meta-divider"></div>
        <div class="dr-meta-item">
          <div class="dr-meta-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          </div>
          <div>
            <div class="dr-meta-label">Mobile</div>
            <div class="dr-meta-value">${escapeHtml(activeDriver.phone || 'N/A')}</div>
          </div>
        </div>
        <div>
          <span class="dr-active-pill">&#10003; ${escapeHtml(activeDriver.status === 'Available' ? 'Active' : (activeDriver.status || 'Active'))}</span>
        </div>
      </div>

      <div class="dr-selector-block">
        <label class="dr-selector-label" for="roster-upload-driver-select">Select Driver for Document Upload</label>
        <select id="roster-upload-driver-select" class="dr-driver-select" onchange="selectDriverForDocUpload(this.value)">
          ${state.drivers.map(d => `<option value="${escapeHtml(d.id)}" ${d.id === activeDriver.id ? 'selected' : ''}>${escapeHtml(d.name || 'Unnamed Driver')} (${escapeHtml(d.phone || 'N/A')})</option>`).join('')}
        </select>
      </div>

      <div class="dr-upload-tiles-grid">
        ${uploadTilesHtml}
      </div>

      <h3 class="dr-docs-heading">Uploaded Driver Documents (${driverDocs.length})</h3>
      <div class="dr-docs-grid">
        ${docCardsHtml}
      </div>

      <div class="dr-summary-highlight-card">
        <div class="dr-summary-top">
          <div class="dr-summary-driver-left">
            <div class="dr-summary-square-badge">${escapeHtml((activeDriver.name || 'D').charAt(0).toUpperCase())}</div>
            <div>
              <div class="dr-summary-name">${escapeHtml(activeDriver.name || 'Unnamed Driver')}</div>
              <div class="dr-summary-contact">&#128222; ${escapeHtml(activeDriver.phone || 'N/A')} &nbsp;•&nbsp; Address: ${escapeHtml(activeDriver.address || 'N/A')}</div>
            </div>
          </div>
          <span class="dr-active-pill">${escapeHtml(activeDriver.status || 'Available')}</span>
        </div>
        <div class="dr-summary-lines">
          <div>DL No: ${escapeHtml(activeDriver.licenseNumber || 'N/A')} &nbsp;&bull;&nbsp; Aadhar: ${escapeHtml(activeDriver.aadharNumber || 'N/A')}</div>
          <div>${summaryStatusParts.map(p => escapeHtml(p)).join(' &nbsp;&bull;&nbsp; ')}</div>
          <div>Assigned Vehicle: ${escapeHtml(activeDriver.assignedVehicle || 'Unassigned')}${activeDriver.vehicleCategory ? ` (${escapeHtml(activeDriver.vehicleCategory)})` : ''}</div>
        </div>
      </div>

      <div class="dr-bottom-actions-row">
        <button type="button" class="dr-btn-outline" onclick="openDriverModal('${escapeHtml(activeDriver.id)}')">
          <span>&#128194;</span>
          <span>Upload Docs</span>
        </button>
        <button type="button" class="dr-btn-primary" onclick="downloadSingleDriverDoc('${escapeHtml(activeDriver.id)}')">
          <span>&#11015;</span>
          <span>Download Driver PDF</span>
        </button>
        <button type="button" class="dr-btn-outline" onclick="openDriverModal('${escapeHtml(activeDriver.id)}')">
          <span>&#9998;</span>
          <span>Edit Driver</span>
        </button>
        <button type="button" class="dr-btn-danger" onclick="deleteDriver('${escapeHtml(activeDriver.id)}')">
          <span>&#128465;</span>
          <span>Delete</span>
        </button>
      </div>
    </div>
  ` + rosterSwitcherHtml;
}

function isCompletedTripWeb(b) {
  return String((b && b.tripStatus) || '').trim().toLowerCase() === 'completed';
}

function buildTripRefCodeWeb(b, fallbackIdx = 0) {
  if (b && b.tripRef) return String(b.tripRef).trim();
  const completedAll = (state.bookings || []).filter(isCompletedTripWeb);
  const pos = completedAll.findIndex(item => item && b && item.id === b.id);
  const seq = pos >= 0 ? Math.max(1, completedAll.length - pos) : Math.max(1, fallbackIdx + 1);
  return `TRP-${String(seq).padStart(4, '0')}`;
}

function formatTeMoney(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}₹ ${Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getTripExpensesDateRangeWeb() {
  const preset = state.tripExpensesDatePreset || 'ALL';
  const now = new Date();
  const fmtIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (preset === 'TODAY') {
    const todayIso = fmtIso(now);
    const dStr = isoDateToDdMmYyyy(todayIso);
    return { from: todayIso, to: todayIso, label: `${dStr} – ${dStr}` };
  }
  if (preset === 'MONTH') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const fromIso = fmtIso(start);
    const toIso = fmtIso(now);
    return { from: fromIso, to: toIso, label: `${isoDateToDdMmYyyy(fromIso)} – ${isoDateToDdMmYyyy(toIso)}` };
  }
  if (preset === 'LAST_30') {
    const start = new Date(now.getTime() - 29 * 86400000);
    const fromIso = fmtIso(start);
    const toIso = fmtIso(now);
    return { from: fromIso, to: toIso, label: `${isoDateToDdMmYyyy(fromIso)} – ${isoDateToDdMmYyyy(toIso)}` };
  }
  if (preset === 'CUSTOM' && (state.tripExpensesFromDate || state.tripExpensesToDate)) {
    const f = state.tripExpensesFromDate ? isoDateToDdMmYyyy(state.tripExpensesFromDate) : 'Start';
    const t = state.tripExpensesToDate ? isoDateToDdMmYyyy(state.tripExpensesToDate) : 'Today';
    return { from: state.tripExpensesFromDate || '', to: state.tripExpensesToDate || '', label: `${f} – ${t}` };
  }
  return { from: '', to: '', label: 'All Dates (Completed)' };
}

function getFilteredCompletedTripsForDashboardWeb() {
  const completedAll = (state.bookings || []).filter(isCompletedTripWeb);
  const range = getTripExpensesDateRangeWeb();
  const fromMs = range.from ? parseDdMmYyyyToMs(range.from) : null;
  const toMs = range.to ? parseDdMmYyyyToMs(range.to) : null;

  return completedAll.filter(b => {
    if (fromMs !== null || toMs !== null) {
      const tMs = parseDdMmYyyyToMs(b.tripDate);
      if (tMs === null) return false;
      if (fromMs !== null && tMs < fromMs) return false;
      if (toMs !== null && tMs > toMs) return false;
    }
    return true;
  });
}

function setTripExpensesTab(tabKey) {
  state.tripExpensesTab = tabKey || 'OVERVIEW';
  state.tripExpensesPage = 1;
  renderApp();
}

function toggleTripExpensesDateMenu() {
  state.tripExpensesDateMenuOpen = !state.tripExpensesDateMenuOpen;
  renderApp();
}

function setTripExpensesDatePreset(preset) {
  state.tripExpensesDatePreset = preset || 'ALL';
  if (preset !== 'CUSTOM') {
    state.tripExpensesFromDate = '';
    state.tripExpensesToDate = '';
    state.tripExpensesDateMenuOpen = false;
  }
  state.tripExpensesPage = 1;
  renderApp();
}

function applyTripExpensesCustomDates() {
  state.tripExpensesFromDate = document.getElementById('te-date-from')?.value || '';
  state.tripExpensesToDate = document.getElementById('te-date-to')?.value || '';
  state.tripExpensesDatePreset = (state.tripExpensesFromDate || state.tripExpensesToDate) ? 'CUSTOM' : 'ALL';
  state.tripExpensesDateMenuOpen = false;
  state.tripExpensesPage = 1;
  renderApp();
}

function resetTripExpensesFilters() {
  state.tripExpensesDatePreset = 'ALL';
  state.tripExpensesFromDate = '';
  state.tripExpensesToDate = '';
  state.tripExpensesDateMenuOpen = false;
  state.tripExpensesPage = 1;
  renderApp();
}

function setTripExpensesPage(pageNum) {
  state.tripExpensesPage = Math.max(1, Number(pageNum) || 1);
  renderApp();
}

function openTripExpenseEditor(bookingId = null) {
  closeModal();
  if (bookingId) {
    const target = (state.bookings || []).find(b => b.id === bookingId);
    if (target && !isCompletedTripWeb(target)) {
      state.tripExpensesNotice = `"${target.customerName || 'This booking'}" is currently marked as "${target.tripStatus || 'Upcoming'}". Mark the booking as Completed in Booking History first before adding it to Trip Details & Expenses.`;
      state.isFormOpen = false;
      state.editingTripExpenseId = null;
      state.selectedSection = 'TRIP_EXPENSES';
      renderApp();
      return;
    }
  }
  const completedTrips = (state.bookings || []).filter(isCompletedTripWeb);
  if (!bookingId && completedTrips.length === 0) {
    openBookingModal(null, false);
    return;
  }
  state.tripExpensesNotice = '';
  state.isFormOpen = true;
  state.editingTripExpenseId = bookingId || (completedTrips[0] ? completedTrips[0].id : null);
  state.selectedSection = 'TRIP_EXPENSES';
  renderApp();
  const root = document.getElementById('te-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('te-exp-fuel');
    if (firstInput) firstInput.focus();
  }
}

function onSelectTripForExpenses(prefix = 'te') {
  const selId = document.getElementById(`${prefix}-booking-id`)?.value || '';
  state.editingTripExpenseId = selId || null;
  renderApp();
}

function recalcTripExpenseBreakdown(prefix = 'te') {
  const fuel = Math.max(0, Number(document.getElementById(`${prefix}-exp-fuel`)?.value) || 0);
  const bata = Math.max(0, Number(document.getElementById(`${prefix}-exp-bata`)?.value) || 0);
  const toll = Math.max(0, Number(document.getElementById(`${prefix}-exp-toll`)?.value) || 0);
  const parking = Math.max(0, Number(document.getElementById(`${prefix}-exp-parking`)?.value) || 0);
  const other = Math.max(0, Number(document.getElementById(`${prefix}-exp-other`)?.value) || 0);
  const totalExp = fuel + bata + toll + parking + other;

  const totalExpInput = document.getElementById(`${prefix}-expense`);
  if (totalExpInput) {
    totalExpInput.value = totalExp;
  }

  const selId = document.getElementById(`${prefix}-booking-id`)?.value || state.editingTripExpenseId;
  const trip = state.bookings.find(b => b.id === selId);
  const gross = Number(trip?.totalAmount) || 0;
  const gst = Number(trip?.gstAmount) || 0;
  const netProfit = gross - totalExp - gst;

  const expValEl = document.getElementById(`${prefix}-sum-exp`);
  const netValEl = document.getElementById(`${prefix}-sum-net`);
  if (expValEl) expValEl.textContent = formatRsDecimal(totalExp);
  if (netValEl) netValEl.textContent = formatRsDecimal(netProfit);
}

function submitTripExpensesForm(e, prefix = 'te') {
  e.preventDefault();
  const selId = document.getElementById(`${prefix}-booking-id`)?.value || state.editingTripExpenseId;
  if (!selId) return;
  const target = (state.bookings || []).find(b => b.id === selId);
  if (!target || !isCompletedTripWeb(target)) {
    state.tripExpensesNotice = 'Only Completed bookings can be saved in Trip Details & Expenses. Please mark the booking Completed first.';
    state.isFormOpen = false;
    renderApp();
    return;
  }

  const fuel = Math.max(0, Number(document.getElementById(`${prefix}-exp-fuel`)?.value) || 0);
  const bata = Math.max(0, Number(document.getElementById(`${prefix}-exp-bata`)?.value) || 0);
  const toll = Math.max(0, Number(document.getElementById(`${prefix}-exp-toll`)?.value) || 0);
  const parking = Math.max(0, Number(document.getElementById(`${prefix}-exp-parking`)?.value) || 0);
  const other = Math.max(0, Number(document.getElementById(`${prefix}-exp-other`)?.value) || 0);
  const finalExpenseAmount = fuel + bata + toll + parking + other;
  const notes = document.getElementById(`${prefix}-exp-notes`)?.value.trim() || '';

  state.bookings = state.bookings.map(b => {
    if (b.id !== selId) return b;
    return {
      ...b,
      fuelExpense: fuel,
      driverBata: bata,
      tollExpense: toll,
      parkingExpense: parking,
      otherExpense: other,
      expenseAmount: finalExpenseAmount,
      expenseNotes: notes,
      tripStatus: b.tripStatus || 'Completed'
    };
  });

  state.isFormOpen = false;
  state.tripExpensesNotice = '';
  saveUserData();
  renderApp();
}

function computeTripExpensesStatsWeb(trips) {
  let totalFare = 0;
  let totalExp = 0;
  let totalGst = 0;
  let fuelTotal = 0;
  let tollTotal = 0;
  let parkingTotal = 0;
  let bataTotal = 0;
  let otherTotal = 0;
  let highestFare = 0;
  let highestProfit = 0;

  trips.forEach((b, idx) => {
    const fare = Math.max(0, Number(b.totalAmount) || 0);
    const gst = Math.max(0, Number(b.gstAmount) || 0);
    const fuel = Math.max(0, Number(b.fuelExpense) || 0);
    const toll = Math.max(0, Number(b.tollExpense) || 0);
    const parking = Math.max(0, Number(b.parkingExpense) || 0);
    const bata = Math.max(0, Number(b.driverBata) || 0);
    const other = Math.max(0, Number(b.otherExpense) || 0);
    const exp = getBookingTripExpensesTotal(b);
    const profit = fare - exp - gst;

    totalFare += fare;
    totalExp += exp;
    totalGst += gst;
    fuelTotal += fuel;
    tollTotal += toll;
    parkingTotal += parking;
    bataTotal += bata;
    otherTotal += other;

    if (idx === 0 || fare > highestFare) highestFare = fare;
    if (idx === 0 || profit > highestProfit) highestProfit = profit;
  });

  const netProfit = totalFare - totalExp - totalGst;
  const profitMargin = totalFare > 0 ? (netProfit / totalFare) * 100 : 0;
  const count = trips.length;
  return {
    count,
    totalFare,
    totalExp,
    totalGst,
    netProfit,
    profitMargin,
    fuelTotal,
    tollTotal,
    parkingTotal,
    bataTotal,
    otherTotal,
    highestFare: count > 0 ? highestFare : 0,
    highestProfit: count > 0 ? highestProfit : 0,
    avgFare: count > 0 ? totalFare / count : 0,
    avgProfit: count > 0 ? netProfit / count : 0
  };
}

function downloadTripExpensesReportPdf() {
  const trips = getFilteredCompletedTripsForDashboardWeb();
  const stats = computeTripExpensesStatsWeb(trips);
  const range = getTripExpensesDateRangeWeb();
  const agencyName = (state.settings.agencyName || '').trim() || 'Travel CRM';
  const rowsHtml = trips.map((b, idx) => {
    const ref = buildTripRefCodeWeb(b, idx);
    const fare = Number(b.totalAmount) || 0;
    const exp = getBookingTripExpensesTotal(b);
    const gst = Number(b.gstAmount) || 0;
    const profit = fare - exp - gst;
    return `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(ref)}</strong></td>
        <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-')}</td>
        <td>${escapeHtml(b.customerName || 'Customer')}</td>
        <td>${escapeHtml(b.pickupLocation || '-')} &rarr; ${escapeHtml(b.dropLocation || '-')}</td>
        <td>${escapeHtml(b.vehicleNumber || b.vehicleCategory || 'N/A')}</td>
        <td style="text-align:right;">${formatRsDecimal(fare)}</td>
        <td style="text-align:right; color:#DC2626;">${formatRsDecimal(exp)}</td>
        <td style="text-align:right; color:#15803D; font-weight:800;">${formatRsDecimal(profit)}</td>
      </tr>
    `;
  }).join('');

  const sheetHtml = `
    <div style="font-family:Inter,Arial,sans-serif; color:#0F172A; padding:12px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0A66EE; padding-bottom:10px; margin-bottom:14px;">
        <div>
          <div style="font-size:20px; font-weight:900; color:#0A66EE;">${escapeHtml(agencyName)} &mdash; Trips &amp; Expenses Report</div>
          <div style="font-size:12px; color:#475569; margin-top:3px;">Completed Trips Only &bull; Period: ${escapeHtml(range.label)}</div>
        </div>
        <div style="text-align:right; font-size:12px; color:#475569;">Generated: ${escapeHtml(todayDdMmYyyy())}</div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:14px;">
        <div style="padding:10px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC;"><div style="font-size:11px; color:#475569;">Total Completed Trips</div><div style="font-size:16px; font-weight:900;">${stats.count}</div></div>
        <div style="padding:10px; border:1px solid #CBD5E1; border-radius:8px; background:#EFF6FF;"><div style="font-size:11px; color:#1D4ED8;">Total Trip Fare</div><div style="font-size:16px; font-weight:900;">${formatRsDecimal(stats.totalFare)}</div></div>
        <div style="padding:10px; border:1px solid #FECDD3; border-radius:8px; background:#FFF1F2;"><div style="font-size:11px; color:#E11D48;">Total Expenses</div><div style="font-size:16px; font-weight:900;">${formatRsDecimal(stats.totalExp)}</div></div>
        <div style="padding:10px; border:1px solid #BBF7D0; border-radius:8px; background:#F0FDF4;"><div style="font-size:11px; color:#15803D;">Net Profit (${stats.profitMargin.toFixed(1)}%)</div><div style="font-size:16px; font-weight:900;">${formatRsDecimal(stats.netProfit)}</div></div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#EFF6FF;">
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">#</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">Trip Ref</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">Date</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">Customer</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">Route</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:left;">Vehicle</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:right;">Fare</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:right;">Expenses</th>
            <th style="padding:7px; border:1px solid #CBD5E1; text-align:right;">Net Profit</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="9" style="padding:14px; text-align:center; border:1px solid #CBD5E1;">No completed trips in selected range.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
  const fileName = `Trips_Expenses_Report_${todayDdMmYyyy()}.html`;
  triggerStandaloneDocDownload(fileName, 'Trips & Expenses Report', sheetHtml);
  openPreviewSheetModal('Trips & Expenses Report (Completed Trips)', sheetHtml, fileName);
}

function buildTripExpensesFormHtml(completedTrips, activeTrip, prefix = 'te') {
  const tripOptions = completedTrips.map(t => `
    <option value="${t.id}" ${activeTrip && activeTrip.id === t.id ? 'selected' : ''}>
      ${escapeHtml(t.customerName)} — ${escapeHtml(t.pickupLocation)} → ${escapeHtml(t.dropLocation)} (${escapeHtml(isoDateToDdMmYyyy(t.tripDate) || t.tripDate)})
    </option>
  `).join('');

  const fuel = Math.max(0, Number(activeTrip?.fuelExpense) || 0);
  const bata = Math.max(0, Number(activeTrip?.driverBata) || 0);
  const tollExp = Math.max(0, Number(activeTrip?.tollExpense) || 0);
  const parkExp = Math.max(0, Number(activeTrip?.parkingExpense) || 0);
  const otherExp = Math.max(0, Number(activeTrip?.otherExpense) || 0);
  const totalExp = fuel + bata + tollExp + parkExp + otherExp;
  const gross = Number(activeTrip?.totalAmount) || 0;
  const gst = Number(activeTrip?.gstAmount) || 0;
  const netProfit = gross - totalExp - gst;

  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#8645;</span>
            <span>Edit Trip Expenses Details Form</span>
          </div>
          <div class="cbf-subtitle">Select a completed trip below and enter or update its trip operating expenses (Fuel, Driver Bata, Toll, Parking, and Other Expenses).</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Trips &amp; Expenses</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitTripExpensesForm(event, '${prefix}')">
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Select Completed Trip *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128662;</span>
              <select id="${prefix}-booking-id" onchange="onSelectTripForExpenses('${prefix}')" required>
                ${tripOptions || '<option value="">-- No Completed Trips Yet --</option>'}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Customer &amp; Address</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128100;</span>
              <input type="text" value="${activeTrip ? escapeHtml(`${activeTrip.customerName} (${activeTrip.customerAddress || 'Address N/A'})`) : 'N/A'}" readonly />
            </div>
          </div>
          <div>
            <label class="cbf-label">Vehicle &amp; Driver Details</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128663;</span>
              <input type="text" value="${activeTrip ? escapeHtml(`${activeTrip.vehicleModel || activeTrip.vehicleCategory} (${activeTrip.vehicleNumber || 'N/A'}) • ${activeTrip.driverName || 'Auto'}`) : 'N/A'}" readonly />
            </div>
          </div>
          <div>
            <label class="cbf-label">Trip Date &amp; Package</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="text" value="${activeTrip ? escapeHtml(`${isoDateToDdMmYyyy(activeTrip.tripDate) || activeTrip.tripDate} • ${activeTrip.tripPackage || 'One-Way Cab'}`) : 'N/A'}" readonly />
            </div>
          </div>
        </div>

        <div class="cbf-grid-5">
          <div>
            <label class="cbf-label">Fuel / Diesel Expense (&#8377;)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-exp-fuel" min="0" placeholder="0" value="${fuel || ''}" oninput="recalcTripExpenseBreakdown('${prefix}')" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Driver Bata / Allowance (&#8377;)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-exp-bata" min="0" placeholder="0" value="${bata || ''}" oninput="recalcTripExpenseBreakdown('${prefix}')" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Toll Gate / FASTag Expense (&#8377;)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-exp-toll" min="0" placeholder="0" value="${tollExp || ''}" oninput="recalcTripExpenseBreakdown('${prefix}')" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Parking / Permit Expense (&#8377;)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-exp-parking" min="0" placeholder="0" value="${parkExp || ''}" oninput="recalcTripExpenseBreakdown('${prefix}')" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Other / Misc Expense (&#8377;)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-exp-other" min="0" placeholder="0" value="${otherExp || ''}" oninput="recalcTripExpenseBreakdown('${prefix}')" />
            </div>
          </div>
        </div>

        <div class="cbf-grid-2">
          <div>
            <label class="cbf-label amber">Total Trip Expenses (&#8377;)</label>
            <div class="cbf-input-wrap cyan-border">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" id="${prefix}-expense" min="0" placeholder="0" value="${totalExp}" readonly />
            </div>
          </div>
          <div>
            <label class="cbf-label">Trip Expense Notes / Remarks</label>
            <div class="cbf-input-wrap">
              <input type="text" id="${prefix}-exp-notes" placeholder="e.g. Diesel receipt #402, driver night halt allowance..." value="${escapeHtml(activeTrip?.expenseNotes || '')}" />
            </div>
          </div>
        </div>

        <div class="cbf-summary-box">
          <div class="cbf-sum-col">
            <div class="cbf-sum-label">Completed Trip Revenue</div>
            <div class="cbf-sum-val">${formatRsDecimal(gross)}</div>
          </div>
          <div class="cbf-sum-col center">
            <div class="cbf-sum-label">Total Trip Expenses</div>
            <div class="cbf-sum-val cyan" id="${prefix}-sum-exp">${formatRsDecimal(totalExp)}</div>
          </div>
          <div class="cbf-sum-col center">
            <div class="cbf-sum-label">GST (${activeTrip?.gstPercent || 0}%)</div>
            <div class="cbf-sum-val">${formatRsDecimal(gst)}</div>
          </div>
          <div class="cbf-sum-col right">
            <div class="cbf-sum-label">Net Trip Profit</div>
            <div class="cbf-sum-val gold" id="${prefix}-sum-net">${formatRsDecimal(netProfit)}</div>
          </div>
        </div>

        <div class="cbf-bottom-actions">
          <button type="submit" class="cbf-submit-yellow-btn" ${!activeTrip ? 'disabled' : ''}>
            <span>&#128190;</span>
            <span>Save Trip Expenses</span>
          </button>
          <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">&#8635; Reset</button>
        </div>
      </form>
    </div>
  `;
}

function renderTripExpensesPaginationWeb(totalItems, pageSize = 5) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const curPage = Math.min(Math.max(1, state.tripExpensesPage || 1), totalPages);
  const startNum = totalItems === 0 ? 0 : (curPage - 1) * pageSize + 1;
  const endNum = Math.min(totalItems, curPage * pageSize);

  const pageButtons = [];
  for (let p = 1; p <= totalPages; p++) {
    if (totalPages > 6 && p > 4 && p < totalPages && Math.abs(p - curPage) > 1) {
      if (pageButtons[pageButtons.length - 1] !== '...') pageButtons.push('...');
      continue;
    }
    pageButtons.push(p);
  }

  return `
    <div class="te-pagination-bar">
      <div class="te-page-info">Showing ${startNum} &ndash; ${endNum} of ${totalItems} trips</div>
      <div class="te-page-controls">
        <button type="button" class="te-page-btn" ${curPage <= 1 ? 'disabled' : ''} onclick="setTripExpensesPage(1)" title="First Page">&laquo;</button>
        <button type="button" class="te-page-btn" ${curPage <= 1 ? 'disabled' : ''} onclick="setTripExpensesPage(${curPage - 1})" title="Previous Page">&lsaquo;</button>
        ${pageButtons.map(p => p === '...'
          ? `<span style="padding:0 4px; color:#64748B; font-weight:700;">...</span>`
          : `<button type="button" class="te-page-btn ${p === curPage ? 'active' : ''}" onclick="setTripExpensesPage(${p})">${p}</button>`
        ).join('')}
        <button type="button" class="te-page-btn" ${curPage >= totalPages ? 'disabled' : ''} onclick="setTripExpensesPage(${curPage + 1})" title="Next Page">&rsaquo;</button>
      </div>
    </div>
  `;
}

function renderTripExpensesSection() {
  const completedAll = (state.bookings || []).filter(isCompletedTripWeb);
  const filteredTrips = getFilteredCompletedTripsForDashboardWeb();
  const activeTrip = completedAll.find(b => b.id === state.editingTripExpenseId) || completedAll[0] || null;
  const inlineExpenseForm = state.isFormOpen ? buildTripExpensesFormHtml(completedAll, activeTrip, 'te') : '';

  const stats = computeTripExpensesStatsWeb(filteredTrips);
  const range = getTripExpensesDateRangeWeb();
  const allowedTabs = ['OVERVIEW', 'DETAILS', 'EXPENSES', 'PROFIT'];
  const activeTab = allowedTabs.includes(state.tripExpensesTab) ? state.tripExpensesTab : 'OVERVIEW';
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredTrips.length / pageSize));
  const curPage = Math.min(Math.max(1, state.tripExpensesPage || 1), totalPages);
  const pageRows = filteredTrips.slice((curPage - 1) * pageSize, curPage * pageSize);

  const carSvg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/></svg>`;
  const eyeSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const pencilSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
  const trashSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`;

  const heroHtml = `
    <div class="te-hero-bar">
      <div class="te-hero-crumb">
        <button type="button" class="te-crumb-home" onclick="selectSection('DASHBOARD')" title="Dashboard">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>
        </button>
        <span>Trips &amp; Expenses</span>
        <span>&rsaquo;</span>
        <span>All Trips &amp; Expenses</span>
      </div>
      <div class="te-hero-main">
        <div class="te-hero-icon-tile">${carSvg}</div>
        <div>
          <h1 class="te-hero-title">Trips &amp; Expenses &ndash; All Trips</h1>
          <p class="te-hero-sub">View, manage and analyse trip details, expenses and profit (Completed Bookings Only)</p>
        </div>
      </div>
    </div>
  `;

  const dateMenuHtml = state.tripExpensesDateMenuOpen ? `
    <div class="te-date-menu">
      <button type="button" class="te-date-menu-item ${(state.tripExpensesDatePreset || 'ALL') === 'ALL' ? 'active' : ''}" onclick="setTripExpensesDatePreset('ALL')">All Dates</button>
      <button type="button" class="te-date-menu-item ${state.tripExpensesDatePreset === 'TODAY' ? 'active' : ''}" onclick="setTripExpensesDatePreset('TODAY')">Today</button>
      <button type="button" class="te-date-menu-item ${state.tripExpensesDatePreset === 'MONTH' ? 'active' : ''}" onclick="setTripExpensesDatePreset('MONTH')">This Month</button>
      <button type="button" class="te-date-menu-item ${state.tripExpensesDatePreset === 'LAST_30' ? 'active' : ''}" onclick="setTripExpensesDatePreset('LAST_30')">Last 30 Days</button>
      <div class="te-date-custom-box">
        <div style="font-size:11.5px; font-weight:800; color:#475569;">Custom Date Range</div>
        <div class="te-date-custom-grid">
          <input type="date" id="te-date-from" value="${escapeHtml(state.tripExpensesFromDate || '')}" />
          <input type="date" id="te-date-to" value="${escapeHtml(state.tripExpensesToDate || '')}" />
        </div>
        <button type="button" class="te-add-btn" style="justify-content:center; height:32px; padding:0 10px; font-size:12px;" onclick="applyTripExpensesCustomDates()">Apply Range</button>
      </div>
    </div>
  ` : '';

  const toolbarHtml = `
    <div class="te-toolbar-row">
      <div class="te-tabs-row">
        <button type="button" class="te-tab-pill ${activeTab === 'OVERVIEW' ? 'active' : ''}" onclick="setTripExpensesTab('OVERVIEW')">All Trips Overview</button>
        <button type="button" class="te-tab-pill ${activeTab === 'DETAILS' ? 'active' : ''}" onclick="setTripExpensesTab('DETAILS')">Trip Details (List)</button>
        <button type="button" class="te-tab-pill ${activeTab === 'EXPENSES' ? 'active' : ''}" onclick="setTripExpensesTab('EXPENSES')">Trip Expenses (List)</button>
        <button type="button" class="te-tab-pill ${activeTab === 'PROFIT' ? 'active' : ''}" onclick="setTripExpensesTab('PROFIT')">Trip Wise Profit</button>
      </div>
      <div class="te-toolbar-right">
        <div class="te-date-wrap">
          <button type="button" class="te-date-btn" onclick="toggleTripExpensesDateMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>${escapeHtml(range.label)}</span>
            <span style="font-size:11px; color:#64748B;">&#9662;</span>
          </button>
          ${dateMenuHtml}
        </div>
        <div class="te-action-btns">
          <button type="button" class="te-add-btn" onclick="openTripExpenseEditor(null)">
            <span>+</span>
            <span>Add Trip Expenses</span>
          </button>
          <button type="button" class="te-pdf-btn" onclick="downloadTripExpensesReportPdf()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
            <span>Download Report PDF</span>
          </button>
        </div>
      </div>
    </div>
  `;

  const noticeHtml = state.tripExpensesNotice ? `
    <div class="te-notice-banner">
      <span>&#9888; ${escapeHtml(state.tripExpensesNotice)}</span>
      <button type="button" class="te-notice-close" onclick="state.tripExpensesNotice=''; renderApp();" title="Dismiss">&#10005;</button>
    </div>
  ` : '';

  const kpisHtml = `
    <div class="te-kpi-grid">
      <div class="te-kpi-card trips">
        <div class="te-kpi-icon blue">${carSvg}</div>
        <div>
          <div class="te-kpi-label">Total Trips</div>
          <div class="te-kpi-value">${stats.count}</div>
        </div>
      </div>
      <div class="te-kpi-card fare">
        <div class="te-kpi-icon blue">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M9 5h6l1 3H8l1-3z"/><path d="M6 10c-1.5 2-2 4.5-2 7a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3c0-2.5-.5-5-2-7H6z"/><path d="M12 12v5M10 14h4"/></svg>
        </div>
        <div>
          <div class="te-kpi-label">Total Trip Fare</div>
          <div class="te-kpi-value">${formatTeMoney(stats.totalFare)}</div>
        </div>
      </div>
      <div class="te-kpi-card expenses">
        <div class="te-kpi-icon rose">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15"/><path d="M2 20h15M8 7h3M15 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0v-7l-3-3"/></svg>
        </div>
        <div>
          <div class="te-kpi-label">Total Trip Expenses</div>
          <div class="te-kpi-value">${formatTeMoney(stats.totalExp)}</div>
        </div>
      </div>
      <div class="te-kpi-card profit">
        <div class="te-kpi-icon green">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M4 19h16"/><path d="M6 16v-3M10 16v-5M14 16V9M18 16V6"/><path d="M5 10l5-4 4 3 6-5"/></svg>
        </div>
        <div>
          <div class="te-kpi-label">Net Profit</div>
          <div class="te-kpi-value">${formatTeMoney(stats.netProfit)}</div>
        </div>
      </div>
      <div class="te-kpi-card margin">
        <div class="te-kpi-label">Profit Margin</div>
        <div class="te-margin-pill ${stats.profitMargin < 0 ? 'negative' : ''}">${stats.profitMargin.toFixed(1)}%</div>
      </div>
    </div>
  `;

  const tabTitles = {
    OVERVIEW: 'All Trips – Details',
    DETAILS: 'Trip Details (List)',
    EXPENSES: 'Trip Expenses (List)',
    PROFIT: 'Trip Wise Profit'
  };

  let tableBodyHtml = '';
  if (completedAll.length === 0) {
    tableBodyHtml = `
      <div class="te-empty-box">
        No <strong>Completed</strong> trips yet. Bookings converted from Lead Entry Form stay as <strong>Upcoming</strong> until marked <strong>Completed</strong> in <button type="button" class="btn-outlined" style="padding:4px 10px; margin:0 4px;" onclick="selectSection('BOOKING_HISTORY')">Booking History</button> and will only appear here once completed.
      </div>
    `;
  } else if (filteredTrips.length === 0) {
    tableBodyHtml = `
      <div class="te-empty-box">
        No completed trips found in the selected date range.
        <button type="button" class="btn-outlined" style="margin-left:8px;" onclick="resetTripExpensesFilters()">Show All Dates</button>
      </div>
    `;
  } else {
    let theadCols = '';
    let tbodyRows = '';
    if (activeTab === 'DETAILS') {
      theadCols = `
        <tr>
          <th>#</th>
          <th>Trip Ref</th>
          <th>Trip Date</th>
          <th>Customer</th>
          <th>Route &amp; Package</th>
          <th>Driver</th>
          <th>Vehicle</th>
          <th class="num">Dist (Km)</th>
          <th class="center">Status</th>
          <th class="center">Actions</th>
        </tr>
      `;
      tbodyRows = pageRows.map((b, i) => {
        const absIdx = (curPage - 1) * pageSize + i;
        const ref = buildTripRefCodeWeb(b, absIdx);
        return `
          <tr>
            <td>${absIdx + 1}</td>
            <td class="te-ref-code">${escapeHtml(ref)}</td>
            <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-')}</td>
            <td><strong>${escapeHtml(b.customerName || 'Customer')}</strong><div style="font-size:11.5px; color:#64748B;">${escapeHtml(b.customerPhone || '')}</div></td>
            <td>${escapeHtml(b.pickupLocation || '-')} &rarr; ${escapeHtml(b.dropLocation || '-')}<div style="font-size:11.5px; color:#64748B;">${escapeHtml(b.tripPackage || 'Outstation Package')}</div></td>
            <td>${escapeHtml(b.driverName || 'Auto Assigned')}</td>
            <td><span class="te-veh-pill">${escapeHtml(b.vehicleNumber || b.vehicleCategory || 'N/A')}</span></td>
            <td class="num">${Number(b.distanceKm) || 0}</td>
            <td class="center"><span class="te-status-pill completed">&#10003; Completed</span></td>
            <td class="center">
              <div class="te-actions-cell">
                <button type="button" class="te-icon-btn view" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')" title="View Trip Details">${eyeSvg}</button>
                <button type="button" class="te-icon-btn edit" onclick="openTripExpenseEditor('${b.id}')" title="Edit Trip Expenses">${pencilSvg}</button>
                <button type="button" class="te-icon-btn del" onclick="deleteBooking('${b.id}')" title="Delete Trip">${trashSvg}</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    } else if (activeTab === 'EXPENSES') {
      theadCols = `
        <tr>
          <th>#</th>
          <th>Trip Ref</th>
          <th>Trip Date</th>
          <th>Customer</th>
          <th class="num">Fuel (&#8377;)</th>
          <th class="num">Bata (&#8377;)</th>
          <th class="num">Toll (&#8377;)</th>
          <th class="num">Parking (&#8377;)</th>
          <th class="num">Others (&#8377;)</th>
          <th class="num">Total Exp (&#8377;)</th>
          <th class="center">Actions</th>
        </tr>
      `;
      tbodyRows = pageRows.map((b, i) => {
        const absIdx = (curPage - 1) * pageSize + i;
        const ref = buildTripRefCodeWeb(b, absIdx);
        const tot = getBookingTripExpensesTotal(b);
        return `
          <tr>
            <td>${absIdx + 1}</td>
            <td class="te-ref-code">${escapeHtml(ref)}</td>
            <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-')}</td>
            <td><strong>${escapeHtml(b.customerName || 'Customer')}</strong></td>
            <td class="num">${(Number(b.fuelExpense) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${(Number(b.driverBata) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${(Number(b.tollExpense) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${(Number(b.parkingExpense) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${(Number(b.otherExpense) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num" style="font-weight:800; color:#DC2626;">${tot.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="center">
              <div class="te-actions-cell">
                <button type="button" class="te-icon-btn view" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')" title="View Trip Details">${eyeSvg}</button>
                <button type="button" class="te-icon-btn edit" onclick="openTripExpenseEditor('${b.id}')" title="Edit Trip Expenses">${pencilSvg}</button>
                <button type="button" class="te-icon-btn del" onclick="deleteBooking('${b.id}')" title="Delete Trip">${trashSvg}</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    } else if (activeTab === 'PROFIT') {
      theadCols = `
        <tr>
          <th>#</th>
          <th>Trip Ref</th>
          <th>Trip Date</th>
          <th>Customer</th>
          <th>Route (From &rarr; To)</th>
          <th class="num">Fare (&#8377;)</th>
          <th class="num">Expenses (&#8377;)</th>
          <th class="num">GST (&#8377;)</th>
          <th class="num">Net Profit (&#8377;)</th>
          <th class="center">Margin %</th>
          <th class="center">Actions</th>
        </tr>
      `;
      tbodyRows = pageRows.map((b, i) => {
        const absIdx = (curPage - 1) * pageSize + i;
        const ref = buildTripRefCodeWeb(b, absIdx);
        const fare = Number(b.totalAmount) || 0;
        const exp = getBookingTripExpensesTotal(b);
        const gst = Number(b.gstAmount) || 0;
        const profit = fare - exp - gst;
        const margin = fare > 0 ? ((profit / fare) * 100).toFixed(1) : '0.0';
        return `
          <tr>
            <td>${absIdx + 1}</td>
            <td class="te-ref-code">${escapeHtml(ref)}</td>
            <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-')}</td>
            <td>${escapeHtml(b.customerName || 'Customer')}</td>
            <td>${escapeHtml(b.pickupLocation || '-')} &rarr; ${escapeHtml(b.dropLocation || '-')}</td>
            <td class="num">${fare.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num" style="color:#DC2626;">${exp.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${gst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num" style="font-weight:800; color:${profit >= 0 ? '#15803D' : '#DC2626'};">${profit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="center"><span class="te-status-pill completed">${margin}%</span></td>
            <td class="center">
              <div class="te-actions-cell">
                <button type="button" class="te-icon-btn view" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')" title="View Trip Details">${eyeSvg}</button>
                <button type="button" class="te-icon-btn edit" onclick="openTripExpenseEditor('${b.id}')" title="Edit Trip Expenses">${pencilSvg}</button>
                <button type="button" class="te-icon-btn del" onclick="deleteBooking('${b.id}')" title="Delete Trip">${trashSvg}</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    } else {
      theadCols = `
        <tr>
          <th>#</th>
          <th>Trip Ref</th>
          <th>Trip Date</th>
          <th>Customer</th>
          <th>Route (From &rarr; To)</th>
          <th>Vehicle</th>
          <th class="num">Fare (&#8377;)</th>
          <th class="num">Expenses (&#8377;)</th>
          <th class="num">Profit (&#8377;)</th>
          <th class="center">Status</th>
          <th class="center">Actions</th>
        </tr>
      `;
      tbodyRows = pageRows.map((b, i) => {
        const absIdx = (curPage - 1) * pageSize + i;
        const ref = buildTripRefCodeWeb(b, absIdx);
        const fare = Number(b.totalAmount) || 0;
        const exp = getBookingTripExpensesTotal(b);
        const gst = Number(b.gstAmount) || 0;
        const profit = fare - exp - gst;
        return `
          <tr>
            <td>${absIdx + 1}</td>
            <td class="te-ref-code">${escapeHtml(ref)}</td>
            <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate) || b.tripDate || '-')}</td>
            <td>${escapeHtml(b.customerName || 'Customer')}</td>
            <td>${escapeHtml(b.pickupLocation || '-')} &rarr; ${escapeHtml(b.dropLocation || '-')}</td>
            <td><span class="te-veh-pill">${escapeHtml(b.vehicleNumber || b.vehicleCategory || 'N/A')}</span></td>
            <td class="num">${fare.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num">${exp.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="num" style="font-weight:800; color:${profit >= 0 ? '#0F172A' : '#DC2626'};">${profit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="center"><span class="te-status-pill completed">&#10003; Completed</span></td>
            <td class="center">
              <div class="te-actions-cell">
                <button type="button" class="te-icon-btn view" onclick="openBookingTripDetailsModal('${escapeJsSingleQuotedAttr(b.id)}')" title="View Trip Details">${eyeSvg}</button>
                <button type="button" class="te-icon-btn edit" onclick="openTripExpenseEditor('${b.id}')" title="Edit Trip Expenses">${pencilSvg}</button>
                <button type="button" class="te-icon-btn del" onclick="deleteBooking('${b.id}')" title="Delete Trip">${trashSvg}</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    tableBodyHtml = `
      <div class="te-table-wrap">
        <table class="te-table">
          <thead>${theadCols}</thead>
          <tbody>${tbodyRows}</tbody>
        </table>
      </div>
      ${renderTripExpensesPaginationWeb(filteredTrips.length, pageSize)}
    `;
  }

  const mainCardHtml = `
    <div class="te-main-card">
      <div class="te-main-header">
        <div class="te-main-title-wrap">
          <span class="te-main-title-icon">${carSvg}</span>
          <h2 class="te-main-title">${escapeHtml(tabTitles[activeTab] || 'All Trips – Details')}</h2>
        </div>
      </div>
      ${tableBodyHtml}
    </div>
  `;

  const catBreakdown = [
    { key: 'fuel', label: 'Fuel', icon: '&#9981;', amount: stats.fuelTotal },
    { key: 'toll', label: 'Toll', icon: '&#128739;', amount: stats.tollTotal },
    { key: 'parking', label: 'Parking', icon: 'P', amount: stats.parkingTotal },
    { key: 'bata', label: 'Driver Bata', icon: '&#128100;', amount: stats.bataTotal },
    { key: 'other', label: 'Others', icon: '&#9638;', amount: stats.otherTotal }
  ];

  const bottomGridHtml = `
    <div class="te-bottom-grid">
      <div class="te-summary-card">
        <div class="te-card-head">
          <span class="te-card-head-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>
          </span>
          <h3>Trip Financial Summary <small>(Selected Period)</small></h3>
        </div>
        <div class="te-fin-rows">
          <div class="te-fin-row"><span class="te-fin-label">Total Trips</span><span class="te-fin-val">${stats.count}</span></div>
          <div class="te-fin-row"><span class="te-fin-label">Total Trip Fare</span><span class="te-fin-val">${formatTeMoney(stats.totalFare)}</span></div>
          <div class="te-fin-row"><span class="te-fin-label red">Total Expenses</span><span class="te-fin-val red">${formatTeMoney(stats.totalExp)}</span></div>
          <div class="te-fin-row"><span class="te-fin-label green">Net Profit</span><span class="te-fin-val green">${formatTeMoney(stats.netProfit)}</span></div>
          <div class="te-fin-row"><span class="te-fin-label green">Profit Margin</span><span class="te-fin-val green">${stats.profitMargin.toFixed(1)}%</span></div>
        </div>
      </div>

      <div class="te-summary-card">
        <div class="te-card-head">
          <span class="te-card-head-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M6 3h12v18l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5V3z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>
          </span>
          <h3>Expenses Summary by Category</h3>
        </div>
        <table class="te-cat-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Expense Category</th>
              <th class="num">Total Amount (&#8377;)</th>
              <th class="num">% of Expenses</th>
            </tr>
          </thead>
          <tbody>
            ${catBreakdown.map((c, idx) => {
              const pct = stats.totalExp > 0 ? ((c.amount / stats.totalExp) * 100).toFixed(1) : '0.0';
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><span class="te-cat-label"><span class="te-cat-dot ${c.key}">${c.icon}</span><span>${c.label}</span></span></td>
                  <td class="num">${c.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td class="num">${pct}%</td>
                </tr>
              `;
            }).join('')}
            <tr class="te-cat-total-row">
              <td colspan="2">Total Expenses</td>
              <td class="num">${formatTeMoney(stats.totalExp)}</td>
              <td class="num">${stats.totalExp > 0 ? '100%' : '0%'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  return `
    <div class="te-dashboard-wrap">
      ${heroHtml}
      ${toolbarHtml}
      ${noticeHtml}
      ${inlineExpenseForm}
      ${kpisHtml}
      ${mainCardHtml}
      ${bottomGridHtml}
    </div>
  `;
}

/* ==========================================================================
   PAYMENTS FORM & EXPENSE / PAYOUTS MODULE (BESIDE TRIP DETAILS & EXPENSES)
   ========================================================================== */
function setPaymentFilter(filterVal) {
  state.selectedPaymentFilter = filterVal;
  renderApp();
}

function openPaymentEditor(paymentId = null) {
  closeModal();
  state.isFormOpen = true;
  state.editingPaymentId = paymentId;
  state.selectedSection = 'PAYMENTS';
  renderApp();
  const root = document.getElementById('pay-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('pay-paid-to');
    if (firstInput) firstInput.focus();
  }
}

function syncPaymentFormPreview(prefix = 'pay') {
  const paidTo = document.getElementById(`${prefix}-paid-to`)?.value.trim() || '';
  const cat = document.getElementById(`${prefix}-category`)?.value || 'EMI Payment';
  const notes = document.getElementById(`${prefix}-notes`)?.value.trim() || '';
  const amt = Math.max(0, Number(document.getElementById(`${prefix}-amount`)?.value) || 0);
  const ch = document.getElementById(`${prefix}-channel`)?.value || 'UPI';
  const st = document.getElementById(`${prefix}-status`)?.value || 'Paid';

  const catEl = document.getElementById(`${prefix}-sum-cat`);
  const modeEl = document.getElementById(`${prefix}-sum-mode`);
  const amtEl = document.getElementById(`${prefix}-sum-amt`);
  const summaryLabel = [paidTo, cat, notes].filter(Boolean).join(' • ');
  if (catEl) catEl.textContent = summaryLabel || cat;
  if (modeEl) modeEl.textContent = `${st} (${ch})`;
  if (amtEl) amtEl.textContent = formatInr(amt);
}

function submitPaymentForm(e, existingId = '', prefix = 'pay') {
  e.preventDefault();
  const paidTo = document.getElementById(`${prefix}-paid-to`)?.value.trim() || '';
  const recipientPhone = document.getElementById(`${prefix}-phone`)?.value.trim() || '';
  const category = document.getElementById(`${prefix}-category`)?.value || 'EMI Payment';
  const notes = document.getElementById(`${prefix}-notes`)?.value.trim() || '';
  const amount = Math.max(0, Number(document.getElementById(`${prefix}-amount`)?.value) || 0);
  const channel = document.getElementById(`${prefix}-channel`)?.value || 'UPI';
  const status = document.getElementById(`${prefix}-status`)?.value || 'Paid';
  const payDate = isoDateToDdMmYyyy(document.getElementById(`${prefix}-date`)?.value.trim()) || todayDdMmYyyy();
  const refNo = document.getElementById(`${prefix}-ref`)?.value.trim() || '';
  const bookingId = document.getElementById(`${prefix}-booking-id`)?.value.trim() || '';

  const payload = {
    id: existingId || ('pay_' + Date.now() + '_' + Math.floor(Math.random() * 1000)),
    paidTo: paidTo,
    recipientPhone: recipientPhone,
    paymentCategory: category,
    paymentNotes: notes,
    amount: amount,
    paymentChannel: channel,
    paymentStatus: status,
    paymentDate: payDate,
    referenceNumber: refNo,
    bookingId: bookingId,
    updatedAt: Date.now()
  };

  if (existingId) {
    state.payments = state.payments.map(p => p.id === existingId ? { ...p, ...payload } : p);
  } else {
    state.payments.unshift({ ...payload, createdAt: Date.now() });
  }

  state.isFormOpen = false;
  state.editingPaymentId = null;
  saveUserData();
  renderApp();
}

function toggleStandalonePaymentStatus(id) {
  state.payments = state.payments.map(p =>
    p.id === id ? { ...p, paymentStatus: p.paymentStatus === 'Paid' ? 'Pending' : 'Paid' } : p
  );
  saveUserData();
  renderApp();
}

function deleteStandalonePayment(id) {
  state.payments = state.payments.filter(p => p.id !== id);
  saveUserData();
  renderApp();
}

function buildPaymentFormHtml(existing = {}, prefix = 'pay') {
  const curPaidTo = existing.paidTo || '';
  const curPhone = existing.recipientPhone || '';
  const curCategory = existing.paymentCategory || 'EMI Payment';
  const curNotes = existing.paymentNotes || '';
  const curAmount = existing.amount != null ? existing.amount : '';
  const curChannel = existing.paymentChannel || 'UPI';
  const curStatus = existing.paymentStatus || 'Paid';
  const curDate = existing.paymentDate || todayDdMmYyyy();
  const curRef = existing.referenceNumber || '';
  const curBookingId = existing.bookingId || '';
  const channels = ['UPI', 'Cash', 'Bank Transfer', 'Card', 'Cheque'];
  const previewTitle = [curPaidTo, curCategory, curNotes].filter(Boolean).join(' • ') || curCategory;
  const bookingOptionsHtml = (state.bookings || []).map((b, idx) => {
    const label = `#${idx + 1} ${formatLinkedTripLabel(b)}`;
    return `<option value="${escapeHtml(b.id)}" ${curBookingId === b.id ? 'selected' : ''}>${escapeHtml(label)}</option>`;
  }).join('');

  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#128179;</span>
            <span>${existing.id ? 'Edit Payment Details' : 'Payments Entry Form'}</span>
          </div>
          <div class="cbf-subtitle">Enter Recipient Name and Phone Number first, then select payment type (EMI Payment, Salaries, Rent, Maintenance, Advance, Food &amp; Beverages) and payment notes.</div>
        </div>
        <div class="cbf-header-btns">
          ${existing.id ? `<button type="button" class="cbf-back-btn" onclick="downloadSinglePaymentVoucherDoc('${existing.id}')">&#11015; Download Voucher PDF</button>` : ''}
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Payments</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitPaymentForm(event, '${existing.id || ''}', '${prefix}')">
        <!-- Row 1: Recipient Name | Phone Number (Starting of the form) -->
        <div class="cbf-grid-2" style="margin-bottom:14px;">
          <div>
            <label class="cbf-label">Recipient Name *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128100;</span>
              <input type="text" id="${prefix}-paid-to" placeholder="e.g., Bank / Driver / Landlord / Vendor" value="${curPaidTo}" oninput="syncPaymentFormPreview('${prefix}')" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Phone Number</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128222;</span>
              <input type="tel" id="${prefix}-phone" placeholder="Enter phone number" value="${curPhone}" />
            </div>
          </div>
        </div>

        <!-- Row 2: Payment Type Select Tag | Payment Notes Tab right beside it -->
        <div class="cbf-grid-2" style="margin-bottom:14px;">
          <div>
            <label class="cbf-label">Payment Type *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128179;</span>
              <select id="${prefix}-category" onchange="syncPaymentFormPreview('${prefix}')" required>
                ${PAYMENT_CATEGORIES.map(cat => `<option value="${cat}" ${curCategory === cat ? 'selected' : ''}>${cat}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Payment Notes</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#9998;</span>
              <input type="text" id="${prefix}-notes" placeholder="Enter payment notes / remarks..." value="${curNotes}" oninput="syncPaymentFormPreview('${prefix}')" />
            </div>
          </div>
        </div>

        <!-- Row 3: Amount | Payment Mode | Payment Status -->
        <div class="cbf-grid-3" style="margin-bottom:14px;">
          <div>
            <label class="cbf-label">Payment Amount (&#8377;) *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#8377;</span>
              <input type="number" min="0" step="1" id="${prefix}-amount" placeholder="0" value="${curAmount}" oninput="syncPaymentFormPreview('${prefix}')" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Payment Mode</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128179;</span>
              <select id="${prefix}-channel" onchange="syncPaymentFormPreview('${prefix}')">
                ${channels.map(ch => `<option value="${ch}" ${curChannel === ch ? 'selected' : ''}>${ch}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="cbf-label">Payment Status</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#9989;</span>
              <select id="${prefix}-status" onchange="syncPaymentFormPreview('${prefix}')">
                <option value="Paid" ${curStatus === 'Paid' ? 'selected' : ''}>Paid</option>
                <option value="Pending" ${curStatus === 'Pending' ? 'selected' : ''}>Pending</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Row 4: Payment Date | Transaction Ref -->
        <div class="cbf-grid-2" style="margin-bottom:14px;">
          <div>
            <label class="cbf-label">Payment Date (Calendar)</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128197;</span>
              <input type="date" id="${prefix}-date" value="${ddMmYyyyToIsoDate(curDate)}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Transaction / UTR / Ref No.</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128279;</span>
              <input type="text" id="${prefix}-ref" placeholder="Optional UPI / UTR / Receipt No." value="${curRef}" />
            </div>
          </div>
        </div>

        <!-- Row 5: Optional Linked Booking / Trip -->
        <div style="margin-bottom:14px;">
          <label class="cbf-label">Link to Booking / Trip (Optional)</label>
          <div class="cbf-input-wrap">
            <span class="cbf-icon">&#128663;</span>
            <select id="${prefix}-booking-id">
              <option value="" ${!curBookingId ? 'selected' : ''}>None (General Business Payment)</option>
              ${bookingOptionsHtml}
            </select>
          </div>
        </div>

        <div class="cbf-summary-box" style="margin-bottom:14px;">
          <div class="cbf-sum-col">
            <div class="cbf-sum-label">Recipient &amp; Payment Type</div>
            <div class="cbf-sum-val" id="${prefix}-sum-cat" style="font-size:15px;">${previewTitle}</div>
          </div>
          <div class="cbf-sum-col center">
            <div class="cbf-sum-label">Status &amp; Mode</div>
            <div class="cbf-sum-val cyan" id="${prefix}-sum-mode">${curStatus} (${curChannel})</div>
          </div>
          <div class="cbf-sum-col right">
            <div class="cbf-sum-label">Payment Amount</div>
            <div class="cbf-sum-val gold" id="${prefix}-sum-amt">${formatInr(Number(curAmount) || 0)}</div>
          </div>
        </div>

        <div class="cbf-actions-row">
          <button type="submit" class="cbf-submit-btn" style="flex:1;">
            <span>&#9989;</span>
            <span>${existing.id ? 'Update Payment' : 'Save Payment'}</span>
          </button>
          ${existing.id ? `<button type="button" class="btn-download-blue" style="min-height:48px; flex:0.45;" onclick="downloadSinglePaymentVoucherDoc('${existing.id}')">&#11015; Download Voucher PDF</button>` : ''}
        </div>
      </form>
    </div>
  `;
}

function downloadSinglePaymentVoucherDoc(paymentId) {
  const p = state.payments.find(x => x.id === paymentId);
  if (!p) return;
  const linkedBooking = p.bookingId ? (state.bookings || []).find(b => b.id === p.bookingId) : null;
  const rows = [
    { label: 'Recipient Name', value: p.paidTo || 'N/A' },
    { label: 'Phone Number', value: p.recipientPhone || 'N/A' },
    { label: 'Payment Type', value: p.paymentCategory || 'EMI Payment' },
    { label: 'Payment Notes', value: p.paymentNotes || 'None' },
    { label: 'Payment Amount', value: formatRsDecimal(p.amount || 0) },
    { label: 'Payment Mode', value: p.paymentChannel || 'UPI' },
    { label: 'Payment Status', value: p.paymentStatus || 'Paid' },
    { label: 'Payment Date', value: p.paymentDate || todayDdMmYyyy() },
    { label: 'Transaction / Reference No.', value: p.referenceNumber || 'N/A' },
    { label: 'Linked Booking / Trip', value: linkedBooking ? formatLinkedTripLabel(linkedBooking) : 'General Business Payment' }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('PAYMENT VOUCHER', `${p.paymentCategory} — ${formatInr(p.amount || 0)}`, 'Business Payment & Expense Voucher', rows, p.paidTo || state.settings.agencyName || 'FleetCRM');
  triggerStandaloneDocDownload(`Payment_Voucher_${p.id}.pdf`, `Payment - ${p.paymentCategory}`, sheetHtml);
  openPreviewSheetModal(`Payment Voucher — ${p.paymentCategory}`, sheetHtml, `Payment_Voucher_${p.id}.pdf`);
}

function downloadPaymentsStatementDoc() {
  const list = state.payments || [];
  const totalAmount = list.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPaid = list.filter(p => p.paymentStatus === 'Paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPending = list.filter(p => p.paymentStatus !== 'Paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const rows = [
    { label: 'Total Payment Entries', value: String(list.length) },
    { label: 'Total Payments Amount', value: formatRsDecimal(totalAmount) },
    { label: 'Total Paid', value: formatRsDecimal(totalPaid) },
    { label: 'Total Pending', value: formatRsDecimal(totalPending) },
    ...PAYMENT_CATEGORIES.map(cat => {
      const catAmt = list.filter(p => p.paymentCategory === cat).reduce((s, p) => s + (Number(p.amount) || 0), 0);
      return { label: `${cat} Total`, value: formatRsDecimal(catAmt) };
    })
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('PAYMENTS STATEMENT', todayDdMmYyyy(), 'Summary of EMI, Salaries, Rent, Maintenance, Advance & Food Payments', rows, state.settings.agencyName || 'FleetCRM');
  triggerStandaloneDocDownload(`Payments_Statement_${todayDdMmYyyy()}.pdf`, 'Payments Statement', sheetHtml);
  openPreviewSheetModal('Payments Statement', sheetHtml, `Payments_Statement_${todayDdMmYyyy()}.pdf`);
}

function renderPaymentsSection() {
  const list = state.payments || [];
  const editingObj = list.find(p => p.id === state.editingPaymentId) || {};
  const header = renderModuleHeader('Payments', 'Add Payment', 'openPaymentEditor(null)');
  const inlinePaymentForm = state.isFormOpen ? buildPaymentFormHtml(editingObj, 'pay') : '';

  const totalAmount = list.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const paidList = list.filter(p => p.paymentStatus === 'Paid');
  const pendingList = list.filter(p => p.paymentStatus !== 'Paid');
  const totalPaid = paidList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPending = pendingList.reduce((s, p) => s + (Number(p.amount) || 0), 0);

  const filterKey = state.selectedPaymentFilter || 'ALL';
  const filtered = list.filter(p => {
    if (filterKey === 'ALL') return true;
    if (filterKey === 'Paid') return p.paymentStatus === 'Paid';
    if (filterKey === 'Pending') return p.paymentStatus !== 'Paid';
    return p.paymentCategory === filterKey;
  });

  const filterChips = [
    { key: 'ALL', label: `All (${list.length})` },
    { key: 'Paid', label: `Paid (${paidList.length})` },
    { key: 'Pending', label: `Pending (${pendingList.length})` },
    ...PAYMENT_CATEGORIES.filter(c => c !== 'Other').map(c => ({ key: c, label: c }))
  ];

  const categorySummaryHtml = PAYMENT_CATEGORIES.filter(c => c !== 'Other').map(cat => {
    const catItems = list.filter(p => p.paymentCategory === cat);
    const catAmt = catItems.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return `
      <div style="flex:1; min-width:130px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:10px; padding:10px 12px;">
        <div style="font-size:11px; color:#94A3B8; font-weight:700;">${cat} (${catItems.length})</div>
        <div style="font-size:15px; color:#F8FAFC; font-weight:800; margin-top:2px;">${formatInr(catAmt)}</div>
      </div>
    `;
  }).join('');

  const summaryBlock = `
    <div class="cab-booking-dark-card" style="margin-bottom:16px;">
      <div class="cbf-header-row" style="margin-bottom:12px;">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#128179;</span>
            <span>Payments Summary</span>
          </div>
          <div class="cbf-subtitle">Track EMI Payments, Salaries, Rent, Maintenance, Advance, and Food &amp; Beverages with notes.</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadPaymentsStatementDoc()">&#11015; Download Statement PDF</button>
        </div>
      </div>
      <div class="cbf-summary-box">
        <div class="cbf-sum-col">
          <div class="cbf-sum-label">Total Payments</div>
          <div class="cbf-sum-val">${formatInr(totalAmount)}</div>
        </div>
        <div class="cbf-sum-col center">
          <div class="cbf-sum-label">Paid</div>
          <div class="cbf-sum-val" style="color:#4ADE80;">${formatInr(totalPaid)}</div>
        </div>
        <div class="cbf-sum-col center">
          <div class="cbf-sum-label">Pending</div>
          <div class="cbf-sum-val" style="color:#FB923C;">${formatInr(totalPending)}</div>
        </div>
        <div class="cbf-sum-col right">
          <div class="cbf-sum-label">Entries</div>
          <div class="cbf-sum-val cyan">${list.length}</div>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:12px;">
        ${categorySummaryHtml}
      </div>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
      ${filterChips.map(fc => `
        <button type="button"
          class="${filterKey === fc.key ? 'btn-blue-filled' : 'btn-outlined'}"
          style="padding:7px 14px; font-size:12px;"
          onclick="setPaymentFilter('${fc.key}')">
          ${fc.label}
        </button>
      `).join('')}
    </div>
  `;

  if (filtered.length === 0) {
    return header + inlinePaymentForm + summaryBlock + `
      <div class="crm-white-card" style="text-align:center; padding:20px;">
        No payment records yet. Click <strong>+ Add Payment</strong> to log EMI Payment, Salaries, Rent, Maintenance, Advance, or Food &amp; Beverages.
      </div>
    `;
  }

  const bookingsById = new Map((state.bookings || []).map(b => [b.id, b]));
  const cardsHtml = filtered.map(p => {
    const isPaid = p.paymentStatus === 'Paid';
    const linkedBooking = p.bookingId ? bookingsById.get(p.bookingId) : null;
    return `
      <div class="crm-white-card">
        <div class="card-header-line">
          <div class="card-title-group">
            <div class="blue-icon-tile" style="background:${isPaid ? '#059669' : '#D97706'};">&#128179;</div>
            <div>
              <div class="card-main-heading">${escapeHtml(p.paidTo ? p.paidTo + ' — ' + p.paymentCategory : p.paymentCategory)}</div>
              <div class="card-route-sub">Date: ${escapeHtml(p.paymentDate || 'N/A')} • Mode: ${escapeHtml(p.paymentChannel || 'UPI')}</div>
            </div>
          </div>
          <span class="status-badge ${isPaid ? 'green' : 'amber'}" style="cursor:pointer;" onclick="toggleStandalonePaymentStatus('${p.id}')">${escapeHtml(p.paymentStatus)} • ${escapeHtml(p.paymentChannel || 'UPI')}</span>
        </div>
        <div class="meta-info-list">
          ${p.paidTo ? `<div class="meta-info-item"><span class="icon">&#128100;</span>Recipient Name: ${escapeHtml(p.paidTo)}</div>` : ''}
          ${p.recipientPhone ? `<div class="meta-info-item"><span class="icon">&#128222;</span>Phone Number: ${escapeHtml(p.recipientPhone)}</div>` : ''}
          <div class="meta-info-item"><span class="icon">&#9998;</span>Payment Notes: ${escapeHtml(p.paymentNotes || 'No notes added')}</div>
          ${p.referenceNumber ? `<div class="meta-info-item"><span class="icon">&#128279;</span>Transaction / Ref No.: ${escapeHtml(p.referenceNumber)}</div>` : ''}
          ${linkedBooking ? `<div class="meta-info-item" style="color:#1D63B8; font-weight:700;"><span class="icon">&#128663;</span>Linked Trip: ${escapeHtml(formatLinkedTripLabel(linkedBooking))}</div>` : ''}
        </div>
        <div class="icy-summary-box">
          <div>
            <div class="icy-total-text" style="color:${isPaid ? 'var(--kpi-green-icon)' : '#D97706'};">${isPaid ? 'Paid' : 'Pending'}: ${formatInr(p.amount)}</div>
            <div class="icy-breakdown-text">Category: ${p.paymentCategory} • Mode: ${p.paymentChannel || 'UPI'}</div>
          </div>
          <div class="card-actions-row" style="margin-top:0;">
            <button class="btn-blue-filled" onclick="toggleStandalonePaymentStatus('${p.id}')">${isPaid ? '&#8634; Mark Pending' : '&#9989; Mark Paid'}</button>
            <button class="btn-outlined" onclick="openPaymentEditor('${p.id}')">&#9998; Edit</button>
            <button class="btn-outlined" onclick="downloadSinglePaymentVoucherDoc('${p.id}')">&#11015; Voucher PDF</button>
            <button class="btn-outlined danger" onclick="deleteStandalonePayment('${p.id}')">&#128465; Delete</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  return header + inlinePaymentForm + summaryBlock + cardsHtml;
}

function buildCustomerFormHtml(existing = {}, prefix = 'cu') {
  return `
    <div class="cab-booking-dark-card" id="${prefix}-form-root">
      <div class="cbf-header-row">
        <div>
          <div class="cbf-title-line">
            <span class="cbf-taxi-badge">&#128101;</span>
            <span>${existing.id ? 'Edit Customer Details' : 'Customer Details Form'}</span>
          </div>
          <div class="cbf-subtitle">Enter customer name, company name, customer address, and mobile number in one form.</div>
        </div>
        <div class="cbf-header-btns">
          <button type="button" class="cbf-back-btn" onclick="downloadFormEntry('customer', '${prefix}')">&#11015; Download Customer PDF</button>
          <button type="button" class="cbf-back-btn" onclick="closeInlineForm()">&#8592; Back to Customers</button>
        </div>
      </div>

      <form autocomplete="off" onsubmit="submitCustomerForm(event, '${existing.id || ''}', '${prefix}')">
        <div class="cbf-grid-4" style="margin-bottom:15px;">
          <div>
            <label class="cbf-label">Customer Name *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128100;</span>
              <input type="text" id="${prefix}-name" placeholder="Customer Name" value="${existing.name || ''}" required />
            </div>
          </div>
          <div>
            <label class="cbf-label">Company Name</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#127970;</span>
              <input type="text" id="${prefix}-company" placeholder="Company Name" value="${existing.companyName || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Customer Address</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128205;</span>
              <input type="text" id="${prefix}-address" placeholder="Enter customer address" value="${existing.address || ''}" />
            </div>
          </div>
          <div>
            <label class="cbf-label">Mobile Number *</label>
            <div class="cbf-input-wrap">
              <span class="cbf-icon">&#128222;</span>
              <input type="tel" id="${prefix}-phone" placeholder="Mobile Number" value="${existing.phone || ''}" required />
            </div>
          </div>
        </div>

        <div class="cbf-bottom-actions">
          <button type="submit" class="cbf-submit-yellow-btn">
            <span>&#128190;</span>
            <span>${existing.id ? 'Update Customer' : 'Save Customer'}</span>
          </button>
          <button type="button" class="btn-download-blue" style="min-height:48px; flex:0.45;" onclick="downloadFormEntry('customer', '${prefix}')">&#11015; Download Customer PDF</button>
          <button type="button" class="cbf-reset-btn" onclick="resetEditingStateAndFocusForm()">&#8635; Reset</button>
        </div>
      </form>
    </div>
  `;
}

function renderCustomersSection() {
  const header = renderModuleHeader('Customer Data', 'Add Customer', 'openCustomerModal(null)');
  const editingObj = state.customers.find(c => c.id === state.editingCustomerId) || {};
  const inlineForm = state.isFormOpen ? buildCustomerFormHtml(editingObj, 'cu') : '';
  if (state.customers.length === 0) {
    return header + inlineForm + `<div class="crm-white-card" style="text-align:center; padding:20px;">No saved customer records yet. Click <strong>+ Add Customer</strong> at the top right to open the Customer Details form.</div>`;
  }
  return header + inlineForm + state.customers.map(c => {
    const linkedBookings = state.bookings.filter(b => bookingMatchesCustomerWeb(b, c));
    const tripsCount = Math.max(Number(c.totalBookings) || 0, linkedBookings.length);
    const billedTotal = Math.max(
      Number(c.totalBilled) || 0,
      linkedBookings.filter(b => b.tripStatus !== 'Cancelled').reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0)
    );
    return `
      <div class="crm-white-card">
        <div class="card-header-line">
          <div class="card-title-group">
            <div class="blue-icon-tile">&#128101;</div>
            <div>
              <div class="card-main-heading">${escapeHtml(c.name)}</div>
              <div class="card-route-sub">${escapeHtml(c.companyName || 'Individual Client')}</div>
            </div>
          </div>
          <span class="status-badge blue">${tripsCount || 1} Trips</span>
        </div>
        <div class="icy-summary-box" style="flex-direction:column; align-items:flex-start;">
          <div>Mobile Number: ${escapeHtml(c.phone || 'N/A')}</div>
          <div>Customer Address: ${escapeHtml(c.address || 'N/A')} • Total Billed: ${formatInr(billedTotal)}</div>
        </div>
        <div class="card-actions-row">
          <button class="btn-blue-filled" onclick="downloadCustomerDataDoc('${escapeHtml(c.id)}')">&#11015; Download Customer PDF</button>
          <button class="btn-outlined" onclick="openCustomerModal('${escapeHtml(c.id)}')">&#9998; Edit Customer</button>
          <button class="btn-outlined danger" onclick="deleteCustomer('${escapeHtml(c.id)}')">&#128465; Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function openTeamUserForm(userId = null) {
  state.isTeamUserFormOpen = true;
  state.editingTeamUserId = userId;
  state.teamUserFormError = '';
  renderApp();
}

function closeTeamUserForm() {
  state.isTeamUserFormOpen = false;
  state.editingTeamUserId = null;
  state.teamUserFormError = '';
  renderApp();
}

function updateTeamUserRoleDesc(roleVal) {
  const el = document.getElementById('team-user-role-desc');
  if (el) el.textContent = getTeamRoleSummary(roleVal);
}

async function saveTeamUserAccount(e) {
  e.preventDefault();
  const fullName = capitalizeFirstAlphabet((document.getElementById('team-user-name')?.value || '').trim());
  const email = normalizeEmail(document.getElementById('team-user-email')?.value || '');
  const phone = (document.getElementById('team-user-phone')?.value || '').trim();
  const defaultPassword = (document.getElementById('team-user-password')?.value || '');
  const role = (document.getElementById('team-user-role')?.value || 'Booking Operator').trim();
  const status = (document.getElementById('team-user-status')?.value || 'Active').trim();
  const editingId = state.editingTeamUserId;
  const ownerEmail = normalizeEmail(state.workspaceKey || state.activeEmail || '');

  if (!fullName) {
    state.teamUserFormError = 'Please enter the user\'s full name.';
    renderApp();
    return;
  }
  if (!isValidEmail(email)) {
    state.teamUserFormError = 'Please enter a valid email address.';
    renderApp();
    return;
  }
  if (email === ownerEmail || email === normalizeEmail(state.activeEmail || '')) {
    state.teamUserFormError = 'This email is already assigned to the primary Administrator.';
    renderApp();
    return;
  }
  const duplicate = (state.teamUsers || []).some(
    u => normalizeEmail(u.email) === email && u.id !== editingId
  );
  if (duplicate) {
    state.teamUserFormError = 'A user account with this email already exists.';
    renderApp();
    return;
  }
  if (!editingId && defaultPassword.length < 6) {
    state.teamUserFormError = 'Please assign a default password of at least 6 characters.';
    renderApp();
    return;
  }
  if (editingId && defaultPassword.length > 0 && defaultPassword.length < 6) {
    state.teamUserFormError = 'Reset default password must be at least 6 characters.';
    renderApp();
    return;
  }

  const accounts = getAccounts();
  const existingUserObj = editingId ? (state.teamUsers || []).find(u => u.id === editingId) : null;
  let mustChangeFlag = existingUserObj ? Boolean(existingUserObj.mustChangePassword) : true;

  if (defaultPassword.length >= 6) {
    const salt = generateWebSalt();
    const hash = await hashWebPassword(salt, defaultPassword);
    accounts[email] = {
      salt,
      hash,
      provider: 'email',
      mustChangePassword: true,
      isTeamUser: true,
      ownerEmail,
      role,
      status
    };
    mustChangeFlag = true;
    saveAccounts(accounts);
  } else if (accounts[email]) {
    accounts[email] = {
      ...accounts[email],
      role,
      status,
      ownerEmail: accounts[email].ownerEmail || ownerEmail,
      isTeamUser: true
    };
    saveAccounts(accounts);
  }

  const list = Array.isArray(state.teamUsers) ? state.teamUsers.slice() : [];
  if (editingId) {
    state.teamUsers = list.map(u =>
      u.id === editingId ? { ...u, fullName, email, phone, role, status, mustChangePassword: mustChangeFlag } : u
    );
  } else {
    state.teamUsers = [
      {
        id: 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        fullName,
        email,
        phone,
        role,
        status,
        mustChangePassword: true,
        createdAt: Date.now()
      },
      ...list
    ];
  }
  state.isTeamUserFormOpen = false;
  state.editingTeamUserId = null;
  state.teamUserFormError = '';
  saveUserData();
  renderApp();
  showStatusBanner(
    editingId
      ? `Updated account for ${fullName}.`
      : `Created user ${fullName}. They will be prompted to set a new password on first login.`
  );
}

function toggleTeamUserStatus(userId) {
  let targetEmail = '';
  let nextStatus = 'Active';
  state.teamUsers = (state.teamUsers || []).map(u => {
    if (u.id === userId) {
      nextStatus = u.status === 'Active' ? 'Inactive' : 'Active';
      targetEmail = normalizeEmail(u.email);
      return { ...u, status: nextStatus };
    }
    return u;
  });
  if (targetEmail) {
    const accounts = getAccounts();
    if (accounts[targetEmail]) {
      accounts[targetEmail] = { ...accounts[targetEmail], status: nextStatus };
      saveAccounts(accounts);
    }
  }
  saveUserData();
  renderApp();
}

function deleteTeamUserAccount(userId) {
  const removed = (state.teamUsers || []).find(u => u.id === userId);
  state.teamUsers = (state.teamUsers || []).filter(u => u.id !== userId);
  if (removed && removed.email) {
    const cleanEmail = normalizeEmail(removed.email);
    const accounts = getAccounts();
    if (accounts[cleanEmail] && accounts[cleanEmail].isTeamUser) {
      delete accounts[cleanEmail];
      saveAccounts(accounts);
    }
  }
  if (state.editingTeamUserId === userId) {
    state.isTeamUserFormOpen = false;
    state.editingTeamUserId = null;
  }
  saveUserData();
  renderApp();
}

function renderUserRolesCardHtml() {
  const users = Array.isArray(state.teamUsers) ? state.teamUsers : [];
  const accounts = getAccounts();
  const editingObj = state.editingTeamUserId
    ? (users.find(u => u.id === state.editingTeamUserId) || null)
    : null;
  const formRole = editingObj ? editingObj.role : 'Booking Operator';
  const formStatus = editingObj ? editingObj.status : 'Active';

  const roleOptionsHtml = TEAM_USER_ROLES.map(r =>
    `<option value="${escapeHtml(r.role)}" ${formRole === r.role ? 'selected' : ''}>${escapeHtml(r.role)}</option>`
  ).join('');

  const addEditFormHtml = state.isTeamUserFormOpen ? `
    <div id="new-user-form-card" style="margin:14px 0; padding:16px; border-radius:14px; background:#F5F8FF; border:1.5px solid #BFD6F6;">
      <div style="font-size:14px; font-weight:800; color:var(--primary-blue); margin-bottom:10px;">
        ${editingObj ? 'Edit User Account &amp; Role' : 'Add New User Account'}
      </div>
      <form onsubmit="saveTeamUserAccount(event)" autocomplete="off">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
          <div class="field-group">
            <label class="field-label" for="team-user-name">Full Name *</label>
            <div class="input-box">
              <input type="text" id="team-user-name" value="${escapeHtml(editingObj ? editingObj.fullName : '')}" placeholder="Enter full name" required />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="team-user-email">Email Address *</label>
            <div class="input-box">
              <input type="email" id="team-user-email" value="${escapeHtml(editingObj ? editingObj.email : '')}" placeholder="user@company.com" required />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="team-user-phone">Mobile Number</label>
            <div class="input-box">
              <input type="tel" id="team-user-phone" value="${escapeHtml(editingObj ? (editingObj.phone || '') : '')}" placeholder="Enter mobile number" />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="team-user-password">${editingObj ? 'Reset Default Password (Optional)' : 'Default Password * (min 6 chars)'}</label>
            <div class="input-box">
              <input type="password" id="team-user-password" autocomplete="new-password" placeholder="${editingObj ? 'Leave blank to keep current password' : 'Assign initial login password'}" ${editingObj ? '' : 'required'} />
              <button type="button" class="btn-outlined" style="padding:4px 8px; font-size:11px; min-height:30px;" onclick="toggleInputPasswordVisibility('team-user-password', this)">Show</button>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="team-user-role">Access Role</label>
            <div class="input-box">
              <select id="team-user-role" onchange="updateTeamUserRoleDesc(this.value)">
                ${roleOptionsHtml}
              </select>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="team-user-status">Account Status</label>
            <div class="input-box">
              <select id="team-user-status">
                <option value="Active" ${formStatus === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Inactive" ${formStatus === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          </div>
        </div>
        <div style="font-size:11.5px; color:var(--primary-blue); margin-top:8px;">
          The user will be required to change their default password immediately after their first login.
        </div>
        <div id="team-user-role-desc" style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">
          ${escapeHtml(getTeamRoleSummary(formRole))}
        </div>
        ${state.teamUserFormError ? `<div class="sub-gate-alert" style="margin-top:8px;">${escapeHtml(state.teamUserFormError)}</div>` : ''}
        <div class="card-actions-row" style="margin-top:12px;">
          <button type="submit" id="save-new-user-btn" class="btn-save-green">&#128190; ${editingObj ? 'Update User' : 'Save User'}</button>
          <button type="button" class="btn-outlined" onclick="closeTeamUserForm()">Cancel</button>
        </div>
      </form>
    </div>
  ` : '';

  const teamRowsHtml = users.map(u => {
    const isAct = String(u.status || 'Active') === 'Active';
    const acct = accounts[normalizeEmail(u.email)] || null;
    const isPwdPending = acct ? Boolean(acct.mustChangePassword) : Boolean(u.mustChangePassword);
    return `
      <div style="margin-top:10px; padding:12px 14px; border-radius:12px; border:1px solid var(--card-border); background:#FFFFFF;">
        <div class="card-header-line">
          <div class="card-title-group">
            <div class="blue-icon-tile" style="background:${isAct ? '#F5F3FF' : '#FFFBEB'}; color:${isAct ? '#7C3AED' : '#D97706'};">&#128100;</div>
            <div>
              <div class="card-main-heading" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span>${escapeHtml(u.fullName)}</span>
                <span class="status-badge" style="background:#F5F3FF; color:#7C3AED; font-size:11px;">${escapeHtml(u.role)}</span>
                ${isPwdPending ? '<span class="status-badge amber" style="font-size:10.5px;">Password Change Pending (1st Login)</span>' : ''}
              </div>
              <div class="card-route-sub" style="color:var(--primary-blue);">${escapeHtml(u.email)}${u.phone ? ' &bull; ' + escapeHtml(u.phone) : ''}</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">${escapeHtml(getTeamRoleSummary(u.role))}</div>
            </div>
          </div>
          <span class="status-badge ${isAct ? 'green' : 'red'}">${isAct ? 'Active' : 'Inactive'}</span>
        </div>
        <div class="card-actions-row" style="margin-top:10px;">
          <button type="button" class="btn-outlined" onclick="toggleTeamUserStatus('${escapeHtml(u.id)}')">${isAct ? 'Deactivate' : 'Activate'}</button>
          <button type="button" class="btn-outlined" onclick="openTeamUserForm('${escapeHtml(u.id)}')">&#9998; Edit</button>
          <button type="button" class="btn-outlined danger" onclick="deleteTeamUserAccount('${escapeHtml(u.id)}')">&#128465; Remove</button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div id="settings-user-accounts-card" class="crm-white-card" style="margin-top:14px;">
      <div class="card-header-line">
        <div class="card-title-group">
          <div class="blue-icon-tile" style="background:#7C3AED; color:#FFFFFF;">&#128272;</div>
          <div>
            <div class="card-main-heading">User Accounts &amp; Access Roles</div>
            <div class="card-route-sub">${users.length + 1} Account${users.length === 0 ? '' : 's'} configured</div>
          </div>
        </div>
        <button type="button" id="add-new-user-btn" class="btn-blue-filled" onclick="${state.isTeamUserFormOpen && !state.editingTeamUserId ? 'closeTeamUserForm()' : 'openTeamUserForm(null)'}">
          ${state.isTeamUserFormOpen && !state.editingTeamUserId ? '&#10005; Close' : '&#43; New User'}
        </button>
      </div>
      ${addEditFormHtml}
      <div style="margin-top:12px; padding:12px 14px; border-radius:12px; border:1px solid #D5E1F7; background:#F6F9FF;">
        <div class="card-header-line">
          <div class="card-title-group">
            <div class="blue-icon-tile">&#128100;</div>
            <div>
              <div class="card-main-heading">Administrator (Owner &bull; ${state.authProvider === 'google' ? 'Google Account' : 'Email Login'})</div>
              <div class="card-route-sub" style="color:var(--primary-blue);">${escapeHtml(state.activeEmail)}</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Full Access: Dashboard View, Bookings, Invoices, GST Select, Fleet &amp; Settings</div>
            </div>
          </div>
          <span class="status-badge green">Active</span>
        </div>
      </div>
      ${teamRowsHtml}
    </div>
  `;
}

function renderUserRolesSection() {
  return renderSettingsSection();
}

function getReportDateRangeLabel() {
  const preset = state.reportDatePreset || (state.reportFromDate || state.reportToDate ? 'CUSTOM' : 'ALL');
  const fmtPretty = (dmyOrIso) => {
    const ms = parseDdMmYyyyToMs(dmyOrIso);
    if (ms === null) return dmyOrIso;
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };
  if (preset === 'ALL' && !state.reportFromDate && !state.reportToDate) {
    return 'All Dates';
  }
  const fromLabel = state.reportFromDate ? fmtPretty(state.reportFromDate) : 'Start';
  const toLabel = state.reportToDate ? fmtPretty(state.reportToDate) : 'Today';
  return `${fromLabel} – ${toLabel}`;
}

function toggleReportDateMenu() {
  state.reportDateMenuOpen = !state.reportDateMenuOpen;
  renderApp();
}

function setReportDatePreset(preset) {
  const now = new Date();
  const fmtDmy = (d) => {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${d.getFullYear()}`;
  };
  state.reportDatePreset = preset;
  if (preset === 'ALL') {
    state.reportFromDate = '';
    state.reportToDate = '';
    state.reportDateMenuOpen = false;
  } else if (preset === 'THIS_MONTH') {
    state.reportFromDate = fmtDmy(new Date(now.getFullYear(), now.getMonth(), 1));
    state.reportToDate = fmtDmy(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    state.reportDateMenuOpen = false;
  } else if (preset === 'LAST_15') {
    state.reportFromDate = fmtDmy(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14));
    state.reportToDate = fmtDmy(now);
    state.reportDateMenuOpen = false;
  }
  renderApp();
}

function applyReportCustomDates() {
  const fromEl = document.getElementById('rp-custom-from');
  const toEl = document.getElementById('rp-custom-to');
  state.reportFromDate = fromEl && fromEl.value ? isoDateToDdMmYyyy(fromEl.value) : '';
  state.reportToDate = toEl && toEl.value ? isoDateToDdMmYyyy(toEl.value) : '';
  state.reportDatePreset = (state.reportFromDate || state.reportToDate) ? 'CUSTOM' : 'ALL';
  state.reportDateMenuOpen = false;
  renderApp();
}

function toggleReportRowMenu(itemId) {
  state.reportOpenRowMenuId = state.reportOpenRowMenuId === itemId ? '' : itemId;
  renderApp();
}

function renderReportsSection() {
  const valid = filterBookingsByReportDateRange(
    state.bookings.filter(b => b.tripStatus !== 'Cancelled'),
    state.reportFromDate,
    state.reportToDate
  );
  const validPayments = filterPaymentsByReportDateRange(
    state.payments || [],
    state.reportFromDate,
    state.reportToDate
  );
  const summary = computeCategoryFinancialSummaryWeb(
    valid,
    validPayments,
    state.vehicles || [],
    state.bookings || []
  );
  const activeFilter = state.selectedExpenseCategoryFilter || 'ALL';
  const datePreset = state.reportDatePreset || (state.reportFromDate || state.reportToDate ? 'CUSTOM' : 'ALL');
  const dateLabel = getReportDateRangeLabel();

  const countBy = predicate => summary.historyItems.filter(predicate).length;
  const tripCount = countBy(it => it.mainGroup === 'TRIP_EXPENSES');

  const breakdownCards = [
    {
      key: 'TRIP_EXPENSES',
      cls: 'trip',
      title: 'Trip Expenses',
      amount: summary.totalTripExpenses,
      count: tripCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`
    },
    {
      key: 'EMI_EXPENSES',
      cls: 'emi',
      title: 'EMI Expenses',
      amount: summary.emiExpenses,
      count: summary.emiCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h2v2H8z"/></svg>`
    },
    {
      key: 'OTHER_PAYMENTS',
      cls: 'other-pay',
      title: 'Other Payments',
      amount: summary.otherPaymentsTotal,
      count: summary.otherPaymentsCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M16 14h2"/></svg>`
    },
    {
      key: 'OPERATIONAL_EXPENSES',
      cls: 'operational',
      title: 'Operational',
      amount: summary.operationalExpensesTotal,
      count: summary.operationalExpensesCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.72 0-1.25.4-1.51 1z"/></svg>`
    },
    {
      key: 'VEHICLE_EXPENSES',
      cls: 'vehicle',
      title: 'Vehicle',
      amount: summary.vehicleExpenses,
      count: summary.vehicleExpensesCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg>`
    },
    {
      key: 'MAINTENANCE_EXPENSES',
      cls: 'maintenance',
      title: 'Maintenance',
      amount: summary.maintenanceExpensesTotal,
      count: summary.maintenanceTotalCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`
    },
    {
      key: 'OFFICE_BUSINESS_EXPENSES',
      cls: 'office',
      title: 'Office / Business',
      amount: summary.officeBusinessExpenses,
      count: summary.officeBusinessCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>`
    },
    {
      key: 'OTHER_OPERATIONAL_EXPENSES',
      cls: 'other-op',
      title: 'Other',
      amount: summary.otherOperationalExpenses,
      count: summary.otherOperationalCount,
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>`
    }
  ];

  const filterOptions = [
    { key: 'ALL', label: `All (${summary.historyItems.length})` },
    { key: 'TRIP_EXPENSES', label: `Trip Expenses (${tripCount})` },
    { key: 'EMI_EXPENSES', label: `EMI (${summary.emiCount})` },
    { key: 'OTHER_PAYMENTS', label: `Other Payments (${summary.otherPaymentsCount})` },
    { key: 'OPERATIONAL_EXPENSES', label: `Operational (${summary.operationalExpensesCount})` },
    { key: 'VEHICLE_EXPENSES', label: `Vehicle (${summary.vehicleExpensesCount})` },
    { key: 'MAINTENANCE_EXPENSES', label: `Maintenance (${summary.maintenanceTotalCount})` },
    { key: 'OFFICE_BUSINESS_EXPENSES', label: `Office / Business (${summary.officeBusinessCount})` },
    { key: 'OTHER_OPERATIONAL_EXPENSES', label: `Other (${summary.otherOperationalCount})` }
  ];

  const filteredHistory = summary.historyItems.filter(it => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'TRIP_EXPENSES') return it.mainGroup === 'TRIP_EXPENSES';
    if (activeFilter === 'OTHER_MAIN') return it.mainGroup === 'OTHER_EXPENSES';
    if (activeFilter === 'EMI_EXPENSES' || activeFilter === 'OTHER_PAYMENTS' || activeFilter === 'OPERATIONAL_EXPENSES') {
      return it.bucket === activeFilter;
    }
    return it.operationalSubCategory === activeFilter;
  });
  const filteredTotal = filteredHistory.reduce((s, it) => s + (Number(it.amount) || 0), 0);

  const badgeInfoMap = {
    TRIP_EXPENSES: { cls: 'trip', label: 'Trip Expense', icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>` },
    EMI_EXPENSES: { cls: 'emi', label: 'EMI Expense', icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>` },
    OTHER_PAYMENTS: { cls: 'other-pay', label: 'Other Payment', icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg>` },
    OPERATIONAL_EXPENSES: { cls: 'operational', label: 'Operational', icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83"/></svg>` }
  };

  const tableRowsHtml = filteredHistory.length === 0
    ? `<tr><td colspan="7" style="text-align:center; padding:26px 14px; color:#64748B;">No expense transactions in this category for the selected date range.</td></tr>`
    : filteredHistory.map((item, idx) => {
        const b = item.sourceBooking;
        const p = item.sourcePayment;
        const v = item.sourceVehicle;
        const badge = badgeInfoMap[item.bucket] || badgeInfoMap.OPERATIONAL_EXPENSES;

        let tripColHtml = `<strong>${escapeHtml(item.title)}</strong>`;
        let descColHtml = escapeHtml(item.description || '—');

        if (b) {
          const invNo = buildInvoiceNumber(b);
          tripColHtml = `
            <div>Trip: <strong>${escapeHtml(b.customerName || 'Customer')}</strong> - ${escapeHtml(b.pickupLocation || '')} &#8594; ${escapeHtml(b.dropLocation || '')}</div>
            <div style="font-size:11.5px; color:#475569; margin-top:2px;">(${escapeHtml(invNo)})</div>
          `;
          descColHtml = item.breakdownText
            ? escapeHtml(item.breakdownText.replace(/\s*•\s*/g, ', '))
            : `Driver: ${escapeHtml(b.driverName || 'N/A')} • Vehicle: ${escapeHtml(b.vehicleNumber || 'N/A')}`;
          if (b.expenseNotes && String(b.expenseNotes).trim()) {
            descColHtml += `<div style="font-size:11px; color:#475569; margin-top:2px;">Notes: ${escapeHtml(b.expenseNotes)}</div>`;
          }
        } else if (p) {
          tripColHtml = `
            <div><strong>${escapeHtml(item.title)}</strong></div>
            ${item.linkedTripLabel ? `<div style="font-size:11.5px; color:#0A66EE; margin-top:2px;">Trip: ${escapeHtml(item.linkedTripLabel)}</div>` : ''}
          `;
          const extraMeta = [item.paymentMode, item.paymentStatus, item.referenceNumber ? `Ref: ${item.referenceNumber}` : ''].filter(Boolean).join(' • ');
          descColHtml = `${escapeHtml(item.description || '—')}${extraMeta ? `<div style="font-size:11px; color:#475569; margin-top:2px;">${escapeHtml(extraMeta)}</div>` : ''}`;
        } else if (v) {
          tripColHtml = `<div>Fleet: <strong>${escapeHtml(item.title)}</strong></div>`;
        }

        const isMenuOpen = state.reportOpenRowMenuId === item.id;
        let menuItemsHtml = '';
        if (b) {
          menuItemsHtml = `
            <button type="button" onclick="state.reportOpenRowMenuId=''; openTripExpenseEditor('${b.id}')">&#9998; Edit Trip Expenses</button>
            <button type="button" onclick="state.reportOpenRowMenuId=''; downloadBookingInvoiceDoc('${b.id}')">&#11015; Download Invoice PDF</button>
          `;
        } else if (p) {
          menuItemsHtml = `
            <button type="button" onclick="state.reportOpenRowMenuId=''; openPaymentEditor('${p.id}')">&#9998; Edit Payment</button>
            <button type="button" class="danger" onclick="state.reportOpenRowMenuId=''; deleteStandalonePayment('${p.id}')">&#128465; Delete</button>
          `;
        } else if (v) {
          menuItemsHtml = `
            <button type="button" onclick="state.reportOpenRowMenuId=''; selectSection('VEHICLES_MAINTENANCE')">&#128663; View Vehicle</button>
          `;
        }

        return `
          <tr>
            <td style="font-weight:700;">${idx + 1}</td>
            <td style="white-space:nowrap;">${escapeHtml(item.date)}</td>
            <td>
              <span class="rp-cat-badge ${badge.cls}">
                ${badge.icon}
                <span>${escapeHtml(item.bucket === 'OPERATIONAL_EXPENSES' && item.operationalSubCategory ? OPERATIONAL_SUB_LABELS[item.operationalSubCategory] || badge.label : badge.label)}</span>
              </span>
            </td>
            <td>${tripColHtml}</td>
            <td>${descColHtml}</td>
            <td class="rp-amount-cell">${formatInr(item.amount)}</td>
            <td class="rp-action-cell">
              <button type="button" class="rp-dots-btn" title="Transaction actions" onclick="toggleReportRowMenu('${escapeHtml(item.id)}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
              </button>
              ${isMenuOpen && menuItemsHtml ? `<div class="rp-row-menu">${menuItemsHtml}</div>` : ''}
            </td>
          </tr>
        `;
      }).join('');

  return `
    <div class="rp-hero-bar">
      <div class="rp-hero-left">
        <button type="button" class="back-white-btn" onclick="selectSection('DASHBOARD')" title="Back to Dashboard Overview">&#8592;</button>
        <div class="rp-hero-icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>
        </div>
        <div>
          <h2 class="rp-hero-title">Expenses Report</h2>
          <div class="rp-hero-breadcrumb">Home &rsaquo; Reports &rsaquo; Expenses Report</div>
        </div>
      </div>

      <div class="rp-hero-controls">
        <div class="rp-date-dropdown-wrap">
          <button type="button" class="rp-date-btn" onclick="toggleReportDateMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span>${escapeHtml(dateLabel)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
          </button>

          ${state.reportDateMenuOpen ? `
            <div class="bh-date-popover">
              <button type="button" class="bh-date-opt-btn ${datePreset === 'ALL' ? 'active' : ''}" onclick="setReportDatePreset('ALL')">All Dates</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'THIS_MONTH' ? 'active' : ''}" onclick="setReportDatePreset('THIS_MONTH')">This Month</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'LAST_15' ? 'active' : ''}" onclick="setReportDatePreset('LAST_15')">Last 15 Days</button>
              <button type="button" class="bh-date-opt-btn ${datePreset === 'CUSTOM' ? 'active' : ''}" onclick="setReportDatePreset('CUSTOM')">Custom Range</button>

              ${datePreset === 'CUSTOM' ? `
                <div class="bh-date-custom-grid">
                  <div>
                    <label for="rp-custom-from">From</label>
                    <input id="rp-custom-from" type="date" value="${ddMmYyyyToIsoDate(state.reportFromDate)}" />
                  </div>
                  <div>
                    <label for="rp-custom-to">To</label>
                    <input id="rp-custom-to" type="date" value="${ddMmYyyyToIsoDate(state.reportToDate)}" />
                  </div>
                  <button type="button" class="bh-btn-primary" style="grid-column:1 / -1; justify-content:center;" onclick="applyReportCustomDates()">Apply Range</button>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <button type="button" class="rp-export-btn" onclick="downloadFinancialReportExcel('ALL')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m10 12 4 6M14 12l-4 6"/></svg>
          <span>Export Excel</span>
        </button>

        <button type="button" class="rp-export-btn" onclick="downloadFinancialReportDoc('ALL')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>
          <span>Download PDF</span>
        </button>
      </div>
    </div>

    <div class="rp-kpi-grid">
      <div class="rp-kpi-card blue">
        <div class="rp-kpi-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/></svg>
        </div>
        <div>
          <div class="rp-kpi-label">Trip Revenue</div>
          <div class="rp-kpi-value">${formatInr(summary.totalTripRevenue)}</div>
          <div class="rp-kpi-sub">Paid: ${formatInr(summary.realizedRevenue)} &nbsp;|&nbsp; Pending: ${formatInr(summary.pendingRevenue)}</div>
        </div>
      </div>

      <div class="rp-kpi-card rose">
        <div class="rp-kpi-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
        </div>
        <div>
          <div class="rp-kpi-label">Trip Expenses</div>
          <div class="rp-kpi-value">${formatInr(summary.totalTripExpenses)}</div>
          <div class="rp-kpi-sub">${summary.validBookingsCount} ${summary.validBookingsCount === 1 ? 'Trip' : 'Trips'}</div>
        </div>
      </div>

      <div class="rp-kpi-card amber">
        <div class="rp-kpi-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M6 15h4"/></svg>
        </div>
        <div>
          <div class="rp-kpi-label">Other Expenses</div>
          <div class="rp-kpi-value">${formatInr(summary.totalOtherExpenses)}</div>
          <div class="rp-kpi-sub">EMI + Payments + Operational</div>
        </div>
      </div>

      <div class="rp-kpi-card green">
        <div class="rp-kpi-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 20V14M12 20V8M18 20V4"/></svg>
        </div>
        <div>
          <div class="rp-kpi-label">Net Profit</div>
          <div class="rp-kpi-value ${summary.netProfit < 0 ? 'negative' : ''}">${formatInr(summary.netProfit)}</div>
          <div class="rp-kpi-sub">(Revenue &ndash; Total Expenses${summary.totalGstCollected > 0 ? ' &ndash; GST' : ''})</div>
        </div>
      </div>
    </div>

    <div class="rp-sheet-card">
      <div class="rp-breakdown-header">
        <h3 class="rp-section-heading">Expense Breakdown</h3>
        <div class="rp-grand-pill">Grand Total Expenses: ${formatInr(summary.grandTotalExpenses)}</div>
      </div>

      <div class="rp-cat-grid">
        ${breakdownCards.map(c => {
          return `
            <button type="button" class="rp-cat-card ${c.cls} ${activeFilter === c.key ? 'active' : ''}" onclick="setExpenseCategoryFilter('${activeFilter === c.key ? 'ALL' : c.key}')">
              <div class="rp-cat-icon-box">${c.icon}</div>
              <div class="rp-cat-title">${c.title}</div>
              <div class="rp-cat-val">${formatInr(c.amount)}</div>
              <div class="rp-cat-sub">(${c.count} ${c.count === 1 ? 'Entry' : 'Entries'})</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="rp-filter-tabs-row">
        ${filterOptions.map(opt => `
          <button type="button" class="rp-filter-pill ${activeFilter === opt.key ? 'active' : ''}" onclick="setExpenseCategoryFilter('${opt.key}')">${opt.label}</button>
        `).join('')}
      </div>

      <div class="rp-history-head">
        <div class="rp-history-title">Expense History <span>(${filteredHistory.length} ${filteredHistory.length === 1 ? 'Transaction' : 'Transactions'})</span></div>
        ${activeFilter !== 'ALL' ? `<div style="font-size:12.5px; font-weight:800; color:#DC2626;">Filtered Total: ${formatInr(filteredTotal)}</div>` : ''}
      </div>

      <div class="rp-table-wrap">
        <table class="rp-table">
          <thead>
            <tr>
              <th style="width:44px;">#</th>
              <th>Date</th>
              <th>Category</th>
              <th>Trip / Booking</th>
              <th>Description</th>
              <th class="rp-col-amount">Amount</th>
              <th style="width:44px;"></th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>
    </div>

    <div class="rp-footer-strip">
      <div class="rp-footer-metrics">
        <div class="rp-footer-item">
          <div class="rp-footer-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          </div>
          <div>
            <div class="rp-footer-lbl">Total Entries</div>
            <div class="rp-footer-val">${filteredHistory.length}</div>
          </div>
        </div>
        <div class="rp-footer-item">
          <div>
            <div class="rp-footer-lbl">Trip Expenses</div>
            <div class="rp-footer-val blue">${formatInr(summary.totalTripExpenses)}</div>
          </div>
        </div>
        <div class="rp-footer-item">
          <div>
            <div class="rp-footer-lbl">EMI Expenses</div>
            <div class="rp-footer-val purple">${formatInr(summary.emiExpenses)}</div>
          </div>
        </div>
        <div class="rp-footer-item">
          <div>
            <div class="rp-footer-lbl">Other Payments</div>
            <div class="rp-footer-val amber">${formatInr(summary.otherPaymentsTotal)}</div>
          </div>
        </div>
        <div class="rp-footer-item">
          <div>
            <div class="rp-footer-lbl">Operational</div>
            <div class="rp-footer-val green">${formatInr(summary.operationalExpensesTotal)}</div>
          </div>
        </div>
      </div>

      <div class="rp-footer-grand-box">
        <div class="rp-footer-grand-lbl">Grand Total Expenses</div>
        <div class="rp-footer-grand-val">${formatInr(summary.grandTotalExpenses)}</div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   ACCOUNTS MODULE (INDEPENDENT PROFIT & LOSS ACCOUNT + BALANCE SHEET)
   ========================================================================== */
function getCurrentFinancialYearCode(refDate = new Date()) {
  const d = refDate instanceof Date && !isNaN(refDate.getTime()) ? refDate : new Date();
  const yr = d.getFullYear();
  const mo = d.getMonth(); // 0=Jan ... 3=Apr
  const startYr = mo >= 3 ? yr : yr - 1;
  return `${startYr}-${String((startYr + 1) % 100).padStart(2, '0')}`;
}

function parseFinancialYearBounds(fyCode) {
  const currentFy = getCurrentFinancialYearCode();
  const raw = String(fyCode || currentFy).trim();
  const m = raw.match(/^(\d{4})-(\d{2})$/);
  const startYear = m ? Number(m[1]) : Number(currentFy.slice(0, 4));
  const endYear = startYear + 1;
  const code = `${startYear}-${String(endYear % 100).padStart(2, '0')}`;
  const fromMs = new Date(startYear, 3, 1, 0, 0, 0, 0).getTime();
  const toMs = new Date(endYear, 2, 31, 23, 59, 59, 999).getTime();
  return {
    code,
    startYear,
    endYear,
    fromMs,
    toMs,
    label: `FY ${code}`,
    asOfLabel: `31 March ${endYear}`
  };
}

function getFinancialYearFromMs(ms) {
  if (!ms || !Number.isFinite(ms)) return null;
  const dt = new Date(ms);
  if (isNaN(dt.getTime())) return null;
  return getCurrentFinancialYearCode(dt);
}

function getAvailableFinancialYears() {
  const set = new Set();
  const curFy = getCurrentFinancialYearCode();
  set.add(curFy);
  const curStart = Number(curFy.slice(0, 4));
  set.add(`${curStart - 1}-${String(curStart % 100).padStart(2, '0')}`);

  (state.bookings || []).forEach(b => {
    const ms = parseDdMmYyyyToMs(b && b.tripDate);
    const fy = getFinancialYearFromMs(ms);
    if (fy) set.add(fy);
  });
  (state.payments || []).forEach(p => {
    const ms = parseDdMmYyyyToMs(p && p.paymentDate);
    const fy = getFinancialYearFromMs(ms);
    if (fy) set.add(fy);
  });
  (state.vehicles || []).forEach(v => {
    getVehicleServiceHistoryList(v).forEach(s => {
      const ms = parseDdMmYyyyToMs(s && s.serviceDate);
      const fy = getFinancialYearFromMs(ms);
      if (fy) set.add(fy);
    });
  });

  return Array.from(set).sort((a, b) => Number(b.slice(0, 4)) - Number(a.slice(0, 4)));
}

function getAccountsWorkspaceKey() {
  return String(state.workspaceKey || state.activeEmail || state.activeMobile || 'default').trim();
}

function getDefaultAccountsLedgerConfig() {
  return {
    capitalMode: 'AUTO', // 'AUTO' derives Proprietor's Capital from Opening Net Worth; 'FIXED' adjusts Opening Bank
    proprietorCapitalFixed: 0,
    capitalIntroduced: 0,
    drawings: 0,

    // Fixed Assets
    vehiclesGross: 0,
    vehiclesAccDepOpening: 0,
    vehiclesDepreciationFy: 0,
    officeEquipGross: 0,
    officeEquipAccDepOpening: 0,
    officeEquipDepreciationFy: 0,
    furnitureGross: 0,
    furnitureAccDepOpening: 0,
    furnitureDepreciationFy: 0,

    // Opening Current Assets & Adjustments
    openingCash: 0,
    openingBank: 0,
    openingReceivables: 0,
    securityDeposits: 0,
    prepaidExpenses: 0,
    otherCurrentAssets: 0,

    // Opening Liabilities & EMI / Tax Rules
    openingVehicleLoans: 0,
    otherTermLoans: 0,
    emiInterestPercent: 20,
    emiInterestOverride: 0,
    openingSundryCreditors: 0,
    openingOutstandingExpenses: 0,
    openingSalariesPayable: 0,
    openingGstPayable: 0,
    gstPaid: 0,
    tdsPayable: 0,
    otherCurrentLiabilities: 0,

    // Optional Non-Trip P&L Additions (if not entered via Trips/Payments)
    vehicleRentalIncome: 0,
    otherIncome: 0,
    officeExpensesAdd: 0,
    advertisementAdd: 0,
    otherExpensesAdd: 0
  };
}

function getAccountsLedgerConfig(fyCode) {
  const { code } = parseFinancialYearBounds(fyCode);
  const defaults = getDefaultAccountsLedgerConfig();
  try {
    const raw = localStorage.getItem(`fleetcrm_accounts_ledger_${getAccountsWorkspaceKey()}_${code}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    const merged = { ...defaults, ...parsed };
    merged.capitalMode = parsed.capitalMode === 'FIXED' ? 'FIXED' : 'AUTO';
    Object.keys(defaults).forEach(k => {
      if (k !== 'capitalMode') {
        merged[k] = Math.max(0, Number(merged[k]) || 0);
      }
    });
    merged.emiInterestPercent = Math.min(100, Math.max(0, Number(merged.emiInterestPercent) || 0));
    return merged;
  } catch (_) {
    return defaults;
  }
}

function saveAccountsLedgerConfig(fyCode, cfg) {
  const { code } = parseFinancialYearBounds(fyCode);
  const defaults = getDefaultAccountsLedgerConfig();
  const clean = { ...defaults };
  clean.capitalMode = cfg && cfg.capitalMode === 'FIXED' ? 'FIXED' : 'AUTO';
  Object.keys(defaults).forEach(k => {
    if (k !== 'capitalMode') {
      clean[k] = Math.max(0, Number(cfg && cfg[k]) || 0);
    }
  });
  clean.emiInterestPercent = Math.min(100, Math.max(0, Number(clean.emiInterestPercent) || 0));
  try {
    localStorage.setItem(`fleetcrm_accounts_ledger_${getAccountsWorkspaceKey()}_${code}`, JSON.stringify(clean));
  } catch (_) {}
  return clean;
}

function formatAccountPlainInr(val) {
  const num = Math.round(Number(val) || 0);
  if (num < 0) {
    return '-' + Math.abs(num).toLocaleString('en-IN');
  }
  return num.toLocaleString('en-IN');
}

function formatAccountBsInr(val, inParens = false) {
  const num = Math.round(Number(val) || 0);
  if (inParens) {
    return `(₹ ${Math.abs(num).toLocaleString('en-IN')})`;
  }
  if (num < 0) {
    return `(₹ ${Math.abs(num).toLocaleString('en-IN')})`;
  }
  return `₹ ${num.toLocaleString('en-IN')}`;
}

function getAccountsCompanyHeaderMeta() {
  const reg = state.companyRegistration || {};
  const settings = state.settings || {};
  const companyName = getResolvedCompanyName() || 'TRAVEL AGENCY';
  const addrParts = [
    String(reg.companyAddress || '').trim(),
    [String(reg.city || '').trim(), String(reg.pincode || '').trim()].filter(Boolean).join(' – '),
    String(reg.state || '').trim()
  ].filter(Boolean);
  const address = addrParts.join(', ') || 'Registered Office Address';
  const phone = String(reg.mobileNumber || reg.alternatePhone || reg.ownerPhone || state.activeMobile || '').trim() || 'N/A';
  const email = String(reg.businessEmail || state.activeEmail || '').trim() || 'N/A';
  const gstin = getConfiguredAgencyGstin();
  return { companyName, address, phone, email, gstin };
}

function isAccountsCashChannel(channel) {
  return String(channel || '').trim().toLowerCase() === 'cash';
}

function computeAccountsStatementsForFy(fyCode, customLedgerConfig = null) {
  const fy = parseFinancialYearBounds(fyCode);
  const cfg = customLedgerConfig ? { ...getDefaultAccountsLedgerConfig(), ...customLedgerConfig } : getAccountsLedgerConfig(fy.code);
  const curFyCode = getCurrentFinancialYearCode();
  const inFy = ms => ms !== null && ms >= fy.fromMs && ms <= fy.toMs;

  // 1. Deduplicate bookings and filter inside Financial Year
  const seenBookings = new Set();
  const allValidBookings = (state.bookings || []).filter(b => {
    if (!b) return false;
    if (String(b.tripStatus || '').trim().toLowerCase() === 'cancelled') return false;
    const key = b.id || `${b.tripDate}_${b.customerName}_${b.totalAmount}`;
    if (seenBookings.has(key)) return false;
    seenBookings.add(key);
    return true;
  });
  const bookingsById = new Map();
  allValidBookings.forEach(b => {
    if (b.id) bookingsById.set(String(b.id), b);
  });
  const fyBookings = allValidBookings.filter(b => {
    const ms = parseDdMmYyyyToMs(b.tripDate);
    if (ms === null) return fy.code === curFyCode;
    return inFy(ms);
  });

  // 2. Deduplicate payments and filter inside Financial Year
  const seenPayments = new Set();
  const fyPayments = (state.payments || []).filter(p => {
    if (!p) return false;
    const key = p.id || `${p.paymentDate}_${p.paymentCategory}_${p.paidTo}_${p.amount}`;
    if (seenPayments.has(key)) return false;
    seenPayments.add(key);
    const ms = parseDdMmYyyyToMs(p.paymentDate);
    if (ms === null) return fy.code === curFyCode;
    return inFy(ms);
  });

  // Collect linked incoming receipts per bookingId
  const linkedPaidByBooking = new Map();
  fyPayments.forEach(p => {
    if (!p.bookingId || !isIncomingCustomerReceiptWeb(p)) return;
    if (String(p.paymentStatus || '').trim().toLowerCase() !== 'paid') return;
    const bid = String(p.bookingId);
    linkedPaidByBooking.set(bid, (linkedPaidByBooking.get(bid) || 0) + Math.max(0, Number(p.amount) || 0));
  });

  // Track FY inflows/outflows & accrual items
  let fyCashInflows = 0;
  let fyBankInflows = 0;
  let fyCashOutflows = 0;
  let fyBankOutflows = 0;

  // P&L Income accumulators
  const cfgRentalAdd = Math.max(0, Number(cfg.vehicleRentalIncome) || 0);
  const cfgOtherIncAdd = Math.max(0, Number(cfg.otherIncome) || 0);
  let totalIncomeFromTrips = 0;
  let vehicleRentalIncome = cfgRentalAdd;
  let otherIncome = cfgOtherIncAdd;

  // P&L Expense accumulators
  const cfgOfficeAdd = Math.max(0, Number(cfg.officeExpensesAdd) || 0);
  const cfgAdvAdd = Math.max(0, Number(cfg.advertisementAdd) || 0);
  const cfgOtherExpAdd = Math.max(0, Number(cfg.otherExpensesAdd) || 0);
  let fuelExpenses = 0;
  let driverSalaryBata = 0;
  let vehicleMaintenance = 0;
  let tollParking = 0;
  let vehicleInsurance = 0;
  let vehiclePermitRoadTax = 0;
  let totalEmiPayments = 0;
  let officeExpenses = cfgOfficeAdd;
  let advertisement = cfgAdvAdd;
  let otherExpenses = cfgOtherExpAdd;

  fyBankInflows += cfgRentalAdd + cfgOtherIncAdd;
  fyBankOutflows += cfgOfficeAdd + cfgAdvAdd + cfgOtherExpAdd;

  // Balance Sheet FY operational deltas
  let fyBookingDues = 0;
  let fyPendingIncomingReceipts = 0;
  let fyOutputGstCollected = 0;
  let fyPendingSundryCreditors = 0;
  let fyPendingOutstandingExpenses = 0;
  let fyPendingSalariesPayable = 0;

  // 3. Process FY Bookings (All trip types -> Total Income from Trips + GST Payable + Receivables/Cash/Bank + Trip Expenses)
  fyBookings.forEach(b => {
    const grossAmt = Math.max(0, Number(b.totalAmount) || 0);
    const gstAmt = Math.max(0, Number(b.gstAmount) || 0);
    const netTripIncome = Math.max(0, grossAmt - gstAmt);
    totalIncomeFromTrips += netTripIncome;
    fyOutputGstCollected += gstAmt;

    const isPaid = String(b.paymentStatus || '').trim().toLowerCase() === 'paid';
    if (isPaid) {
      if (isAccountsCashChannel(b.paymentChannel)) {
        fyCashInflows += grossAmt;
      } else {
        fyBankInflows += grossAmt;
      }
    } else {
      const linkedPaid = Math.min(grossAmt, linkedPaidByBooking.get(String(b.id || '')) || 0);
      if (linkedPaid > 0) {
        // Cash/Bank inflow for linked receipt is credited when processing payments below,
        // or if not present, unpaid due is reduced by linkedPaid:
        fyBookingDues += Math.max(0, grossAmt - linkedPaid);
      } else {
        fyBookingDues += grossAmt;
      }
    }

    const fuel = Math.max(0, Number(b.fuelExpense) || 0);
    const bata = Math.max(0, Number(b.driverBata) || 0);
    const toll = Math.max(0, Number(b.tollExpense) || 0);
    const park = Math.max(0, Number(b.parkingExpense) || 0);
    const other = Math.max(0, Number(b.otherExpense) || 0);

    fuelExpenses += fuel;
    driverSalaryBata += bata;
    tollParking += toll + park;
    otherExpenses += other;

    const tripExpTotal = fuel + bata + toll + park + other;
    if (tripExpTotal > 0) {
      // Trip-level expenses default to Cash unless paymentChannel is strictly non-Cash
      // Wait: booking.paymentChannel is usually how customer paid; fuel/bata/toll are typically Cash/petty cash
      fyCashOutflows += tripExpTotal;
    }
  });

  // 4. Process FY Payments Ledger (Strict classification + Paid vs Pending separation)
  const maintenancePaymentPool = [];
  fyPayments.forEach(p => {
    const amt = Math.max(0, Number(p.amount) || 0);
    if (amt <= 0) return;
    const isPaid = String(p.paymentStatus || 'Paid').trim().toLowerCase() === 'paid';
    const isCash = isAccountsCashChannel(p.paymentChannel);
    const cat = String(p.paymentCategory || '').trim().toLowerCase();
    const payMs = parseDdMmYyyyToMs(p.paymentDate);

    // Check Incoming Receipts
    if (isIncomingCustomerReceiptWeb(p) || cat.includes('rental') || cat.includes('other income') || cat.includes('interest received') || cat.includes('commission received')) {
      const linkedBooking = p.bookingId ? bookingsById.get(String(p.bookingId)) : null;
      if (linkedBooking) {
        // Linked booking receipt: only add to Cash/Bank if booking itself isn't already marked Paid
        const bookingAlreadyPaid = String(linkedBooking.paymentStatus || '').trim().toLowerCase() === 'paid';
        if (isPaid && !bookingAlreadyPaid) {
          if (isCash) fyCashInflows += amt;
          else fyBankInflows += amt;
        }
        return;
      }

      if (cat.includes('rental') || cat.includes('lease')) {
        vehicleRentalIncome += amt;
      } else {
        otherIncome += amt;
      }
      if (isPaid) {
        if (isCash) fyCashInflows += amt;
        else fyBankInflows += amt;
      } else {
        fyPendingIncomingReceipts += amt;
      }
      return;
    }

    // Outgoing Expense / Liability Payment
    let targetLiability = 'OUTSTANDING'; // 'SALARIES' | 'CREDITORS' | 'OUTSTANDING'

    if (cat === 'emi payment' || cat === 'emi' || cat === 'emi payments' || cat.includes('emi')) {
      totalEmiPayments += amt;
      if (isPaid) {
        if (isCash) fyCashOutflows += amt;
        else fyBankOutflows += amt;
      } else {
        fyPendingOutstandingExpenses += amt;
      }
      return;
    }

    if (cat.includes('fuel') || cat.includes('diesel') || cat.includes('petrol') || cat.includes('cng')) {
      fuelExpenses += amt;
      targetLiability = 'OUTSTANDING';
    } else if (cat.includes('salar') || cat.includes('bata') || cat.includes('wage')) {
      driverSalaryBata += amt;
      targetLiability = 'SALARIES';
    } else if (cat.includes('maint') || cat.includes('service') || cat.includes('repair') || cat.includes('workshop') || cat.includes('spare')) {
      vehicleMaintenance += amt;
      maintenancePaymentPool.push({ amount: amt, dateMs: payMs || 0, matched: false });
      targetLiability = String(p.paidTo || '').trim() ? 'CREDITORS' : 'OUTSTANDING';
    } else if (cat.includes('toll') || cat.includes('parking') || cat.includes('fastag')) {
      tollParking += amt;
      targetLiability = 'OUTSTANDING';
    } else if (cat.includes('insur')) {
      vehicleInsurance += amt;
      targetLiability = String(p.paidTo || '').trim() ? 'CREDITORS' : 'OUTSTANDING';
    } else if (cat.includes('permit') || cat.includes('road tax') || cat.includes('fitness') || cat.includes('puc') || cat.includes('pollution') || cat.includes('rto')) {
      vehiclePermitRoadTax += amt;
      targetLiability = 'OUTSTANDING';
    } else if (cat.includes('advert') || cat.includes('market') || cat.includes('promo')) {
      advertisement += amt;
      targetLiability = String(p.paidTo || '').trim() ? 'CREDITORS' : 'OUTSTANDING';
    } else if (
      cat.includes('office') || cat.includes('business expense') || cat === 'rent' || cat.includes('rent') ||
      cat.includes('utilit') || cat.includes('electric') || cat.includes('internet') ||
      cat.includes('food') || cat.includes('stationery')
    ) {
      officeExpenses += amt;
      targetLiability = 'OUTSTANDING';
    } else {
      otherExpenses += amt;
      targetLiability = String(p.paidTo || '').trim() ? 'CREDITORS' : 'OUTSTANDING';
    }

    if (isPaid) {
      if (isCash) fyCashOutflows += amt;
      else fyBankOutflows += amt;
    } else {
      if (targetLiability === 'SALARIES') fyPendingSalariesPayable += amt;
      else if (targetLiability === 'CREDITORS') fyPendingSundryCreditors += amt;
      else fyPendingOutstandingExpenses += amt;
    }
  });

  // 5. Process Vehicle Maintenance Logs from Fleet (with strict deduplication against Maintenance Payments)
  const seenVehicles = new Set();
  const dedupVehicles = (state.vehicles || []).filter(v => {
    if (!v) return false;
    const key = v.id || `${v.registrationNumber}_${v.modelName}_${v.maintenanceCost}`;
    if (seenVehicles.has(key)) return false;
    seenVehicles.add(key);
    return true;
  });

  let deduplicatedMaintSkipped = 0;
  dedupVehicles.forEach(v => {
    const history = getVehicleServiceHistoryList(v);
    history.forEach(rec => {
      const cost = Math.max(0, Number(rec && rec.cost) || 0);
      if (cost <= 0) return;
      const srvMs = parseDdMmYyyyToMs(rec.serviceDate);
      if (srvMs !== null) {
        if (!inFy(srvMs)) return;
      } else if (fy.code !== curFyCode) {
        return;
      }

      // Check if an identical Maintenance Payment already exists within +-3 days
      const matchIdx = maintenancePaymentPool.findIndex(mp => {
        if (mp.matched) return false;
        if (Math.round(mp.amount) !== Math.round(cost)) return false;
        if (!mp.dateMs || !srvMs) return true;
        return Math.abs(mp.dateMs - srvMs) <= 3 * 86400000;
      });
      if (matchIdx >= 0) {
        maintenancePaymentPool[matchIdx].matched = true;
        deduplicatedMaintSkipped += cost;
        return;
      }

      vehicleMaintenance += cost;
      fyBankOutflows += cost;
    });
  });

  // 6. EMI Interest vs Loan Principal Separation (keeping Assets == Liabilities + Capital invariant)
  let vehicleEmiInterest = 0;
  let emiPrincipalReduction = 0;
  if (totalEmiPayments > 0) {
    const rawInterest = cfg.emiInterestOverride > 0
      ? Math.min(totalEmiPayments, Math.round(cfg.emiInterestOverride))
      : Math.round(totalEmiPayments * ((Number(cfg.emiInterestPercent) || 0) / 100));
    const rawPrincipal = Math.max(0, totalEmiPayments - rawInterest);
    emiPrincipalReduction = Math.min(Math.max(0, Number(cfg.openingVehicleLoans) || 0), rawPrincipal);
    vehicleEmiInterest = rawInterest + Math.max(0, rawPrincipal - emiPrincipalReduction);
  }

  // 7. Fixed Assets & Depreciation
  const fyVehiclesDep = Math.max(0, Number(cfg.vehiclesDepreciationFy) || 0);
  const fyOfficeEquipDep = Math.max(0, Number(cfg.officeEquipDepreciationFy) || 0);
  const fyFurnitureDep = Math.max(0, Number(cfg.furnitureDepreciationFy) || 0);
  const totalDepreciation = fyVehiclesDep + fyOfficeEquipDep + fyFurnitureDep;

  const vehiclesGross = Math.max(0, Number(cfg.vehiclesGross) || 0);
  const vehiclesAccDep = Math.max(0, Number(cfg.vehiclesAccDepOpening) || 0) + fyVehiclesDep;
  const netVehicles = vehiclesGross - vehiclesAccDep;

  const officeEquipGross = Math.max(0, Number(cfg.officeEquipGross) || 0);
  const officeEquipAccDep = Math.max(0, Number(cfg.officeEquipAccDepOpening) || 0) + fyOfficeEquipDep;
  const netOfficeEquip = officeEquipGross - officeEquipAccDep;

  const furnitureGross = Math.max(0, Number(cfg.furnitureGross) || 0);
  const furnitureAccDep = Math.max(0, Number(cfg.furnitureAccDepOpening) || 0) + fyFurnitureDep;
  const netFurniture = furnitureGross - furnitureAccDep;

  const totalFixedAssets = netVehicles + netOfficeEquip + netFurniture;

  // Opening Fixed Assets (before current FY depreciation)
  const openingNetFixedAssets =
    (vehiclesGross - Math.max(0, Number(cfg.vehiclesAccDepOpening) || 0)) +
    (officeEquipGross - Math.max(0, Number(cfg.officeEquipAccDepOpening) || 0)) +
    (furnitureGross - Math.max(0, Number(cfg.furnitureAccDepOpening) || 0));

  // 8. P&L Totals
  const totalIncome = totalIncomeFromTrips + vehicleRentalIncome + otherIncome;
  const totalExpenses =
    fuelExpenses +
    driverSalaryBata +
    vehicleMaintenance +
    tollParking +
    vehicleInsurance +
    vehiclePermitRoadTax +
    vehicleEmiInterest +
    officeExpenses +
    advertisement +
    totalDepreciation +
    otherExpenses;
  const netProfit = totalIncome - totalExpenses;

  // 9. Balance Sheet Liabilities
  const vehicleLoans = Math.max(0, (Number(cfg.openingVehicleLoans) || 0) - emiPrincipalReduction);
  const otherTermLoans = Math.max(0, Number(cfg.otherTermLoans) || 0);
  const totalLongTermLiabilities = vehicleLoans + otherTermLoans;

  const sundryCreditors = Math.max(0, Number(cfg.openingSundryCreditors) || 0) + fyPendingSundryCreditors;
  const outstandingExpenses = Math.max(0, Number(cfg.openingOutstandingExpenses) || 0) + fyPendingOutstandingExpenses;
  const salariesPayable = Math.max(0, Number(cfg.openingSalariesPayable) || 0) + fyPendingSalariesPayable;
  const gstPaid = Math.max(0, Number(cfg.gstPaid) || 0);
  const gstPayable = (Number(cfg.openingGstPayable) || 0) + fyOutputGstCollected - gstPaid;
  const tdsPayable = Math.max(0, Number(cfg.tdsPayable) || 0);
  const otherCurrentLiabilities = Math.max(0, Number(cfg.otherCurrentLiabilities) || 0);
  const totalCurrentLiabilities =
    sundryCreditors +
    outstandingExpenses +
    salariesPayable +
    gstPayable +
    tdsPayable +
    otherCurrentLiabilities;

  // 10. Non-Cash Current Assets & Opening Reconciliation
  const customerReceivables = Math.max(0, Number(cfg.openingReceivables) || 0) + fyBookingDues + fyPendingIncomingReceipts;
  const securityDeposits = Math.max(0, Number(cfg.securityDeposits) || 0);
  const prepaidExpenses = Math.max(0, Number(cfg.prepaidExpenses) || 0);
  const otherCurrentAssets = Math.max(0, Number(cfg.otherCurrentAssets) || 0);

  const openingCash = Math.max(0, Number(cfg.openingCash) || 0);
  const openingNonCashAssets =
    openingNetFixedAssets +
    Math.max(0, Number(cfg.openingReceivables) || 0) +
    securityDeposits +
    prepaidExpenses +
    otherCurrentAssets;
  const openingLiabilities =
    Math.max(0, Number(cfg.openingVehicleLoans) || 0) +
    otherTermLoans +
    Math.max(0, Number(cfg.openingSundryCreditors) || 0) +
    Math.max(0, Number(cfg.openingOutstandingExpenses) || 0) +
    Math.max(0, Number(cfg.openingSalariesPayable) || 0) +
    Math.max(0, Number(cfg.openingGstPayable) || 0) +
    tdsPayable +
    otherCurrentLiabilities;

  const drawings = Math.max(0, Number(cfg.drawings) || 0);
  const capitalIntroduced = Math.max(0, Number(cfg.capitalIntroduced) || 0);

  let effectiveOpeningBank = Math.max(0, Number(cfg.openingBank) || 0);
  let proprietorCapital = 0;

  if (cfg.capitalMode === 'FIXED') {
    proprietorCapital = Math.max(0, Number(cfg.proprietorCapitalFixed) || 0) + capitalIntroduced;
    // Adjust opening Bank so Opening Balance Sheet balances identically
    effectiveOpeningBank = (proprietorCapital - capitalIntroduced) + openingLiabilities - (openingNonCashAssets + openingCash);
  } else {
    proprietorCapital = (openingNonCashAssets + openingCash + effectiveOpeningBank) - openingLiabilities + capitalIntroduced;
  }

  const closingCapital = proprietorCapital + netProfit - drawings;

  // Compute Closing Cash in Hand & Bank Balances cleanly from FY cash/bank movements
  let cashInHand = openingCash + fyCashInflows - fyCashOutflows;
  let bankBalances = effectiveOpeningBank + fyBankInflows - fyBankOutflows + capitalIntroduced - drawings - gstPaid;

  // Automatic Cash-from-Bank contra if cash outflows exceed petty cash while Bank has funds
  if (cashInHand < 0 && bankBalances > 0) {
    const contra = Math.min(bankBalances, Math.abs(cashInHand));
    cashInHand += contra;
    bankBalances -= contra;
  }

  const totalCurrentAssets =
    cashInHand +
    bankBalances +
    customerReceivables +
    securityDeposits +
    prepaidExpenses +
    otherCurrentAssets;

  const totalAssets = totalFixedAssets + totalCurrentAssets;
  const totalLiabilitiesAndCapital = closingCapital + totalLongTermLiabilities + totalCurrentLiabilities;
  const balanceDifference = Math.round(totalAssets - totalLiabilitiesAndCapital);

  return {
    fy,
    cfg,
    meta: getAccountsCompanyHeaderMeta(),
    deduplicatedMaintSkipped,
    bookingsCount: fyBookings.length,
    paymentsCount: fyPayments.length,
    pnl: {
      totalIncomeFromTrips,
      vehicleRentalIncome,
      otherIncome,
      totalIncome,
      fuelExpenses,
      driverSalaryBata,
      vehicleMaintenance,
      tollParking,
      vehicleInsurance,
      vehiclePermitRoadTax,
      vehicleEmiInterest,
      officeExpenses,
      advertisement,
      depreciation: totalDepreciation,
      otherExpenses,
      totalExpenses,
      netProfit
    },
    bs: {
      vehiclesGross,
      vehiclesAccDep,
      netVehicles,
      officeEquipGross,
      officeEquipAccDep,
      netOfficeEquip,
      furnitureGross,
      furnitureAccDep,
      netFurniture,
      totalFixedAssets,
      cashInHand,
      bankBalances,
      customerReceivables,
      securityDeposits,
      prepaidExpenses,
      otherCurrentAssets,
      totalCurrentAssets,
      totalAssets,
      proprietorCapital,
      currentYearProfit: netProfit,
      drawings,
      closingCapital,
      vehicleLoans,
      otherTermLoans,
      totalLongTermLiabilities,
      sundryCreditors,
      outstandingExpenses,
      salariesPayable,
      gstPayable,
      tdsPayable,
      otherCurrentLiabilities,
      totalCurrentLiabilities,
      totalLiabilitiesAndCapital,
      balanceDifference
    }
  };
}

function renderAccountsPnlSheetHtml(data) {
  const { fy, meta, pnl } = data;
  const incomeRows = [
    { label: 'Total Income from Trips', val: pnl.totalIncomeFromTrips },
    { label: 'Vehicle Rental Income', val: pnl.vehicleRentalIncome },
    { label: 'Other Income', val: pnl.otherIncome }
  ];
  const expenseRows = [
    { label: 'Fuel Expenses', val: pnl.fuelExpenses },
    { label: 'Driver Salary / Bata', val: pnl.driverSalaryBata },
    { label: 'Vehicle Maintenance', val: pnl.vehicleMaintenance },
    { label: 'Toll & Parking', val: pnl.tollParking },
    { label: 'Vehicle Insurance', val: pnl.vehicleInsurance },
    { label: 'Vehicle Permit & Road Tax', val: pnl.vehiclePermitRoadTax },
    { label: 'Vehicle EMI Interest', val: pnl.vehicleEmiInterest },
    { label: 'Office Expenses', val: pnl.officeExpenses },
    { label: 'Advertisement', val: pnl.advertisement },
    { label: 'Depreciation', val: pnl.depreciation },
    { label: 'Other Expenses', val: pnl.otherExpenses }
  ];
  const isLoss = pnl.netProfit < 0;

  return `
    <div class="acct-pl-frame">
      <div class="acct-pl-header">
        <div class="acct-pl-company">${escapeHtml(meta.companyName)}</div>
        <div class="acct-pl-meta">[${escapeHtml(meta.address)}]</div>
        <div class="acct-pl-meta">[Phone: ${escapeHtml(meta.phone)}] [Email: ${escapeHtml(meta.email)}]</div>
        <div class="acct-pl-title">Profit &amp; Loss Statement</div>
        <div class="acct-pl-period">
          <span>For the Period Ended ${escapeHtml(fy.asOfLabel)}</span>
          <span class="acct-pl-period-rule" aria-hidden="true"></span>
        </div>
      </div>

      <table class="acct-pl-table">
        <colgroup>
          <col class="acct-pl-col-label" />
          <col class="acct-pl-col-amt" />
          <col class="acct-pl-col-amt" />
        </colgroup>
        <thead>
          <tr class="acct-pl-sec-row">
            <th>Income</th>
            <th class="acct-pl-rupee">₹</th>
            <th class="acct-pl-rupee">₹</th>
          </tr>
        </thead>
        <tbody>
          ${incomeRows.map(r => `
            <tr>
              <td class="acct-pl-item-label">${escapeHtml(r.label)}</td>
              <td class="acct-pl-num">${formatAccountPlainInr(r.val)}</td>
              <td class="acct-pl-num"></td>
            </tr>
          `).join('')}
          <tr class="acct-pl-total-row">
            <td>Total Income</td>
            <td class="acct-pl-num"></td>
            <td class="acct-pl-num">${formatAccountPlainInr(pnl.totalIncome)}</td>
          </tr>
        </tbody>
      </table>

      <table class="acct-pl-table">
        <colgroup>
          <col class="acct-pl-col-label" />
          <col class="acct-pl-col-amt" />
          <col class="acct-pl-col-amt" />
        </colgroup>
        <thead>
          <tr class="acct-pl-sec-row">
            <th>Expenses</th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${expenseRows.map(r => `
            <tr>
              <td class="acct-pl-item-label">${escapeHtml(r.label)}</td>
              <td class="acct-pl-num">${formatAccountPlainInr(r.val)}</td>
              <td class="acct-pl-num"></td>
            </tr>
          `).join('')}
          <tr class="acct-pl-total-row">
            <td>Total Expenses</td>
            <td class="acct-pl-num"></td>
            <td class="acct-pl-num">${formatAccountPlainInr(pnl.totalExpenses)}</td>
          </tr>
        </tbody>
      </table>

      <table class="acct-pl-table last">
        <colgroup>
          <col class="acct-pl-col-label" />
          <col class="acct-pl-col-amt" />
          <col class="acct-pl-col-amt" />
        </colgroup>
        <tbody>
          <tr class="acct-pl-total-row acct-pl-profit-row">
            <td>Profit / Loss</td>
            <td class="acct-pl-num"></td>
            <td class="acct-pl-num ${isLoss ? 'loss-val' : ''}">${formatAccountPlainInr(pnl.netProfit)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function renderAccountsBalanceSheetHtml(data) {
  const { fy, meta, bs } = data;
  const profitLabel = bs.currentYearProfit < 0 ? 'Less: Current Year Loss' : 'Add: Current Year Profit';
  const profitVal = bs.currentYearProfit < 0
    ? formatAccountBsInr(Math.abs(bs.currentYearProfit), true)
    : formatAccountBsInr(bs.currentYearProfit, false);

  return `
    <div class="acct-bs-sheet">
      <div class="acct-bs-header">
        <div class="acct-bs-company">${escapeHtml(meta.companyName)}</div>
        <div class="acct-bs-address">${escapeHtml(meta.address)}</div>
        <div class="acct-bs-title">BALANCE SHEET</div>
        <div class="acct-bs-asof">As of ${escapeHtml(fy.asOfLabel)}</div>
      </div>

      <div class="acct-bs-grid">
        <!-- LEFT COLUMN: ASSETS -->
        <div class="acct-bs-col">
          <div class="acct-bs-col-head">ASSETS</div>

          <div class="acct-bs-sec-bar">A. Fixed Assets</div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Vehicles (Cars, Cabs &amp; Tourist Vans)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.vehiclesGross)}</span>
          </div>
          <div class="acct-bs-row deduct">
            <span class="acct-bs-row-label">Less: Accumulated Depreciation</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.vehiclesAccDep, true)}</span>
          </div>
          <div class="acct-bs-row indented-net">
            <span class="acct-bs-row-label">Net Vehicles</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.netVehicles)}</span>
          </div>

          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Office Equipment (Computers, Printers, etc.)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.officeEquipGross)}</span>
          </div>
          <div class="acct-bs-row deduct">
            <span class="acct-bs-row-label">Less: Depreciation</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.officeEquipAccDep, true)}</span>
          </div>
          <div class="acct-bs-row indented-net">
            <span class="acct-bs-row-label">Net Office Equipment</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.netOfficeEquip)}</span>
          </div>

          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Furniture &amp; Fixtures</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.furnitureGross)}</span>
          </div>
          <div class="acct-bs-row deduct">
            <span class="acct-bs-row-label">Less: Depreciation</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.furnitureAccDep, true)}</span>
          </div>
          <div class="acct-bs-row indented-net">
            <span class="acct-bs-row-label">Net Furniture &amp; Fixtures</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.netFurniture)}</span>
          </div>

          <div class="acct-bs-row subtotal-bar">
            <span class="acct-bs-row-label">Total Fixed Assets</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.totalFixedAssets)}</span>
          </div>

          <div class="acct-bs-sec-bar">B. Current Assets</div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Cash in Hand</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.cashInHand)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Bank Balances</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.bankBalances)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Customer Receivables (Booking Dues)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.customerReceivables)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Security Deposits (Office / Vehicle)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.securityDeposits)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Prepaid Expenses (Insurance, Permit, etc.)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.prepaidExpenses)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Other Current Assets</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.otherCurrentAssets)}</span>
          </div>
          <div class="acct-bs-row subtotal-plain">
            <span class="acct-bs-row-label">Total Current Assets</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.totalCurrentAssets)}</span>
          </div>

          <div class="acct-bs-col-spacer"></div>
          <div class="acct-bs-grand-bar">
            <span>Total Assets</span>
            <span>${formatAccountBsInr(bs.totalAssets)}</span>
          </div>
        </div>

        <!-- RIGHT COLUMN: LIABILITIES -->
        <div class="acct-bs-col">
          <div class="acct-bs-col-head">LIABILITIES</div>

          <div class="acct-bs-sec-bar">A. Capital &amp; Reserves</div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Proprietor's Capital</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.proprietorCapital)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">${profitLabel}</span>
            <span class="acct-bs-row-val">${profitVal}</span>
          </div>
          <div class="acct-bs-row deduct">
            <span class="acct-bs-row-label">Less: Drawings</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.drawings, true)}</span>
          </div>
          <div class="acct-bs-row indented-net">
            <span class="acct-bs-row-label">Closing Capital</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.closingCapital)}</span>
          </div>

          <div class="acct-bs-sec-bar">B. Long Term Liabilities</div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Vehicle Loans (Car / Van Loans)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.vehicleLoans)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Other Term Loans</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.otherTermLoans)}</span>
          </div>
          <div class="acct-bs-row subtotal-plain">
            <span class="acct-bs-row-label">Total Long Term Liabilities</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.totalLongTermLiabilities)}</span>
          </div>

          <div class="acct-bs-sec-bar">C. Current Liabilities</div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Sundry Creditors (Vendors / Service Providers)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.sundryCreditors)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Outstanding Expenses (Fuel, Maintenance, etc.)</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.outstandingExpenses)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Salaries Payable</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.salariesPayable)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">GST Payable</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.gstPayable)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">TDS Payable</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.tdsPayable)}</span>
          </div>
          <div class="acct-bs-row">
            <span class="acct-bs-row-label">Other Current Liabilities</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.otherCurrentLiabilities)}</span>
          </div>
          <div class="acct-bs-row subtotal-plain">
            <span class="acct-bs-row-label">Total Current Liabilities</span>
            <span class="acct-bs-row-val">${formatAccountBsInr(bs.totalCurrentLiabilities)}</span>
          </div>

          <div class="acct-bs-col-spacer"></div>
          <div class="acct-bs-grand-bar">
            <span>Total Liabilities &amp; Capital</span>
            <span>${formatAccountBsInr(bs.totalLiabilitiesAndCapital)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAccountsSection() {
  const activeTab = state.accountsActiveTab === 'BALANCE_SHEET' ? 'BALANCE_SHEET' : 'PNL';
  const availableFys = getAvailableFinancialYears();
  if (!state.accountsFy || !availableFys.includes(state.accountsFy)) {
    state.accountsFy = getCurrentFinancialYearCode();
  }
  const fyCode = state.accountsFy;
  const data = computeAccountsStatementsForFy(fyCode);

  const fyOptionsHtml = availableFys.map(fy => {
    const endYr = Number(fy.slice(0, 4)) + 1;
    return `<option value="${escapeHtml(fy)}" ${fy === fyCode ? 'selected' : ''}>FY ${escapeHtml(fy)} (Ended 31 Mar ${endYr})</option>`;
  }).join('');

  const statementHtml = activeTab === 'BALANCE_SHEET'
    ? renderAccountsBalanceSheetHtml(data)
    : renderAccountsPnlSheetHtml(data);

  return `
    ${renderModuleHeader('Accounts', '', '')}
    <div class="acct-shell">
      <div class="acct-toolbar no-print">
        <div class="acct-tabs-row" role="tablist" aria-label="Accounts Statements">
          <button type="button" class="acct-tab-btn ${activeTab === 'PNL' ? 'active' : ''}" onclick="selectAccountsTab('PNL')">
            Profit &amp; Loss Account
          </button>
          <button type="button" class="acct-tab-btn ${activeTab === 'BALANCE_SHEET' ? 'active' : ''}" onclick="selectAccountsTab('BALANCE_SHEET')">
            Balance Sheet
          </button>
        </div>

        <div class="acct-actions-row">
          <span class="acct-fy-label">Financial Year</span>
          <select class="acct-fy-select" aria-label="Select Financial Year" onchange="selectAccountsFy(this.value)">
            ${fyOptionsHtml}
          </select>

          <button type="button" class="acct-btn acct-btn-outline" onclick="openAccountsLedgerModal()" title="Configure Opening Capital, Assets, Depreciation &amp; Loan Balances">
            &#9881; Ledger Balances
          </button>
          <button type="button" class="acct-btn acct-btn-print" onclick="printAccountsStatement()">
            &#128424; Print
          </button>
          <button type="button" class="acct-btn acct-btn-pdf" onclick="downloadAccountsStatementPdf('${activeTab}', '${escapeHtml(fyCode)}')">
            &#11015; Download PDF
          </button>
          <button type="button" class="acct-btn acct-btn-excel" onclick="downloadAccountsStatementExcel('${activeTab}', '${escapeHtml(fyCode)}')">
            &#128202; Export Excel
          </button>
        </div>
      </div>

      <div class="acct-sheet-stage">
        ${statementHtml}
      </div>
    </div>
  `;
}

function selectAccountsTab(tab) {
  state.accountsActiveTab = tab === 'BALANCE_SHEET' ? 'BALANCE_SHEET' : 'PNL';
  renderApp();
}

function selectAccountsFy(fy) {
  state.accountsFy = parseFinancialYearBounds(fy).code;
  renderApp();
}

function printAccountsStatement() {
  window.print();
}

function openAccountsLedgerModal() {
  const fyCode = state.accountsFy || getCurrentFinancialYearCode();
  const cfg = getAccountsLedgerConfig(fyCode);
  const fyInfo = parseFinancialYearBounds(fyCode);

  const numField = (id, label, val, hint = '') => `
    <div class="field-group">
      <label class="field-label" for="${id}">${label}</label>
      <div class="input-box">
        <input type="number" id="${id}" min="0" step="1" value="${Math.max(0, Number(val) || 0)}" />
      </div>
      ${hint ? `<div style="font-size:11px; color:#64748B; margin-top:3px;">${hint}</div>` : ''}
    </div>
  `;

  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">FY ${escapeHtml(fyInfo.code)} LEDGER &amp; OPENING BALANCES</div>
        <div class="modal-title">Accounts Opening Balances &amp; Fixed Assets Setup</div>
      </div>
      <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <form onsubmit="saveAccountsLedgerModal(event)">
      <div class="modal-body-scroll">
        <div style="font-size:12.5px; color:#475569; margin-bottom:10px;">
          Trips, Invoices, Trip Expenses, Payments, Vehicle Maintenance, and GST are automatically fetched from CRM records for <b>${escapeHtml(fyInfo.label)}</b>. Configure Fixed Assets, Depreciation, Capital, Drawings, Loans, and Opening Balances below:
        </div>

        <div class="acct-modal-sec-title">1. Fixed Assets &amp; Annual Depreciation</div>
        <div class="acct-modal-grid">
          ${numField('acct-cfg-veh-gross', 'Vehicles Gross Value (₹)', cfg.vehiclesGross)}
          ${numField('acct-cfg-veh-dep-open', 'Vehicles Accumulated Dep. Opening (₹)', cfg.vehiclesAccDepOpening)}
          ${numField('acct-cfg-veh-dep-fy', 'Vehicles Depreciation This FY (₹)', cfg.vehiclesDepreciationFy, 'Included in P&L Depreciation')}
          ${numField('acct-cfg-off-gross', 'Office Equipment Gross Value (₹)', cfg.officeEquipGross)}
          ${numField('acct-cfg-off-dep-open', 'Office Equipment Dep. Opening (₹)', cfg.officeEquipAccDepOpening)}
          ${numField('acct-cfg-off-dep-fy', 'Office Equipment Dep. This FY (₹)', cfg.officeEquipDepreciationFy)}
          ${numField('acct-cfg-fur-gross', 'Furniture & Fixtures Gross Value (₹)', cfg.furnitureGross)}
          ${numField('acct-cfg-fur-dep-open', 'Furniture Dep. Opening (₹)', cfg.furnitureAccDepOpening)}
          ${numField('acct-cfg-fur-dep-fy', 'Furniture Dep. This FY (₹)', cfg.furnitureDepreciationFy)}
        </div>

        <div class="acct-modal-sec-title">2. Capital, Reserves &amp; Opening Liquid Balances</div>
        <div class="acct-modal-grid">
          <div class="field-group">
            <label class="field-label" for="acct-cfg-cap-mode">Capital Balance Mode</label>
            <div class="input-box">
              <select id="acct-cfg-cap-mode" style="width:100%; border:none; background:transparent; font-size:13.5px; font-weight:700; color:#0F172A; outline:none;">
                <option value="AUTO" ${cfg.capitalMode !== 'FIXED' ? 'selected' : ''}>Auto-Compute Proprietor Capital (Opening Assets - Liabilities)</option>
                <option value="FIXED" ${cfg.capitalMode === 'FIXED' ? 'selected' : ''}>Fixed Proprietor Capital (Auto-Reconcile Opening Bank)</option>
              </select>
            </div>
          </div>
          ${numField('acct-cfg-prop-cap', "Fixed Proprietor's Capital (₹)", cfg.proprietorCapitalFixed, 'Used when Capital Mode is Fixed')}
          ${numField('acct-cfg-cap-intro', 'Additional Capital Introduced in FY (₹)', cfg.capitalIntroduced)}
          ${numField('acct-cfg-drawings', 'Proprietor Drawings in FY (₹)', cfg.drawings)}
          ${numField('acct-cfg-open-cash', 'Opening Cash in Hand (₹)', cfg.openingCash)}
          ${numField('acct-cfg-open-bank', 'Opening Bank Balance (₹)', cfg.openingBank)}
          ${numField('acct-cfg-open-recv', 'Opening Customer Receivables (₹)', cfg.openingReceivables)}
          ${numField('acct-cfg-sec-dep', 'Security Deposits — Office / Vehicle (₹)', cfg.securityDeposits)}
          ${numField('acct-cfg-prepaid', 'Prepaid Expenses — Insurance, Permit (₹)', cfg.prepaidExpenses)}
          ${numField('acct-cfg-oth-ca', 'Other Current Assets (₹)', cfg.otherCurrentAssets)}
        </div>

        <div class="acct-modal-sec-title">3. Vehicle Loans, EMI Interest Split &amp; Liabilities</div>
        <div class="acct-modal-grid">
          ${numField('acct-cfg-veh-loans', 'Opening Vehicle Loans (₹)', cfg.openingVehicleLoans, 'Reduced automatically by EMI principal paid')}
          ${numField('acct-cfg-oth-loans', 'Other Term Loans (₹)', cfg.otherTermLoans)}
          ${numField('acct-cfg-emi-pct', 'EMI Interest Share (%)', cfg.emiInterestPercent, 'Default % of EMI payments treated as P&L Interest')}
          ${numField('acct-cfg-emi-override', 'Exact Vehicle EMI Interest Override (₹)', cfg.emiInterestOverride, 'Leave 0 to use % share above')}
          ${numField('acct-cfg-open-cred', 'Opening Sundry Creditors (₹)', cfg.openingSundryCreditors)}
          ${numField('acct-cfg-open-outst', 'Opening Outstanding Expenses (₹)', cfg.openingOutstandingExpenses)}
          ${numField('acct-cfg-open-sal', 'Opening Salaries Payable (₹)', cfg.openingSalariesPayable)}
          ${numField('acct-cfg-open-gst', 'Opening GST Payable (₹)', cfg.openingGstPayable)}
          ${numField('acct-cfg-gst-paid', 'GST Paid / Settled in FY (₹)', cfg.gstPaid)}
          ${numField('acct-cfg-tds', 'TDS Payable (₹)', cfg.tdsPayable)}
          ${numField('acct-cfg-oth-cl', 'Other Current Liabilities (₹)', cfg.otherCurrentLiabilities)}
        </div>

        <div class="acct-modal-sec-title">4. Direct P&amp;L Manual Adjustments (Optional)</div>
        <div class="acct-modal-grid">
          ${numField('acct-cfg-rental-inc', 'Vehicle Rental Income Addition (₹)', cfg.vehicleRentalIncome)}
          ${numField('acct-cfg-other-inc', 'Other Income Addition (₹)', cfg.otherIncome)}
          ${numField('acct-cfg-office-add', 'Office Expenses Addition (₹)', cfg.officeExpensesAdd)}
          ${numField('acct-cfg-adv-add', 'Advertisement Expense Addition (₹)', cfg.advertisementAdd)}
          ${numField('acct-cfg-other-exp-add', 'Other Expenses Addition (₹)', cfg.otherExpensesAdd)}
        </div>
      </div>
      <div class="modal-footer-bar">
        <button type="submit" class="btn-save-green">&#10004; Save Ledger Balances</button>
        <button type="button" class="btn-cancel-outline" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

function saveAccountsLedgerModal(e) {
  e.preventDefault();
  const fyCode = state.accountsFy || getCurrentFinancialYearCode();
  const val = id => Math.max(0, Number(document.getElementById(id)?.value) || 0);
  const cfg = {
    capitalMode: document.getElementById('acct-cfg-cap-mode')?.value === 'FIXED' ? 'FIXED' : 'AUTO',
    proprietorCapitalFixed: val('acct-cfg-prop-cap'),
    capitalIntroduced: val('acct-cfg-cap-intro'),
    drawings: val('acct-cfg-drawings'),
    vehiclesGross: val('acct-cfg-veh-gross'),
    vehiclesAccDepOpening: val('acct-cfg-veh-dep-open'),
    vehiclesDepreciationFy: val('acct-cfg-veh-dep-fy'),
    officeEquipGross: val('acct-cfg-off-gross'),
    officeEquipAccDepOpening: val('acct-cfg-off-dep-open'),
    officeEquipDepreciationFy: val('acct-cfg-off-dep-fy'),
    furnitureGross: val('acct-cfg-fur-gross'),
    furnitureAccDepOpening: val('acct-cfg-fur-dep-open'),
    furnitureDepreciationFy: val('acct-cfg-fur-dep-fy'),
    openingCash: val('acct-cfg-open-cash'),
    openingBank: val('acct-cfg-open-bank'),
    openingReceivables: val('acct-cfg-open-recv'),
    securityDeposits: val('acct-cfg-sec-dep'),
    prepaidExpenses: val('acct-cfg-prepaid'),
    otherCurrentAssets: val('acct-cfg-oth-ca'),
    openingVehicleLoans: val('acct-cfg-veh-loans'),
    otherTermLoans: val('acct-cfg-oth-loans'),
    emiInterestPercent: Math.min(100, val('acct-cfg-emi-pct')),
    emiInterestOverride: val('acct-cfg-emi-override'),
    openingSundryCreditors: val('acct-cfg-open-cred'),
    openingOutstandingExpenses: val('acct-cfg-open-outst'),
    openingSalariesPayable: val('acct-cfg-open-sal'),
    openingGstPayable: val('acct-cfg-open-gst'),
    gstPaid: val('acct-cfg-gst-paid'),
    tdsPayable: val('acct-cfg-tds'),
    otherCurrentLiabilities: val('acct-cfg-oth-cl'),
    vehicleRentalIncome: val('acct-cfg-rental-inc'),
    otherIncome: val('acct-cfg-other-inc'),
    officeExpensesAdd: val('acct-cfg-office-add'),
    advertisementAdd: val('acct-cfg-adv-add'),
    otherExpensesAdd: val('acct-cfg-other-exp-add')
  };
  saveAccountsLedgerConfig(fyCode, cfg);
  closeModal();
  showStatusBanner(`Saved Accounts ledger balances for FY ${fyCode}.`);
  renderApp();
}

function renderAccountsPnlCanvasForPdf(data) {
  const { fy, meta, pnl } = data;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Outer crisp black border box matching P&L template
  const frameX = 48;
  const frameY = 48;
  const frameW = W - 96;
  const frameH = H - 96;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  const innerPadX = 32;
  const tblX = frameX + innerPadX;
  const tblW = frameW - innerPadX * 2;
  const col1W = Math.round(tblW * 0.66);
  const col2W = Math.round(tblW * 0.17);
  const col3W = tblW - col1W - col2W;
  const col2Right = tblX + col1W + col2W - 14;
  const col3Right = tblX + tblW - 14;

  let y = frameY + 62;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(String(meta.companyName || 'TRAVEL AGENCY').toUpperCase().slice(0, 42), W / 2, y);
  y += 32;

  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#111827';
  ctx.fillText(`[${String(meta.address || '').slice(0, 88)}]`, W / 2, y);
  y += 28;
  ctx.fillText(`[Phone: ${meta.phone}] [Email: ${meta.email}]`, W / 2, y);
  y += 46;

  ctx.fillStyle = '#000000';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Profit & Loss Statement', W / 2, y);
  y += 34;

  const periodStr = `For the Period Ended ${fy.asOfLabel}`;
  ctx.font = 'bold 21px sans-serif';
  const periodW = ctx.measureText(periodStr).width;
  const ruleW = 190;
  const totalPeriodW = periodW + 14 + ruleW;
  const periodStartX = (W - totalPeriodW) / 2;
  ctx.textAlign = 'left';
  ctx.fillText(periodStr, periodStartX, y);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(periodStartX + periodW + 12, y + 3);
  ctx.lineTo(periodStartX + totalPeriodW, y + 3);
  ctx.stroke();

  y += 36;
  const rowH = 42;

  const drawGridRow = (label, c2Text, c3Text, opts = {}) => {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(tblX, y, col1W, rowH);
    ctx.strokeRect(tblX + col1W, y, col2W, rowH);
    ctx.strokeRect(tblX + col1W + col2W, y, col3W, rowH);

    const textY = y + 28;
    ctx.textAlign = 'left';
    ctx.fillStyle = opts.navy ? '#00008B' : '#0F172A';
    ctx.font = opts.bold ? 'bold 22px sans-serif' : '20px sans-serif';
    ctx.fillText(label, tblX + 14, textY);

    if (c2Text) {
      ctx.textAlign = opts.centerCols ? 'center' : 'right';
      const x2 = opts.centerCols ? (tblX + col1W + col2W / 2) : col2Right;
      ctx.fillStyle = opts.navy ? '#00008B' : '#0F172A';
      ctx.font = opts.bold ? 'bold 22px sans-serif' : '20px sans-serif';
      ctx.fillText(c2Text, x2, textY);
    }
    if (c3Text) {
      ctx.textAlign = opts.centerCols ? 'center' : 'right';
      const x3 = opts.centerCols ? (tblX + col1W + col2W + col3W / 2) : col3Right;
      ctx.fillStyle = opts.loss ? '#B91C1C' : (opts.navy ? '#00008B' : '#0F172A');
      ctx.font = opts.bold ? 'bold 22px sans-serif' : '20px sans-serif';
      ctx.fillText(c3Text, x3, textY);
    }
    y += rowH;
  };

  // Income Table
  drawGridRow('Income', '₹', '₹', { bold: true, navy: true, centerCols: true });
  drawGridRow('Total Income from Trips', formatAccountPlainInr(pnl.totalIncomeFromTrips), '');
  drawGridRow('Vehicle Rental Income', formatAccountPlainInr(pnl.vehicleRentalIncome), '');
  drawGridRow('Other Income', formatAccountPlainInr(pnl.otherIncome), '');
  drawGridRow('Total Income', '', formatAccountPlainInr(pnl.totalIncome), { bold: true, navy: true });

  y += 28;

  // Expenses Table
  drawGridRow('Expenses', '', '', { bold: true, navy: true });
  [
    ['Fuel Expenses', pnl.fuelExpenses],
    ['Driver Salary / Bata', pnl.driverSalaryBata],
    ['Vehicle Maintenance', pnl.vehicleMaintenance],
    ['Toll & Parking', pnl.tollParking],
    ['Vehicle Insurance', pnl.vehicleInsurance],
    ['Vehicle Permit & Road Tax', pnl.vehiclePermitRoadTax],
    ['Vehicle EMI Interest', pnl.vehicleEmiInterest],
    ['Office Expenses', pnl.officeExpenses],
    ['Advertisement', pnl.advertisement],
    ['Depreciation', pnl.depreciation],
    ['Other Expenses', pnl.otherExpenses]
  ].forEach(([lbl, v]) => drawGridRow(lbl, formatAccountPlainInr(v), ''));
  drawGridRow('Total Expenses', '', formatAccountPlainInr(pnl.totalExpenses), { bold: true, navy: true });

  y += 28;

  // Profit / Loss Row
  drawGridRow('Profit / Loss', '', formatAccountPlainInr(pnl.netProfit), {
    bold: true,
    navy: true,
    loss: pnl.netProfit < 0
  });

  return canvas;
}

function renderAccountsBalanceSheetCanvasForPdf(data) {
  const { fy, meta, bs } = data;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Header
  let y = 84;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B2545';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(String(meta.companyName || 'TRAVEL AGENCY').toUpperCase().slice(0, 44), W / 2, y);
  y += 32;

  ctx.font = '19px sans-serif';
  ctx.fillText(String(meta.address || '').slice(0, 88), W / 2, y);
  y += 42;

  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('BALANCE SHEET', W / 2, y);
  y += 32;

  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`As of ${fy.asOfLabel}`, W / 2, y);
  y += 50;

  const padX = 56;
  const gap = 36;
  const colW = (W - padX * 2 - gap) / 2;
  const leftX = padX;
  const rightX = padX + colW + gap;

  const drawColHeader = (x, title) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0E4380';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(title, x + 4, y);
    ctx.strokeStyle = '#0E4380';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + colW, y + 10);
    ctx.stroke();
  };

  drawColHeader(leftX, 'ASSETS');
  drawColHeader(rightX, 'LIABILITIES');

  const secStartY = y + 26;
  const rowStep = 34;

  const drawSectionBar = (x, curY, title) => {
    ctx.fillStyle = '#DCEBFB';
    ctx.fillRect(x, curY, colW, 32);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0E4380';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(title, x + 10, curY + 23);
    return curY + 46;
  };

  const drawItemRow = (x, curY, label, valText, opts = {}) => {
    if (opts.bar) {
      ctx.fillStyle = '#DCEBFB';
      ctx.fillRect(x, curY - 22, colW, 32);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = opts.navy ? '#0E4380' : (opts.bold ? '#000000' : '#0F172A');
    ctx.font = opts.bold || opts.navy ? 'bold 18px sans-serif' : '17.5px sans-serif';
    const indent = opts.indent || 22;
    ctx.fillText(label, x + indent, curY);

    ctx.textAlign = 'right';
    ctx.fillStyle = opts.bold || opts.navy ? '#000000' : '#0F172A';
    ctx.fillText(valText, x + colW - 8, curY);

    if (opts.bottomRule) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + colW - 150, curY + 6);
      ctx.lineTo(x + colW - 6, curY + 6);
      ctx.stroke();
    }
    if (opts.topRule) {
      ctx.strokeStyle = opts.navy ? '#0E4380' : '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + colW - 150, curY - 21);
      ctx.lineTo(x + colW - 6, curY - 21);
      ctx.stroke();
    }
    return curY + (opts.extraAfter || rowStep);
  };

  // Left Column: Assets
  let ly = secStartY;
  ly = drawSectionBar(leftX, ly, 'A. Fixed Assets');
  ly = drawItemRow(leftX, ly, 'Vehicles (Cars, Cabs & Tourist Vans)', formatAccountBsInr(bs.vehiclesGross));
  ly = drawItemRow(leftX, ly, 'Less: Accumulated Depreciation', formatAccountBsInr(bs.vehiclesAccDep, true), { bottomRule: true });
  ly = drawItemRow(leftX, ly, 'Net Vehicles', formatAccountBsInr(bs.netVehicles), { bold: true, indent: 42, extraAfter: 40 });

  ly = drawItemRow(leftX, ly, 'Office Equipment (Computers, Printers, etc.)', formatAccountBsInr(bs.officeEquipGross));
  ly = drawItemRow(leftX, ly, 'Less: Depreciation', formatAccountBsInr(bs.officeEquipAccDep, true), { bottomRule: true });
  ly = drawItemRow(leftX, ly, 'Net Office Equipment', formatAccountBsInr(bs.netOfficeEquip), { bold: true, indent: 42, extraAfter: 40 });

  ly = drawItemRow(leftX, ly, 'Furniture & Fixtures', formatAccountBsInr(bs.furnitureGross));
  ly = drawItemRow(leftX, ly, 'Less: Depreciation', formatAccountBsInr(bs.furnitureAccDep, true), { bottomRule: true });
  ly = drawItemRow(leftX, ly, 'Net Furniture & Fixtures', formatAccountBsInr(bs.netFurniture), { bold: true, indent: 42, extraAfter: 44 });

  ly = drawItemRow(leftX, ly, 'Total Fixed Assets', formatAccountBsInr(bs.totalFixedAssets), { bar: true, bold: true, navy: true, topRule: true, indent: 14, extraAfter: 36 });

  ly = drawSectionBar(leftX, ly, 'B. Current Assets');
  ly = drawItemRow(leftX, ly, 'Cash in Hand', formatAccountBsInr(bs.cashInHand));
  ly = drawItemRow(leftX, ly, 'Bank Balances', formatAccountBsInr(bs.bankBalances));
  ly = drawItemRow(leftX, ly, 'Customer Receivables (Booking Dues)', formatAccountBsInr(bs.customerReceivables));
  ly = drawItemRow(leftX, ly, 'Security Deposits (Office / Vehicle)', formatAccountBsInr(bs.securityDeposits));
  ly = drawItemRow(leftX, ly, 'Prepaid Expenses (Insurance, Permit, etc.)', formatAccountBsInr(bs.prepaidExpenses));
  ly = drawItemRow(leftX, ly, 'Other Current Assets', formatAccountBsInr(bs.otherCurrentAssets), { extraAfter: 40 });
  ly = drawItemRow(leftX, ly, 'Total Current Assets', formatAccountBsInr(bs.totalCurrentAssets), { bold: true, navy: true, topRule: true, indent: 32, extraAfter: 38 });

  // Right Column: Liabilities
  let ry = secStartY;
  const profitLabel = bs.currentYearProfit < 0 ? 'Less: Current Year Loss' : 'Add: Current Year Profit';
  const profitText = bs.currentYearProfit < 0
    ? formatAccountBsInr(Math.abs(bs.currentYearProfit), true)
    : formatAccountBsInr(bs.currentYearProfit, false);

  ry = drawSectionBar(rightX, ry, 'A. Capital & Reserves');
  ry = drawItemRow(rightX, ry, "Proprietor's Capital", formatAccountBsInr(bs.proprietorCapital));
  ry = drawItemRow(rightX, ry, profitLabel, profitText);
  ry = drawItemRow(rightX, ry, 'Less: Drawings', formatAccountBsInr(bs.drawings, true), { bottomRule: true });
  ry = drawItemRow(rightX, ry, 'Closing Capital', formatAccountBsInr(bs.closingCapital), { bold: true, indent: 42, extraAfter: 44 });

  ry = drawSectionBar(rightX, ry, 'B. Long Term Liabilities');
  ry = drawItemRow(rightX, ry, 'Vehicle Loans (Car / Van Loans)', formatAccountBsInr(bs.vehicleLoans));
  ry = drawItemRow(rightX, ry, 'Other Term Loans', formatAccountBsInr(bs.otherTermLoans), { extraAfter: 40 });
  ry = drawItemRow(rightX, ry, 'Total Long Term Liabilities', formatAccountBsInr(bs.totalLongTermLiabilities), { bold: true, navy: true, topRule: true, indent: 32, extraAfter: 44 });

  ry = drawSectionBar(rightX, ry, 'C. Current Liabilities');
  ry = drawItemRow(rightX, ry, 'Sundry Creditors (Vendors / Service Providers)', formatAccountBsInr(bs.sundryCreditors));
  ry = drawItemRow(rightX, ry, 'Outstanding Expenses (Fuel, Maintenance, etc.)', formatAccountBsInr(bs.outstandingExpenses));
  ry = drawItemRow(rightX, ry, 'Salaries Payable', formatAccountBsInr(bs.salariesPayable));
  ry = drawItemRow(rightX, ry, 'GST Payable', formatAccountBsInr(bs.gstPayable));
  ry = drawItemRow(rightX, ry, 'TDS Payable', formatAccountBsInr(bs.tdsPayable));
  ry = drawItemRow(rightX, ry, 'Other Current Liabilities', formatAccountBsInr(bs.otherCurrentLiabilities), { extraAfter: 40 });
  ry = drawItemRow(rightX, ry, 'Total Current Liabilities', formatAccountBsInr(bs.totalCurrentLiabilities), { bold: true, navy: true, topRule: true, indent: 32, extraAfter: 38 });

  // Grand Total Bars Aligned Across Bottom
  const grandY = Math.max(ly, ry, H - 150);
  const drawGrandBar = (x, label, valText) => {
    ctx.fillStyle = '#DCEBFB';
    ctx.fillRect(x, grandY, colW, 44);
    ctx.strokeStyle = '#0E4380';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, grandY);
    ctx.lineTo(x + colW, grandY);
    ctx.moveTo(x, grandY + 44);
    ctx.lineTo(x + colW, grandY + 44);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0B2545';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(label, x + 12, grandY + 30);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#000000';
    ctx.fillText(valText, x + colW - 12, grandY + 30);
  };

  drawGrandBar(leftX, 'Total Assets', formatAccountBsInr(bs.totalAssets));
  drawGrandBar(rightX, 'Total Liabilities & Capital', formatAccountBsInr(bs.totalLiabilitiesAndCapital));

  return canvas;
}

async function downloadAccountsStatementPdf(statementType, fyCode) {
  const data = computeAccountsStatementsForFy(fyCode);
  const isBs = statementType === 'BALANCE_SHEET';
  const fileName = isBs ? `Balance_Sheet_FY_${data.fy.code}.pdf` : `Profit_and_Loss_Statement_FY_${data.fy.code}.pdf`;
  const docTitle = isBs ? `Balance Sheet - FY ${data.fy.code}` : `Profit & Loss Statement - FY ${data.fy.code}`;
  const html = isBs ? renderAccountsBalanceSheetHtml(data) : renderAccountsPnlSheetHtml(data);

  await triggerStandaloneDocDownload(fileName, docTitle, html, {
    pdfTemplate: isBs ? 'ACCOUNTS_BALANCE_SHEET' : 'ACCOUNTS_PNL',
    accountsData: data,
    fileKey: `accounts-${isBs ? 'bs' : 'pnl'}-pdf:${data.fy.code}`
  });
  showStatusBanner(`Downloaded ${docTitle} PDF.`);
}

function downloadAccountsStatementExcel(statementType, fyCode) {
  const data = computeAccountsStatementsForFy(fyCode);
  const { fy, meta, pnl, bs } = data;
  const isBs = statementType === 'BALANCE_SHEET';

  let bodyHtml = '';
  if (!isBs) {
    const expRows = [
      ['Fuel Expenses', pnl.fuelExpenses],
      ['Driver Salary / Bata', pnl.driverSalaryBata],
      ['Vehicle Maintenance', pnl.vehicleMaintenance],
      ['Toll & Parking', pnl.tollParking],
      ['Vehicle Insurance', pnl.vehicleInsurance],
      ['Vehicle Permit & Road Tax', pnl.vehiclePermitRoadTax],
      ['Vehicle EMI Interest', pnl.vehicleEmiInterest],
      ['Office Expenses', pnl.officeExpenses],
      ['Advertisement', pnl.advertisement],
      ['Depreciation', pnl.depreciation],
      ['Other Expenses', pnl.otherExpenses]
    ];
    bodyHtml = `
      <table style="border:2px solid #000000; width:100%;">
        <tr><td colspan="3" style="text-align:center; font-size:18pt; font-weight:bold; border:none;">${escapeHtml(meta.companyName)}</td></tr>
        <tr><td colspan="3" style="text-align:center; font-size:10pt; border:none;">[${escapeHtml(meta.address)}]</td></tr>
        <tr><td colspan="3" style="text-align:center; font-size:10pt; border:none;">[Phone: ${escapeHtml(meta.phone)}] [Email: ${escapeHtml(meta.email)}]</td></tr>
        <tr><td colspan="3" style="text-align:center; font-size:15pt; font-weight:bold; border:none;">Profit &amp; Loss Statement</td></tr>
        <tr><td colspan="3" style="text-align:center; font-size:11pt; font-weight:bold; border:none; padding-bottom:12px;">For the Period Ended ${escapeHtml(fy.asOfLabel)}</td></tr>

        <tr class="navy bold"><td style="width:64%;">Income</td><td class="center" style="width:18%;">₹</td><td class="center" style="width:18%;">₹</td></tr>
        <tr><td>Total Income from Trips</td><td class="num">${Math.round(pnl.totalIncomeFromTrips)}</td><td></td></tr>
        <tr><td>Vehicle Rental Income</td><td class="num">${Math.round(pnl.vehicleRentalIncome)}</td><td></td></tr>
        <tr><td>Other Income</td><td class="num">${Math.round(pnl.otherIncome)}</td><td></td></tr>
        <tr class="navy bold"><td>Total Income</td><td></td><td class="num">${Math.round(pnl.totalIncome)}</td></tr>
        <tr><td colspan="3" style="border:none; height:10px;"></td></tr>

        <tr class="navy bold"><td>Expenses</td><td></td><td></td></tr>
        ${expRows.map(([l, v]) => `<tr><td>${escapeHtml(l)}</td><td class="num">${Math.round(v)}</td><td></td></tr>`).join('')}
        <tr class="navy bold"><td>Total Expenses</td><td></td><td class="num">${Math.round(pnl.totalExpenses)}</td></tr>
        <tr><td colspan="3" style="border:none; height:10px;"></td></tr>

        <tr class="navy bold"><td>Profit / Loss</td><td></td><td class="num">${Math.round(pnl.netProfit)}</td></tr>
      </table>
    `;
  } else {
    const profitLabel = bs.currentYearProfit < 0 ? 'Less: Current Year Loss' : 'Add: Current Year Profit';
    bodyHtml = `
      <table style="width:100%;">
        <tr><td colspan="5" style="text-align:center; font-size:18pt; font-weight:bold; color:#0B2545; border:none;">${escapeHtml(meta.companyName)}</td></tr>
        <tr><td colspan="5" style="text-align:center; font-size:10.5pt; color:#0B2545; border:none;">${escapeHtml(meta.address)}</td></tr>
        <tr><td colspan="5" style="text-align:center; font-size:15pt; font-weight:bold; color:#0B2545; border:none;">BALANCE SHEET</td></tr>
        <tr><td colspan="5" style="text-align:center; font-size:11pt; font-weight:bold; color:#0B2545; border:none; padding-bottom:12px;">As of ${escapeHtml(fy.asOfLabel)}</td></tr>

        <tr>
          <th colspan="2" style="background:#FFFFFF; color:#0E4380; border-bottom:2px solid #0E4380; text-align:left; font-size:13pt;">ASSETS</th>
          <th style="width:24px; border:none; background:#FFFFFF;"></th>
          <th colspan="2" style="background:#FFFFFF; color:#0E4380; border-bottom:2px solid #0E4380; text-align:left; font-size:13pt;">LIABILITIES</th>
        </tr>
        <tr>
          <td colspan="2" class="secbar">A. Fixed Assets</td>
          <td style="border:none;"></td>
          <td colspan="2" class="secbar">A. Capital &amp; Reserves</td>
        </tr>
        <tr>
          <td>Vehicles (Cars, Cabs &amp; Tourist Vans)</td><td class="num">${Math.round(bs.vehiclesGross)}</td>
          <td style="border:none;"></td>
          <td>Proprietor's Capital</td><td class="num">${Math.round(bs.proprietorCapital)}</td>
        </tr>
        <tr>
          <td>Less: Accumulated Depreciation</td><td class="num">-${Math.round(bs.vehiclesAccDep)}</td>
          <td style="border:none;"></td>
          <td>${profitLabel}</td><td class="num">${Math.round(bs.currentYearProfit)}</td>
        </tr>
        <tr>
          <td class="bold">&nbsp;&nbsp;Net Vehicles</td><td class="num bold">${Math.round(bs.netVehicles)}</td>
          <td style="border:none;"></td>
          <td>Less: Drawings</td><td class="num">-${Math.round(bs.drawings)}</td>
        </tr>
        <tr>
          <td>Office Equipment (Computers, Printers, etc.)</td><td class="num">${Math.round(bs.officeEquipGross)}</td>
          <td style="border:none;"></td>
          <td class="bold">&nbsp;&nbsp;Closing Capital</td><td class="num bold">${Math.round(bs.closingCapital)}</td>
        </tr>
        <tr>
          <td>Less: Depreciation</td><td class="num">-${Math.round(bs.officeEquipAccDep)}</td>
          <td style="border:none;"></td>
          <td colspan="2" class="secbar">B. Long Term Liabilities</td>
        </tr>
        <tr>
          <td class="bold">&nbsp;&nbsp;Net Office Equipment</td><td class="num bold">${Math.round(bs.netOfficeEquip)}</td>
          <td style="border:none;"></td>
          <td>Vehicle Loans (Car / Van Loans)</td><td class="num">${Math.round(bs.vehicleLoans)}</td>
        </tr>
        <tr>
          <td>Furniture &amp; Fixtures</td><td class="num">${Math.round(bs.furnitureGross)}</td>
          <td style="border:none;"></td>
          <td>Other Term Loans</td><td class="num">${Math.round(bs.otherTermLoans)}</td>
        </tr>
        <tr>
          <td>Less: Depreciation</td><td class="num">-${Math.round(bs.furnitureAccDep)}</td>
          <td style="border:none;"></td>
          <td class="bold navy">&nbsp;&nbsp;Total Long Term Liabilities</td><td class="num bold">${Math.round(bs.totalLongTermLiabilities)}</td>
        </tr>
        <tr>
          <td class="bold">&nbsp;&nbsp;Net Furniture &amp; Fixtures</td><td class="num bold">${Math.round(bs.netFurniture)}</td>
          <td style="border:none;"></td>
          <td colspan="2" class="secbar">C. Current Liabilities</td>
        </tr>
        <tr>
          <td class="secbar bold">Total Fixed Assets</td><td class="secbar num bold">${Math.round(bs.totalFixedAssets)}</td>
          <td style="border:none;"></td>
          <td>Sundry Creditors (Vendors / Service Providers)</td><td class="num">${Math.round(bs.sundryCreditors)}</td>
        </tr>
        <tr>
          <td colspan="2" class="secbar">B. Current Assets</td>
          <td style="border:none;"></td>
          <td>Outstanding Expenses (Fuel, Maintenance, etc.)</td><td class="num">${Math.round(bs.outstandingExpenses)}</td>
        </tr>
        <tr>
          <td>Cash in Hand</td><td class="num">${Math.round(bs.cashInHand)}</td>
          <td style="border:none;"></td>
          <td>Salaries Payable</td><td class="num">${Math.round(bs.salariesPayable)}</td>
        </tr>
        <tr>
          <td>Bank Balances</td><td class="num">${Math.round(bs.bankBalances)}</td>
          <td style="border:none;"></td>
          <td>GST Payable</td><td class="num">${Math.round(bs.gstPayable)}</td>
        </tr>
        <tr>
          <td>Customer Receivables (Booking Dues)</td><td class="num">${Math.round(bs.customerReceivables)}</td>
          <td style="border:none;"></td>
          <td>TDS Payable</td><td class="num">${Math.round(bs.tdsPayable)}</td>
        </tr>
        <tr>
          <td>Security Deposits (Office / Vehicle)</td><td class="num">${Math.round(bs.securityDeposits)}</td>
          <td style="border:none;"></td>
          <td>Other Current Liabilities</td><td class="num">${Math.round(bs.otherCurrentLiabilities)}</td>
        </tr>
        <tr>
          <td>Prepaid Expenses (Insurance, Permit, etc.)</td><td class="num">${Math.round(bs.prepaidExpenses)}</td>
          <td style="border:none;"></td>
          <td class="bold navy">&nbsp;&nbsp;Total Current Liabilities</td><td class="num bold">${Math.round(bs.totalCurrentLiabilities)}</td>
        </tr>
        <tr>
          <td>Other Current Assets</td><td class="num">${Math.round(bs.otherCurrentAssets)}</td>
          <td style="border:none;"></td>
          <td></td><td></td>
        </tr>
        <tr>
          <td class="bold navy">&nbsp;&nbsp;Total Current Assets</td><td class="num bold">${Math.round(bs.totalCurrentAssets)}</td>
          <td style="border:none;"></td>
          <td></td><td></td>
        </tr>
        <tr>
          <td class="secbar bold" style="border-top:2px solid #0E4380; border-bottom:2px solid #0E4380;">Total Assets</td>
          <td class="secbar num bold" style="border-top:2px solid #0E4380; border-bottom:2px solid #0E4380;">${Math.round(bs.totalAssets)}</td>
          <td style="border:none;"></td>
          <td class="secbar bold" style="border-top:2px solid #0E4380; border-bottom:2px solid #0E4380;">Total Liabilities &amp; Capital</td>
          <td class="secbar num bold" style="border-top:2px solid #0E4380; border-bottom:2px solid #0E4380;">${Math.round(bs.totalLiabilitiesAndCapital)}</td>
        </tr>
      </table>
    `;
  }

  const excelDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="UTF-8" />
    <style>
      body { font-family: Arial, sans-serif; font-size: 10.5pt; }
      table { border-collapse: collapse; }
      td, th { border: 1px solid #334155; padding: 5px 9px; }
      .num { text-align: right; mso-number-format:"#,##0"; }
      .center { text-align: center; }
      .bold { font-weight: bold; }
      .navy { color: #00008B; }
      .secbar { background-color: #DCEBFB; color: #0E4380; font-weight: bold; }
    </style>
  </head>
  <body>${bodyHtml}</body>
  </html>`;

  const fileName = isBs ? `Balance_Sheet_FY_${fy.code}.xls` : `Profit_and_Loss_Statement_FY_${fy.code}.xls`;
  const blob = new Blob([excelDoc], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 400);
  showStatusBanner(`Exported ${fileName}.`);
}

function renderSubscriptionSection() {
  const active = hasActiveSubscriptionAccess();
  const sub = state.subscription;
  const header = active
    ? renderModuleHeader('Subscription Plans', '', '')
    : `
      <div class="module-header-row">
        <div class="module-header-left">
          <h2 class="module-header-title">Activate FleetCRM Subscription</h2>
        </div>
        <button class="btn-danger-outline" style="background:#FFFFFF;" onclick="signOutAccount()">&#8618; Sign Out</button>
      </div>
    `;

  const statusBanner = active && sub
    ? `
      <div class="sub-status-banner active">
        <div>
          <div style="font-size:15px; font-weight:800;">&#9989; ACTIVE: ${escapeHtml(sub.planName)}</div>
          <div style="font-size:12.5px; margin-top:3px;">
            ${formatSubscriptionRemaining(sub.expiresAt)} &bull; Valid until ${formatSubscriptionExpiryDate(sub.expiresAt)} &bull; Account: ${escapeHtml(state.activeEmail)}
          </div>
        </div>
        <button class="btn-blue-filled" onclick="selectSection('DASHBOARD')">Go to Dashboard &rarr;</button>
      </div>
    `
    : `
      <div class="sub-status-banner locked">
        <div>
          <div style="font-size:15px; font-weight:800;">&#128274; ${sub ? 'Subscription / Trial Expired' : '1-Day Free Trial or Subscription Required'}</div>
          <div style="font-size:12.5px; margin-top:3px;">
            Account ${escapeHtml(state.activeEmail)} &mdash; Enter coupon code <strong>Demo1day</strong> below to unlock 1-day free trial access to the FleetCRM SaaS platform, or select a subscription plan.
          </div>
        </div>
      </div>
    `;

  const errorBanner = state.subscriptionError
    ? `<div class="sub-gate-alert">${escapeHtml(state.subscriptionError)}</div>`
    : '';
  const successBanner = state.subscriptionSuccess
    ? `<div class="sub-success-alert">${escapeHtml(state.subscriptionSuccess)}</div>`
    : '';

  const isTrialActive = active && sub && sub.isTrial;
  const couponCard = `
    <div class="sub-coupon-card" style="border:2px solid #0EA5E9; background:linear-gradient(180deg, #F0F9FF 0%, #FFFFFF 45%);">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div class="card-main-heading" style="font-size:18px;">&#127991; 1-Day Free Trial Plan</div>
            <span class="sub-plan-badge" style="background:${isTrialActive ? '#059669' : '#0EA5E9'};">${isTrialActive ? 'ACTIVE TRIAL' : 'FREE TRIAL PLAN'}</span>
          </div>
          <div style="display:flex; align-items:baseline; gap:8px; margin-top:6px;">
            <span style="font-size:30px; font-weight:800; color:#0284C7; line-height:1;">&#8377;0</span>
            <span style="font-size:13px; color:var(--text-secondary);">/ 1 day (24 hours full SaaS access)</span>
          </div>
          <div style="font-size:12.5px; color:var(--text-secondary); margin-top:6px;">
            Enter coupon code <strong>Demo1day</strong> below to unlock instant 24-hour free trial access to all FleetCRM SaaS modules (Bookings, Leads, Fleet, Drivers, Invoices &amp; GST).
          </div>
        </div>
        <span class="status-badge blue" style="font-size:12.5px; padding:6px 12px;">Coupon Code: Demo1day</span>
      </div>
      <form onsubmit="applyTrialCoupon(event)" class="sub-coupon-row" autocomplete="off">
        <div class="input-box">
          <input type="text" id="sub-coupon-input" placeholder="Enter Coupon Code (Demo1day)" />
        </div>
        <button type="submit" class="btn-save-green" style="white-space:nowrap;">&#10004; Apply Coupon &amp; Start 1-Day Free Trial</button>
      </form>
    </div>
  `;

  const selectedPlan = SUBSCRIPTION_PLANS.find(p => p.id === state.selectedSubscriptionPlanId) || SUBSCRIPTION_PLANS[0];
  const plansHtml = SUBSCRIPTION_PLANS.map(plan => {
    const isCurrent = active && sub && sub.planId === plan.id;
    const isSelected = selectedPlan.id === plan.id;
    const badgeHtml = isCurrent
      ? `<span class="sub-plan-badge" style="background:#059669;">CURRENT PLAN</span>`
      : plan.badge
        ? `<span class="sub-plan-badge" style="background:${plan.accent};">${plan.badge}</span>`
        : '';
    const featuresHtml = plan.features.map(f =>
      `<li><span style="color:${plan.accent}; font-weight:800;">&#10004;</span><span>${escapeHtml(f)}</span></li>`
    ).join('');
    const btnText = isSelected
      ? `Selected for Registration — ₹${plan.priceInr}`
      : isCurrent
        ? `Select to Renew ${plan.name} (₹${plan.priceInr})`
        : `Select ${plan.name} — ₹${plan.priceInr}`;
    return `
      <div class="sub-plan-card ${plan.cardClass}" style="${isSelected ? `border:2px solid ${plan.accent}; box-shadow:0 8px 22px rgba(2,132,232,0.14);` : ''}">
        <div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <div class="card-main-heading" style="font-size:17px;">${escapeHtml(plan.name)}</div>
            ${badgeHtml}
          </div>
          <div class="sub-plan-price" style="color:${plan.accent};">&#8377;${plan.priceInr}</div>
          <div class="sub-plan-cycle">${escapeHtml(plan.cycleLabel)}</div>
          <div style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(plan.tagline)}</div>
          <ul class="sub-plan-features">${featuresHtml}</ul>
        </div>
        <button
          type="button"
          class="btn-blue-filled"
          style="width:100%; background:${plan.accent}; padding:12px 16px;"
          onclick="selectSubscriptionPlanForRegistration('${plan.id}', true)"
        >${escapeHtml(btnText)}</button>
      </div>
    `;
  }).join('');

  const reg = state.companyRegistration || {};
  const activePaymentMethod = state.selectedPaymentMethod || reg.paymentMethod || 'UPI';
  const paymentMethods = ['UPI', 'Card', 'Net Banking'];

  const planSelectorPills = SUBSCRIPTION_PLANS.map(plan => {
    const isSel = plan.id === selectedPlan.id;
    return `
      <button
        type="button"
        onclick="selectSubscriptionPlanForRegistration('${plan.id}', false)"
        style="flex:1; min-width:110px; padding:10px 12px; border-radius:12px; cursor:pointer; font-weight:800; font-size:13px; border:1.5px solid ${isSel ? '#0284E8' : '#CBD9F3'}; background:${isSel ? '#0284E8' : '#F6F9FF'}; color:${isSel ? '#FFFFFF' : '#0F172A'};"
      >${escapeHtml(plan.name.replace(' Plan', ''))} &bull; &#8377;${plan.priceInr}</button>
    `;
  }).join('');

  const paymentMethodPills = paymentMethods.map(method => {
    const isSel = activePaymentMethod === method;
    return `
      <button
        type="button"
        onclick="selectRegistrationPaymentMethod('${method}')"
        style="flex:1; min-width:100px; padding:10px 12px; border-radius:10px; cursor:pointer; font-weight:800; font-size:12.5px; border:1.5px solid ${isSel ? '#059669' : '#CBD9F3'}; background:${isSel ? '#059669' : '#F6F9FF'}; color:${isSel ? '#FFFFFF' : '#0F172A'};"
      >${escapeHtml(method)}</button>
    `;
  }).join('');

  const regErrorHtml = state.companyRegistrationError
    ? `<div class="sub-gate-alert" id="company-reg-error" style="margin-top:8px;">${escapeHtml(state.companyRegistrationError)}</div>`
    : '';

  const companyRegistrationCard = `
    <div id="company-registration-form-card" class="crm-white-card" style="margin-top:18px; border:2px solid #0284E8; padding:20px;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div>
          <div class="card-main-heading" style="font-size:18px;">&#127970; Travel Company Registration Form</div>
          <div style="font-size:12.5px; color:var(--text-secondary); margin-top:3px;">
            Complete your travel agency profile, owner details, office address, contact, GST, invoice prefix, and company logo.
          </div>
        </div>
        ${state.companyRegistration ? `<span class="sub-plan-badge" style="background:#059669;">REGISTERED</span>` : `<span class="sub-plan-badge" style="background:#0284E8;">TRAVEL AGENCY</span>`}
      </div>

      <form id="company-registration-form" onsubmit="submitCompanyRegistrationAndPay(event)" autocomplete="off">
        ${renderTravelCompanyRegistrationSectionsHtml('reg', reg, Number(state.settings && state.settings.defaultGstPercent) || 5)}

        <div style="margin-top:16px; padding-top:14px; border-top:1px solid #E2E8F0;">
          <div class="field-label" style="margin-bottom:6px;">Selected Subscription Plan</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${planSelectorPills}
          </div>
        </div>

        <div style="margin-top:14px;">
          <div class="field-label" style="margin-bottom:6px;">Payment Method</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${paymentMethodPills}
          </div>
        </div>

        <div style="margin-top:14px; padding:12px 14px; border-radius:12px; background:#F0F6FF; border:1px solid #BFDBFE; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <div>
            <div style="font-size:14px; font-weight:800; color:#0F172A;">${escapeHtml(selectedPlan.name)} (${selectedPlan.durationDays} days)</div>
            <div style="font-size:12px; color:var(--text-secondary);">Payment Method: ${escapeHtml(activePaymentMethod)}</div>
          </div>
          <div style="font-size:24px; font-weight:800; color:#059669;">&#8377;${selectedPlan.priceInr}</div>
        </div>

        ${regErrorHtml}

        <button
          type="submit"
          id="company-register-pay-btn"
          class="btn-save-green"
          style="width:100%; margin-top:14px; padding:14px 18px; font-size:15px; font-weight:800;"
        >&#128179; Register &amp; Pay &mdash; &#8377;${selectedPlan.priceInr}</button>
      </form>
    </div>
  `;

  return header + statusBanner + errorBanner + successBanner + couponCard + `
    <div style="font-size:16px; font-weight:800; color:var(--text-primary); margin-bottom:12px;">
      Choose a SaaS Subscription Plan
    </div>
    <div class="sub-plans-grid">
      ${plansHtml}
    </div>
  ` + companyRegistrationCard;
}

function renderTravelCompanyRegistrationSectionsHtml(prefix, reg, fallbackGstRate) {
  const safeReg = reg || {};
  const defaultCompanyName = safeReg.companyName || (state.settings && state.settings.agencyName) || '';
  const defaultBusinessType = safeReg.businessType || 'Tours & Travels';
  const defaultFleetSize = safeReg.fleetSize || '';
  const defaultWebsite = safeReg.website || '';
  const defaultOwnerName = safeReg.ownerName || '';
  const defaultOwnerDesignation = safeReg.ownerDesignation || 'Proprietor';
  const defaultOwnerPhone = safeReg.ownerPhone || '';
  const defaultAddress = safeReg.companyAddress || '';
  const legacyCityState = safeReg.cityState || '';
  const defaultCity = safeReg.city || (legacyCityState.split(',')[0] || '').trim();
  const defaultState = safeReg.state || (legacyCityState.includes(',') ? legacyCityState.split(',').slice(1).join(',').trim() : '');
  const defaultPincode = safeReg.pincode || '';
  const defaultMobile = safeReg.mobileNumber || state.activeMobile || '';
  const defaultAltPhone = safeReg.alternatePhone || '';
  const defaultBusinessEmail = safeReg.businessEmail || state.activeEmail || '';
  const defaultWhatsapp = safeReg.whatsappNumber || '';
  const defaultGstin = safeReg.gstin || (state.settings && state.settings.agencyGstin) || '';
  const defaultPan = safeReg.panNumber || '';
  const currentGstRate = Number.isFinite(Number(safeReg.defaultGstPercent))
    ? Number(safeReg.defaultGstPercent)
    : (Number(fallbackGstRate) || 0);
  const defaultPrefix = (safeReg.invoicePrefix || 'INV').toUpperCase();
  const defaultLogo = safeReg.companyLogoDataUrl || '';
  const currentYear = new Date().getFullYear();

  const businessTypes = ['Tours & Travels', 'Proprietorship', 'Partnership', 'Private Limited', 'LLP'];
  const typeOptionsHtml = businessTypes.map(t => `<option value="${escapeHtml(t)}" ${defaultBusinessType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('');

  const gstTabsHtml = [0, 5, 12, 18].map(rate => {
    const active = Number(currentGstRate) === rate;
    return `
      <button
        type="button"
        onclick="selectRegistrationGstRate('${prefix}', ${rate})"
        style="flex:1; min-width:64px; padding:9px 10px; border-radius:10px; cursor:pointer; font-weight:800; font-size:12.5px; border:1.5px solid ${active ? '#D97706' : '#FDE68A'}; background:${active ? '#D97706' : '#FFFBEB'}; color:${active ? '#FFFFFF' : '#92400E'};"
      >GST ${rate}%</button>
    `;
  }).join('');

  const sectionCardStyle = 'background:#FAFBFD; border:1px solid #E2E8F0; border-radius:14px; padding:14px 16px; margin-bottom:12px;';
  const sectionTitle = (num, title, color) => `
    <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
      <span style="width:24px; height:24px; border-radius:999px; background:${color}; color:#FFFFFF; font-size:11.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center;">${num}</span>
      <span style="font-size:14px; font-weight:800; color:#0F172A;">${title}</span>
    </div>
  `;

  return `
    <!-- 1. Travel Agency Details -->
    <div style="${sectionCardStyle}">
      ${sectionTitle('1', 'Travel Agency Details', '#0284E8')}
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px;">
        <div class="field-group">
          <label class="field-label" for="${prefix}-company-name">Travel Agency / Company Name *</label>
          <div class="input-box">
            <input type="text" id="${prefix}-company-name" value="${escapeHtml(defaultCompanyName)}" placeholder="e.g. Royal Travels &amp; Fleet Pvt. Ltd." required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-business-type">Business Type</label>
          <div class="input-box">
            <select id="${prefix}-business-type" style="width:100%; border:none; background:transparent; font-size:13.5px; font-weight:600; color:#0F172A; outline:none;">
              ${typeOptionsHtml}
            </select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-fleet-size">Fleet Size (Total Vehicles)</label>
          <div class="input-box">
            <input type="number" id="${prefix}-fleet-size" value="${escapeHtml(defaultFleetSize)}" placeholder="e.g. 12" min="0" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-website">Website / Booking URL (Optional)</label>
          <div class="input-box">
            <input type="text" id="${prefix}-website" value="${escapeHtml(defaultWebsite)}" placeholder="www.youragency.com" />
          </div>
        </div>
      </div>
    </div>

    <!-- 2. Owner Details -->
    <div style="${sectionCardStyle}">
      ${sectionTitle('2', 'Owner Details', '#7C3AED')}
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px;">
        <div class="field-group">
          <label class="field-label" for="${prefix}-owner-name">Owner Full Name *</label>
          <div class="input-box">
            <input type="text" id="${prefix}-owner-name" value="${escapeHtml(defaultOwnerName)}" placeholder="Enter owner / proprietor full name" required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-owner-designation">Designation / Role</label>
          <div class="input-box">
            <input type="text" id="${prefix}-owner-designation" value="${escapeHtml(defaultOwnerDesignation)}" placeholder="Proprietor / Managing Director" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-owner-phone">Owner Mobile Number</label>
          <div class="input-box">
            <input type="tel" id="${prefix}-owner-phone" value="${escapeHtml(defaultOwnerPhone)}" placeholder="10-digit mobile number" />
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Office Address -->
    <div style="${sectionCardStyle}">
      ${sectionTitle('3', 'Office Address', '#0284C7')}
      <div class="field-group" style="margin-bottom:12px;">
        <label class="field-label" for="${prefix}-company-address">Office Street Address *</label>
        <div class="input-box">
          <input type="text" id="${prefix}-company-address" value="${escapeHtml(defaultAddress)}" placeholder="Shop / Office No., Building, Street, Area" required />
        </div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px;">
        <div class="field-group">
          <label class="field-label" for="${prefix}-city">City *</label>
          <div class="input-box">
            <input type="text" id="${prefix}-city" value="${escapeHtml(defaultCity)}" placeholder="e.g. Hyderabad" required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-state">State *</label>
          <div class="input-box">
            <input type="text" id="${prefix}-state" value="${escapeHtml(defaultState)}" placeholder="e.g. Telangana" required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-pincode">Pincode</label>
          <div class="input-box">
            <input type="text" id="${prefix}-pincode" value="${escapeHtml(defaultPincode)}" placeholder="6-digit PIN code" maxlength="6" />
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Contact Details -->
    <div style="${sectionCardStyle}">
      ${sectionTitle('4', 'Contact Details', '#059669')}
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px;">
        <div class="field-group">
          <label class="field-label" for="${prefix}-mobile-number">Primary Contact Number *</label>
          <div class="input-box">
            <input type="tel" id="${prefix}-mobile-number" value="${escapeHtml(defaultMobile)}" placeholder="10-digit mobile number" required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-alternate-phone">Alternate / Office Phone</label>
          <div class="input-box">
            <input type="tel" id="${prefix}-alternate-phone" value="${escapeHtml(defaultAltPhone)}" placeholder="Optional landline or mobile" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-business-email">Business Email Address *</label>
          <div class="input-box">
            <input type="email" id="${prefix}-business-email" value="${escapeHtml(defaultBusinessEmail)}" placeholder="bookings@youragency.com" required />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-whatsapp-number">WhatsApp / Booking Desk Number</label>
          <div class="input-box">
            <input type="tel" id="${prefix}-whatsapp-number" value="${escapeHtml(defaultWhatsapp)}" placeholder="Optional WhatsApp support number" />
          </div>
        </div>
      </div>
    </div>

    <!-- 5. GST Details -->
    <div style="${sectionCardStyle}">
      ${sectionTitle('5', 'GST Details', '#D97706')}
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px; margin-bottom:12px;">
        <div class="field-group">
          <label class="field-label" for="${prefix}-gstin">GSTIN / Tax Number (Optional)</label>
          <div class="input-box">
            <input type="text" id="${prefix}-gstin" value="${escapeHtml(defaultGstin)}" placeholder="Leave blank if not GST registered" maxlength="15" style="text-transform:uppercase;" />
          </div>
          <div style="font-size:11px; color:#64748B; margin-top:4px;">Shown on invoices &amp; PDFs only when entered here.</div>
        </div>
        <div class="field-group">
          <label class="field-label" for="${prefix}-pan-number">PAN Number (Optional)</label>
          <div class="input-box">
            <input type="text" id="${prefix}-pan-number" value="${escapeHtml(defaultPan)}" placeholder="e.g. AABCU9603R" maxlength="10" style="text-transform:uppercase;" />
          </div>
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" style="margin-bottom:6px;">Default Passenger Transport GST Slab</label>
        <input type="hidden" id="${prefix}-gst-slab" value="${currentGstRate}" />
        <div id="${prefix}-gst-tabs-holder" style="display:flex; gap:8px; flex-wrap:wrap;">
          ${gstTabsHtml}
        </div>
      </div>
    </div>

    <!-- 6. Invoice Prefix & 7. Company Logo side-by-side -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:12px;">
      <div style="${sectionCardStyle} margin-bottom:0;">
        ${sectionTitle('6', 'Invoice Prefix', '#2563EB')}
        <div class="field-group">
          <label class="field-label" for="${prefix}-invoice-prefix">Invoice Prefix *</label>
          <div class="input-box">
            <input type="text" id="${prefix}-invoice-prefix" value="${escapeHtml(defaultPrefix)}" placeholder="e.g. INV, RT, STC" maxlength="10" style="text-transform:uppercase; font-weight:700;" oninput="updateInvoicePrefixPreview('${prefix}')" required />
          </div>
        </div>
        <div style="margin-top:10px; padding:10px 12px; border-radius:10px; background:#EFF6FF; border:1px solid #BFDBFE; display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span style="font-size:11.5px; color:#475569; font-weight:600;">Live Invoice Format</span>
          <span id="${prefix}-invoice-preview" style="font-size:13px; font-weight:800; color:#1D4ED8;">${escapeHtml(defaultPrefix)}-${currentYear}-1001</span>
        </div>
      </div>

      <div style="${sectionCardStyle} margin-bottom:0;">
        ${sectionTitle('7', 'Company Logo', '#0D9488')}
        <input type="hidden" id="${prefix}-logo-data" value="${escapeHtml(defaultLogo)}" />
        <div style="display:flex; align-items:center; gap:14px;">
          <div id="${prefix}-logo-preview" style="width:72px; height:72px; min-width:72px; border-radius:14px; background:#F0FDFA; border:1.5px solid #99F6E4; display:flex; align-items:center; justify-content:center; overflow:hidden;">
            ${defaultLogo
              ? `<img src="${defaultLogo}" alt="Company Logo" style="width:100%;height:100%;object-fit:cover;border-radius:12px;display:block;" />`
              : `<div style="text-align:center;color:#0F766E;font-size:11px;font-weight:700;">&#128247;<br/>Logo</div>`}
          </div>
          <div style="flex:1;">
            <div style="font-size:12px; color:#475569; margin-bottom:8px;">Upload your travel agency logo (PNG / JPG) for invoices &amp; profile.</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <label for="${prefix}-logo-file" style="display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border-radius:10px; background:#0D9488; color:#FFFFFF; font-size:12px; font-weight:800; cursor:pointer;">
                &#8682; ${defaultLogo ? 'Change Logo' : 'Upload Logo'}
              </label>
              <input type="file" id="${prefix}-logo-file" accept="image/*" style="display:none;" onchange="handleCompanyLogoUpload('${prefix}', this)" />
              <button type="button" id="${prefix}-logo-remove-btn" onclick="removeCompanyLogo('${prefix}')" style="display:${defaultLogo ? 'inline-flex' : 'none'}; align-items:center; gap:4px; padding:8px 10px; border-radius:10px; background:#FEF2F2; border:1px solid #FECACA; color:#DC2626; font-size:12px; font-weight:700; cursor:pointer;">Remove</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function selectSettingsGstTab(rate) {
  selectRegistrationGstRate('set', rate);
}

function openSettingsForm() {
  closeModal();
  state.selectedSection = 'SYSTEM_SETTINGS';
  renderApp();
  const card = document.getElementById('settings-travel-company-reg-card');
  if (card && typeof card.scrollIntoView === 'function') {
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderSettingsSection() {
  const header = renderModuleHeader('System Settings & User Roles', 'Travel Company Registration', 'openSettingsForm()');
  const reg = state.companyRegistration || {};
  const currentRate = Number(state.settings.defaultGstPercent) || 0;
  const displayCompanyName = getResolvedCompanyName();
  const displayGstin = getConfiguredAgencyGstin();
  const displayPrefix = (reg.invoicePrefix || 'INV').toUpperCase();
  const settingsErrorHtml = state.settingsFormError
    ? `<div class="sub-gate-alert" style="margin-top:10px;">${escapeHtml(state.settingsFormError)}</div>`
    : '';
  const settingsSavedHtml = state.settingsSavedMessage
    ? `<div style="margin-top:10px; padding:10px 14px; border-radius:10px; background:#ECFDF5; border:1px solid #A7F3D0; color:#047857; font-size:12.5px; font-weight:800;">&#9989; ${escapeHtml(state.settingsSavedMessage)}</div>`
    : '';

  const logoThumb = reg.companyLogoDataUrl && reg.companyLogoDataUrl.startsWith('data:image/')
    ? `<img src="${reg.companyLogoDataUrl}" alt="Company Logo" style="width:46px;height:46px;border-radius:12px;object-fit:cover;border:2px solid rgba(255,255,255,0.65);background:#FFFFFF;" />`
    : `<div style="width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,0.18);display:flex;align-items:center;justify-content:center;font-size:22px;">&#127970;</div>`;

  const travelCompanyFormCard = `
    <div id="settings-travel-company-reg-card" class="inline-webpage-form-card" style="margin-bottom:16px;">
      <div class="modal-wave-header">
        <div style="display:flex; align-items:center; gap:12px;">
          ${logoThumb}
          <div>
            <div class="modal-badge-pill">TRAVEL COMPANY REGISTRATION FORM</div>
            <div class="modal-title">${escapeHtml(displayCompanyName || 'Travel Company Registration')}</div>
            <div style="font-size:12px; color:rgba(255,255,255,0.88); margin-top:2px;">
              Active Account: ${escapeHtml(state.activeEmail)} &bull; Invoice Prefix: ${escapeHtml(displayPrefix)}${displayGstin ? ' &bull; GSTIN: ' + escapeHtml(displayGstin) : ''} &bull; Default GST: ${currentRate}%
            </div>
          </div>
        </div>
        <div>
          <span class="status-badge green" style="background:rgba(255,255,255,0.2); color:#FFFFFF; border:1px solid rgba(255,255,255,0.35);">${state.companyRegistration ? 'REGISTERED' : 'SETUP PROFILE'}</span>
        </div>
      </div>
      <form id="settings-company-registration-form" autocomplete="off" onsubmit="saveSystemSettings(event)">
        <div class="modal-body-scroll">
          ${renderTravelCompanyRegistrationSectionsHtml('set', reg, currentRate)}
          ${settingsErrorHtml}
          ${settingsSavedHtml}
        </div>
        <div class="modal-footer-bar">
          <button type="submit" id="save-settings-company-reg-btn" class="btn-save-green">&#128190; Save Travel Company Registration</button>
          <button type="button" class="btn-outlined danger" style="justify-content:center; height:42px;" onclick="signOutAccount()">Sign Out (${escapeHtml(state.activeEmail)})</button>
        </div>
      </form>
    </div>
  `;

  const isCloudSynced = Boolean(state.cloudMode && state.cloudUid);
  const syncCardHtml = `
    <div class="inline-webpage-form-card" style="margin-bottom:16px; border:1px solid ${isCloudSynced ? '#86EFAC' : '#FCD34D'};">
      <div style="padding:14px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; background:${isCloudSynced ? '#F0FDF4' : '#FFFBEB'}; border-radius:16px;">
        <div>
          <div style="font-size:13.5px; font-weight:800; color:${isCloudSynced ? '#166534' : '#92400E'};">
            ${isCloudSynced ? '&#9989; Two-Way Real-Time Cloud Sync Active (Chrome &#8596; Android)' : '&#9888;&#65039; Local Browser Mode — Connect Google Account for Android &#8596; Chrome Sync'}
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">
            ${isCloudSynced
              ? `Connected Google Account: ${escapeHtml(state.activeEmail)} &bull; All Bookings, Customers, Drivers, Vehicles, Leads, Payments, Trip Expenses &amp; Company Profile sync live.`
              : 'Sign in with the same Google account used on the FleetCRM Android app to sync all existing records automatically without duplicates.'}
          </div>
        </div>
        ${isCloudSynced
          ? `<span class="status-badge green" style="padding:6px 12px;">LIVE SYNCED</span>`
          : `<button type="button" class="btn-save-green" onclick="connectGoogleCloudSyncFromApp()">Connect Google Cloud Sync</button>`}
      </div>
    </div>
  `;

  return header + syncCardHtml + travelCompanyFormCard + renderUserRolesCardHtml();
}

function saveSystemSettings(e) {
  e.preventDefault();
  const collected = collectTravelCompanyRegistrationFromDom('set');
  if (collected.error) {
    state.settingsFormError = collected.error;
    state.settingsSavedMessage = '';
    renderApp();
    return;
  }
  const data = collected.data;
  state.settingsFormError = '';
  state.settingsSavedMessage = 'Travel Company Registration saved successfully!';
  state.settings.agencyName = data.companyName;
  state.settings.agencyGstin = data.gstin;
  state.settings.defaultGstPercent = data.defaultGstPercent;
  state.companyRegistration = {
    ...(state.companyRegistration || {}),
    ...data,
    registeredAt: (state.companyRegistration && state.companyRegistration.registeredAt) || Date.now()
  };
  state.activeFormGstRate = data.defaultGstPercent;
  state.isFormOpen = false;
  saveUserData();
  renderApp();
}

/* ==========================================================================
   DOWNLOAD HANDLERS FOR ALL FORMS & ANDROID-FORMAT DOCUMENTS
   ========================================================================== */
function collectBookingDraftFromDom(prefix = 'bk') {
  recalcBookingGst(prefix);
  const base = Math.max(0, Number(document.getElementById(`${prefix}-base`)?.value) || 0);
  const toll = Math.max(0, Number(document.getElementById(`${prefix}-toll`)?.value) || 0);
  const parking = Math.max(0, Number(document.getElementById(`${prefix}-parking`)?.value) || 0);
  const gstPercent = Math.max(0, Number(document.getElementById(`${prefix}-gst-percent`)?.value) || 0);
  const gst = Math.max(0, Number(document.getElementById(`${prefix}-gst`)?.value) || Math.round((base * gstPercent) / 100));
  const total = base + toll + parking + gst;

  let driverName = document.getElementById(`${prefix}-driver`)?.value.trim() || '';
  let driverPhone = document.getElementById(`${prefix}-driver-phone`)?.value.trim() || '';
  let vehNo = document.getElementById(`${prefix}-veh-no`)?.value.trim() || '';
  if (!driverName && state.drivers && state.drivers.length > 0) {
    const availDriver = state.drivers.find(d => d.status !== 'On Trip') || state.drivers[0];
    if (availDriver) {
      driverName = availDriver.name || '';
      driverPhone = driverPhone || availDriver.phone || '';
      vehNo = vehNo || availDriver.assignedVehicle || '';
    }
  }

  return {
    id: state.editingBookingId || ('bk_' + Date.now()),
    customerName: document.getElementById(`${prefix}-customer`)?.value.trim() || 'Passenger',
    companyName: document.getElementById(`${prefix}-company`)?.value.trim() || '',
    customerAddress: document.getElementById(`${prefix}-address`)?.value.trim() || '',
    customerPhone: document.getElementById(`${prefix}-phone`)?.value.trim() || '',
    tripDate: isoDateToDdMmYyyy(document.getElementById(`${prefix}-date`)?.value.trim()) || todayDdMmYyyy(),
    pickupLocation: document.getElementById(`${prefix}-pickup`)?.value.trim() || 'Vijayawada',
    dropLocation: document.getElementById(`${prefix}-drop`)?.value.trim() || 'Destination',
    tripPackage: document.getElementById(`${prefix}-trip-package`)?.value || 'One-Way Cab',
    distanceKm: Number(document.getElementById(`${prefix}-distance`)?.value) || 0,
    vehicleCategory: document.getElementById(`${prefix}-category`)?.value || 'Sedan',
    vehicleModel: document.getElementById(`${prefix}-veh-model`)?.value.trim() || 'Swift Dzire / Amaze / Aura',
    vehicleNumber: vehNo,
    driverName: driverName,
    driverPhone: driverPhone,
    baseAmount: base,
    tollCharges: toll,
    parkingCharges: parking,
    gstPercent: gstPercent,
    gstAmount: gst,
    totalAmount: total,
    expenseAmount: Math.max(0, Number(document.getElementById(`${prefix}-exp-fuel`)?.value) || 0)
      + Math.max(0, Number(document.getElementById(`${prefix}-exp-bata`)?.value) || 0)
      + Math.max(0, Number(document.getElementById(`${prefix}-exp-toll`)?.value) || 0)
      + Math.max(0, Number(document.getElementById(`${prefix}-exp-parking`)?.value) || 0)
      + Math.max(0, Number(document.getElementById(`${prefix}-exp-other`)?.value) || 0),
    fuelExpense: Math.max(0, Number(document.getElementById(`${prefix}-exp-fuel`)?.value) || 0),
    driverBata: Math.max(0, Number(document.getElementById(`${prefix}-exp-bata`)?.value) || 0),
    tollExpense: Math.max(0, Number(document.getElementById(`${prefix}-exp-toll`)?.value) || 0),
    parkingExpense: Math.max(0, Number(document.getElementById(`${prefix}-exp-parking`)?.value) || 0),
    otherExpense: Math.max(0, Number(document.getElementById(`${prefix}-exp-other`)?.value) || 0),
    paymentStatus: document.getElementById(`${prefix}-pay-status`)?.value || 'Paid',
    paymentChannel: document.getElementById(`${prefix}-pay-channel`)?.value || 'UPI'
  };
}

function buildGenericAndroidSheetHtml(badgeText, docTitle, docSub, rowsArray, footerRightLabel = '') {
  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();
  const rowsHtml = rowsArray.map((r, i) => `
    <tr>
      <td style="text-align:center; width:48px; color:#475569;">${i + 1}</td>
      <td><div class="ati-desc-main">${r.label}</div></td>
      <td style="text-align:right; font-weight:800;">${r.value}</td>
    </tr>
  `).join('');

  return `
    <div class="android-tax-invoice-sheet">
      <div class="ati-header-banner">
        <div class="ati-header-left">
          <div class="ati-logo-box">${getTaxiInvoiceLogoSvg()}</div>
          <div>
            <div class="ati-agency-name">${escapeHtml(displayAgency.toUpperCase())}</div>
            ${displayGstin ? `<div class="ati-agency-sub">GSTIN: ${escapeHtml(displayGstin)}</div>` : ''}
            <div class="ati-agency-sub">${docSub}</div>
          </div>
        </div>
        <div class="ati-header-right">
          <span class="ati-yellow-badge">${badgeText}</span>
          <div class="ati-inv-no">${docTitle}</div>
          <div class="ati-inv-date">Date: ${todayDdMmYyyy()}</div>
        </div>
      </div>
      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr>
              <th style="text-align:center; width:48px;">S.NO</th>
              <th>FIELD / PARTICULAR</th>
              <th style="text-align:right;">DETAILS / VALUE</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function downloadFormEntry(formType, prefix = '') {
  if (formType === 'booking' || formType === 'invoice') {
    const isInvoiceDoc = formType === 'invoice';
    const draft = collectBookingDraftFromDom(prefix || 'bk');
    const invNo = buildInvoiceNumber(draft);
    const safeName = (draft.customerName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_');
    const sheetHtml = renderAndroidInvoiceSheetHtml(draft, isInvoiceDoc);
    const titlePrefix = isInvoiceDoc ? `Tax Invoice ${invNo}` : `Booking Summary ${invNo}`;
    const filePrefix = isInvoiceDoc ? `${invNo}_${safeName}.html` : `Booking_${invNo}_${safeName}.html`;
    triggerStandaloneDocDownload(filePrefix, titlePrefix, sheetHtml);
    openPreviewSheetModal(`${isInvoiceDoc ? 'Invoice' : 'Booking'} ${invNo} Ready`, sheetHtml, filePrefix);
    showStatusBanner(`Downloaded ${isInvoiceDoc ? 'Invoice' : 'Booking Summary'} ${invNo} for ${draft.customerName}`);
    return;
  }

  if (formType === 'vehicle') {
    const p = prefix || 'vh';
    const reg = document.getElementById(`${p}-reg`)?.value.trim() || 'N/A';
    const model = document.getElementById(`${p}-model`)?.value.trim() || 'Vehicle';
    const rows = [
      { label: 'Registration Plate No.', value: reg },
      { label: 'Vehicle Make & Model', value: model },
      { label: 'Manufacturing Year', value: document.getElementById(`${p}-year`)?.value.trim() || 'N/A' },
      { label: 'Fleet Category', value: document.getElementById(`${p}-category`)?.value || 'Sedan' },
      { label: 'Running Odometer (KM)', value: (document.getElementById(`${p}-run-km`)?.value || '0') + ' KM' },
      { label: 'Present Service Date & KM', value: `${isoDateToDdMmYyyy(document.getElementById(`${p}-srv-date`)?.value) || 'N/A'} (${document.getElementById(`${p}-srv-km`)?.value || '0'} KM)` },
      { label: 'Next Service Date & KM', value: `${isoDateToDdMmYyyy(document.getElementById(`${p}-next-date`)?.value) || 'N/A'} (${document.getElementById(`${p}-next-km`)?.value || '0'} KM)` },
      { label: 'Service / Maintenance Cost', value: formatRsDecimal(document.getElementById(`${p}-cost`)?.value || 0) },
      { label: 'Insurance Details & Expiry', value: `${document.getElementById(`${p}-ins`)?.value || 'N/A'} (Exp: ${isoDateToDdMmYyyy(document.getElementById(`${p}-ins-exp`)?.value) || 'N/A'})` },
      { label: 'Fitness & Pollution Expiry', value: `FC: ${isoDateToDdMmYyyy(document.getElementById(`${p}-fit-exp`)?.value) || 'N/A'} | PUC: ${isoDateToDdMmYyyy(document.getElementById(`${p}-pol-exp`)?.value) || 'N/A'}` },
      { label: 'Next Service Note', value: document.getElementById(`${p}-next-note`)?.value.trim() || 'None' }
    ];
    const sheetHtml = buildGenericAndroidSheetHtml('VEHICLE & MAINTENANCE', `${model} (${reg})`, 'Fleet Vehicle & Maintenance Record', rows);
    triggerStandaloneDocDownload(`Vehicle_${reg.replace(/[^a-zA-Z0-9]/g, '_')}.html`, `Vehicle Record - ${reg}`, sheetHtml);
    openPreviewSheetModal(`Vehicle Sheet — ${reg}`, sheetHtml, `Vehicle_${reg}.html`);
    return;
  }

  if (formType === 'lead') {
    const p = prefix || 'ld';
    const client = document.getElementById(`${p}-name`)?.value.trim() || 'Prospective Client';
    const quote = Number(document.getElementById(`${p}-quote`)?.value) || 0;
    const pickup = document.getElementById(`${p}-pickup`)?.value.trim() || 'N/A';
    const drop = document.getElementById(`${p}-drop`)?.value.trim() || 'N/A';
    const rows = [
      { label: 'Customer / Lead Name', value: client },
      { label: 'Mobile / WhatsApp Number', value: document.getElementById(`${p}-phone`)?.value.trim() || 'N/A' },
      { label: 'Customer Address', value: document.getElementById(`${p}-address`)?.value.trim() || 'N/A' },
      { label: 'Email Address', value: document.getElementById(`${p}-email`)?.value.trim() || 'N/A' },
      { label: 'Service / Trip Type', value: document.getElementById(`${p}-trip-type`)?.value || 'One-Way Cab' },
      { label: 'Vehicle Preference', value: document.getElementById(`${p}-vehicle-pref`)?.value || 'AC Sedan' },
      { label: 'Pickup Location / City', value: pickup },
      { label: 'Drop-off Destination', value: drop },
      { label: 'Travel Date & Time', value: `${isoDateToDdMmYyyy(document.getElementById(`${p}-travel-date`)?.value) || todayDdMmYyyy()} ${formatPickupTime12h(document.getElementById(`${p}-travel-time`)?.value || '09:00')}` },
      { label: 'Lead Status & Priority', value: `${document.getElementById(`${p}-status`)?.value || 'New'} | Priority: ${document.getElementById(`${p}-priority`)?.value || 'Medium'} | Pax: ${document.getElementById(`${p}-passengers`)?.value || '1'}` },
      { label: 'Customer Requirements & Notes', value: document.getElementById(`${p}-notes`)?.value.trim() || 'None' },
      { label: 'Referral / Lead Source', value: document.getElementById(`${p}-source`)?.value || 'Direct Phone Call' },
      { label: 'Referrer Name & Contact', value: `${document.getElementById(`${p}-referrer-name`)?.value.trim() || 'N/A'} (${document.getElementById(`${p}-referrer-phone`)?.value.trim() || 'N/A'})` },
      { label: 'Referrer Organization / Agency', value: document.getElementById(`${p}-referrer-org`)?.value.trim() || 'N/A' },
      { label: 'Referral Commission & Status', value: `${document.getElementById(`${p}-commission`)?.value.trim() || 'None'} (${document.getElementById(`${p}-commission-status`)?.value || 'None'})` },
      { label: 'Reference Notes', value: document.getElementById(`${p}-ref-notes`)?.value.trim() || 'None' },
      { label: 'Estimated / Quoted Fare', value: formatRsDecimal(quote) },
      { label: 'Amount in Words', value: amountToIndianWords(quote) }
    ];
    const sheetHtml = buildGenericAndroidSheetHtml('CUSTOMER LEAD & REFERRAL SHEET', `Lead — ${client}`, 'Customer Lead Information & Attribution Reference', rows);
    triggerStandaloneDocDownload(`Lead_Entry_${client.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`, `Lead Entry - ${client}`, sheetHtml);
    openPreviewSheetModal(`Customer Lead — ${client}`, sheetHtml, `Lead_Entry_${client}.pdf`);
    return;
  }

  if (formType === 'driver') {
    const p = prefix || 'dr';
    const dName = document.getElementById(`${p}-name`)?.value.trim() || 'Driver';
    const draftDriver = {
      id: state.editingDriverId || 'draft',
      name: dName,
      phone: document.getElementById(`${p}-phone`)?.value.trim() || 'N/A',
      address: document.getElementById(`${p}-address`)?.value.trim() || 'N/A',
      licenseNumber: document.getElementById(`${p}-lic`)?.value.trim() || 'N/A',
      aadharNumber: document.getElementById(`${p}-aadhar`)?.value.trim() || 'N/A',
      assignedVehicle: document.getElementById(`${p}-veh`)?.value.trim() || 'Unassigned',
      vehicleCategory: 'Sedan',
      status: 'Available'
    };
    const draftDocs = Array.isArray(state.driverFormDraftDocs) ? state.driverFormDraftDocs : [];
    const sheetHtml = buildDriverPdfSheetHtml(draftDriver, draftDocs, getDriverCodeLabel(draftDriver));
    triggerStandaloneDocDownload(`Driver_${dName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`, `Driver Sheet - ${dName}`, sheetHtml);
    openPreviewSheetModal(`Driver Record — ${dName}`, sheetHtml, `Driver_${dName}.pdf`);
    return;
  }

  if (formType === 'customer') {
    const p = prefix || 'cu';
    const cName = document.getElementById(`${p}-name`)?.value.trim() || 'Customer';
    const rows = [
      { label: 'Customer Name', value: cName },
      { label: 'Mobile Number', value: document.getElementById(`${p}-phone`)?.value.trim() || 'N/A' },
      { label: 'Company Name', value: document.getElementById(`${p}-company`)?.value.trim() || 'N/A' },
      { label: 'Customer Address', value: document.getElementById(`${p}-address`)?.value.trim() || 'N/A' }
    ];
    const sheetHtml = buildGenericAndroidSheetHtml('CUSTOMER DATA PROFILE', cName, 'Saved Customer Account Profile', rows);
    triggerStandaloneDocDownload(`Customer_${cName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`, `Customer Profile - ${cName}`, sheetHtml);
    openPreviewSheetModal(`Customer Profile — ${cName}`, sheetHtml, `Customer_${cName}.pdf`);
    return;
  }

  if (formType === 'settings') {
    const aName = document.getElementById('set-agency-name')?.value.trim() || state.settings.agencyName || 'APEX CABS';
    const aGstin = (document.getElementById('set-agency-gstin')?.value.trim() || getConfiguredAgencyGstin()).toUpperCase();
    const aSlab = document.getElementById('set-gst-slab')?.value || state.settings.defaultGstPercent || 0;
    const rows = [
      { label: 'Travel Agency / Company Name', value: escapeHtml(aName) },
      ...(aGstin ? [{ label: 'Company GSTIN', value: escapeHtml(aGstin) }] : []),
      { label: 'Default Passenger Transport GST Slab', value: `${aSlab}% GST` },
      { label: 'Registered Admin Account', value: `${escapeHtml(state.activeEmail)}` }
    ];
    const sheetHtml = buildGenericAndroidSheetHtml('SYSTEM CONFIGURATION', aName, 'Agency & GST Tariff Configuration', rows);
    triggerStandaloneDocDownload(`Agency_Settings_${aName.replace(/[^a-zA-Z0-9]/g, '_')}.html`, `Agency Settings - ${aName}`, sheetHtml);
    openPreviewSheetModal(`Agency Settings — ${aName}`, sheetHtml, `Agency_Settings.html`);
  }
}

function downloadBookingInvoiceDoc(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  if (!b) return;
  const invNo = buildInvoiceNumber(b);
  const safeName = (b.customerName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_');
  const sheetHtml = renderAndroidInvoiceSheetHtml(b);
  triggerStandaloneDocDownload(`${invNo}_${safeName}.html`, `Tax Invoice ${invNo}`, sheetHtml, {
    bookingRef: String(b.id),
    fileKey: `booking-invoice-pdf:${b.id}`
  });
  showStatusBanner(`Downloaded Tax Invoice ${invNo} (${b.customerName})`);
}

function downloadSingleVehicleDoc(vehId) {
  const v = state.vehicles.find(x => x.id === vehId);
  if (!v) return;
  const rows = [
    { label: 'Registration Plate No.', value: v.registrationNumber || 'N/A' },
    { label: 'Vehicle Make & Model', value: v.modelName || 'N/A' },
    { label: 'Manufacturing Year', value: v.manufacturingYear || 'N/A' },
    { label: 'Fleet Category', value: v.category || 'Sedan' },
    { label: 'Present Running Odometer', value: `${v.presentRunningKilometers || 0} KM` },
    { label: 'Present Service Date & KM', value: `${v.serviceDate || 'N/A'} (${v.serviceKilometers || 0} KM)` },
    { label: 'Next Service Date & KM', value: `${v.nextServiceDate || 'N/A'} (${v.nextServiceKilometers || 0} KM)` },
    { label: 'Maintenance / Service Cost', value: formatRsDecimal(v.maintenanceCost || 0) },
    { label: 'Insurance Details & Expiry', value: `${v.insuranceDetails || 'N/A'} (Exp: ${v.insuranceExpiryDate || 'N/A'})` },
    { label: 'Fitness & Pollution Expiry', value: `FC: ${v.fitnessExpiryDate || 'N/A'} | PUC: ${v.pollutionExpiryDate || 'N/A'}` },
    { label: 'Next Service Note', value: v.partsChanged || 'Not specified' }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('VEHICLE & MAINTENANCE', `${v.modelName} (${v.registrationNumber})`, 'Fleet Vehicle & Service Record', rows);
  triggerStandaloneDocDownload(`Vehicle_${v.registrationNumber}.html`, `Vehicle - ${v.registrationNumber}`, sheetHtml);
  openPreviewSheetModal(`Vehicle Sheet — ${v.registrationNumber}`, sheetHtml, `Vehicle_${v.registrationNumber}.html`);
}

function downloadSingleLeadDoc(leadId) {
  const l = state.leads.find(x => x.id === leadId);
  if (!l) return;
  const rows = [
    { label: 'Customer / Lead Name', value: l.clientName || 'N/A' },
    { label: 'Mobile / WhatsApp Number', value: l.clientPhone || 'N/A' },
    { label: 'Email Address', value: l.clientEmail || 'N/A' },
    { label: 'Service / Trip Type', value: l.tripType || 'One-Way Cab' },
    { label: 'Vehicle Preference', value: l.preferredCategory || 'AC Sedan' },
    { label: 'Pickup Location / City', value: l.pickupLocation || 'N/A' },
    { label: 'Drop-off Destination', value: l.dropLocation || 'N/A' },
    { label: 'Travel Date & Time', value: l.travelDateTime || 'N/A' },
    { label: 'Lead Status & Priority', value: `${l.status || 'New'} | Priority: ${l.priority || 'Medium'} | Pax: ${l.passengersCount || 1}` },
    { label: 'Customer Requirements & Notes', value: l.tripNotes || 'None' },
    { label: 'Referral / Lead Source', value: l.source || 'Direct Phone Call' },
    { label: 'Referrer Name & Contact', value: `${l.referrerName || 'N/A'} (${l.referrerPhone || 'N/A'})` },
    { label: 'Referrer Organization / Agency', value: l.referrerOrganization || 'N/A' },
    { label: 'Referral Commission & Status', value: `${l.referralCommission || 'None'} (${l.commissionStatus || 'None'})` },
    { label: 'Reference Notes', value: l.referenceNotes || 'None' },
    { label: 'Estimated / Quoted Fare', value: formatRsDecimal(l.quotedAmount || 0) },
    { label: 'Amount in Words', value: amountToIndianWords(l.quotedAmount || 0) }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('CUSTOMER LEAD & REFERRAL SHEET', `Lead — ${l.clientName}`, 'Customer Lead Information & Attribution Reference', rows);
  triggerStandaloneDocDownload(`Lead_Entry_${l.clientName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`, `Lead Entry - ${l.clientName}`, sheetHtml);
  openPreviewSheetModal(`Customer Lead — ${l.clientName}`, sheetHtml, `Lead_Entry_${l.clientName}.pdf`);
}

function buildDriverPdfSheetHtml(driverObj, docsList, codeLabel) {
  const d = driverObj || {};
  const docs = Array.isArray(docsList) ? docsList : [];
  const findDoc = key => docs.find(item => item.docKey === key) || null;
  const selfie = findDoc('SELFIE');
  const dl = findDoc('DL');
  const aadhar = findDoc('AADHAR');
  const badge = findDoc('BADGE');

  const formatDocRow = (docItem, extraPrefix = '') => {
    if (!docItem) return `${extraPrefix ? extraPrefix + ' | ' : ''}Not Uploaded`;
    const parts = [];
    if (extraPrefix) parts.push(extraPrefix);
    parts.push(`Uploaded (${docItem.fileName || 'File'})`);
    if (docItem.uploadedAt) parts.push(docItem.uploadedAt);
    return parts.join(' • ');
  };

  const rows = [
    { label: 'Driver ID & Name', value: `${escapeHtml(codeLabel || 'DRV001')} — ${escapeHtml(d.name || 'N/A')}` },
    { label: 'Driver Mobile & Status', value: `${escapeHtml(d.phone || 'N/A')} (${escapeHtml(d.status || 'Available')})` },
    { label: 'Residential Address', value: escapeHtml(d.address || 'N/A') },
    { label: 'Assigned Vehicle', value: `${escapeHtml(d.assignedVehicle || 'Unassigned')}${d.vehicleCategory ? ` (${escapeHtml(d.vehicleCategory)})` : ''}` },
    { label: 'Driver Selfie / Photo', value: escapeHtml(formatDocRow(selfie)) },
    { label: 'Driving License (DL)', value: escapeHtml(formatDocRow(dl, d.licenseNumber ? `DL: ${d.licenseNumber}` : '')) },
    { label: 'Aadhar Card', value: escapeHtml(formatDocRow(aadhar, d.aadharNumber ? `No: ${d.aadharNumber}` : '')) },
    { label: 'Police Verification / Badge', value: escapeHtml(formatDocRow(badge)) }
  ];

  const baseSheet = buildGenericAndroidSheetHtml('DRIVER ROSTER & DOCUMENTS', d.name || 'Driver', 'Driver Verification, Duty Roster & Uploaded Documents', rows, d.name || '');

  const docCardsHtml = DRIVER_DOC_UPLOAD_TYPES.map(slotMeta => {
    const docItem = findDoc(slotMeta.key);
    const statusLabel = docItem ? 'Uploaded' : 'Pending';
    const subInfo = slotMeta.key === 'DL'
      ? `DL No: ${d.licenseNumber || 'N/A'} | ${d.name || 'Driver'}`
      : slotMeta.key === 'AADHAR'
      ? `Aadhar No: ${d.aadharNumber || 'N/A'} | ${d.name || 'Driver'}`
      : slotMeta.key === 'SELFIE'
      ? `Driver Photo | ${d.name || 'Driver'}`
      : `Verification | ${d.name || 'Driver'}`;
    const fileLabel = docItem ? `${docItem.fileName || 'Document'}${docItem.uploadedAt ? ' (' + docItem.uploadedAt + ')' : ''}` : '';
    const previewHtml = docItem && docItem.dataUrl && String(docItem.dataUrl).startsWith('data:image/')
      ? `<img src="${docItem.dataUrl}" alt="${escapeHtml(slotMeta.label)}" />`
      : renderDriverDocCardGraphicHtml(d, slotMeta, docItem, false);

    return `
      <div class="ati-driver-doc-card" data-doc-title="${escapeHtml(slotMeta.label)}" data-doc-status="${statusLabel}" data-doc-file="${escapeHtml(fileLabel)}" data-doc-sub="${escapeHtml(subInfo)}">
        <div class="ati-driver-doc-card-head">
          <span>${escapeHtml(slotMeta.label)}</span>
          <span class="ati-driver-doc-status ${docItem ? '' : 'pending'}">${docItem ? '&#10003; Uploaded' : 'Pending'}</span>
        </div>
        <div class="ati-driver-doc-preview">
          ${previewHtml}
        </div>
        <div style="font-size:11px; font-weight:700; color:#475569;">${escapeHtml(fileLabel || subInfo)}</div>
      </div>
    `;
  }).join('');

  const docsGalleryBlock = `
    <div class="ati-driver-docs-section">
      <div class="ati-driver-docs-title">UPLOADED DRIVER DOCUMENTS (${docs.length} ATTACHED)</div>
      <div class="ati-driver-docs-grid">
        ${docCardsHtml}
      </div>
    </div>
  `;

  return baseSheet.replace(/<\/div>\s*$/, docsGalleryBlock + '\n</div>');
}

function downloadSingleDriverDoc(drvId) {
  const d = state.drivers.find(x => x.id === drvId);
  if (!d) return;
  const docsList = getDriverDocsListWeb(d);
  const codeLabel = getDriverCodeLabel(d);
  const sheetHtml = buildDriverPdfSheetHtml(d, docsList, codeLabel);
  const safeFile = `Driver_${(d.name || 'Driver').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
  triggerStandaloneDocDownload(safeFile, `Driver - ${d.name}`, sheetHtml, {
    fileKey: `driver-profile-pdf:${d.id}`
  });
  openPreviewSheetModal(`Driver Sheet & Documents — ${d.name}`, sheetHtml, safeFile);
}

function downloadSingleTripExpenseDoc(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  if (!b) return;
  const tripExpTotal = getBookingTripExpensesTotal(b);
  const netProfit = (Number(b.totalAmount) || 0) - tripExpTotal - (Number(b.gstAmount) || 0);
  const rows = [
    { label: 'Customer Name & Mobile', value: `${b.customerName} (${b.customerPhone || 'N/A'})` },
    { label: 'Customer Address', value: b.customerAddress || 'N/A' },
    { label: 'Trip Route & Package', value: `${b.pickupLocation} --> ${b.dropLocation} (${b.tripPackage || 'One-Way Cab'} • ${b.distanceKm || 0} KM)` },
    { label: 'Trip Date & Status', value: `${b.tripDate} (${b.tripStatus || 'Completed'})` },
    { label: 'Vehicle & Driver Details', value: `${b.vehicleModel || b.vehicleCategory} (${b.vehicleNumber || 'N/A'}) • Driver: ${b.driverName || 'N/A'} (${b.driverPhone || 'N/A'})` },
    { label: 'Fuel / Diesel Expense', value: formatRsDecimal(b.fuelExpense || 0) },
    { label: 'Driver Bata / Allowance', value: formatRsDecimal(b.driverBata || 0) },
    { label: 'Toll / Fastag Expense', value: formatRsDecimal(b.tollExpense || 0) },
    { label: 'Parking / Permit Expense', value: formatRsDecimal(b.parkingExpense || 0) },
    { label: 'Other / Misc Expense', value: formatRsDecimal(b.otherExpense || 0) },
    { label: 'Total Trip Operating Expenses', value: formatRsDecimal(tripExpTotal) },
    { label: 'Expense Notes', value: b.expenseNotes || 'None' },
    { label: 'Gross Billed Revenue', value: formatRsDecimal(b.totalAmount || 0) },
    { label: 'GST Collected', value: formatRsDecimal(b.gstAmount || 0) },
    { label: 'Net Operating Profit', value: formatRsDecimal(netProfit) }
  ];
  const sheetHtml = buildGenericAndroidSheetHtml('TRIP EXPENSE LOG', `${b.pickupLocation} to ${b.dropLocation}`, 'Completed Trip Details & Operating Expense Sheet', rows, b.driverName);
  triggerStandaloneDocDownload(`Trip_Expense_${b.id}.pdf`, `Trip Expense - ${b.customerName}`, sheetHtml, {
    bookingRef: String(b.id),
    fileKey: `booking-expense-pdf:${b.id}`
  });
  openPreviewSheetModal(`Trip Expense Sheet — ${b.customerName}`, sheetHtml, `Trip_Expense_${b.id}.pdf`);
}

function downloadGstStatementDoc() {
  const activeBookings = state.bookings.filter(b => b.tripStatus !== 'Cancelled');
  const taxableValue = activeBookings.reduce((s, b) => s + (Number(b.baseAmount) || 0), 0);
  const totalGst = activeBookings.reduce((s, b) => s + (Number(b.gstAmount) || 0), 0);
  const cgst = Math.round(totalGst / 2);
  const sgst = totalGst - cgst;
  const defaultSlab = Number(state.settings.defaultGstPercent) || 5;
  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();

  const recentRows = activeBookings.slice(0, 15).map((b, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td>${b.customerName}</td>
      <td>${b.tripDate}</td>
      <td style="text-align:right;">${formatRsDecimal(b.baseAmount)}</td>
      <td style="text-align:right; font-weight:800;">${formatRsDecimal(b.gstAmount)}</td>
    </tr>
  `).join('');

  const sheetHtml = `
    <div class="android-tax-invoice-sheet">
      <div class="ati-header-banner" style="background:#0B1120;">
        <div class="ati-header-left">
          <div class="ati-logo-box">${getTaxiInvoiceLogoSvg()}</div>
          <div>
            <div class="ati-agency-name">GST Tax Details Statement</div>
            <div class="ati-agency-sub">${escapeHtml(displayAgency)}${displayGstin ? ' &nbsp;•&nbsp; GSTIN: ' + escapeHtml(displayGstin) : ''}</div>
            <div class="ati-agency-sub">SAC Code: 996411 (Passenger Transport Services)</div>
          </div>
        </div>
        <div class="ati-header-right">
          <span class="ati-yellow-badge">GST STATEMENT</span>
          <div class="ati-inv-date">Date: ${todayDdMmYyyy()}</div>
        </div>
      </div>

      <div class="ati-info-box" style="margin-bottom:12px;">
        <div class="ati-info-box-label">GST TAX SUMMARY</div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>Total Taxable Passenger Fare Value</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(taxableValue)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>Output CGST (${defaultSlab / 2}%)</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(cgst)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>Output SGST (${defaultSlab / 2}%)</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(sgst)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0;">
          <span>Gross Output GST Collected</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(totalGst)}</span>
        </div>
        <div style="background:#CCFBF1; border:1px solid #99F6E4; border-radius:8px; padding:10px 12px; margin-top:8px; display:flex; justify-content:space-between; align-items:center;">
          <span style="color:#0F172A; font-weight:800;">Collected Net GST</span>
          <span style="color:#0F766E; font-size:15px; font-weight:800;">${formatRsDecimal(totalGst)}</span>
        </div>
      </div>

      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr style="background:#0B1120;">
              <th style="text-align:center; width:44px;">S.NO</th>
              <th>CUSTOMER</th>
              <th>DATE</th>
              <th style="text-align:right;">BASE FARE</th>
              <th style="text-align:right;">GST COLLECTED</th>
            </tr>
          </thead>
          <tbody>
            ${recentRows || '<tr><td colspan="5" style="text-align:center; padding:14px;">No GST bookings recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  triggerStandaloneDocDownload('GST_Tax_Details_Statement.html', 'GST Tax Details Statement', sheetHtml);
  openPreviewSheetModal('GST Tax Details Statement', sheetHtml, 'GST_Tax_Details_Statement.html');
}

function downloadCustomerDataDoc(custId = null) {
  const selectedCustomer = custId ? state.customers.find(c => c.id === custId) : null;
  const targetCustomers = selectedCustomer ? [selectedCustomer] : state.customers;
  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();

  const rowsHtml = targetCustomers.map((c, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td><div class="ati-desc-main">${c.name}</div></td>
      <td>${c.phone || 'N/A'}</td>
      <td>${c.address || c.companyName || 'N/A'}</td>
      <td style="text-align:center;">${c.totalBookings || 1}</td>
      <td style="text-align:right; font-weight:800;">${formatRsDecimal(c.totalBilled || 0)}</td>
    </tr>
  `).join('');

  const docTitle = selectedCustomer ? `Customer Data Profile: ${selectedCustomer.name}` : 'Customers Data Report';
  const sheetHtml = `
    <div class="android-tax-invoice-sheet">
      <div class="ati-header-banner" style="background:#0B1120;">
        <div class="ati-header-left">
          <div class="ati-logo-box">${getTaxiInvoiceLogoSvg()}</div>
          <div>
            <div class="ati-agency-name">${docTitle}</div>
            <div class="ati-agency-sub">${escapeHtml(displayAgency)}${displayGstin ? ' &nbsp;•&nbsp; GSTIN: ' + escapeHtml(displayGstin) : ''}</div>
            <div class="ati-agency-sub">Total Saved Customers: ${targetCustomers.length} &nbsp;•&nbsp; Total Trips: ${targetCustomers.reduce((s, c) => s + (Number(c.totalBookings) || 1), 0)}</div>
          </div>
        </div>
        <div class="ati-header-right">
          <span class="ati-yellow-badge">CUSTOMER DATA PDF</span>
          <div class="ati-inv-date">Date: ${todayDdMmYyyy()}</div>
        </div>
      </div>
      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr style="background:#0B1120;">
              <th style="text-align:center; width:44px;">S.NO</th>
              <th>CUSTOMER NAME</th>
              <th>MOBILE NUMBER</th>
              <th>ADDRESS / COMPANY</th>
              <th style="text-align:center;">TRIPS</th>
              <th style="text-align:right;">TOTAL BILLED</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="6" style="text-align:center; padding:14px;">No customer records found.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const fileName = selectedCustomer ? `Customer_Data_${selectedCustomer.name.replace(/[^a-zA-Z0-9]/g, '_')}.html` : 'Customers_Data_Report.html';
  triggerStandaloneDocDownload(fileName, docTitle, sheetHtml);
  openPreviewSheetModal(docTitle, sheetHtml, fileName);
}

function downloadFinancialReportDoc(reportType = 'ALL') {
  const validBookings = filterBookingsByReportDateRange(
    state.bookings.filter(b => b.tripStatus !== 'Cancelled'),
    state.reportFromDate,
    state.reportToDate
  );
  const validPayments = filterPaymentsByReportDateRange(
    state.payments || [],
    state.reportFromDate,
    state.reportToDate
  );
  const summary = computeCategoryFinancialSummaryWeb(
    validBookings,
    validPayments,
    state.vehicles || [],
    state.bookings || []
  );

  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();
  const headerTitle = reportType === 'REVENUE'
    ? 'Revenue History Report'
    : reportType === 'EXPENSES'
    ? 'Category-Wise Expenses History Report'
    : reportType === 'PROFITS'
    ? 'Profits & Performance Report'
    : 'Travel Revenue Performance & Category Report';

  const periodSuffix = (state.reportFromDate || state.reportToDate)
    ? ` &nbsp;|&nbsp; Period: ${escapeHtml(state.reportFromDate || 'Start')} to ${escapeHtml(state.reportToDate || 'Today')}`
    : '';

  const ledgerRows = validBookings.map(b => {
    const tripExpVal = getBookingTripExpensesTotal(b);
    const tripProfit = (Number(b.totalAmount) || 0) - tripExpVal - (Number(b.gstAmount) || 0);
    const parts = [];
    if ((Number(b.tollExpense) || 0) > 0) parts.push(`Toll: ${formatInr(b.tollExpense)}`);
    if ((Number(b.driverBata) || 0) > 0) parts.push(`Driver Bata: ${formatInr(b.driverBata)}`);
    if ((Number(b.parkingExpense) || 0) > 0) parts.push(`Parking: ${formatInr(b.parkingExpense)}`);
    if ((Number(b.fuelExpense) || 0) > 0) parts.push(`Fuel: ${formatInr(b.fuelExpense)}`);
    if ((Number(b.otherExpense) || 0) > 0) parts.push(`Other Trip: ${formatInr(b.otherExpense)}`);
    return `
      <tr>
        <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate))}</td>
        <td>
          <strong>${escapeHtml(b.customerName || 'Customer')}</strong>
          ${parts.length > 0 ? `<div style="font-size:11px; color:#475569;">${parts.join(' • ')}</div>` : ''}
        </td>
        <td style="text-align:right; font-weight:800;">${formatRsDecimal(b.totalAmount)}</td>
        <td style="text-align:right;">${formatRsDecimal(tripExpVal)}</td>
        <td style="text-align:right; font-weight:800; color:#15803D;">${formatRsDecimal(tripProfit)}</td>
      </tr>
    `;
  }).join('');

  const buildOtherSectionHtml = (sectionTitle, items, sectionTotal, headerBg, amountColor) => {
    if (reportType === 'REVENUE') return '';
    const rowsHtml = items.map(item => {
      const subParts = [];
      if (item.description && item.description !== item.title) subParts.push(item.description);
      if (item.linkedTripLabel) subParts.push(`Linked Trip: ${item.linkedTripLabel}`);
      const subBadge = item.operationalSubCategory ? OPERATIONAL_SUB_LABELS[item.operationalSubCategory] : item.categoryLabel;
      return `
        <tr>
          <td>${escapeHtml(item.date || '-')}</td>
          <td><strong>${escapeHtml(subBadge)}</strong></td>
          <td>
            <strong>${escapeHtml(item.title)}</strong>
            ${subParts.length > 0 ? `<div style="font-size:11px; color:#475569;">${escapeHtml(subParts.join(' | '))}</div>` : ''}
          </td>
          <td>${escapeHtml(item.paymentMode || '-')}</td>
          <td style="text-align:right; font-weight:800; color:${amountColor};">${formatRsDecimal(item.amount || 0)}</td>
        </tr>
      `;
    }).join('');
    return `
      <div class="ati-info-box-label" style="margin:16px 0 6px; color:${headerBg};">${sectionTitle} (${items.length} ENTRIES &mdash; TOTAL: ${formatRsDecimal(sectionTotal)})</div>
      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr style="background:${headerBg};">
              <th>DATE</th>
              <th>SUB-CATEGORY</th>
              <th>DESCRIPTION &amp; LINKED TRIP</th>
              <th>MODE</th>
              <th style="text-align:right;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="5" style="text-align:center; padding:12px;">No entries recorded in this category for this period.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  };

  const emiItems = summary.historyItems.filter(it => it.bucket === 'EMI_EXPENSES');
  const otherPayItems = summary.historyItems.filter(it => it.bucket === 'OTHER_PAYMENTS');
  const operationalItems = summary.historyItems.filter(it => it.bucket === 'OPERATIONAL_EXPENSES');

  const separatedOtherSectionsHtml =
    buildOtherSectionHtml('SECTION B1 — EMI PAYMENTS', emiItems, summary.emiExpenses, '#6D28D9', '#7C3AED') +
    buildOtherSectionHtml('SECTION B2 — OTHER PAYMENTS', otherPayItems, summary.otherPaymentsTotal, '#1D4ED8', '#1D63B8') +
    buildOtherSectionHtml('SECTION B3 — OPERATIONAL EXPENSES (VEHICLE, MAINTENANCE, OFFICE & OTHER)', operationalItems, summary.operationalExpensesTotal, '#0F766E', '#0D9488');

  const otherPaySummarySub = summary.otherPaymentCategoryBreakdown.length > 0
    ? `<br/><span style="font-size:11px; color:#475569; font-weight:600;">${summary.otherPaymentCategoryBreakdown.map(pc => `${escapeHtml(pc.category)} (${pc.count}): ${formatInr(pc.amount)}`).join(' | ')}</span>`
    : '';
  const operSummarySub = `<br/><span style="font-size:11px; color:#475569; font-weight:600;">Vehicle (${summary.vehicleExpensesCount}): ${formatInr(summary.vehicleExpenses)} | Maintenance (${summary.maintenanceTotalCount}): ${formatInr(summary.maintenanceExpensesTotal)} | Office/Business (${summary.officeBusinessCount}): ${formatInr(summary.officeBusinessExpenses)} | Other Oper. (${summary.otherOperationalCount}): ${formatInr(summary.otherOperationalExpenses)}</span>`;

  const sheetHtml = `
    <div class="android-tax-invoice-sheet">
      <div class="ati-header-banner">
        <div class="ati-header-left">
          <div class="ati-logo-box">${getTaxiInvoiceLogoSvg()}</div>
          <div>
            <div class="ati-agency-name">${headerTitle}</div>
            <div class="ati-agency-sub">${escapeHtml(displayAgency)}${displayGstin ? ' &nbsp;|&nbsp; GSTIN: ' + escapeHtml(displayGstin) : ''}</div>
            <div class="ati-agency-sub">Trips: ${summary.validBookingsCount} &nbsp;|&nbsp; EMI: ${summary.emiCount} &nbsp;|&nbsp; Other Pay: ${summary.otherPaymentsCount} &nbsp;|&nbsp; Operational: ${summary.operationalExpensesCount}${periodSuffix}</div>
          </div>
        </div>
        <div class="ati-header-right">
          <span class="ati-yellow-badge">PERFORMANCE REPORT</span>
          <div class="ati-inv-date">Date: ${todayDdMmYyyy()}</div>
        </div>
      </div>

      <div class="ati-info-box" style="margin-bottom:12px;">
        <div class="ati-info-box-label">TRAVEL REVENUE PERFORMANCE — CATEGORY-WISE SUMMARY</div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>Total Trip Revenue (Paid: ${formatRsDecimal(summary.realizedRevenue)} | Pending: ${formatRsDecimal(summary.pendingRevenue)})</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(summary.totalTripRevenue)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span><strong>A. Total Trip Expenses (${summary.validBookingsCount} Trips)</strong>${summary.totalTripExpenses > 0 ? `<br/><span style="font-size:11px; color:#475569; font-weight:600;">Toll Gate: ${formatInr(summary.tripExpenses.tollGate)} | Driver Bata: ${formatInr(summary.tripExpenses.driverBata)} | Parking: ${formatInr(summary.tripExpenses.parking)} | Fuel: ${formatInr(summary.tripExpenses.fuel)} | Other Trip: ${formatInr(summary.tripExpenses.otherTrip)}</span>` : ''}</span>
          <span style="color:#EA580C; font-weight:800;">${formatRsDecimal(summary.totalTripExpenses)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>B1. Total EMI Expenses (${summary.emiCount} Entries)</span>
          <span style="color:#7C3AED; font-weight:800;">${formatRsDecimal(summary.emiExpenses)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>B2. Total Other Payments (${summary.otherPaymentsCount} Entries)${otherPaySummarySub}</span>
          <span style="color:#1D63B8; font-weight:800;">${formatRsDecimal(summary.otherPaymentsTotal)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>B3. Total Operational Expenses (${summary.operationalExpensesCount} Entries)${operSummarySub}</span>
          <span style="color:#0D9488; font-weight:800;">${formatRsDecimal(summary.operationalExpensesTotal)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span><strong>B. Total Other Expenses (EMI + Other Payments + Operational)</strong></span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(summary.totalOtherExpenses)}</span>
        </div>
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span><strong>Grand Total Expenses (Trip Expenses + Other Expenses)</strong></span>
          <span style="color:#DC2626; font-weight:900;">${formatRsDecimal(summary.grandTotalExpenses)}</span>
        </div>
        ${summary.totalGstCollected > 0 ? `
        <div class="ati-total-row" style="padding:6px 0; border-bottom:1px solid #E2E8F0;">
          <span>GST Collected</span>
          <span style="color:#0F172A; font-weight:800;">${formatRsDecimal(summary.totalGstCollected)}</span>
        </div>` : ''}
        <div class="ati-grand-total-bar" style="margin-top:8px;">
          <span>NET PROFIT (Total Trip Revenue - Grand Total Expenses${summary.totalGstCollected > 0 ? ' - GST' : ''})</span>
          <span>${formatRsDecimal(summary.netProfit)}</span>
        </div>
      </div>

      <div class="ati-info-box-label" style="margin:10px 0 6px;">SECTION A — TRIP REVENUE &amp; TRIP EXPENSES LEDGER (${validBookings.length} TRIPS)</div>
      <div class="ati-table-wrap">
        <table class="ati-table">
          <thead>
            <tr>
              <th>DATE</th>
              <th>CUSTOMER / TRIP EXPENSE BREAKDOWN</th>
              <th style="text-align:right;">REVENUE</th>
              <th style="text-align:right;">TRIP EXP.</th>
              <th style="text-align:right;">TRIP NET</th>
            </tr>
          </thead>
          <tbody>
            ${ledgerRows || '<tr><td colspan="5" style="text-align:center; padding:14px;">No trips recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
      ${separatedOtherSectionsHtml}
    </div>
  `;

  const fileName = `${headerTitle.replace(/[^a-zA-Z0-9]/g, '_')}.html`;
  triggerStandaloneDocDownload(fileName, headerTitle, sheetHtml);
  openPreviewSheetModal(headerTitle, sheetHtml, fileName);
}

function downloadFinancialReportExcel(reportType = 'ALL') {
  const validBookings = filterBookingsByReportDateRange(
    state.bookings.filter(b => b.tripStatus !== 'Cancelled'),
    state.reportFromDate,
    state.reportToDate
  );
  const validPayments = filterPaymentsByReportDateRange(
    state.payments || [],
    state.reportFromDate,
    state.reportToDate
  );
  const summary = computeCategoryFinancialSummaryWeb(
    validBookings,
    validPayments,
    state.vehicles || [],
    state.bookings || []
  );

  const displayAgency = (state.settings.agencyName || '').trim() || 'APEX CABS';
  const displayGstin = getConfiguredAgencyGstin();
  const periodLabel = (state.reportFromDate || state.reportToDate)
    ? `${state.reportFromDate || 'Start'} to ${state.reportToDate || 'Today'}`
    : 'All Dates';

  const emiItems = summary.historyItems.filter(it => it.bucket === 'EMI_EXPENSES');
  const otherPayItems = summary.historyItems.filter(it => it.bucket === 'OTHER_PAYMENTS');
  const operationalItems = summary.historyItems.filter(it => it.bucket === 'OPERATIONAL_EXPENSES');

  const tripRows = validBookings.map(b => {
    const route = [b.pickupLocation, b.dropLocation].filter(Boolean).join(' -> ');
    return `<tr>
      <td>${escapeHtml(isoDateToDdMmYyyy(b.tripDate))}</td>
      <td>${escapeHtml(b.customerName || 'Customer')}</td>
      <td>${escapeHtml(route)}</td>
      <td class="num">${Math.max(0, Number(b.tollExpense) || 0)}</td>
      <td class="num">${Math.max(0, Number(b.driverBata) || 0)}</td>
      <td class="num">${Math.max(0, Number(b.parkingExpense) || 0)}</td>
      <td class="num">${Math.max(0, Number(b.fuelExpense) || 0)}</td>
      <td class="num">${Math.max(0, Number(b.otherExpense) || 0)}</td>
      <td class="num bold">${getBookingTripExpensesTotal(b)}</td>
    </tr>`;
  }).join('');

  const buildRows = (items, includeSub) => items.map(it => {
    const subLabel = it.operationalSubCategory ? OPERATIONAL_SUB_LABELS[it.operationalSubCategory] : '';
    return `<tr>
      <td>${escapeHtml(it.date || '-')}</td>
      ${includeSub ? `<td>${escapeHtml(subLabel)}</td>` : ''}
      <td>${escapeHtml(it.title || '')}</td>
      <td>${escapeHtml(it.description || '')}</td>
      <td>${escapeHtml(it.paymentMode || '-')}</td>
      <td>${escapeHtml(it.linkedTripLabel || '-')}</td>
      <td class="num bold">${Math.max(0, Number(it.amount) || 0)}</td>
    </tr>`;
  }).join('');

  const historyRows = summary.historyItems.map(it => `<tr>
    <td>${escapeHtml(it.date || '-')}</td>
    <td>${it.mainGroup === 'TRIP_EXPENSES' ? 'Trip Expenses' : 'Other Expenses'}</td>
    <td>${escapeHtml(it.categoryLabel || '')}</td>
    <td>${escapeHtml(it.title || '')}</td>
    <td>${escapeHtml(it.description || '')}</td>
    <td>${escapeHtml(it.paymentMode || '-')}</td>
    <td>${escapeHtml(it.linkedTripLabel || '-')}</td>
    <td class="num bold">${Math.max(0, Number(it.amount) || 0)}</td>
  </tr>`).join('');

  const excelHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="UTF-8" />
    <style>
      body { font-family: Arial, sans-serif; font-size: 11pt; }
      table { border-collapse: collapse; margin-bottom: 18px; width: 100%; }
      th, td { border: 1px solid #CBD5E1; padding: 6px 10px; text-align: left; }
      th { background-color: #1D63B8; color: #FFFFFF; font-weight: bold; }
      .sec-trip { background-color: #EA580C; color: #FFFFFF; }
      .sec-emi { background-color: #6D28D9; color: #FFFFFF; }
      .sec-otherpay { background-color: #1D4ED8; color: #FFFFFF; }
      .sec-oper { background-color: #0F766E; color: #FFFFFF; }
      .num { text-align: right; mso-number-format:"#,##0"; }
      .bold { font-weight: bold; }
    </style>
  </head>
  <body>
    <h2>${escapeHtml(displayAgency)} &mdash; Travel Revenue &amp; Category-Wise Expense Report</h2>
    <p><b>Period:</b> ${escapeHtml(periodLabel)}${displayGstin ? ` &nbsp;|&nbsp; <b>GSTIN:</b> ${escapeHtml(displayGstin)}` : ''}</p>
    <table>
      <tr><th colspan="3">1. TRAVEL REVENUE PERFORMANCE &amp; CATEGORY SUMMARY</th></tr>
      <tr><th>Financial Metric</th><th>Breakdown / Entries</th><th class="num">Amount (INR)</th></tr>
      <tr class="bold"><td>Total Trip Revenue</td><td>${summary.validBookingsCount} Trips (Paid: ${summary.realizedRevenue} | Pending: ${summary.pendingRevenue})</td><td class="num">${summary.totalTripRevenue}</td></tr>
      <tr class="bold"><td>A. Total Trip Expenses</td><td>Toll: ${summary.tripExpenses.tollGate} | Driver Bata: ${summary.tripExpenses.driverBata} | Parking: ${summary.tripExpenses.parking} | Fuel: ${summary.tripExpenses.fuel} | Other Trip: ${summary.tripExpenses.otherTrip}</td><td class="num">${summary.totalTripExpenses}</td></tr>
      <tr><td>B1. Total EMI Expenses</td><td>${summary.emiCount} Entries</td><td class="num">${summary.emiExpenses}</td></tr>
      <tr><td>B2. Total Other Payments</td><td>${summary.otherPaymentsCount} Entries</td><td class="num">${summary.otherPaymentsTotal}</td></tr>
      <tr><td>B3. Total Operational Expenses</td><td>Vehicle: ${summary.vehicleExpenses} | Maintenance: ${summary.maintenanceExpensesTotal} | Office/Business: ${summary.officeBusinessExpenses} | Other Oper: ${summary.otherOperationalExpenses}</td><td class="num">${summary.operationalExpensesTotal}</td></tr>
      <tr class="bold"><td>B. Total Other Expenses (EMI + Other Payments + Operational)</td><td>${summary.emiCount + summary.otherPaymentsCount + summary.operationalExpensesCount} Entries</td><td class="num">${summary.totalOtherExpenses}</td></tr>
      <tr class="bold"><td>Grand Total Expenses (Trip Expenses + Other Expenses)</td><td>Customer Receipts Excluded</td><td class="num">${summary.grandTotalExpenses}</td></tr>
      <tr><td>GST Collected</td><td>Excluded from Net Profit</td><td class="num">${summary.totalGstCollected}</td></tr>
      <tr class="bold"><td>Net Profit</td><td>Total Trip Revenue - Grand Total Expenses - GST</td><td class="num">${summary.netProfit}</td></tr>
    </table>
    <table>
      <tr><th colspan="9" class="sec-trip">SECTION A &mdash; TRIP EXPENSES (${validBookings.length} TRIPS)</th></tr>
      <tr><th>Date</th><th>Customer</th><th>Route</th><th class="num">Toll Gate</th><th class="num">Driver Bata</th><th class="num">Parking</th><th class="num">Fuel</th><th class="num">Other Trip</th><th class="num">Total Trip Expense</th></tr>
      ${tripRows}
      <tr class="bold"><td colspan="3">TOTAL TRIP EXPENSES</td><td class="num">${summary.tripExpenses.tollGate}</td><td class="num">${summary.tripExpenses.driverBata}</td><td class="num">${summary.tripExpenses.parking}</td><td class="num">${summary.tripExpenses.fuel}</td><td class="num">${summary.tripExpenses.otherTrip}</td><td class="num">${summary.totalTripExpenses}</td></tr>
    </table>
    <table>
      <tr><th colspan="6" class="sec-emi">SECTION B1 &mdash; EMI PAYMENTS (${emiItems.length} ENTRIES)</th></tr>
      <tr><th>Date</th><th>Title</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
      ${buildRows(emiItems, false)}
      <tr class="bold"><td colspan="5">TOTAL EMI EXPENSES</td><td class="num">${summary.emiExpenses}</td></tr>
    </table>
    <table>
      <tr><th colspan="6" class="sec-otherpay">SECTION B2 &mdash; OTHER PAYMENTS (${otherPayItems.length} ENTRIES)</th></tr>
      <tr><th>Date</th><th>Category &amp; Recipient</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
      ${buildRows(otherPayItems, false)}
      <tr class="bold"><td colspan="5">TOTAL OTHER PAYMENTS</td><td class="num">${summary.otherPaymentsTotal}</td></tr>
    </table>
    <table>
      <tr><th colspan="7" class="sec-oper">SECTION B3 &mdash; OPERATIONAL EXPENSES (${operationalItems.length} ENTRIES)</th></tr>
      <tr><th>Date</th><th>Sub-Category</th><th>Title</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
      ${buildRows(operationalItems, true)}
      <tr><td colspan="6">Vehicle Expenses (${summary.vehicleExpensesCount})</td><td class="num">${summary.vehicleExpenses}</td></tr>
      <tr><td colspan="6">Maintenance Expenses (${summary.maintenanceTotalCount})</td><td class="num">${summary.maintenanceExpensesTotal}</td></tr>
      <tr><td colspan="6">Office / Business Expenses (${summary.officeBusinessCount})</td><td class="num">${summary.officeBusinessExpenses}</td></tr>
      <tr><td colspan="6">Other Operational Expenses (${summary.otherOperationalCount})</td><td class="num">${summary.otherOperationalExpenses}</td></tr>
      <tr class="bold"><td colspan="6">TOTAL OPERATIONAL EXPENSES</td><td class="num">${summary.operationalExpensesTotal}</td></tr>
    </table>
    <table>
      <tr><th colspan="8">COMPLETE UNIFIED EXPENSE HISTORY (${summary.historyItems.length} TRANSACTIONS)</th></tr>
      <tr><th>Date</th><th>Main Category</th><th>Category / Sub-Category</th><th>Title</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
      ${historyRows}
      <tr class="bold"><td colspan="7">GRAND TOTAL EXPENSES</td><td class="num">${summary.grandTotalExpenses}</td></tr>
    </table>
  </body></html>`;

  const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Travel_CRM_${reportType}_Category_Report_${todayDdMmYyyy()}.xls`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 400);
}

/* ==========================================================================
   RIGHT-OF-SIDEBAR FORM ACTIVATION & SUBMISSIONS
   ========================================================================== */
function openModal(html) {
  if (typeof closeMobileSidebar === 'function') closeMobileSidebar();
  const container = document.getElementById('modal-container');
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) {
    backdrop.classList.remove('agt-no-overlay');
    backdrop.style.display = '';
    backdrop.scrollTop = 0;
  }
  if (container) {
    container.style.display = '';
    container.innerHTML = html;
    container.scrollTop = 0;
    const scroller = container.querySelector('.modal-body-scroll');
    if (scroller) scroller.scrollTop = 0;
  }
  if (backdrop) backdrop.classList.add('open');
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  const container = document.getElementById('modal-container');
  if (backdrop) {
    backdrop.classList.remove('open');
    backdrop.classList.remove('agt-no-overlay');
    backdrop.scrollTop = 0;
  }
  if (container) {
    container.innerHTML = '';
    container.scrollTop = 0;
  }
  if (state.pendingRemoteRender && !state.isFormOpen && state.activeEmail) {
    state.pendingRemoteRender = false;
    setTimeout(() => {
      if (!state.isFormOpen && !document.getElementById('modal-backdrop')?.classList.contains('open')) {
        renderApp();
      }
    }, 0);
  }
}

function openBookingModal(bookingId = null, isInvoiceForm = false) {
  closeModal();
  state.isFormOpen = true;
  state.editingBookingId = bookingId;
  state.selectedSection = isInvoiceForm ? 'INVOICES_BILLING' : 'BOOKING_HISTORY';
  renderApp();
  const root = document.getElementById('bk-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('bk-customer');
    if (firstInput) firstInput.focus();
  }
}

function normalizeCustomerTextWeb(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeCustomerPhoneWeb(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Checks whether an existing customer matches using the exact 3 priority conditions:
 * 1. Customer Name + Address + Phone Number match
 * 2. Customer Name + Address match
 * 3. Customer Name + Phone Number match
 * Returns the matched customer object, or null if none of the 3 conditions match.
 */
function findMatchingCustomerWeb(customers, customerName, customerAddress, customerPhone) {
  const list = Array.isArray(customers) ? customers : [];
  const bName = normalizeCustomerTextWeb(customerName);
  if (!bName) return null;
  const bAddr = normalizeCustomerTextWeb(customerAddress);
  const bPhone = normalizeCustomerPhoneWeb(customerPhone);

  // Condition 1: Customer Name + Address + Phone Number match
  if (bAddr && bPhone) {
    const exactAll = list.find(c =>
      normalizeCustomerTextWeb(c.name) === bName &&
      normalizeCustomerTextWeb(c.address) === bAddr &&
      normalizeCustomerPhoneWeb(c.phone) === bPhone
    );
    if (exactAll) return exactAll;
  }

  // Condition 2: Customer Name + Address match
  if (bAddr) {
    const nameAndAddr = list.find(c =>
      normalizeCustomerTextWeb(c.name) === bName &&
      normalizeCustomerTextWeb(c.address) === bAddr
    );
    if (nameAndAddr) return nameAndAddr;
  }

  // Condition 3: Customer Name + Phone Number match
  if (bPhone) {
    const nameAndPhone = list.find(c =>
      normalizeCustomerTextWeb(c.name) === bName &&
      normalizeCustomerPhoneWeb(c.phone) === bPhone
    );
    if (nameAndPhone) return nameAndPhone;
  }

  return null;
}

function bookingMatchesCustomerWeb(booking, customer) {
  if (!booking || !customer) return false;
  if (booking.customerId && customer.id && booking.customerId === customer.id) return true;
  const bName = normalizeCustomerTextWeb(booking.customerName);
  const cName = normalizeCustomerTextWeb(customer.name);
  if (!bName || bName !== cName) return false;

  const bAddr = normalizeCustomerTextWeb(booking.customerAddress);
  const cAddr = normalizeCustomerTextWeb(customer.address);
  const bPhone = normalizeCustomerPhoneWeb(booking.customerPhone);
  const cPhone = normalizeCustomerPhoneWeb(customer.phone);

  const addrMatch = Boolean(bAddr && cAddr && bAddr === cAddr);
  const phoneMatch = Boolean(bPhone && cPhone && bPhone === cPhone);
  return (addrMatch && phoneMatch) || addrMatch || phoneMatch;
}

/**
 * Resolves and links the customer BEFORE saving a booking across all booking types.
 * Never creates duplicate customer records when Conditions 1, 2, or 3 match.
 */
function resolveAndSyncCustomerForBookingWeb(bookingPayload, isNewBooking = true) {
  if (!bookingPayload || !String(bookingPayload.customerName || '').trim()) {
    return bookingPayload;
  }
  const resolvedName = String(bookingPayload.customerName || '').trim();
  const resolvedAddress = String(bookingPayload.customerAddress || '').trim();
  const resolvedPhone = String(bookingPayload.customerPhone || '').trim();
  const resolvedCompany = String(bookingPayload.companyName || '').trim();

  const existingCust = findMatchingCustomerWeb(
    state.customers,
    resolvedName,
    resolvedAddress,
    resolvedPhone
  );

  if (existingCust) {
    if (!existingCust.address && resolvedAddress) existingCust.address = resolvedAddress;
    if (!existingCust.phone && resolvedPhone) existingCust.phone = resolvedPhone;
    if (!existingCust.companyName && resolvedCompany) existingCust.companyName = resolvedCompany;

    const linkedBooking = {
      ...bookingPayload,
      customerId: existingCust.id,
      customerName: existingCust.name || resolvedName,
      customerAddress: resolvedAddress || existingCust.address || '',
      customerPhone: resolvedPhone || existingCust.phone || '',
      companyName: resolvedCompany || existingCust.companyName || ''
    };

    const otherLinkedBookings = state.bookings.filter(b =>
      b.id !== linkedBooking.id && bookingMatchesCustomerWeb(b, existingCust)
    );
    const allLinkedBookings = [...otherLinkedBookings, linkedBooking];
    const computedBilled = allLinkedBookings
      .filter(b => b.tripStatus !== 'Cancelled')
      .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);

    existingCust.totalBookings = Math.max(
      allLinkedBookings.length,
      (Number(existingCust.totalBookings) || 0) + (isNewBooking ? 1 : 0)
    );
    existingCust.totalBilled = Math.max(computedBilled, Number(existingCust.totalBilled) || 0);
    return linkedBooking;
  }

  const newCustomer = {
    id: 'cust_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    name: resolvedName,
    companyName: resolvedCompany,
    phone: resolvedPhone,
    address: resolvedAddress,
    totalBookings: 1,
    totalBilled: bookingPayload.tripStatus !== 'Cancelled' ? (Number(bookingPayload.totalAmount) || 0) : 0
  };
  state.customers.unshift(newCustomer);
  return {
    ...bookingPayload,
    customerId: newCustomer.id
  };
}

function submitBookingForm(e, existingId, prefix = 'bk') {
  e.preventDefault();
  recalcBookingGst(prefix);

  const showFormError = (msg) => {
    const errEl = document.getElementById(`${prefix}-validation-error`);
    if (errEl) {
      errEl.textContent = msg;
      if (errEl.style) errEl.style.display = 'block';
    }
  };

  const customerNameRaw = document.getElementById(`${prefix}-customer`)?.value?.trim() || '';
  const customerPhoneRaw = document.getElementById(`${prefix}-phone`)?.value?.trim() || '';
  const pickupRaw = document.getElementById(`${prefix}-pickup`)?.value?.trim() || '';
  const dropRaw = document.getElementById(`${prefix}-drop`)?.value?.trim() || '';

  if (!customerNameRaw || !pickupRaw || !dropRaw) {
    showFormError('Please enter Customer Name, Pickup Location, and Drop-off Location in the Booking Details Form.');
    return;
  }

  const baseRaw = document.getElementById(`${prefix}-base`)?.value;
  const base = Number(baseRaw || 0);
  const toll = Number(document.getElementById(`${prefix}-toll`)?.value || 0);
  const parking = Number(document.getElementById(`${prefix}-parking`)?.value || 0);
  if (Number.isNaN(base) || base < 0 || Number.isNaN(toll) || toll < 0 || Number.isNaN(parking) || parking < 0) {
    showFormError('Fare, toll, and parking values must be valid non-negative numbers.');
    return;
  }

  // Validate integrated Trip Expenses Form when present (Booking History New Booking screen)
  // Save each entered expense field strictly as entered (empty = 0; never split or copy between fields)
  const fuelInputEl = document.getElementById(`${prefix}-exp-fuel`);
  let fuelExpenseVal = undefined;
  let driverBataVal = undefined;
  let tollExpenseVal = undefined;
  let parkingExpenseVal = undefined;
  let otherExpenseVal = undefined;
  let expenseNotesVal = undefined;
  let resolvedExpenseAmount = null;

  if (fuelInputEl) {
    const fuelRaw = String(fuelInputEl.value ?? '').trim();
    const parsedFuel = fuelRaw === '' ? 0 : Number(fuelRaw);
    const bataRaw = String(document.getElementById(`${prefix}-exp-bata`)?.value ?? '').trim();
    const parsedBata = bataRaw === '' ? 0 : Number(bataRaw);
    const tollExpRaw = String(document.getElementById(`${prefix}-exp-toll`)?.value ?? '').trim();
    const parsedTollExp = tollExpRaw === '' ? 0 : Number(tollExpRaw);
    const parkExpRaw = String(document.getElementById(`${prefix}-exp-parking`)?.value ?? '').trim();
    const parsedParkExp = parkExpRaw === '' ? 0 : Number(parkExpRaw);
    const otherExpRaw = String(document.getElementById(`${prefix}-exp-other`)?.value ?? '').trim();
    const parsedOtherExp = otherExpRaw === '' ? 0 : Number(otherExpRaw);

    if (
      Number.isNaN(parsedFuel) || parsedFuel < 0 ||
      Number.isNaN(parsedBata) || parsedBata < 0 ||
      Number.isNaN(parsedTollExp) || parsedTollExp < 0 ||
      Number.isNaN(parsedParkExp) || parsedParkExp < 0 ||
      Number.isNaN(parsedOtherExp) || parsedOtherExp < 0
    ) {
      showFormError('All Trip Expenses values must be valid non-negative numbers.');
      return;
    }

    fuelExpenseVal = parsedFuel;
    driverBataVal = parsedBata;
    tollExpenseVal = parsedTollExp;
    parkingExpenseVal = parsedParkExp;
    otherExpenseVal = parsedOtherExp;
    expenseNotesVal = capitalizeFirstAlphabet(document.getElementById(`${prefix}-exp-notes`)?.value?.trim() || '');
    resolvedExpenseAmount = parsedFuel + parsedBata + parsedTollExp + parsedParkExp + parsedOtherExp;
  }

  const gstPercent = Math.max(0, Number(document.getElementById(`${prefix}-gst-percent`)?.value) || 0);
  const gst = Math.max(0, Number(document.getElementById(`${prefix}-gst`)?.value) || 0);
  const total = base + toll + parking + gst;

  let driverName = document.getElementById(`${prefix}-driver`)?.value?.trim() || '';
  let driverPhone = document.getElementById(`${prefix}-driver-phone`)?.value?.trim() || '';
  const vehNo = (document.getElementById(`${prefix}-veh-no`)?.value || '').trim().toUpperCase();
  syncWebTime12h(`${prefix}-time`);
  const pickupTime = document.getElementById(`${prefix}-time`)?.value?.trim() || defaultPickupTime24h();
  if (!driverName && state.drivers && state.drivers.length > 0) {
    const availDriver = state.drivers.find(d => d.status !== 'On Trip') || state.drivers[0];
    if (availDriver) {
      driverName = availDriver.name || '';
      driverPhone = driverPhone || availDriver.phone || '';
    }
  }

  const prevBooking = existingId ? state.bookings.find(b => b.id === existingId) : null;
  const rawPayload = {
    ...(prevBooking || {}),
    id: existingId || ('bk_' + Date.now()),
    customerName: capitalizeFirstAlphabet(customerNameRaw),
    companyName: capitalizeFirstAlphabet(document.getElementById(`${prefix}-company`)?.value?.trim() || ''),
    customerAddress: capitalizeFirstAlphabet(document.getElementById(`${prefix}-address`)?.value?.trim() || ''),
    customerPhone: customerPhoneRaw,
    tripDate: isoDateToDdMmYyyy(document.getElementById(`${prefix}-date`)?.value?.trim()) || todayDdMmYyyy(),
    pickupTime: pickupTime,
    reminderDismissed: false,
    lastRemindedAt: 0,
    reminderCount: 0,
    pickupLocation: capitalizeFirstAlphabet(pickupRaw),
    dropLocation: capitalizeFirstAlphabet(dropRaw),
    tripPackage: normalizeTripPackageWeb(document.getElementById(`${prefix}-trip-package`)?.value),
    distanceKm: Math.max(0, Number(document.getElementById(`${prefix}-distance`)?.value) || 0),
    vehicleCategory: document.getElementById(`${prefix}-category`)?.value || 'Sedan',
    vehicleModel: capitalizeFirstAlphabet(document.getElementById(`${prefix}-veh-model`)?.value?.trim() || ''),
    vehicleNumber: vehNo,
    driverName: capitalizeFirstAlphabet(driverName),
    driverPhone: driverPhone,
    baseAmount: base,
    tollCharges: toll,
    parkingCharges: parking,
    gstPercent: gstPercent,
    gstAmount: gst,
    totalAmount: total,
    expenseAmount: resolvedExpenseAmount !== null
      ? resolvedExpenseAmount
      : getBookingTripExpensesTotal(prevBooking),
    ...(fuelExpenseVal !== undefined ? {
      fuelExpense: fuelExpenseVal,
      driverBata: driverBataVal,
      tollExpense: tollExpenseVal,
      parkingExpense: parkingExpenseVal,
      otherExpense: otherExpenseVal,
      expenseNotes: expenseNotesVal
    } : {}),
    paymentStatus: document.getElementById(`${prefix}-pay-status`)?.value || 'Paid',
    paymentChannel: document.getElementById(`${prefix}-pay-channel`)?.value || 'UPI',
    tripStatus: document.getElementById(`${prefix}-trip-status`)?.value || (prevBooking?.tripStatus === 'Cancelled' ? 'Cancelled' : prevBooking?.tripStatus || 'Completed')
  };

  // Before saving booking, match existing customer (Conditions 1, 2, 3) or create a new customer
  const payload = resolveAndSyncCustomerForBookingWeb(rawPayload, !existingId);

  if (existingId) {
    state.bookings = state.bookings.map(b => b.id === existingId ? payload : b);
  } else {
    state.bookings.unshift(payload);
    if (state.selectedSection !== 'INVOICES_BILLING') {
      state.selectedSection = 'BOOKING_HISTORY';
    }
    const newBucket = getBookingHistoryBucket(payload);
    if (state.bookingHistoryStatus && state.bookingHistoryStatus !== 'ALL' && state.bookingHistoryStatus !== newBucket) {
      state.bookingHistoryStatus = 'ALL';
    }
    state.bookingHistoryDateMenuOpen = false;
    if (!getBookingsMatchingSearchAndDate().some(b => b.id === payload.id)) {
      state.bookingHistorySearch = '';
      state.bookingHistoryDatePreset = 'ALL';
      state.bookingHistoryFromDate = '';
      state.bookingHistoryToDate = '';
      state.bookingHistoryVehicleFilter = 'ALL';
      state.bookingHistoryPaymentFilter = 'ALL';
    }
  }

  state.editingBookingId = null;
  state.isFormOpen = false;
  saveUserData();
  closeModal();
  renderApp();
  if (!existingId && state.selectedSection === 'BOOKING_HISTORY' && typeof scrollToBookingHistoryCards === 'function') {
    setTimeout(scrollToBookingHistoryCards, 60);
  }
}

function toggleBookingPayment(id) {
  state.bookings = state.bookings.map(b => b.id === id ? { ...b, paymentStatus: b.paymentStatus === 'Paid' ? 'Pending' : 'Paid' } : b);
  saveUserData();
  renderApp();
}

function setBookingStatus(id, status) {
  state.bookings = state.bookings.map(b => b.id === id ? { ...b, tripStatus: status } : b);
  if (status === 'Completed') {
    state.editingTripExpenseId = id;
  }
  saveUserData();
  renderApp();
}

function deleteBooking(id) {
  state.bookings = state.bookings.filter(b => b.id !== id);
  if (Array.isArray(state.storageFiles)) {
    state.storageFiles = state.storageFiles.filter(f => String(f.bookingRef || '') !== String(id));
  }
  saveUserData();
  renderApp();
}

function openVehicleModal(vehId = null, isMaint = false) {
  closeModal();
  state.isFormOpen = true;
  state.editingVehicleId = vehId;
  state.selectedVehicleTab = 0;
  state.selectedSection = 'VEHICLES_MAINTENANCE';
  renderApp();
  const root = document.getElementById('vh-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('vh-reg');
    if (firstInput) firstInput.focus();
  }
}

function submitVehicleForm(e, existingId, prefix = 'vh') {
  e.preventDefault();
  const prevVehicle = existingId ? state.vehicles.find(v => v.id === existingId) : null;
  const serviceDateVal = isoDateToDdMmYyyy(document.getElementById(`${prefix}-srv-date`).value.trim());
  const serviceKmVal = Number(document.getElementById(`${prefix}-srv-km`).value) || 0;
  const maintCostVal = Number(document.getElementById(`${prefix}-cost`).value) || 0;
  const noteVal = document.getElementById(`${prefix}-next-note`).value.trim();

  let serviceHistory = prevVehicle && Array.isArray(prevVehicle.serviceHistory)
    ? prevVehicle.serviceHistory.slice()
    : [];
  if (!prevVehicle && (serviceDateVal || maintCostVal > 0 || noteVal || serviceKmVal > 0)) {
    serviceHistory = [{
      id: 'srv_' + Date.now(),
      serviceDate: serviceDateVal || todayDdMmYyyy(),
      odometerKm: serviceKmVal || (Number(document.getElementById(`${prefix}-run-km`).value) || 0),
      serviceDetails: 'General Service (Oil, Filters, Checkup)',
      cost: maintCostVal,
      note: noteVal
    }];
  }

  const insEl = document.getElementById(`${prefix}-ins`);
  const insExpEl = document.getElementById(`${prefix}-ins-exp`);
  const fitExpEl = document.getElementById(`${prefix}-fit-exp`);
  const polExpEl = document.getElementById(`${prefix}-pol-exp`);

  const newId = existingId || ('vh_' + Date.now());
  const payload = {
    ...(prevVehicle || {}),
    id: newId,
    registrationNumber: document.getElementById(`${prefix}-reg`).value.trim(),
    modelName: document.getElementById(`${prefix}-model`).value.trim(),
    manufacturingYear: document.getElementById(`${prefix}-year`).value.trim(),
    category: document.getElementById(`${prefix}-category`).value,
    presentRunningKilometers: Number(document.getElementById(`${prefix}-run-km`).value) || 0,
    serviceDate: serviceDateVal,
    serviceKilometers: serviceKmVal,
    nextServiceDate: isoDateToDdMmYyyy(document.getElementById(`${prefix}-next-date`).value.trim()),
    nextServiceKilometers: Number(document.getElementById(`${prefix}-next-km`).value) || 0,
    maintenanceCost: maintCostVal,
    insuranceDetails: insEl ? insEl.value.trim() : (prevVehicle?.insuranceDetails || ''),
    insuranceExpiryDate: insExpEl ? isoDateToDdMmYyyy(insExpEl.value.trim()) : (prevVehicle?.insuranceExpiryDate || ''),
    fitnessExpiryDate: fitExpEl ? isoDateToDdMmYyyy(fitExpEl.value.trim()) : (prevVehicle?.fitnessExpiryDate || ''),
    pollutionExpiryDate: polExpEl ? isoDateToDdMmYyyy(polExpEl.value.trim()) : (prevVehicle?.pollutionExpiryDate || ''),
    partsChanged: noteVal,
    serviceHistory,
    vehicleDocs: (prevVehicle && prevVehicle.vehicleDocs) ? prevVehicle.vehicleDocs : {},
    status: 'Available'
  };

  if (existingId) {
    state.vehicles = state.vehicles.map(v => v.id === existingId ? payload : v);
  } else {
    state.vehicles.unshift(payload);
  }
  state.selectedVehicleId = newId;
  state.editingVehicleId = null;
  state.editingMaintenanceRecordId = null;
  state.isFormOpen = false;
  saveUserData();
  closeModal();
  renderApp();
}

function deleteVehicle(id) {
  state.vehicles = state.vehicles.filter(v => v.id !== id);
  if (state.selectedVehicleId === id) {
    state.selectedVehicleId = state.vehicles[0] ? state.vehicles[0].id : null;
  }
  state.editingMaintenanceRecordId = null;
  saveUserData();
  renderApp();
}

function openDriverModal(drvId = null) {
  closeModal();
  state.isFormOpen = true;
  state.editingDriverId = drvId;
  const existingDrv = drvId ? state.drivers.find(d => d.id === drvId) : null;
  state.driverFormDraftDocs = existingDrv ? getDriverDocsListWeb(existingDrv).map(item => ({ ...item })) : [];
  state.selectedSection = 'DRIVER_ROSTER';
  renderApp();
  const root = document.getElementById('dr-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('dr-name');
    if (firstInput) firstInput.focus();
  }
}

function submitDriverForm(e, existingId, prefix = 'dr') {
  e.preventDefault();
  const prevDriver = existingId ? state.drivers.find(d => d.id === existingId) : null;
  const draftDocs = Array.isArray(state.driverFormDraftDocs)
    ? state.driverFormDraftDocs.slice()
    : getDriverDocsListWeb(prevDriver);
  const docSummary = summarizeDriverDocsWeb(draftDocs);
  const payload = {
    ...(prevDriver || {}),
    id: existingId || ('drv_' + Date.now()),
    name: capitalizeFirstAlphabet(document.getElementById(`${prefix}-name`).value.trim()),
    phone: document.getElementById(`${prefix}-phone`).value.trim(),
    address: capitalizeFirstAlphabet(document.getElementById(`${prefix}-address`).value.trim()),
    licenseNumber: document.getElementById(`${prefix}-lic`).value.trim().toUpperCase(),
    aadharNumber: document.getElementById(`${prefix}-aadhar`).value.trim(),
    assignedVehicle: capitalizeFirstAlphabet(document.getElementById(`${prefix}-veh`).value.trim()),
    vehicleCategory: prevDriver?.vehicleCategory || 'Sedan',
    status: prevDriver?.status || 'Available',
    uploadedDocs: draftDocs,
    selfiePhotoUri: docSummary.selfiePhotoUri,
    documentsUploaded: docSummary.documentsUploaded
  };
  if (existingId) {
    state.drivers = state.drivers.map(d => d.id === existingId ? payload : d);
  } else {
    state.drivers.unshift(payload);
  }
  state.selectedDriverDocUploadId = payload.id;
  state.editingDriverId = null;
  state.driverFormDraftDocs = [];
  state.isFormOpen = false;
  saveUserData();
  closeModal();
  renderApp();
}

function deleteDriver(id) {
  state.drivers = state.drivers.filter(d => d.id !== id);
  if (state.selectedDriverDocUploadId === id) {
    state.selectedDriverDocUploadId = state.drivers[0]?.id || null;
  }
  saveUserData();
  renderApp();
}

function openLeadModal(leadId = null) {
  closeModal();
  state.isFormOpen = true;
  state.editingLeadId = leadId;
  state.selectedSection = 'LEADS';
  renderApp();
  const root = document.getElementById('ld-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('ld-name');
    if (firstInput) firstInput.focus();
  }
}

function submitLeadForm(e, prefix = 'ld', existingId = '') {
  e.preventDefault();
  const prevLead = existingId ? (state.leads || []).find(l => l.id === existingId) : null;
  const pickup = document.getElementById(`${prefix}-pickup`)?.value.trim() || '';
  const drop = document.getElementById(`${prefix}-drop`)?.value.trim() || '';
  const payload = {
    id: existingId || ('ld_' + Date.now()),
    clientName: document.getElementById(`${prefix}-name`)?.value.trim() || '',
    clientPhone: document.getElementById(`${prefix}-phone`)?.value.trim() || '',
    customerAddress: document.getElementById(`${prefix}-address`)?.value.trim() || '',
    clientEmail: document.getElementById(`${prefix}-email`)?.value.trim() || '',
    tripType: document.getElementById(`${prefix}-trip-type`)?.value || 'One-Way Cab',
    preferredCategory: document.getElementById(`${prefix}-vehicle-pref`)?.value || 'AC Sedan (Dzire / Aura / Amaze)',
    quotedAmount: Number(document.getElementById(`${prefix}-quote`)?.value) || 0,
    pickupLocation: pickup,
    dropLocation: drop,
    routeSummary: `${pickup} to ${drop}`,
    travelDateTime: (() => {
      syncWebTime12h(`${prefix}-travel-time`);
      const dStr = isoDateToDdMmYyyy(document.getElementById(`${prefix}-travel-date`)?.value?.trim()) || todayDdMmYyyy();
      const t24 = document.getElementById(`${prefix}-travel-time`)?.value?.trim() || '09:00';
      return `${dStr} ${formatPickupTime12h(t24)}`;
    })(),
    status: document.getElementById(`${prefix}-status`)?.value || 'New (Fresh Inquiry)',
    priority: document.getElementById(`${prefix}-priority`)?.value || 'Medium',
    passengersCount: Number(document.getElementById(`${prefix}-passengers`)?.value) || 1,
    tripNotes: document.getElementById(`${prefix}-notes`)?.value.trim() || '',
    source: document.getElementById(`${prefix}-source`)?.value || 'Direct Phone Call',
    referrerName: document.getElementById(`${prefix}-referrer-name`)?.value.trim() || '',
    referrerPhone: document.getElementById(`${prefix}-referrer-phone`)?.value.trim() || '',
    referrerOrganization: document.getElementById(`${prefix}-referrer-org`)?.value.trim() || '',
    referralCommission: document.getElementById(`${prefix}-commission`)?.value.trim() || '',
    commissionStatus: document.getElementById(`${prefix}-commission-status`)?.value || 'None (No Commission)',
    referenceNotes: document.getElementById(`${prefix}-ref-notes`)?.value.trim() || '',
    createdViaNewLeadForm: existingId ? Boolean(prevLead && prevLead.createdViaNewLeadForm) : true,
    originDeviceId: existingId ? ((prevLead && prevLead.originDeviceId) || '') : getOrCreateWebDeviceId()
  };

  if (existingId) {
    state.leads = state.leads.map(l => l.id === existingId ? payload : l);
    if (prevLead && String(prevLead.travelDateTime || '').trim() !== String(payload.travelDateTime || '').trim()) {
      cancelLeadAlarmsWeb(existingId, 'Booking date/time changed', false);
    }
  } else {
    state.leads.unshift(payload);
    requestBrowserNotificationPermission();
    scheduleLeadAlarmsWeb(payload, true);
  }
  state.editingLeadId = null;
  state.isFormOpen = false;
  saveUserData();
  closeModal();
  renderApp();
}

function convertLeadToBooking(leadId) {
  const lead = state.leads.find(l => l.id === leadId);
  if (!lead) return;
  lead.status = 'Confirmed / Converted';
  const pickup = lead.pickupLocation || (lead.routeSummary ? lead.routeSummary.split(' to ')[0] : '') || '';
  const drop = lead.dropLocation || (lead.routeSummary && lead.routeSummary.includes(' to ') ? lead.routeSummary.split(' to ')[1] : lead.routeSummary) || '';
  const mappedCabSpec = getCabOptionByCategory(lead.preferredCategory);
  const rawBooking = {
    id: 'bk_' + Date.now(),
    customerName: capitalizeFirstAlphabet(lead.clientName || ''),
    companyName: capitalizeFirstAlphabet(lead.referrerOrganization || ''),
    customerAddress: capitalizeFirstAlphabet(lead.customerAddress || ''),
    customerPhone: lead.clientPhone,
    pickupLocation: capitalizeFirstAlphabet(pickup),
    dropLocation: capitalizeFirstAlphabet(drop),
    tripPackage: normalizeTripPackageWeb(lead.tripType),
    vehicleCategory: mappedCabSpec.category,
    vehicleModel: '',
    vehicleNumber: '',
    driverName: '',
    driverPhone: '',
    baseAmount: Number(lead.quotedAmount) || 0,
    tollCharges: 0,
    parkingCharges: 0,
    gstPercent: 0,
    gstAmount: 0,
    totalAmount: Number(lead.quotedAmount) || 0,
    expenseAmount: 0,
    distanceKm: 0,
    paymentStatus: 'Pending',
    paymentChannel: 'UPI',
    tripStatus: 'Upcoming',
    originLeadId: lead.id,
    tripDate: (lead.travelDateTime ? lead.travelDateTime.split(' ')[0] : '') || todayDdMmYyyy(),
    pickupTime: defaultPickupTime24h(),
    reminderDismissed: true,
    lastRemindedAt: 0,
    reminderCount: 0
  };
  // Apply exact 3-condition customer matching BEFORE saving the converted booking
  const linkedBooking = resolveAndSyncCustomerForBookingWeb(rawBooking, true);
  state.bookings.unshift(linkedBooking);
  saveUserData();
  renderApp();
}

function deleteLead(id) {
  cancelLeadAlarmsWeb(id, 'Lead deleted', true);
  state.leads = state.leads.filter(l => l.id !== id);
  saveUserData();
  renderApp();
}

function openCustomerModal(custId = null) {
  closeModal();
  state.isFormOpen = true;
  state.editingCustomerId = custId;
  state.selectedSection = 'CUSTOMERS_ACCOUNTS';
  renderApp();
  const root = document.getElementById('cu-form-root');
  if (root) {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('cu-name');
    if (firstInput) firstInput.focus();
  }
}

function submitCustomerForm(e, existingId, prefix = 'cu') {
  e.preventDefault();
  const payload = {
    id: existingId || ('cust_' + Date.now()),
    name: capitalizeFirstAlphabet(document.getElementById(`${prefix}-name`).value.trim()),
    companyName: capitalizeFirstAlphabet(document.getElementById(`${prefix}-company`).value.trim()),
    phone: document.getElementById(`${prefix}-phone`).value.trim(),
    address: capitalizeFirstAlphabet(document.getElementById(`${prefix}-address`).value.trim()),
    totalBookings: 1,
    totalBilled: 0
  };
  if (existingId) {
    state.customers = state.customers.map(c => c.id === existingId ? { ...c, ...payload } : c);
  } else {
    const matched = findMatchingCustomerWeb(state.customers, payload.name, payload.address, payload.phone);
    if (matched) {
      if (payload.address && !matched.address) matched.address = payload.address;
      if (payload.phone && !matched.phone) matched.phone = payload.phone;
      if (payload.companyName && !matched.companyName) matched.companyName = payload.companyName;
    } else {
      state.customers.unshift(payload);
    }
  }
  state.editingCustomerId = null;
  state.isFormOpen = false;
  saveUserData();
  closeModal();
  renderApp();
}

function deleteCustomer(id) {
  state.customers = state.customers.filter(c => c.id !== id);
  saveUserData();
  renderApp();
}

function openPreviewSheetModal(title, sheetHtml, downloadFileName) {
  window.__lastPreviewSheetHtml = sheetHtml;
  window.__lastPreviewFileName = String(downloadFileName || 'CRM_Document').replace(/\.(html|pdf)$/i, '') + '.pdf';
  window.__lastPreviewTitle = title || 'CRM Document';
  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">ANDROID FORMAT PREVIEW &amp; PDF DOWNLOAD READY</div>
        <div class="modal-title">${title}</div>
      </div>
      <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <div class="modal-body-scroll">
      ${sheetHtml}
    </div>
    <div class="modal-footer-bar">
      <button type="button" class="btn-save-green" onclick="triggerStandaloneDocDownload(window.__lastPreviewFileName, window.__lastPreviewTitle, window.__lastPreviewSheetHtml)">&#11015; Download PDF</button>
      <button type="button" class="btn-download-blue" onclick="window.print()">&#128424; Print / Save as PDF</button>
      <button type="button" class="btn-cancel-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function openInvoicePreviewModal(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  if (!b) return;
  const invNo = buildInvoiceNumber(b);
  const hasGst = (Number(b.gstAmount) || 0) > 0;
  const sheetHtml = renderAndroidInvoiceSheetHtml(b);
  const safeName = (b.customerName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_');

  openModal(`
    <div class="modal-wave-header">
      <div>
        <div class="modal-badge-pill">${hasGst ? 'GST TAX INVOICE PDF READY' : 'TRIP INVOICE PDF READY'}</div>
        <div class="modal-title">Invoice ${invNo} Ready (PDF)</div>
      </div>
      <button class="back-white-btn" onclick="closeModal()">&#10005;</button>
    </div>
    <div class="modal-body-scroll">
      ${sheetHtml}
    </div>
    <div class="modal-footer-bar">
      <button type="button" class="btn-save-green" onclick="downloadBookingInvoiceDoc('${b.id}')">&#11015; Download / Save Invoice PDF</button>
      <button type="button" class="btn-download-blue" onclick="window.print()">&#128424; Print / Save as PDF</button>
      <button type="button" class="btn-cancel-outline" onclick="openBookingModal('${b.id}', true)">&#9998; Edit Invoice / Toll / GST</button>
      <button type="button" class="btn-cancel-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

/* Initialize Session on Page Load */
window.addEventListener('DOMContentLoaded', () => {
  installGlobalAutoCapitalization();
  startBookingReminderTicker();
  initCloudSyncBridge();

  const rawSession = localStorage.getItem(STORAGE_KEYS.SESSION);
  const accounts = getAccounts();
  if (rawSession) {
    try {
      const parsed = JSON.parse(rawSession);
      if (parsed && parsed.email && parsed.provider !== 'google' && accounts[parsed.email]) {
        const entry = accounts[normalizeEmail(parsed.email)];
        if (entry && entry.mustChangePassword === true) {
          showMandatoryPasswordChangeScreen(parsed.email);
          return;
        }
        completeAccountLogin(parsed.email, parsed.provider || 'email');
        checkDueLeadAlarmsWeb();
        return;
      }
      // If a legacy google session exists without active Firebase Auth yet,
      // Firebase onAuthStateChanged will restore the live cloud session automatically.
      // If user is offline and has cached data, load it immediately while awaiting Firebase Auth.
      if (parsed && parsed.email && parsed.provider === 'google' && navigator.onLine === false) {
        completeAccountLogin(parsed.email, 'google');
        checkDueLeadAlarmsWeb();
        return;
      }
    } catch (_) {}
  }
  try {
    const savedEmail = localStorage.getItem('fleetcrm_remembered_email');
    const emailInput = document.getElementById('auth-email');
    if (savedEmail && emailInput && !emailInput.value) {
      emailInput.value = savedEmail;
    }
  } catch (_) {}
  switchAuthTab('login');
});
