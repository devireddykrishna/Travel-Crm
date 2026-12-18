import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './public/accounting-engine.js';
import './public/sync-core.js';

const eng = globalThis.FleetCrmAccountingEngine;
const syncCore = globalThis.FleetCrmSyncCore;

function buildRealisticTravelCrmFixture() {
  return {
    settings: {
      agencyName: 'Sri Krishna Travels',
      agencyGstin: '37AABCU9603R1ZM', // State 37 = Andhra Pradesh
      defaultGstPercent: 5
    },
    companyRegistration: {
      companyName: 'Sri Krishna Travels',
      gstin: '37AABCU9603R1ZM'
    },
    customers: [
      { id: 'cust_ap', name: 'Sujatha', phone: '9876543210', gstin: '37AADCS0472N1Z1' },
      { id: 'cust_ts', name: 'Ramesh Corporate', phone: '9988776655', gstin: '36AABCR1111A1Z5' } // State 36 = Telangana (Inter-state IGST)
    ],
    vehicles: [
      {
        id: 'veh_1',
        modelName: 'Swift Dzire',
        registrationNumber: 'AP39Y8820',
        serviceHistory: [
          {
            id: 'svc_1',
            serviceDate: '13-12-2026',
            odometer: 168500,
            serviceDetails: 'General Service',
            cost: 3500,
            note: 'Engine oil & filter'
          },
          {
            id: 'svc_dup',
            serviceDate: '14-12-2026',
            odometer: 168550,
            serviceDetails: 'Brake Pad Replacement',
            cost: 4200,
            note: 'Rear brakes'
          }
        ]
      }
    ],
    bookings: [
      // Intra-state AP booking (CGST + SGST), Paid via UPI, with direct trip expenses
      {
        id: 'bk_1',
        customerName: 'Sujatha',
        customerPhone: '9876543210',
        pickupLocation: 'Prasadampadu',
        dropLocation: 'Eluru',
        tripDate: '15-12-2026',
        vehicleNumber: 'AP39Y8820',
        driverName: 'Krishna',
        tripStatus: 'Completed',
        paymentStatus: 'Paid',
        paymentChannel: 'UPI',
        baseAmount: 2000,
        tollCharges: 100,
        parkingCharges: 50,
        gstPercent: 5,
        gstAmount: 100,
        totalAmount: 2250,
        fuelExpense: 300,
        driverBata: 200,
        tollExpense: 145,
        parkingExpense: 0,
        otherExpense: 0
      },
      // Inter-state TS corporate booking (IGST), Pending Receivable
      {
        id: 'bk_2',
        customerName: 'Ramesh Corporate',
        customerPhone: '9988776655',
        pickupLocation: 'Vijayawada',
        dropLocation: 'Hyderabad',
        tripDate: '10-01-2027',
        vehicleNumber: 'AP39Y8820',
        driverName: 'Krishna',
        tripStatus: 'Completed',
        paymentStatus: 'Pending',
        paymentChannel: 'Corporate Credit',
        baseAmount: 10000,
        tollCharges: 0,
        parkingCharges: 0,
        gstPercent: 5,
        gstAmount: 500,
        totalAmount: 10500,
        fuelExpense: 1800,
        driverBata: 400,
        tollExpense: 250,
        parkingExpense: 100,
        otherExpense: 50
      }
    ],
    payments: [
      // Deterministic Driver Salary
      {
        id: 'pay_sal_1',
        paymentDate: '01-12-2026',
        paymentCategory: 'Salaries',
        paidTo: 'Krishna Driver',
        amount: 18000,
        paymentChannel: 'Bank Transfer',
        paymentStatus: 'Paid',
        paymentNotes: 'Nov salary'
      },
      // Deterministic Office Rent
      {
        id: 'pay_rent_1',
        paymentDate: '05-12-2026',
        paymentCategory: 'Rent',
        paidTo: 'Vijayawada Office',
        amount: 6000,
        paymentChannel: 'Bank Transfer',
        paymentStatus: 'Paid',
        paymentNotes: 'Dec rent'
      },
      // Maintenance payment matching svc_dup (₹4,200 within 3 days -> should trigger Review Gate)
      {
        id: 'pay_maint_dup',
        paymentDate: '14-12-2026',
        paymentCategory: 'Maintenance',
        paidTo: 'Sri Sai Garage',
        amount: 4200,
        paymentChannel: 'UPI',
        paymentStatus: 'Paid',
        paymentNotes: 'Brake Pad Replacement'
      },
      // Vehicle EMI payment (linked after loan setup)
      {
        id: 'pay_emi_1',
        paymentDate: '07-12-2026',
        paymentCategory: 'EMI Payment',
        paidTo: 'HDFC Bank',
        amount: 15000,
        paymentChannel: 'Bank Transfer',
        paymentStatus: 'Paid',
        paymentNotes: 'AP39Y8820 Loan EMI'
      },
      // Ambiguous payment ("Other" -> MUST stop in Pending Review Queue)
      {
        id: 'pay_ambig_1',
        paymentDate: '16-12-2026',
        paymentCategory: 'Other',
        paidTo: 'Misc Vendor',
        amount: 1200,
        paymentChannel: 'Cash',
        paymentStatus: 'Paid',
        paymentNotes: 'Unclear voucher'
      },
      // Customer Receipt linked to bk_2
      {
        id: 'pay_rcpt_1',
        paymentDate: '15-01-2027',
        paymentCategory: 'Customer Receipt',
        paidTo: 'Ramesh Corporate',
        bookingId: 'bk_2',
        amount: 5000,
        paymentChannel: 'Bank Transfer',
        paymentStatus: 'Paid',
        paymentNotes: 'Part settlement for Hyd trip'
      }
    ]
  };
}

