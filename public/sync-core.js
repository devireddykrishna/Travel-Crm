/* ==========================================================================
   FleetCRM Pure Cloud Sync Core (Schema Normalization, Fingerprinting,
   Conflict Resolution & Duplicate-Free Migration Helpers)
   Shared by Web CRM (Chrome) and verified by automated Node tests.
   Matches firestore.rules & Android CrmModels.kt 1:1.
   ========================================================================== */
(function (root) {
  'use strict';

  const FIRESTORE_DATABASE_ID = 'ai-studio-android-fleetcrm-61d992d8-92f0-4625-8171-eaeac1d244ea';

  const VALID_VEHICLE_CATEGORIES = new Set([
    'Sedan', 'Sedans',
    'Compact SUV', 'Compact SUVs',
    'SUV', 'SUVs',
    'Tourist Traveller', 'Tourist Travellers'
  ]);

  function clampStr(val, maxLen) {
    return String(val == null ? '' : val).trim().slice(0, maxLen);
  }

  function clampInt(val, minVal, maxVal) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return minVal;
    return Math.max(minVal, Math.min(maxVal, n));
  }

  function sanitizeDocId(rawId, prefix) {
    const cleaned = String(rawId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '_')
      .slice(0, 120);
    if (cleaned.length >= 1) return cleaned;
    return `${prefix || 'doc'}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  }

  function normalizeVehicleCategory(raw) {
    const s = clampStr(raw, 80);
    if (VALID_VEHICLE_CATEGORIES.has(s)) return s;
    const lower = s.toLowerCase();
    if (lower.includes('traveller') || lower.includes('tempo') || lower.includes('urbania') || lower.includes('bus')) {
      return 'Tourist Travellers';
    }
    if (lower.includes('compact')) return 'Compact SUVs';
    if (lower.includes('suv') || lower.includes('innova') || lower.includes('ertiga') || lower.includes('crysta')) {
      return 'SUVs';
    }
    return 'Sedan';
  }

  function normalizeTripStatus(raw) {
    const lower = clampStr(raw, 40).toLowerCase();
    if (lower === 'cancelled' || lower === 'canceled') return 'Cancelled';
    if (lower === 'active' || lower === 'ongoing' || lower === 'scheduled') return 'Active';
    return 'Completed';
  }

  function normalizePaymentStatus(raw) {
    const lower = clampStr(raw, 40).toLowerCase();
    return lower === 'paid' ? 'Paid' : 'Pending';
  }

  function normalizeDriverStatus(raw) {
    const lower = clampStr(raw, 40).toLowerCase();
    if (lower === 'on trip') return 'On Trip';
    if (lower === 'off duty') return 'Off Duty';
    return 'Available';
  }

  function normalizeVehicleStatus(raw) {
    const lower = clampStr(raw, 40).toLowerCase();
    if (lower === 'on trip') return 'On Trip';
    if (lower === 'maintenance' || lower === 'in maintenance') return 'Maintenance';
    return 'Available';
  }

  function timestampToMillis(val) {
    if (!val) return 0;
    if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, Math.round(val));
    if (val instanceof Date) return Math.max(0, val.getTime());
    if (typeof val.toMillis === 'function') return Math.max(0, Math.round(val.toMillis()));
    if (typeof val.seconds === 'number') {
      return Math.max(0, Math.round(val.seconds * 1000 + (Number(val.nanoseconds) || 0) / 1e6));
    }
    return 0;
  }

  function normalizeTextKey(val) {
    return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function normalizePhoneKey(val) {
    const digits = String(val || '').replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
    return digits;
  }

  // --- CANONICAL FIRESTORE PAYLOAD MAPPERS (NO "id" FIELD INSIDE DOCUMENT DATA!) ---

  function toFirestoreBooking(record, uid, nextVersion, nowMs) {
    const fuel = clampInt(record.fuelExpense, 0, 100000000);
    const bata = clampInt(record.driverBata, 0, 100000000);
    const tollExp = clampInt(record.tollExpense, 0, 100000000);
    const parkingExp = clampInt(record.parkingExpense, 0, 100000000);
    const otherExp = clampInt(record.otherExpense, 0, 100000000);
    const exactTripExpenses = fuel + bata + tollExp + parkingExp + otherExp;

    const baseAmount = clampInt(record.baseAmount, 0, 100000000);
    const tollCharges = clampInt(record.tollCharges, 0, 100000000);
    const parkingCharges = clampInt(record.parkingCharges, 0, 100000000);
    const gstAmount = clampInt(record.gstAmount, 0, 100000000);
    const computedTotal = baseAmount + tollCharges + parkingCharges + gstAmount;
    const totalAmount = clampInt(
      record.totalAmount != null ? record.totalAmount : computedTotal,
      0,
      200000000
    );

    return {
      userId: clampStr(uid, 128),
      customerName: clampStr(record.customerName, 100),
      companyName: clampStr(record.companyName, 100),
      customerAddress: clampStr(record.customerAddress, 250),
      customerPhone: clampStr(record.customerPhone, 30),
      pickupLocation: clampStr(record.pickupLocation, 150),
      dropLocation: clampStr(record.dropLocation, 150),
      tripPackage: clampStr(record.tripPackage || 'One-Way Cab', 80),
      pickupTime: clampStr(record.pickupTime, 20),
      vehicleCategory: normalizeVehicleCategory(record.vehicleCategory),
      vehicleModel: clampStr(record.vehicleModel, 100),
      vehicleNumber: clampStr(record.vehicleNumber, 30),
      driverName: clampStr(record.driverName, 100),
      driverPhone: clampStr(record.driverPhone, 30),
      tripStatus: normalizeTripStatus(record.tripStatus),
      paymentStatus: normalizePaymentStatus(record.paymentStatus),
      paymentChannel: clampStr(record.paymentChannel || 'UPI', 50),
      baseAmount,
      tollCharges,
      parkingCharges,
      gstPercent: clampInt(record.gstPercent, 0, 28),
      gstAmount,
      totalAmount,
      expenseAmount: exactTripExpenses,
      fuelExpense: fuel,
      driverBata: bata,
      tollExpense: tollExp,
      parkingExpense: parkingExp,
      otherExpense: otherExp,
      expenseNotes: clampStr(record.expenseNotes, 500),
      distanceKm: clampInt(record.distanceKm, 0, 1000000),
      tripDate: clampStr(record.tripDate, 40),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreDriver(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      name: clampStr(record.name, 100),
      phone: clampStr(record.phone, 30),
      address: clampStr(record.address, 250),
      licenseNumber: clampStr(record.licenseNumber, 40),
      aadharNumber: clampStr(record.aadharNumber, 40),
      selfiePhotoUri: clampStr(record.selfiePhotoUri, 500),
      documentsUploaded: clampStr(record.documentsUploaded, 500),
      assignedVehicle: clampStr(record.assignedVehicle, 120),
      vehicleCategory: normalizeVehicleCategory(record.vehicleCategory),
      status: normalizeDriverStatus(record.status),
      tripsCompleted: clampInt(record.tripsCompleted, 0, 1000000),
      earningsTotal: clampInt(record.earningsTotal, 0, 100000000),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreVehicle(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      registrationNumber: clampStr(record.registrationNumber, 30),
      modelName: clampStr(record.modelName, 100),
      manufacturingYear: clampStr(record.manufacturingYear, 20),
      category: normalizeVehicleCategory(record.category),
      status: normalizeVehicleStatus(record.status),
      maintenanceCost: clampInt(record.maintenanceCost, 0, 100000000),
      serviceDate: clampStr(record.serviceDate, 40),
      nextServiceDate: clampStr(record.nextServiceDate, 40),
      serviceKilometers: clampInt(record.serviceKilometers, 0, 10000000),
      presentRunningKilometers: clampInt(record.presentRunningKilometers, 0, 10000000),
      nextServiceKilometers: clampInt(record.nextServiceKilometers, 0, 10000000),
      partsChanged: clampStr(record.partsChanged, 500),
      insuranceDetails: clampStr(record.insuranceDetails, 200),
      insuranceExpiryDate: clampStr(record.insuranceExpiryDate, 40),
      fitnessDetails: clampStr(record.fitnessDetails, 200),
      fitnessExpiryDate: clampStr(record.fitnessExpiryDate, 40),
      pollutionDetails: clampStr(record.pollutionDetails, 200),
      pollutionExpiryDate: clampStr(record.pollutionExpiryDate, 40),
      serviceNotes: clampStr(record.serviceNotes, 500),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreLead(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      clientName: clampStr(record.clientName, 100),
      clientPhone: clampStr(record.clientPhone, 30),
      customerAddress: clampStr(record.customerAddress, 250),
      clientEmail: clampStr(record.clientEmail, 120),
      pickupLocation: clampStr(record.pickupLocation, 150),
      dropLocation: clampStr(record.dropLocation, 150),
      routeSummary: clampStr(record.routeSummary, 200),
      travelDateTime: clampStr(record.travelDateTime, 60),
      tripType: clampStr(record.tripType || 'One-Way Cab', 60),
      preferredCategory: clampStr(record.preferredCategory || 'AC Sedan (Dzire / Aura / Amaze)', 80),
      quotedAmount: clampInt(record.quotedAmount, 0, 100000000),
      status: clampStr(record.status || 'New (Fresh Inquiry)', 60) || 'New (Fresh Inquiry)',
      priority: clampStr(record.priority || 'Medium', 30),
      passengersCount: clampInt(record.passengersCount != null ? record.passengersCount : 1, 0, 500),
      tripNotes: clampStr(record.tripNotes, 600),
      source: clampStr(record.source || 'Direct Phone Call', 80),
      referrerName: clampStr(record.referrerName, 100),
      referrerPhone: clampStr(record.referrerPhone, 30),
      referrerOrganization: clampStr(record.referrerOrganization, 120),
      referralCommission: clampStr(record.referralCommission, 60),
      commissionStatus: clampStr(record.commissionStatus || 'None (No Commission)', 60),
      referenceNotes: clampStr(record.referenceNotes, 600),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreCustomer(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      name: clampStr(record.name, 100),
      address: clampStr(record.address, 250),
      phone: clampStr(record.phone, 30),
      email: clampStr(record.email, 100),
      companyName: clampStr(record.companyName, 100),
      gstin: clampStr(record.gstin, 30),
      totalBookings: clampInt(record.totalBookings, 0, 1000000),
      totalBilled: clampInt(record.totalBilled, 0, 200000000),
      pendingBalance: clampInt(record.pendingBalance, 0, 200000000),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestorePayment(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      paymentCategory: clampStr(record.paymentCategory || 'EMI Payment', 60) || 'EMI Payment',
      paymentNotes: clampStr(record.paymentNotes, 500),
      amount: clampInt(record.amount, 0, 200000000),
      paidTo: clampStr(record.paidTo, 120),
      recipientPhone: clampStr(record.recipientPhone, 30),
      paymentChannel: clampStr(record.paymentChannel || 'UPI', 50) || 'UPI',
      paymentStatus: normalizePaymentStatus(record.paymentStatus),
      paymentDate: clampStr(record.paymentDate, 40),
      referenceNumber: clampStr(record.referenceNumber, 100),
      bookingId: clampStr(record.bookingId, 120),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreWorkspaceProfile(settings, companyReg, subscription, uid, nextVersion, nowMs) {
    const reg = companyReg || {};
    const set = settings || {};
    const sub = subscription || {};
    return {
      userId: clampStr(uid, 128),
      agencyName: clampStr(set.agencyName || reg.companyName || '', 150),
      agencyGstin: clampStr(set.agencyGstin || reg.gstin || '', 30),
      defaultGstPercent: clampInt(
        set.defaultGstPercent != null ? set.defaultGstPercent : (reg.defaultGstPercent != null ? reg.defaultGstPercent : 5),
        0,
        28
      ),
      companyName: clampStr(reg.companyName || set.agencyName || '', 150),
      businessType: clampStr(reg.businessType || 'Tours & Travels', 80),
      fleetSize: clampStr(reg.fleetSize, 20),
      website: clampStr(reg.website, 200),
      ownerName: clampStr(reg.ownerName, 120),
      ownerDesignation: clampStr(reg.ownerDesignation || 'Proprietor', 80),
      ownerPhone: clampStr(reg.ownerPhone, 30),
      companyAddress: clampStr(reg.companyAddress, 300),
      city: clampStr(reg.city, 80),
      state: clampStr(reg.state, 80),
      pincode: clampStr(reg.pincode, 20),
      cityState: clampStr(reg.cityState || [reg.city, reg.state].filter(Boolean).join(', '), 160),
      mobileNumber: clampStr(reg.mobileNumber, 30),
      alternatePhone: clampStr(reg.alternatePhone, 30),
      businessEmail: clampStr(reg.businessEmail, 150),
      whatsappNumber: clampStr(reg.whatsappNumber, 30),
      panNumber: clampStr(reg.panNumber, 20),
      invoicePrefix: clampStr(reg.invoicePrefix || 'INV', 20) || 'INV',
      paymentMethod: clampStr(reg.paymentMethod || 'UPI', 40),
      selectedPlanId: clampStr(reg.selectedPlanId || sub.planId || 'MONTHLY_99', 40),
      registeredAtMillis: clampInt(reg.registeredAt || reg.registeredAtMillis || 0, 0, 9999999999999),
      subPlanId: clampStr(sub.planId, 60),
      subPlanName: clampStr(sub.planName, 120),
      subPriceInr: clampInt(sub.priceInr, 0, 1000000),
      subIsTrial: Boolean(sub.isTrial),
      subCouponCode: clampStr(sub.couponCode, 40),
      subActivatedAtMillis: clampInt(sub.activatedAt || sub.activatedAtMillis || 0, 0, 9999999999999),
      subExpiresAtMillis: clampInt(sub.expiresAt || sub.expiresAtMillis || 0, 0, 9999999999999),
      version: clampInt(nextVersion != null ? nextVersion : 1, 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingConfig(acctState, uid, nextVersion, nowMs) {
    const a = acctState || {};
    return {
      userId: clampStr(uid, 128),
      activeFy: clampStr(a.activeFy || '2026-27', 20) || '2026-27',
      entityType: clampStr(a.entityType || 'INDIVIDUAL_PROPRIETOR', 40) || 'INDIVIDUAL_PROPRIETOR',
      defaultTripExpenseChannel: clampStr(a.defaultTripExpenseChannel, 20) === 'Bank' ? 'Bank' : 'Cash',
      taxRuleSets: (a.taxRuleSets && typeof a.taxRuleSets === 'object' && !Array.isArray(a.taxRuleSets)) ? a.taxRuleSets : {},
      openingBalancesByFy: (a.openingBalancesByFy && typeof a.openingBalancesByFy === 'object' && !Array.isArray(a.openingBalancesByFy)) ? a.openingBalancesByFy : {},
      fyLocks: (a.fyLocks && typeof a.fyLocks === 'object' && !Array.isArray(a.fyLocks)) ? a.fyLocks : {},
      version: clampInt(nextVersion != null ? nextVersion : 1, 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingLoan(record, uid, nextVersion, nowMs) {
    const rate = Number(record.annualInterestRatePct);
    const safeRate = Number.isFinite(rate) ? Math.max(0, Math.min(100, Math.round(rate * 1000) / 1000)) : 0;
    return {
      userId: clampStr(uid, 128),
      loanName: clampStr(record.loanName || 'Vehicle Loan', 100) || 'Vehicle Loan',
      lenderName: clampStr(record.lenderName, 120),
      vehicleId: clampStr(record.vehicleId, 80),
      vehicleNumber: clampStr(record.vehicleNumber, 30),
      principalSanctioned: clampInt(record.principalSanctioned, 0, 200000000),
      openingPrincipal: clampInt(record.openingPrincipal != null ? record.openingPrincipal : record.principalSanctioned, 0, 200000000),
      annualInterestRatePct: safeRate,
      tenureMonths: clampInt(record.tenureMonths != null ? record.tenureMonths : 12, 1, 600),
      emiAmount: clampInt(record.emiAmount, 0, 50000000),
      startDate: clampStr(record.startDate, 30),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingAsset(record, uid, nextVersion, nowMs) {
    const method = clampStr(record.depreciationMethod, 20).toUpperCase() === 'SLM' ? 'SLM' : 'WDV';
    const customRate = record.customRatePct != null && Number.isFinite(Number(record.customRatePct))
      ? Math.max(0, Math.min(100, Math.round(Number(record.customRatePct) * 1000) / 1000))
      : null;
    return {
      userId: clampStr(uid, 128),
      assetName: clampStr(record.assetName || 'Fleet Vehicle', 120) || 'Fleet Vehicle',
      assetCategory: clampStr(record.assetCategory || 'MOTOR_CAR_COMMERCIAL', 40) || 'MOTOR_CAR_COMMERCIAL',
      depreciationBlockCode: clampStr(record.depreciationBlockCode || 'BLOCK_MOTOR_VEHICLES', 40) || 'BLOCK_MOTOR_VEHICLES',
      depreciationMethod: method,
      registrationNumber: clampStr(record.registrationNumber, 30),
      vehicleId: clampStr(record.vehicleId, 80),
      purchaseDate: clampStr(record.purchaseDate, 30),
      putToUseDate: clampStr(record.putToUseDate || record.purchaseDate, 30),
      purchaseCost: clampInt(record.purchaseCost, 0, 200000000),
      openingWdv: record.openingWdv != null ? clampInt(record.openingWdv, 0, 200000000) : null,
      customRatePct: customRate,
      disposalDate: clampStr(record.disposalDate, 30),
      disposalProceeds: clampInt(record.disposalProceeds, 0, 200000000),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingReview(record, uid, nextVersion, nowMs) {
    return {
      userId: clampStr(uid, 128),
      sourceKey: clampStr(record.sourceKey, 160),
      action: clampStr(record.action || 'CONFIRMED_ACCOUNT', 40),
      accountCode: clampStr(record.accountCode, 20),
      creditAccountCode: clampStr(record.creditAccountCode, 20),
      loanId: clampStr(record.loanId, 80),
      principalAmount: record.principalAmount != null ? clampInt(record.principalAmount, 0, 200000000) : null,
      interestAmount: record.interestAmount != null ? clampInt(record.interestAmount, 0, 200000000) : null,
      reason: clampStr(record.reason, 250),
      confirmedBy: clampStr(record.confirmedBy || 'owner', 120) || 'owner',
      confirmedAtMs: clampInt(record.confirmedAtMs || Date.now(), 0, 9999999999999),
      version: clampInt(nextVersion != null ? nextVersion : (Number(record.version) || 1), 0, 10000000),
      clientUpdatedAtMs: clampInt(nowMs != null ? nowMs : Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingJournal(record, uid) {
    const rawLines = Array.isArray(record.lines) ? record.lines.slice(0, 20) : [];
    const lines = rawLines.map(ln => ({
      accountCode: clampStr(ln.accountCode, 20),
      debit: clampInt(ln.debit, 0, 200000000),
      credit: clampInt(ln.credit, 0, 200000000),
      memo: clampStr(ln.memo, 120)
    }));
    return {
      userId: clampStr(uid, 128),
      voucherNo: clampStr(record.voucherNo, 60),
      sourceKey: clampStr(record.sourceKey, 160),
      sourceModule: clampStr(record.sourceModule, 40),
      sourceId: clampStr(record.sourceId, 120),
      sourceFingerprint: clampStr(record.sourceFingerprint, 64),
      dateIso: clampStr(record.dateIso, 30),
      fy: clampStr(record.fy, 20),
      ay: clampStr(record.ay, 20),
      narration: clampStr(record.narration, 250),
      reason: clampStr(record.reason, 250),
      totalDebit: clampInt(record.totalDebit, 0, 200000000),
      totalCredit: clampInt(record.totalCredit, 0, 200000000),
      lines,
      status: 'POSTED',
      postedAtMs: clampInt(record.postedAtMs || Date.now(), 0, 9999999999999)
    };
  }

  function toFirestoreAccountingAuditLog(record, uid) {
    return {
      userId: clampStr(uid, 128),
      timestamp: clampStr(record.timestamp || new Date().toISOString(), 40),
      timestampMs: clampInt(record.timestampMs || Date.now(), 0, 9999999999999),
      fy: clampStr(record.fy, 20),
      action: clampStr(record.action, 60),
      targetType: clampStr(record.targetType, 60),
      targetId: clampStr(record.targetId, 120),
      actorEmail: clampStr(record.actorEmail || 'owner', 120),
      reason: clampStr(record.reason, 300),
      beforeSummary: clampStr(record.beforeSummary, 300),
      afterSummary: clampStr(record.afterSummary, 300)
    };
  }

  // --- STRIP TIMESTAMPS/META FOR STABLE CONTENT DIFF HASHING ---

  function canonicalSignature(collectionName, record) {
    const dummy = toCanonicalPayload(collectionName, record, 'sig', 0, 0);
    delete dummy.userId;
    delete dummy.version;
    delete dummy.clientUpdatedAtMs;
    return JSON.stringify(dummy);
  }

  function toCanonicalPayload(collectionName, record, uid, nextVersion, nowMs) {
    switch (collectionName) {
      case 'bookings': return toFirestoreBooking(record, uid, nextVersion, nowMs);
      case 'drivers': return toFirestoreDriver(record, uid, nextVersion, nowMs);
      case 'vehicles': return toFirestoreVehicle(record, uid, nextVersion, nowMs);
      case 'leads': return toFirestoreLead(record, uid, nextVersion, nowMs);
      case 'customers': return toFirestoreCustomer(record, uid, nextVersion, nowMs);
      case 'payments': return toFirestorePayment(record, uid, nextVersion, nowMs);
      case 'accounting_loans': return toFirestoreAccountingLoan(record, uid, nextVersion, nowMs);
      case 'accounting_assets': return toFirestoreAccountingAsset(record, uid, nextVersion, nowMs);
      case 'accounting_reviews': return toFirestoreAccountingReview(record, uid, nextVersion, nowMs);
      case 'accounting_journals': return toFirestoreAccountingJournal(record, uid);
      case 'accounting_audit_logs': return toFirestoreAccountingAuditLog(record, uid);
      default: throw new Error(`Unsupported collection: ${collectionName}`);
    }
  }

  // --- NATURAL-KEY FINGERPRINTS FOR DUPLICATE-FREE MIGRATION ---

  function recordFingerprint(collectionName, rec) {
    if (!rec) return '';
    switch (collectionName) {
      case 'bookings':
        return [
          normalizeTextKey(rec.customerName),
          normalizePhoneKey(rec.customerPhone),
          normalizeTextKey(rec.tripDate),
          normalizeTextKey(rec.pickupLocation),
          normalizeTextKey(rec.dropLocation),
          String(clampInt(rec.totalAmount, 0, 200000000))
        ].join('|');
      case 'customers':
        return [
          normalizeTextKey(rec.name),
          normalizePhoneKey(rec.phone),
          normalizeTextKey(rec.address)
        ].join('|');
      case 'drivers':
        return [
          normalizeTextKey(rec.name),
          normalizePhoneKey(rec.phone),
          normalizeTextKey(rec.licenseNumber)
        ].join('|');
      case 'vehicles':
        return [
          normalizeTextKey(rec.registrationNumber),
          normalizeTextKey(rec.modelName)
        ].join('|');
      case 'leads':
        return [
          normalizeTextKey(rec.clientName),
          normalizePhoneKey(rec.clientPhone),
          normalizeTextKey(rec.routeSummary || `${rec.pickupLocation || ''} to ${rec.dropLocation || ''}`)
        ].join('|');
      case 'payments':
        return [
          normalizeTextKey(rec.paymentDate),
          normalizeTextKey(rec.paymentCategory),
          normalizeTextKey(rec.paidTo),
          String(clampInt(rec.amount, 0, 200000000)),
          normalizeTextKey(rec.referenceNumber)
        ].join('|');
      default:
        return '';
    }
  }

  /**
   * Conflict resolution comparator (timestamp + version control):
   * Returns 'incoming' if incoming record is newer or higher version, else 'existing'.
   */
  function resolveSyncConflict(existingRecord, incomingRecord) {
    if (!existingRecord) return 'incoming';
    if (!incomingRecord) return 'existing';
    const existingVer = Number(existingRecord.version) || 0;
    const incomingVer = Number(incomingRecord.version) || 0;
    const existingTs = Math.max(
      timestampToMillis(existingRecord.updatedAt),
      Number(existingRecord.clientUpdatedAtMs) || 0
    );
    const incomingTs = Math.max(
      timestampToMillis(incomingRecord.updatedAt),
      Number(incomingRecord.clientUpdatedAtMs) || 0
    );

    if (incomingTs > existingTs) return 'incoming';
    if (existingTs > incomingTs) return 'existing';
    return incomingVer >= existingVer ? 'incoming' : 'existing';
  }

  /**
   * Computes which local records need to be migrated to cloud without creating
   * duplicates or overwriting newer cloud records.
   */
  function planSafeMigration(collectionName, localRecords, cloudRecords) {
    const cloudById = new Map();
    const cloudFingerprints = new Set();
    (cloudRecords || []).forEach(c => {
      if (!c) return;
      if (c.id) cloudById.set(String(c.id), c);
      const fp = recordFingerprint(collectionName, c);
      if (fp && fp.replace(/\|/g, '').length > 0) cloudFingerprints.add(fp);
    });

    const toCreate = [];
    const skippedDuplicates = [];
    const seenLocalFingerprints = new Set();

    (localRecords || []).forEach(localRec => {
      if (!localRec) return;
      const docId = sanitizeDocId(localRec.id, collectionName.slice(0, 3));
      const fp = recordFingerprint(collectionName, localRec);
      if (cloudById.has(docId)) {
        skippedDuplicates.push({ id: docId, reason: 'id_exists_in_cloud' });
        return;
      }
      if (fp && fp.replace(/\|/g, '').length > 0) {
        if (cloudFingerprints.has(fp) || seenLocalFingerprints.has(fp)) {
          skippedDuplicates.push({ id: docId, reason: 'fingerprint_exists' });
          return;
        }
        seenLocalFingerprints.add(fp);
      }
      toCreate.push({ id: docId, record: localRec });
    });

    return { toCreate, skippedDuplicates };
  }

  /**
   * Computes exact CREATE, UPDATE, DELETE operations between previous cloud state
   * and current local UI state.
   */
  const APPEND_ONLY_COLLECTIONS = new Set(['accounting_journals', 'accounting_audit_logs']);

  function computeCollectionDiff(collectionName, previousByIdMap, currentList) {
    const creates = [];
    const updates = [];
    const deletes = [];
    const seenIds = new Set();
    const isAppendOnly = APPEND_ONLY_COLLECTIONS.has(collectionName);

    (currentList || []).forEach(rec => {
      if (!rec) return;
      const docId = sanitizeDocId(rec.id, collectionName.slice(0, 3));
      seenIds.add(docId);
      const sig = canonicalSignature(collectionName, rec);
      const prev = previousByIdMap.get(docId);
      if (!prev) {
        creates.push({ id: docId, record: rec, signature: sig });
      } else if (!isAppendOnly && prev.signature !== sig) {
        updates.push({
          id: docId,
          record: rec,
          signature: sig,
          nextVersion: (Number(prev.version) || 1) + 1
        });
      }
    });

    if (!isAppendOnly) {
      previousByIdMap.forEach((prevMeta, docId) => {
        if (!seenIds.has(docId)) {
          deletes.push({ id: docId });
        }
      });
    }

    return { creates, updates, deletes };
  }

  // --- MAP FIRESTORE SNAPSHOT DOC TO WEB STATE SHAPE ---

  function fromFirestoreDoc(collectionName, docId, data, existingLocal) {
    const d = data || {};
    const createdMs = timestampToMillis(d.createdAt);
    const updatedMs = timestampToMillis(d.updatedAt) || Number(d.clientUpdatedAtMs) || createdMs;
    const base = {
      id: docId,
      userId: d.userId || '',
      version: Number(d.version) || 1,
      clientUpdatedAtMs: Number(d.clientUpdatedAtMs) || updatedMs,
      createdAt: createdMs,
      updatedAt: updatedMs
    };

    switch (collectionName) {
      case 'bookings': {
        const fuel = clampInt(d.fuelExpense, 0, 100000000);
        const bata = clampInt(d.driverBata, 0, 100000000);
        const tollExp = clampInt(d.tollExpense, 0, 100000000);
        const parkingExp = clampInt(d.parkingExpense, 0, 100000000);
        const otherExp = clampInt(d.otherExpense, 0, 100000000);
        const exactExp = fuel + bata + tollExp + parkingExp + otherExp;
        const baseAmt = clampInt(d.baseAmount, 0, 100000000);
        const gstAmt = clampInt(d.gstAmount, 0, 100000000);
        const inferredGstPct = d.gstPercent != null
          ? clampInt(d.gstPercent, 0, 28)
          : (baseAmt > 0 && gstAmt > 0 ? Math.round((gstAmt * 100) / baseAmt) : 0);
        return {
          ...base,
          customerName: d.customerName || '',
          companyName: d.companyName || '',
          customerAddress: d.customerAddress || '',
          customerPhone: d.customerPhone || '',
          pickupLocation: d.pickupLocation || '',
          dropLocation: d.dropLocation || '',
          tripPackage: d.tripPackage || 'One-Way Cab',
          pickupTime: d.pickupTime || (existingLocal && existingLocal.pickupTime) || '',
          vehicleCategory: d.vehicleCategory || 'Sedan',
          vehicleModel: d.vehicleModel || '',
          vehicleNumber: d.vehicleNumber || '',
          driverName: d.driverName || '',
          driverPhone: d.driverPhone || '',
          tripStatus: d.tripStatus || 'Completed',
          paymentStatus: d.paymentStatus || 'Pending',
          paymentChannel: d.paymentChannel || 'UPI',
          baseAmount: baseAmt,
          tollCharges: clampInt(d.tollCharges, 0, 100000000),
          parkingCharges: clampInt(d.parkingCharges, 0, 100000000),
          gstPercent: inferredGstPct,
          gstAmount: gstAmt,
          totalAmount: clampInt(d.totalAmount, 0, 200000000),
          expenseAmount: exactExp,
          fuelExpense: fuel,
          driverBata: bata,
          tollExpense: tollExp,
          parkingExpense: parkingExp,
          otherExpense: otherExp,
          expenseNotes: d.expenseNotes || '',
          distanceKm: clampInt(d.distanceKm, 0, 1000000),
          tripDate: d.tripDate || '',
          reminderDismissed: existingLocal ? Boolean(existingLocal.reminderDismissed) : false,
          lastRemindedAt: existingLocal ? (Number(existingLocal.lastRemindedAt) || 0) : 0,
          reminderCount: existingLocal ? (Number(existingLocal.reminderCount) || 0) : 0
        };
      }
      case 'drivers':
        return {
          ...base,
          name: d.name || '',
          phone: d.phone || '',
          address: d.address || '',
          licenseNumber: d.licenseNumber || '',
          aadharNumber: d.aadharNumber || '',
          selfiePhotoUri: d.selfiePhotoUri || '',
          documentsUploaded: d.documentsUploaded || '',
          assignedVehicle: d.assignedVehicle || '',
          vehicleCategory: d.vehicleCategory || 'Sedan',
          status: d.status || 'Available',
          tripsCompleted: clampInt(d.tripsCompleted, 0, 1000000),
          earningsTotal: clampInt(d.earningsTotal, 0, 100000000),
          uploadedDocs: (existingLocal && Array.isArray(existingLocal.uploadedDocs)) ? existingLocal.uploadedDocs : []
        };
      case 'vehicles':
        return {
          ...base,
          registrationNumber: d.registrationNumber || '',
          modelName: d.modelName || '',
          manufacturingYear: d.manufacturingYear || '',
          category: d.category || 'Sedan',
          status: d.status || 'Available',
          maintenanceCost: clampInt(d.maintenanceCost, 0, 100000000),
          serviceDate: d.serviceDate || '',
          nextServiceDate: d.nextServiceDate || '',
          serviceKilometers: clampInt(d.serviceKilometers, 0, 10000000),
          presentRunningKilometers: clampInt(d.presentRunningKilometers, 0, 10000000),
          nextServiceKilometers: clampInt(d.nextServiceKilometers, 0, 10000000),
          partsChanged: d.partsChanged || '',
          insuranceDetails: d.insuranceDetails || '',
          insuranceExpiryDate: d.insuranceExpiryDate || '',
          fitnessDetails: d.fitnessDetails || '',
          fitnessExpiryDate: d.fitnessExpiryDate || '',
          pollutionDetails: d.pollutionDetails || '',
          pollutionExpiryDate: d.pollutionExpiryDate || '',
          serviceNotes: d.serviceNotes || ''
        };
      case 'leads':
        return {
          ...base,
          clientName: d.clientName || '',
          clientPhone: d.clientPhone || '',
          customerAddress: d.customerAddress || '',
          clientEmail: d.clientEmail || '',
          pickupLocation: d.pickupLocation || '',
          dropLocation: d.dropLocation || '',
          routeSummary: d.routeSummary || '',
          travelDateTime: d.travelDateTime || '',
          tripType: d.tripType || 'One-Way Cab',
          preferredCategory: d.preferredCategory || 'AC Sedan (Dzire / Aura / Amaze)',
          quotedAmount: clampInt(d.quotedAmount, 0, 100000000),
          status: d.status || 'New (Fresh Inquiry)',
          priority: d.priority || 'Medium',
          passengersCount: clampInt(d.passengersCount != null ? d.passengersCount : 1, 0, 500),
          tripNotes: d.tripNotes || '',
          source: d.source || 'Direct Phone Call',
          referrerName: d.referrerName || '',
          referrerPhone: d.referrerPhone || '',
          referrerOrganization: d.referrerOrganization || '',
          referralCommission: d.referralCommission || '',
          commissionStatus: d.commissionStatus || 'None (No Commission)',
          referenceNotes: d.referenceNotes || '',
          createdViaNewLeadForm: existingLocal ? Boolean(existingLocal.createdViaNewLeadForm) : false,
          originDeviceId: existingLocal ? (existingLocal.originDeviceId || '') : ''
        };
      case 'customers':
        return {
          ...base,
          name: d.name || '',
          address: d.address || '',
          phone: d.phone || '',
          email: d.email || '',
          companyName: d.companyName || '',
          gstin: d.gstin || '',
          totalBookings: clampInt(d.totalBookings, 0, 1000000),
          totalBilled: clampInt(d.totalBilled, 0, 200000000),
          pendingBalance: clampInt(d.pendingBalance, 0, 200000000)
        };
      case 'payments':
        return {
          ...base,
          paymentCategory: d.paymentCategory || 'EMI Payment',
          paymentNotes: d.paymentNotes || '',
          amount: clampInt(d.amount, 0, 200000000),
          paidTo: d.paidTo || '',
          recipientPhone: d.recipientPhone || '',
          paymentChannel: d.paymentChannel || 'UPI',
          paymentStatus: d.paymentStatus || 'Paid',
          paymentDate: d.paymentDate || '',
          referenceNumber: d.referenceNumber || '',
          bookingId: d.bookingId || ''
        };
      case 'accounting_loans':
        return {
          ...base,
          loanName: d.loanName || 'Vehicle Loan',
          lenderName: d.lenderName || '',
          vehicleId: d.vehicleId || '',
          vehicleNumber: d.vehicleNumber || '',
          principalSanctioned: clampInt(d.principalSanctioned, 0, 200000000),
          openingPrincipal: clampInt(d.openingPrincipal, 0, 200000000),
          annualInterestRatePct: Number(d.annualInterestRatePct) || 0,
          tenureMonths: clampInt(d.tenureMonths, 1, 600),
          emiAmount: clampInt(d.emiAmount, 0, 50000000),
          startDate: d.startDate || ''
        };
      case 'accounting_assets':
        return {
          ...base,
          assetName: d.assetName || '',
          assetCategory: d.assetCategory || 'MOTOR_CAR_COMMERCIAL',
          depreciationBlockCode: d.depreciationBlockCode || 'BLOCK_MOTOR_VEHICLES',
          depreciationMethod: d.depreciationMethod || 'WDV',
          registrationNumber: d.registrationNumber || '',
          vehicleId: d.vehicleId || '',
          purchaseDate: d.purchaseDate || '',
          putToUseDate: d.putToUseDate || d.purchaseDate || '',
          purchaseCost: clampInt(d.purchaseCost, 0, 200000000),
          openingWdv: d.openingWdv != null ? clampInt(d.openingWdv, 0, 200000000) : null,
          customRatePct: d.customRatePct != null ? Number(d.customRatePct) : null,
          disposalDate: d.disposalDate || '',
          disposalProceeds: clampInt(d.disposalProceeds, 0, 200000000)
        };
      case 'accounting_reviews':
        return {
          ...base,
          sourceKey: d.sourceKey || '',
          action: d.action || 'CONFIRMED_ACCOUNT',
          accountCode: d.accountCode || '',
          creditAccountCode: d.creditAccountCode || '',
          loanId: d.loanId || '',
          principalAmount: d.principalAmount != null ? clampInt(d.principalAmount, 0, 200000000) : null,
          interestAmount: d.interestAmount != null ? clampInt(d.interestAmount, 0, 200000000) : null,
          reason: d.reason || '',
          confirmedBy: d.confirmedBy || '',
          confirmedAtMs: Number(d.confirmedAtMs) || 0
        };
      case 'accounting_journals':
        return {
          ...base,
          voucherNo: d.voucherNo || '',
          sourceKey: d.sourceKey || '',
          sourceModule: d.sourceModule || '',
          sourceId: d.sourceId || '',
          sourceFingerprint: d.sourceFingerprint || '',
          dateIso: d.dateIso || '',
          fy: d.fy || '',
          ay: d.ay || '',
          narration: d.narration || '',
          reason: d.reason || '',
          totalDebit: clampInt(d.totalDebit, 0, 200000000),
          totalCredit: clampInt(d.totalCredit, 0, 200000000),
          lines: Array.isArray(d.lines) ? d.lines : [],
          status: d.status || 'POSTED',
          postedAtMs: Number(d.postedAtMs) || 0
        };
      case 'accounting_audit_logs':
        return {
          ...base,
          timestamp: d.timestamp || '',
          timestampMs: Number(d.timestampMs) || 0,
          fy: d.fy || '',
          action: d.action || '',
          targetType: d.targetType || '',
          targetId: d.targetId || '',
          actorEmail: d.actorEmail || '',
          reason: d.reason || '',
          beforeSummary: d.beforeSummary || '',
          afterSummary: d.afterSummary || ''
        };
      default:
        return { ...base, ...d };
    }
  }

  function fromFirestoreAccountingConfig(data) {
    const d = data || {};
    return {
      activeFy: d.activeFy || '2026-27',
      entityType: d.entityType || 'INDIVIDUAL_PROPRIETOR',
      defaultTripExpenseChannel: d.defaultTripExpenseChannel === 'Bank' ? 'Bank' : 'Cash',
      taxRuleSets: (d.taxRuleSets && typeof d.taxRuleSets === 'object') ? d.taxRuleSets : {},
      openingBalancesByFy: (d.openingBalancesByFy && typeof d.openingBalancesByFy === 'object') ? d.openingBalancesByFy : {},
      fyLocks: (d.fyLocks && typeof d.fyLocks === 'object') ? d.fyLocks : {},
      version: Number(d.version) || 1,
      clientUpdatedAtMs: Number(d.clientUpdatedAtMs) || timestampToMillis(d.updatedAt)
    };
  }

  function fromFirestoreWorkspaceProfile(data, existingLogoDataUrl) {
    const d = data || {};
    const settings = {
      agencyName: d.agencyName || d.companyName || '',
      agencyGstin: d.agencyGstin || '',
      defaultGstPercent: clampInt(d.defaultGstPercent != null ? d.defaultGstPercent : 5, 0, 28)
    };
    const companyRegistration = (d.companyName || d.agencyName || d.ownerName)
      ? {
          companyName: d.companyName || d.agencyName || '',
          businessType: d.businessType || 'Tours & Travels',
          fleetSize: d.fleetSize || '',
          website: d.website || '',
          ownerName: d.ownerName || '',
          ownerDesignation: d.ownerDesignation || 'Proprietor',
          ownerPhone: d.ownerPhone || '',
          companyAddress: d.companyAddress || '',
          city: d.city || '',
          state: d.state || '',
          pincode: d.pincode || '',
          cityState: d.cityState || [d.city, d.state].filter(Boolean).join(', '),
          mobileNumber: d.mobileNumber || '',
          alternatePhone: d.alternatePhone || '',
          businessEmail: d.businessEmail || '',
          whatsappNumber: d.whatsappNumber || '',
          gstin: d.agencyGstin || '',
          panNumber: d.panNumber || '',
          defaultGstPercent: settings.defaultGstPercent,
          invoicePrefix: d.invoicePrefix || 'INV',
          companyLogoDataUrl: existingLogoDataUrl || '',
          paymentMethod: d.paymentMethod || 'UPI',
          selectedPlanId: d.selectedPlanId || d.subPlanId || 'MONTHLY_99',
          registeredAt: Number(d.registeredAtMillis) || 0
        }
      : null;

    const subExpires = Number(d.subExpiresAtMillis) || 0;
    const subscription = (d.subPlanId && subExpires > 0)
      ? {
          planId: d.subPlanId,
          planName: d.subPlanName || '',
          priceInr: clampInt(d.subPriceInr, 0, 1000000),
          isTrial: Boolean(d.subIsTrial),
          couponCode: d.subCouponCode || '',
          activatedAt: Number(d.subActivatedAtMillis) || 0,
          expiresAt: subExpires
        }
      : null;

    return {
      settings,
      companyRegistration,
      subscription,
      version: Number(d.version) || 1,
      clientUpdatedAtMs: Number(d.clientUpdatedAtMs) || timestampToMillis(d.updatedAt)
    };
  }

  const api = {
    FIRESTORE_DATABASE_ID,
    clampStr,
    clampInt,
    sanitizeDocId,
    normalizeVehicleCategory,
    normalizeTripStatus,
    normalizePaymentStatus,
    normalizeDriverStatus,
    normalizeVehicleStatus,
    timestampToMillis,
    toFirestoreBooking,
    toFirestoreDriver,
    toFirestoreVehicle,
    toFirestoreLead,
    toFirestoreCustomer,
    toFirestorePayment,
    toFirestoreWorkspaceProfile,
    toFirestoreAccountingConfig,
    toFirestoreAccountingLoan,
    toFirestoreAccountingAsset,
    toFirestoreAccountingReview,
    toFirestoreAccountingJournal,
    toFirestoreAccountingAuditLog,
    toCanonicalPayload,
    canonicalSignature,
    recordFingerprint,
    resolveSyncConflict,
    planSafeMigration,
    computeCollectionDiff,
    fromFirestoreDoc,
    fromFirestoreWorkspaceProfile,
    fromFirestoreAccountingConfig
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FleetCrmSyncCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