test('1 & 2 & 3. Double-Entry Dr=Cr, Trial Balance, Balance Sheet & Review Gate on uncertain items', () => {
  const crm = buildRealisticTravelCrmFixture();
  const originalSnapshot = JSON.stringify(crm);
  let acct = eng.createDefaultAccountingState();
  acct.activeFy = '2026-27';

  // Configure Opening Balances (Cash ₹50,000 + Bank ₹2,00,000 + Fleet Vehicle ₹6,00,000 = ₹8,50,000
  // vs Vehicle Loan ₹4,00,000 + Owner Capital ₹4,50,000 = ₹8,50,000)
  acct = eng.saveOpeningBalancesForFy(acct, '2026-27', {
    '1001': { debit: 50000, credit: 0 },
    '1002': { debit: 200000, credit: 0 },
    '1101': { debit: 600000, credit: 0 },
    '2001': { debit: 0, credit: 400000 },
    '3001': { debit: 0, credit: 450000 }
  }, 'tester@fleetcrm.app');

  // Dry-run before configuring Loan or resolving ambiguous items
  const dry1 = eng.runAccountingDryRun(crm, acct, { fyFilter: '2026-27' });

  // Requirement 10: Source CRM records completely untouched
  assert.equal(JSON.stringify(crm), originalSnapshot);

  // Requirement 9: Uncertain items (unlinked EMI, ambiguous "Other", possible maintenance duplicate) MUST stop in Review Queue
  const reasonCodes = dry1.pendingReviewItems.map(i => i.reasonCode);
  assert.ok(reasonCodes.includes('MISSING_EMI_LOAN_LINK'), 'Unlinked EMI must stop for review');
  assert.ok(reasonCodes.includes('AMBIGUOUS_PAYMENT_CATEGORY'), 'Ambiguous "Other" category must stop for review');
  assert.ok(reasonCodes.includes('POSSIBLE_MAINTENANCE_DUPLICATE'), 'Matching Maintenance payment & service entry must stop for review');

  // Strict Double-Entry & Balance Checks even on partial dry-run
  assert.equal(dry1.validationChecks.allVouchersBalanced, true);
  assert.equal(dry1.validationChecks.trialBalanceBalanced, true);
  assert.equal(dry1.validationChecks.trialBalanceDiff, 0);
  assert.equal(dry1.validationChecks.balanceSheetBalanced, true);
  assert.equal(dry1.validationChecks.balanceSheetDiff, 0);
  assert.equal(dry1.validationChecks.duplicateSourceKeysFound, 0);
});

test('4 & 5 & 6. Idempotent Duplicate Prevention, Vehicle EMI Principal vs Interest Separation & GST Split', () => {
  const crm = buildRealisticTravelCrmFixture();
  let acct = eng.createDefaultAccountingState();
  acct.activeFy = '2026-27';

  // Configure Loan Master: ₹4,00,000 opening principal at 12% p.a. -> 1% monthly = ₹4,000 interest, ₹11,000 principal on ₹15,000 EMI
  acct = eng.saveLoanMaster(acct, {
    id: 'loan_dzire',
    loanName: 'HDFC Dzire Loan',
    lenderName: 'HDFC Bank',
    vehicleId: 'veh_1',
    vehicleNumber: 'AP39Y8820',
    principalSanctioned: 500000,
    openingPrincipal: 400000,
    annualInterestRatePct: 12,
    tenureMonths: 36,
    emiAmount: 15000
  }, 'owner@fleetcrm.app');

  // Resolve the remaining 2 review items explicitly as user confirmation
  acct = eng.resolvePendingReviewItem(acct, 'PAYMENT:pay_ambig_1', {
    action: 'CONFIRMED_ACCOUNT',
    accountCode: '6005',
    reason: 'Confirmed hospitality expense'
  }, 'owner@fleetcrm.app');

  acct = eng.resolvePendingReviewItem(acct, 'VEHICLE_MAINT:veh_1:svc_dup', {
    action: 'MARK_DUPLICATE_IGNORE',
    reason: 'Already recorded in Payments ledger as pay_maint_dup'
  }, 'owner@fleetcrm.app');

  const dry = eng.runAccountingDryRun(crm, acct, { fyFilter: '2026-27' });
  assert.equal(dry.pendingReviewItems.length, 0);
  assert.equal(dry.ignoredDuplicates.length, 1);

  // Verify EMI Principal vs Interest split
  const emiVoucher = dry.proposedJournals.find(j => j.sourceKey === 'PAYMENT:pay_emi_1');
  assert.ok(emiVoucher, 'EMI voucher should be proposed once Loan Master is linked');
  const prinLine = emiVoucher.lines.find(l => l.accountCode === '2001');
  const intLine = emiVoucher.lines.find(l => l.accountCode === '7001');
  assert.equal(prinLine.debit, 11000, 'Loan Principal reduction should be ₹11,000');
  assert.equal(intLine.debit, 4000, 'Loan Interest expense should be ₹4,000');
  assert.equal(emiVoucher.totalDebit, 15000);
  assert.equal(emiVoucher.totalCredit, 15000);

  // Verify GST Split: bk_1 intra-state ₹100 -> CGST ₹50 + SGST ₹50; bk_2 inter-state ₹500 -> IGST ₹500
  assert.equal(dry.gstSummaryPreview.outputCgst, 50);
  assert.equal(dry.gstSummaryPreview.outputSgst, 50);
  assert.equal(dry.gstSummaryPreview.outputIgst, 500);
  assert.equal(dry.gstSummaryPreview.totalOutputGst, 600);

  // Post validated vouchers
  const post1 = eng.postValidatedDryRun(acct, dry, 'owner@fleetcrm.app');
  assert.ok(post1.postedCount > 0);
  acct = post1.accountingState;

  // Re-run dry-run & post again -> MUST post 0 duplicates (idempotent)
  const dryRepeat = eng.runAccountingDryRun(crm, acct, { fyFilter: '2026-27' });
  assert.equal(dryRepeat.proposedJournals.length, 0);
  assert.equal(dryRepeat.alreadyPosted.length, post1.postedCount);
  const post2 = eng.postValidatedDryRun(acct, dryRepeat, 'owner@fleetcrm.app');
  assert.equal(post2.postedCount, 0);
  assert.equal(dryRepeat.validationChecks.trialBalanceBalanced, true);
  assert.equal(dryRepeat.validationChecks.balanceSheetBalanced, true);
  assert.equal(dryRepeat.validationChecks.duplicateSourceKeysFound, 0);
});

test('7. Zero Hardcoded Tax/Depreciation/ITR Rules + FY Locking & Next-FY Roll-Forward', () => {
  const crm = buildRealisticTravelCrmFixture();
  let acct = eng.createDefaultAccountingState();
  acct.activeFy = '2026-27';

  // Confirm zero hardcoded fallback when FY ruleset is not yet configured
  const noRuleTax = eng.computeConfigurableTaxEstimate({ fy: '2026-27', taxableBusinessProfit: 900000, ruleSet: acct.taxRuleSets['2026-27'] });
  assert.equal(noRuleTax.configured, false);
  assert.equal(noRuleTax.reason, 'TAX_RULESET_NOT_CONFIGURED_FOR_FY');

  const noRuleDep = eng.computeConfigurableDepreciation([{ id: 'a1', assetName: 'Dzire', purchaseCost: 600000, purchaseDate: '2026-05-01' }], '2026-27', null);
  assert.equal(noRuleDep.configured, false);

  // Configure custom FY 2026-27 Ruleset (different rates to verify dynamic calculation)
  acct = eng.saveTaxRuleSetForFy(acct, {
    fy: '2026-27',
    ay: '2027-28',
    entityType: 'INDIVIDUAL_PROPRIETOR',
    regimes: {
      TEST_REGIME: {
        label: 'Test Configurable Regime',
        cessPct: 4,
        slabs: [
          { upto: 500000, ratePct: 0 },
          { upto: 1000000, ratePct: 10 },
          { upto: null, ratePct: 20 }
        ]
      }
    },
    depreciationBlocks: [
      {
        blockCode: 'BLOCK_MOTOR_VEHICLES',
        assetCategory: 'MOTOR_CAR_COMMERCIAL',
        methodDefault: 'WDV',
        wdvRatePct: 20,
        slmRatePct: 12,
        halfYearCutoffMmDd: '10-04',
        halfYearMultiplier: 0.5
      }
    ],
    itrFormRules: [
      {
        formCode: 'ITR-4',
        label: 'ITR-4 Presumptive',
        priority: 1,
        conditions: { entityTypes: ['INDIVIDUAL_PROPRIETOR'], maxVehicles: 10, requiresAudit: false }
      }
    ]
  }, 'owner@fleetcrm.app');

  // Tax check: ₹8,00,000 -> 10% of 3,00,000 = 30,000 + 4% cess (1,200) = ₹31,200
  const taxEval = eng.computeConfigurableTaxEstimate({
    fy: '2026-27',
    taxableBusinessProfit: 800000,
    ruleSet: acct.taxRuleSets['2026-27']
  });
  assert.equal(taxEval.configured, true);
  assert.equal(taxEval.regimeResults.TEST_REGIME.totalTax, 31200);

  // Half-year depreciation check: asset put to use on 2026-11-01 (>= Oct 4) at 20% WDV -> 10% = ₹60,000
  acct = eng.saveFixedAsset(acct, {
    id: 'ast_1',
    assetName: 'Swift Dzire AP39Y8820',
    depreciationBlockCode: 'BLOCK_MOTOR_VEHICLES',
    depreciationMethod: 'WDV',
    purchaseDate: '2026-11-01',
    putToUseDate: '2026-11-01',
    purchaseCost: 600000
  }, 'owner@fleetcrm.app');
  const depEval = eng.computeConfigurableDepreciation(acct.assets, '2026-27', acct.taxRuleSets['2026-27']);
  assert.equal(depEval.totalDepreciation, 60000);
  assert.equal(depEval.closingNetBlock, 540000);

  // ITR Eligibility check
  const itrEval = eng.evaluateConfigurableItrEligibility({
    entityType: 'INDIVIDUAL_PROPRIETOR',
    grossTurnover: 1200000,
    netProfit: 450000,
    vehicleCount: 2,
    auditRequired: false,
    ruleSet: acct.taxRuleSets['2026-27']
  });
  assert.equal(itrEval.recommendedForm.formCode, 'ITR-4');

  // Resolve all reviews & test FY Locking + Roll-forward into 2027-28
  acct = eng.saveLoanMaster(acct, {
    id: 'loan_1', loanName: 'HDFC', lenderName: 'HDFC Bank', vehicleNumber: 'AP39Y8820',
    principalSanctioned: 400000, openingPrincipal: 400000, annualInterestRatePct: 12, emiAmount: 15000
  }, 'owner@fleetcrm.app');
  acct = eng.resolvePendingReviewItem(acct, 'PAYMENT:pay_ambig_1', { action: 'CONFIRMED_ACCOUNT', accountCode: '6006' }, 'owner@fleetcrm.app');
  acct = eng.resolvePendingReviewItem(acct, 'VEHICLE_MAINT:veh_1:svc_dup', { action: 'MARK_DUPLICATE_IGNORE' }, 'owner@fleetcrm.app');
  const dryOk = eng.runAccountingDryRun(crm, acct, { fyFilter: '2026-27' });
  acct = eng.postValidatedDryRun(acct, dryOk, 'owner@fleetcrm.app').accountingState;

  acct = eng.lockFinancialYear(acct, '2026-27', crm, 'owner@fleetcrm.app', 'Closed FY 2026-27');
  assert.equal(acct.fyLocks['2026-27'].locked, true);
  assert.ok(acct.openingBalancesByFy['2027-28'], 'Next FY opening balances must be populated on FY lock');
  const tbNext = eng.computeTrialBalance([], acct.openingBalancesByFy['2027-28']);
  assert.equal(tbNext.isBalanced, true, 'Rolled-forward opening balances for 2027-28 must reconcile Dr == Cr');

  // Auditable adjustment voucher inside locked FY must be blocked
  assert.throws(() => {
    eng.postAdjustmentVoucher(acct, {
      date: '2026-12-20',
      narration: 'Backdated edit attempt',
      reason: 'Should fail',
      lines: [
        { accountCode: '6005', debit: 500, credit: 0 },
        { accountCode: '1001', debit: 0, credit: 500 }
      ]
    }, 'owner@fleetcrm.app');
  }, /locked/i);
});

test('8. Sync Core, Firestore Blueprint, Security Rules & Android Backward Compatibility Verification', () => {
  // Verify accounting sync-core mappers & append-only delete/update protection
  const uid = 'uid_tenant_1';
  const journal = {
    id: 'jr_1',
    voucherNo: 'JV-2026-27-0001',
    sourceKey: 'BOOKING:bk_1',
    sourceModule: 'BOOKING',
    sourceId: 'bk_1',
    sourceFingerprint: 'abc123',
    dateIso: '2026-12-15',
    fy: '2026-27',
    ay: '2027-28',
    narration: 'Booking Revenue',
    totalDebit: 2250,
    totalCredit: 2250,
    lines: [
      { accountCode: '1002', debit: 2250, credit: 0, memo: 'UPI' },
      { accountCode: '4001', debit: 0, credit: 2250, memo: 'Fare' }
    ],
    status: 'POSTED',
    postedAtMs: 1700000000000
  };
  const fsJournal = syncCore.toCanonicalPayload('accounting_journals', journal, uid, 1, 1700000000000);
  assert.equal(fsJournal.userId, uid);
  assert.equal(fsJournal.totalDebit, 2250);
  assert.equal(fsJournal.totalCredit, 2250);
  const roundTripJournal = syncCore.fromFirestoreDoc('accounting_journals', 'jr_1', fsJournal);
  assert.equal(roundTripJournal.voucherNo, 'JV-2026-27-0001');
  assert.equal(roundTripJournal.lines.length, 2);

  // Append-only collection diff must NEVER emit deletes or updates for existing posted journals/audit logs
  const registry = new Map([['jr_1', { signature: syncCore.canonicalSignature('accounting_journals', journal), version: 1 }]]);
  const appendDiff = syncCore.computeCollectionDiff('accounting_journals', registry, []);
  assert.equal(appendDiff.updates.length, 0);
  assert.equal(appendDiff.deletes.length, 0);

  // Accounting config round-trip check
  const cfgDoc = syncCore.toFirestoreAccountingConfig({
    activeFy: '2026-27',
    entityType: 'INDIVIDUAL_PROPRIETOR',
    defaultTripExpenseChannel: 'Cash',
    taxRuleSets: { '2026-27': { fy: '2026-27', ay: '2027-28' } },
    openingBalancesByFy: { '2026-27': { '1001': { debit: 10000, credit: 0 } } },
    fyLocks: {}
  }, uid, 1, 1700000000000);
  const decodedCfg = syncCore.fromFirestoreAccountingConfig(cfgDoc);
  assert.equal(decodedCfg.activeFy, '2026-27');
  assert.equal(decodedCfg.openingBalancesByFy['2026-27']['1001'].debit, 10000);

  // Verify original 7 collections are still intact in sync-core, firebase-sync, firestore.rules, and blueprint JSON
  ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'].forEach(col => {
    const sample = syncCore.toCanonicalPayload(col, { id: `id_${col}` }, uid, 1, 1700000000000);
    assert.equal(sample.userId, uid);
    const decoded = syncCore.fromFirestoreDoc(col, `id_${col}`, sample);
    assert.equal(decoded.id, `id_${col}`);
  });
  const fbSyncText = fs.readFileSync('./public/firebase-sync.js', 'utf8');
  assert.ok(fbSyncText.includes("'bookings'") && fbSyncText.includes("'payments'"));
  const blueprint = JSON.parse(fs.readFileSync('./firebase-blueprint.json', 'utf8'));
  const requiredEntities = ['WorkspaceProfile', 'Booking', 'Customer', 'Driver', 'Vehicle', 'Lead', 'PaymentRecord',
    'AccountingConfig', 'AccountingLoan', 'AccountingAsset', 'AccountingReviewDecision', 'AccountingJournal', 'AccountingAuditLog'];
  requiredEntities.forEach(name => {
    assert.ok(blueprint.entities[name], `Missing blueprint entity ${name}`);
  });

  const rulesText = fs.readFileSync('./firestore.rules', 'utf8');
  ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments',
   'accounting_config', 'accounting_loans', 'accounting_assets', 'accounting_reviews', 'accounting_journals', 'accounting_audit_logs']
    .forEach(col => {
      assert.ok(rulesText.includes(`match /${col}/`), `Missing Firestore security rule for ${col}`);
    });
  assert.ok(rulesText.includes('allow update: if false;') && rulesText.includes('allow delete: if false;'),
    'Immutable accounting_journals & accounting_audit_logs rules must block update and delete');
});
