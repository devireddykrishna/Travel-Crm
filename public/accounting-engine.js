/* ==========================================================================
   FleetCRM Double-Entry Financial Accounting & Tax Rules Engine (Phase 1 & 2)
   Pure UMD Module: Shared across Browser (window.FleetCrmAccountingEngine)
   and Node.js automated test suites.
   - Non-destructive: NEVER modifies or deletes source CRM records
   - Strict Double-Entry: Every voucher enforces sum(Debit) === sum(Credit)
   - Idempotent Duplicate Prevention: Deterministic sourceKey & fingerprint
   - Review Gate: Uncertain / ambiguous transactions require confirmation
   - Zero Hardcoded Tax Slabs / Rates in Calculation Engine: Driven by FY/AY config
   ========================================================================== */
(function (root) {
  'use strict';

  const ACCOUNT_GROUPS = {
    ASSET: 'ASSET',
    LIABILITY: 'LIABILITY',
    EQUITY: 'EQUITY',
    INCOME: 'INCOME',
    DIRECT_EXPENSE: 'DIRECT_EXPENSE',
    INDIRECT_EXPENSE: 'INDIRECT_EXPENSE',
    FINANCE_COST: 'FINANCE_COST',
    DEPRECIATION: 'DEPRECIATION',
    TAX_EXPENSE: 'TAX_EXPENSE'
  };

  const CHART_OF_ACCOUNTS = [
    // Assets
    { code: '1001', name: 'Cash in Hand', group: 'ASSET', subGroup: 'CURRENT_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1002', name: 'Bank & UPI Account', group: 'ASSET', subGroup: 'CURRENT_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1003', name: 'Trade Receivables (Customers)', group: 'ASSET', subGroup: 'CURRENT_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1004', name: 'Advances Paid & Prepaid Expenses', group: 'ASSET', subGroup: 'CURRENT_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1005', name: 'Input CGST Receivable', group: 'ASSET', subGroup: 'TAX_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1006', name: 'Input SGST Receivable', group: 'ASSET', subGroup: 'TAX_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1007', name: 'Input IGST Receivable', group: 'ASSET', subGroup: 'TAX_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1008', name: 'TDS & Advance Income Tax Receivable', group: 'ASSET', subGroup: 'TAX_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1101', name: 'Fleet Vehicles (Gross Block)', group: 'ASSET', subGroup: 'FIXED_ASSET', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '1102', name: 'Accumulated Depreciation — Fleet Vehicles', group: 'ASSET', subGroup: 'FIXED_ASSET_CONTRA', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '1103', name: 'Office Equipment & Other Fixed Assets', group: 'ASSET', subGroup: 'FIXED_ASSET', normalBalance: 'DEBIT', statement: 'BS' },

    // Liabilities
    { code: '2001', name: 'Vehicle Loans Payable (Principal)', group: 'LIABILITY', subGroup: 'NON_CURRENT_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2002', name: 'Supplier & Expense Payables', group: 'LIABILITY', subGroup: 'CURRENT_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2003', name: 'Output CGST Payable', group: 'LIABILITY', subGroup: 'TAX_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2004', name: 'Output SGST Payable', group: 'LIABILITY', subGroup: 'TAX_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2005', name: 'Output IGST Payable', group: 'LIABILITY', subGroup: 'TAX_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2006', name: 'Income Tax & Statutory Payable', group: 'LIABILITY', subGroup: 'TAX_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '2007', name: 'Customer Advances Received', group: 'LIABILITY', subGroup: 'CURRENT_LIABILITY', normalBalance: 'CREDIT', statement: 'BS' },

    // Equity / Capital
    { code: '3001', name: 'Owner Capital Account', group: 'EQUITY', subGroup: 'CAPITAL', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '3002', name: 'Owner Drawings & Withdrawals', group: 'EQUITY', subGroup: 'CAPITAL_CONTRA', normalBalance: 'DEBIT', statement: 'BS' },
    { code: '3003', name: 'Retained Earnings / Reserves', group: 'EQUITY', subGroup: 'RESERVES', normalBalance: 'CREDIT', statement: 'BS' },
    { code: '3004', name: 'Opening Balance Control Account', group: 'EQUITY', subGroup: 'OPENING_CONTROL', normalBalance: 'CREDIT', statement: 'BS' },

    // Income
    { code: '4001', name: 'Booking & Trip Fare Revenue', group: 'INCOME', subGroup: 'DIRECT_INCOME', normalBalance: 'CREDIT', statement: 'PL' },
    { code: '4002', name: 'Toll & Parking Billed Reimbursements', group: 'INCOME', subGroup: 'DIRECT_INCOME', normalBalance: 'CREDIT', statement: 'PL' },
    { code: '4003', name: 'Other Operating Income', group: 'INCOME', subGroup: 'INDIRECT_INCOME', normalBalance: 'CREDIT', statement: 'PL' },

    // Direct Trip Expenses
    { code: '5001', name: 'Fuel & Diesel Expenses', group: 'DIRECT_EXPENSE', subGroup: 'TRIP_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '5002', name: 'Driver Bata & Trip Allowances', group: 'DIRECT_EXPENSE', subGroup: 'TRIP_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '5003', name: 'Toll Gate & FASTag Expenses', group: 'DIRECT_EXPENSE', subGroup: 'TRIP_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '5004', name: 'Parking & Permit Expenses', group: 'DIRECT_EXPENSE', subGroup: 'TRIP_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '5005', name: 'Other Direct Trip Expenses', group: 'DIRECT_EXPENSE', subGroup: 'TRIP_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },

    // Indirect Operating Expenses
    { code: '6001', name: 'Vehicle Maintenance & Repairs', group: 'INDIRECT_EXPENSE', subGroup: 'FLEET_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '6002', name: 'Vehicle Insurance, Fitness, PUC & Road Tax', group: 'INDIRECT_EXPENSE', subGroup: 'FLEET_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '6003', name: 'Driver & Staff Salaries', group: 'INDIRECT_EXPENSE', subGroup: 'PAYROLL', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '6004', name: 'Office Rent & Utilities', group: 'INDIRECT_EXPENSE', subGroup: 'OFFICE_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '6005', name: 'Food, Hospitality & Office Misc', group: 'INDIRECT_EXPENSE', subGroup: 'OFFICE_EXPENSE', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '6006', name: 'Other Operational Expenses', group: 'INDIRECT_EXPENSE', subGroup: 'OTHER_OPEX', normalBalance: 'DEBIT', statement: 'PL' },

    // Finance & Depreciation & Tax
    { code: '7001', name: 'Vehicle Loan & Finance Interest', group: 'FINANCE_COST', subGroup: 'INTEREST', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '7002', name: 'Depreciation Expense', group: 'DEPRECIATION', subGroup: 'DEPRECIATION', normalBalance: 'DEBIT', statement: 'PL' },
    { code: '8001', name: 'Income Tax Provision Expense', group: 'TAX_EXPENSE', subGroup: 'TAX', normalBalance: 'DEBIT', statement: 'PL' }
  ];

  const ACCOUNTS_BY_CODE = new Map(CHART_OF_ACCOUNTS.map(a => [a.code, a]));

  function getAccount(code) {
    return ACCOUNTS_BY_CODE.get(String(code || '')) || null;
  }

  function roundMoney(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n);
  }

  function roundTwoDecimals(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }

  function cleanStr(val, maxLen = 250) {
    return String(val == null ? '' : val).trim().slice(0, maxLen);
  }

  function stableHash(input) {
    const str = typeof input === 'string' ? input : JSON.stringify(input || {});
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + i), 2246822519);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0')) + ((h2 >>> 0).toString(16).padStart(8, '0'));
  }

  /* ==========================================================================
     1. DATE & INDIAN FINANCIAL YEAR (APRIL 1 - MARCH 31) HELPERS
     ========================================================================== */
  function parseAnyDate(rawVal) {
    if (!rawVal) return null;
    if (rawVal instanceof Date && !Number.isNaN(rawVal.getTime())) {
      const y = rawVal.getFullYear();
      const m = rawVal.getMonth() + 1;
      const d = rawVal.getDate();
      return buildParsedDate(y, m, d);
    }
    const s = String(rawVal).trim();
    if (!s) return null;

    // YYYY-MM-DD or YYYY/MM/DD or ISO
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) {
      return buildParsedDate(Number(m[1]), Number(m[2]), Number(m[3]));
    }

    // DD-MM-YYYY or DD/MM/YYYY
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) {
      return buildParsedDate(Number(m[3]), Number(m[2]), Number(m[1]));
    }

    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      return buildParsedDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    }
    return null;
  }

  function buildParsedDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (
      probe.getUTCFullYear() !== year ||
      probe.getUTCMonth() + 1 !== month ||
      probe.getUTCDate() !== day
    ) {
      return null;
    }
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return {
      year,
      month,
      day,
      isoDate: `${year}-${mm}-${dd}`,
      dmyDate: `${dd}-${mm}-${year}`,
      epochMs: Date.UTC(year, month - 1, day)
    };
  }

  function getFinancialYearForDate(rawDate) {
    const parsed = parseAnyDate(rawDate);
    if (!parsed) return null;
    const startYear = parsed.month >= 4 ? parsed.year : parsed.year - 1;
    const endYear = startYear + 1;
    const endShort = String(endYear).slice(-2);
    const ayEndShort = String(endYear + 1).slice(-2);
    return {
      fy: `${startYear}-${endShort}`,
      ay: `${endYear}-${ayEndShort}`,
      startYear,
      endYear,
      startDateIso: `${startYear}-04-01`,
      endDateIso: `${endYear}-03-31`
    };
  }

  function getCurrentFinancialYear(refDate = new Date()) {
    return getFinancialYearForDate(refDate) || {
      fy: '2026-27',
      ay: '2027-28',
      startYear: 2026,
      endYear: 2027,
      startDateIso: '2026-04-01',
      endDateIso: '2027-03-31'
    };
  }

  function getFyDateBounds(fyLabel) {
    const m = String(fyLabel || '').trim().match(/^(\d{4})-(\d{2})$/);
    if (!m) return null;
    const startYear = Number(m[1]);
    const endYear = startYear + 1;
    const ayEndShort = String(endYear + 1).slice(-2);
    return {
      fy: `${startYear}-${String(endYear).slice(-2)}`,
      ay: `${endYear}-${ayEndShort}`,
      startYear,
      endYear,
      startDateIso: `${startYear}-04-01`,
      endDateIso: `${endYear}-03-31`
    };
  }

  function parseStateCodeFromGstin(gstin) {
    const clean = cleanStr(gstin, 20).toUpperCase();
    const m = clean.match(/^(\d{2})[A-Z]{5}\d{4}[A-Z]/);
    return m ? m[1] : '';
  }

  /* ==========================================================================
     2. CONFIGURABLE FY / AY TAX, DEPRECIATION & ITR RULE ENGINE (NO HARDCODING)
     ========================================================================== */
  function validateTaxRuleSet(ruleSet) {
    const errors = [];
    if (!ruleSet || typeof ruleSet !== 'object') {
      return { valid: false, errors: ['Missing FY/AY tax ruleset object.'] };
    }
    if (!getFyDateBounds(ruleSet.fy)) {
      errors.push('Invalid Financial Year format (expected YYYY-YY, e.g., 2026-27).');
    }
    if (!cleanStr(ruleSet.ay, 20)) {
      errors.push('Assessment Year (ay) is required.');
    }
    if (!cleanStr(ruleSet.entityType, 40)) {
      errors.push('Entity type is required.');
    }
    if (!ruleSet.regimes || typeof ruleSet.regimes !== 'object' || Object.keys(ruleSet.regimes).length === 0) {
      errors.push('At least one tax regime slab configuration is required.');
    } else {
      Object.entries(ruleSet.regimes).forEach(([key, reg]) => {
        if (!reg || !Array.isArray(reg.slabs) || reg.slabs.length === 0) {
          errors.push(`Regime "${key}" must define at least one slab.`);
        } else {
          reg.slabs.forEach((s, idx) => {
            if (typeof s.ratePct !== 'number' || s.ratePct < 0 || s.ratePct > 100) {
              errors.push(`Regime "${key}" slab #${idx + 1} has invalid ratePct.`);
            }
          });
        }
      });
    }
    if (!Array.isArray(ruleSet.depreciationBlocks) || ruleSet.depreciationBlocks.length === 0) {
      errors.push('At least one depreciation block rule must be configured for the FY.');
    }
    if (!Array.isArray(ruleSet.itrFormRules) || ruleSet.itrFormRules.length === 0) {
      errors.push('At least one ITR eligibility rule must be configured for the FY/AY.');
    }
    return { valid: errors.length === 0, errors };
  }

  /**
   * Creates an explicit, user-editable FY/AY Rule Profile from caller-supplied
   * configuration parameters (never silently invoked as hidden hardcoded math).
   */
  function createConfigurableTaxRuleSet(configInput) {
    const cfg = configInput || {};
    const bounds = getFyDateBounds(cfg.fy) || getCurrentFinancialYear();
    return {
      fy: bounds.fy,
      ay: cleanStr(cfg.ay || bounds.ay, 20),
      ruleVersion: Number(cfg.ruleVersion) || 1,
      entityType: cleanStr(cfg.entityType || 'INDIVIDUAL_PROPRIETOR', 40),
      notes: cleanStr(cfg.notes || 'User-configured FY/AY tax & depreciation ruleset', 300),
      regimes: cfg.regimes || {},
      presumptiveSchemes: Array.isArray(cfg.presumptiveSchemes) ? cfg.presumptiveSchemes : [],
      depreciationBlocks: Array.isArray(cfg.depreciationBlocks) ? cfg.depreciationBlocks : [],
      itrFormRules: Array.isArray(cfg.itrFormRules) ? cfg.itrFormRules : [],
      updatedAtMs: Date.now()
    };
  }

  function computeTaxForRegime(taxableIncomeInput, regimeConfig) {
    if (!regimeConfig || !Array.isArray(regimeConfig.slabs) || regimeConfig.slabs.length === 0) {
      return { configured: false, reason: 'REGIME_SLABS_NOT_CONFIGURED' };
    }
    const grossIncome = Math.max(0, Number(taxableIncomeInput) || 0);
    const stdDeduction = Math.max(0, Number(regimeConfig.standardDeduction) || 0);
    const taxableAfterDeduction = Math.max(0, grossIncome - stdDeduction);

    let prevCap = 0;
    let slabTax = 0;
    const slabBreakdown = [];
    const sortedSlabs = [...regimeConfig.slabs].sort((a, b) => {
      if (a.upto == null) return 1;
      if (b.upto == null) return -1;
      return Number(a.upto) - Number(b.upto);
    });

    for (const slab of sortedSlabs) {
      const cap = slab.upto == null ? Infinity : Number(slab.upto);
      const ratePct = Math.max(0, Number(slab.ratePct) || 0);
      if (taxableAfterDeduction <= prevCap) break;
      const portion = Math.max(0, Math.min(taxableAfterDeduction, cap) - prevCap);
      const taxInSlab = (portion * ratePct) / 100;
      slabTax += taxInSlab;
      slabBreakdown.push({
        from: prevCap,
        upto: cap === Infinity ? null : cap,
        ratePct,
        taxablePortion: roundMoney(portion),
        tax: roundTwoDecimals(taxInSlab)
      });
      prevCap = cap;
    }

    let rebateAmount = 0;
    const rebateMaxIncome = Number(regimeConfig.rebateMaxIncome) || 0;
    const rebateMaxTax = Number(regimeConfig.rebateMaxTax) || 0;
    if (rebateMaxIncome > 0 && taxableAfterDeduction <= rebateMaxIncome) {
      rebateAmount = rebateMaxTax > 0 ? Math.min(slabTax, rebateMaxTax) : slabTax;
    }

    const taxAfterRebate = Math.max(0, slabTax - rebateAmount);

    let surchargePct = 0;
    if (Array.isArray(regimeConfig.surchargeBrackets)) {
      regimeConfig.surchargeBrackets.forEach(br => {
        if (taxableAfterDeduction > Number(br.above || 0)) {
          surchargePct = Math.max(surchargePct, Number(br.ratePct) || 0);
        }
      });
    }
    const surchargeAmount = (taxAfterRebate * surchargePct) / 100;
    const cessPct = Math.max(0, Number(regimeConfig.cessPct) || 0);
    const cessAmount = ((taxAfterRebate + surchargeAmount) * cessPct) / 100;
    const totalTax = roundMoney(taxAfterRebate + surchargeAmount + cessAmount);

    return {
      configured: true,
      regimeName: regimeConfig.label || '',
      grossIncome: roundMoney(grossIncome),
      standardDeduction: roundMoney(stdDeduction),
      taxableIncome: roundMoney(taxableAfterDeduction),
      slabTax: roundMoney(slabTax),
      rebateAmount: roundMoney(rebateAmount),
      surchargeAmount: roundMoney(surchargeAmount),
      cessPct,
      cessAmount: roundMoney(cessAmount),
      totalTax,
      slabBreakdown
    };
  }

  function computeConfigurableTaxEstimate(params) {
    const { fy, taxableBusinessProfit, otherIncome = 0, deductions = 0, ruleSet } = params || {};
    const validation = validateTaxRuleSet(ruleSet);
    if (!validation.valid) {
      return {
        configured: false,
        fy: fy || null,
        ay: ruleSet?.ay || null,
        reason: 'TAX_RULESET_NOT_CONFIGURED_FOR_FY',
        errors: validation.errors
      };
    }

    const grossTotalIncome = Math.max(0, Number(taxableBusinessProfit || 0) + Number(otherIncome || 0));
    const netTaxableWithDeductions = Math.max(0, grossTotalIncome - Math.max(0, Number(deductions || 0)));

    const regimeResults = {};
    Object.entries(ruleSet.regimes).forEach(([regKey, regCfg]) => {
      const incomeInput = regCfg.allowChapterVIADeductions ? netTaxableWithDeductions : grossTotalIncome;
      regimeResults[regKey] = computeTaxForRegime(incomeInput, regCfg);
    });

    return {
      configured: true,
      fy: ruleSet.fy,
      ay: ruleSet.ay,
      entityType: ruleSet.entityType,
      grossTotalIncome: roundMoney(grossTotalIncome),
      deductionsApplied: roundMoney(deductions),
      regimeResults
    };
  }

  function computeConfigurableDepreciation(assetsList, fyLabel, ruleSet) {
    if (!ruleSet || !Array.isArray(ruleSet.depreciationBlocks) || ruleSet.depreciationBlocks.length === 0) {
      return {
        configured: false,
        fy: fyLabel,
        reason: 'DEPRECIATION_RULES_NOT_CONFIGURED',
        items: [],
        totalDepreciation: 0,
        closingNetBlock: 0
      };
    }
    const fyBounds = getFyDateBounds(fyLabel);
    if (!fyBounds) {
      return { configured: false, reason: 'INVALID_FY', items: [], totalDepreciation: 0, closingNetBlock: 0 };
    }

    const blockMap = new Map(ruleSet.depreciationBlocks.map(b => [cleanStr(b.blockCode, 40), b]));
    const items = [];
    let totalDep = 0;
    let totalOpeningWdv = 0;
    let totalAdditions = 0;
    let totalClosingWdv = 0;

    (assetsList || []).forEach(asset => {
      if (!asset) return;
      const block = blockMap.get(cleanStr(asset.depreciationBlockCode, 40))
        || ruleSet.depreciationBlocks.find(b => cleanStr(b.assetCategory, 40).toLowerCase() === cleanStr(asset.assetCategory, 40).toLowerCase());

      if (!block) {
        items.push({
          assetId: asset.id,
          assetName: asset.assetName || asset.registrationNumber || 'Asset',
          configured: false,
          reason: 'MISSING_DEPRECIATION_BLOCK_RULE',
          depreciation: 0
        });
        return;
      }

      const method = cleanStr(asset.depreciationMethod || block.methodDefault || 'WDV', 20).toUpperCase();
      const ratePct = Math.max(0, Number(asset.customRatePct != null ? asset.customRatePct : (method === 'SLM' ? block.slmRatePct : block.wdvRatePct)) || 0);
      const purchaseParsed = parseAnyDate(asset.purchaseDate);
      const putToUseParsed = parseAnyDate(asset.putToUseDate || asset.purchaseDate);
      const disposalParsed = parseAnyDate(asset.disposalDate);

      // Skip assets acquired after FY end
      if (purchaseParsed && purchaseParsed.isoDate > fyBounds.endDateIso) return;
      // Skip assets already disposed before FY start
      if (disposalParsed && disposalParsed.isoDate < fyBounds.startDateIso) return;

      const isPurchasedInFy = Boolean(
        purchaseParsed &&
        purchaseParsed.isoDate >= fyBounds.startDateIso &&
        purchaseParsed.isoDate <= fyBounds.endDateIso
      );

      const openingWdv = isPurchasedInFy
        ? 0
        : Math.max(0, Number(asset.openingWdv != null ? asset.openingWdv : asset.purchaseCost) || 0);
      const additionInFy = isPurchasedInFy ? Math.max(0, Number(asset.purchaseCost) || 0) : 0;
      const disposalProceeds = (disposalParsed && disposalParsed.isoDate >= fyBounds.startDateIso && disposalParsed.isoDate <= fyBounds.endDateIso)
        ? Math.max(0, Number(asset.disposalProceeds) || 0)
        : 0;

      // Half-year rule configurable via block.halfYearCutoffIso (default MM-DD = 10-04 i.e. <180 days from Oct 4)
      const cutoffMd = cleanStr(block.halfYearCutoffMmDd || '10-04', 10);
      const cutoffIso = `${fyBounds.startYear}-${cutoffMd}`;
      const isHalfYearAddition = Boolean(
        isPurchasedInFy &&
        putToUseParsed &&
        putToUseParsed.isoDate >= cutoffIso &&
        Number(block.halfYearMultiplier || 0.5) > 0
      );
      const halfMult = isHalfYearAddition ? Number(block.halfYearMultiplier || 0.5) : 1;

      const depreciableBaseBeforeHalf = Math.max(0, openingWdv + additionInFy - disposalProceeds);
      let depAmount = 0;
      if (method === 'SLM') {
        const originalCost = Math.max(0, Number(asset.purchaseCost) || depreciableBaseBeforeHalf);
        depAmount = Math.min(depreciableBaseBeforeHalf, roundMoney((originalCost * ratePct * halfMult) / 100));
      } else {
        const fullRateBase = Math.max(0, openingWdv - disposalProceeds);
        const depOpening = (fullRateBase * ratePct) / 100;
        const depAddition = (additionInFy * ratePct * halfMult) / 100;
        depAmount = Math.min(depreciableBaseBeforeHalf, roundMoney(depOpening + depAddition));
      }

      const closingWdv = Math.max(0, depreciableBaseBeforeHalf - depAmount);
      totalDep += depAmount;
      totalOpeningWdv += openingWdv;
      totalAdditions += additionInFy;
      totalClosingWdv += closingWdv;

      items.push({
        assetId: asset.id,
        assetName: asset.assetName || asset.registrationNumber || 'Asset',
        blockCode: block.blockCode,
        method,
        ratePct,
        isHalfYearAddition,
        openingWdv: roundMoney(openingWdv),
        additionInFy: roundMoney(additionInFy),
        disposalProceeds: roundMoney(disposalProceeds),
        depreciation: roundMoney(depAmount),
        closingWdv: roundMoney(closingWdv),
        configured: true
      });
    });

    return {
      configured: true,
      fy: fyBounds.fy,
      ay: ruleSet.ay,
      totalOpeningWdv: roundMoney(totalOpeningWdv),
      totalAdditions: roundMoney(totalAdditions),
      totalDepreciation: roundMoney(totalDep),
      closingNetBlock: roundMoney(totalClosingWdv),
      items
    };
  }

  function evaluateConfigurableItrEligibility(params) {
    const { entityType, grossTurnover, netProfit, vehicleCount = 0, auditRequired = false, ruleSet } = params || {};
    if (!ruleSet || !Array.isArray(ruleSet.itrFormRules) || ruleSet.itrFormRules.length === 0) {
      return { configured: false, reason: 'ITR_RULES_NOT_CONFIGURED' };
    }

    const activeEntity = cleanStr(entityType || ruleSet.entityType || 'INDIVIDUAL_PROPRIETOR', 40);
    const matches = [];
    const sortedRules = [...ruleSet.itrFormRules].sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999));

    sortedRules.forEach(rule => {
      const cond = rule.conditions || {};
      if (Array.isArray(cond.entityTypes) && cond.entityTypes.length > 0 && !cond.entityTypes.includes(activeEntity)) {
        return;
      }
      if (cond.maxTurnover != null && Number(grossTurnover) > Number(cond.maxTurnover)) {
        return;
      }
      if (cond.requiresAudit === true && !auditRequired) {
        return;
      }
      if (cond.requiresAudit === false && auditRequired) {
        return;
      }
      if (cond.maxVehicles != null && Number(vehicleCount) > Number(cond.maxVehicles)) {
        return;
      }
      matches.push({
        formCode: rule.formCode,
        label: rule.label,
        description: rule.description || '',
        priority: Number(rule.priority) || 999
      });
    });

    const presumptiveSummary = (ruleSet.presumptiveSchemes || []).map(scheme => {
      const eligibleEntity = !Array.isArray(scheme.eligibleEntities) || scheme.eligibleEntities.includes(activeEntity);
      const underTurnover = scheme.turnoverLimit == null || Number(grossTurnover) <= Number(scheme.turnoverLimit);
      const underVehicles = scheme.maxVehicles == null || Number(vehicleCount) <= Number(scheme.maxVehicles);
      const eligible = Boolean(eligibleEntity && underTurnover && underVehicles && !auditRequired);
      let deemedProfit = null;
      if (scheme.perVehicleMonthlyDeemedProfit != null && vehicleCount > 0) {
        deemedProfit = roundMoney(Number(scheme.perVehicleMonthlyDeemedProfit) * 12 * Number(vehicleCount));
      } else if (scheme.minProfitPct != null) {
        deemedProfit = roundMoney((Number(grossTurnover) * Number(scheme.minProfitPct)) / 100);
      }
      return {
        code: scheme.code,
        label: scheme.label,
        eligible,
        deemedMinimumProfit: deemedProfit,
        actualNetProfit: roundMoney(netProfit),
        booksAndAuditWarning: scheme.disallowAuditIfOpted && deemedProfit != null && Number(netProfit) < deemedProfit
          ? 'Actual profit is below presumptive threshold; books of accounts / tax audit rules in this FY config may apply.'
          : ''
      };
    });

    return {
      configured: true,
      fy: ruleSet.fy,
      ay: ruleSet.ay,
      entityType: activeEntity,
      recommendedForm: matches[0] || null,
      eligibleForms: matches,
      presumptiveSummary
    };
  }

  /* ==========================================================================
     3. VEHICLE LOAN & EMI PRINCIPAL / INTEREST SEPARATION
     ========================================================================== */
  function computeEmiSplit(emiAmountInput, loanRecord, explicitSplit = null, outstandingBefore = null) {
    const emiAmount = roundMoney(emiAmountInput);
    if (emiAmount <= 0) {
      return { ok: false, reason: 'INVALID_EMI_AMOUNT', principal: 0, interest: 0 };
    }

    if (explicitSplit && explicitSplit.principalAmount != null && explicitSplit.interestAmount != null) {
      const p = roundMoney(explicitSplit.principalAmount);
      const i = roundMoney(explicitSplit.interestAmount);
      if (p < 0 || i < 0 || p + i !== emiAmount) {
        return {
          ok: false,
          reason: 'EXPLICIT_EMI_SPLIT_MISMATCH',
          principal: p,
          interest: i
        };
      }
      return {
        ok: true,
        mode: 'EXPLICIT_SPLIT',
        principal: p,
        interest: i,
        outstandingBefore: outstandingBefore != null ? roundMoney(outstandingBefore) : null,
        outstandingAfter: outstandingBefore != null ? Math.max(0, roundMoney(outstandingBefore) - p) : null
      };
    }

    if (!loanRecord) {
      return { ok: false, reason: 'MISSING_EMI_LOAN_LINK', principal: 0, interest: 0 };
    }

    const ratePct = Number(loanRecord.annualInterestRatePct);
    const baseOutstanding = outstandingBefore != null
      ? Number(outstandingBefore)
      : Number(loanRecord.openingPrincipal != null ? loanRecord.openingPrincipal : loanRecord.principalSanctioned);

    if (!Number.isFinite(ratePct) || ratePct < 0 || !Number.isFinite(baseOutstanding) || baseOutstanding < 0) {
      return { ok: false, reason: 'INVALID_LOAN_PARAMETERS', principal: 0, interest: 0 };
    }

    const monthlyRate = ratePct / 12 / 100;
    const rawInterest = roundMoney(baseOutstanding * monthlyRate);
    if (rawInterest > emiAmount) {
      return {
        ok: false,
        reason: 'INTEREST_EXCEEDS_EMI_REQUIRES_CONFIRMATION',
        principal: 0,
        interest: rawInterest
      };
    }

    let principal = emiAmount - rawInterest;
    let interest = rawInterest;
    if (principal > baseOutstanding && baseOutstanding > 0) {
      principal = roundMoney(baseOutstanding);
      interest = emiAmount - principal;
    }

    return {
      ok: true,
      mode: 'AMORTIZATION_SCHEDULE',
      loanId: loanRecord.id,
      loanName: loanRecord.loanName || loanRecord.lenderName || 'Vehicle Loan',
      principal,
      interest,
      outstandingBefore: roundMoney(baseOutstanding),
      outstandingAfter: Math.max(0, roundMoney(baseOutstanding) - principal)
    };
  }

  /* ==========================================================================
     4. DOUBLE-ENTRY VOUCHER VALIDATION & CLASSIFICATION ENGINE
     ========================================================================== */
  function validateVoucherLines(lines) {
    if (!Array.isArray(lines) || lines.length < 2) {
      return { valid: false, reason: 'VOUCHER_NEEDS_AT_LEAST_TWO_LINES', totalDebit: 0, totalCredit: 0 };
    }
    let totalDebit = 0;
    let totalCredit = 0;
    for (const ln of lines) {
      if (!ln || !getAccount(ln.accountCode)) {
        return { valid: false, reason: `UNKNOWN_ACCOUNT_CODE_${ln?.accountCode || ''}`, totalDebit: 0, totalCredit: 0 };
      }
      const dr = roundMoney(ln.debit || 0);
      const cr = roundMoney(ln.credit || 0);
      if (dr < 0 || cr < 0 || (dr > 0 && cr > 0) || (dr === 0 && cr === 0)) {
        return { valid: false, reason: 'INVALID_LINE_DEBIT_CREDIT_VALUE', totalDebit: 0, totalCredit: 0 };
      }
      totalDebit += dr;
      totalCredit += cr;
    }
    if (totalDebit <= 0 || totalDebit !== totalCredit) {
      return { valid: false, reason: 'DEBIT_CREDIT_IMBALANCE', totalDebit, totalCredit };
    }
    return { valid: true, totalDebit, totalCredit };
  }

  function resolveChannelAccountCode(paymentChannel, paymentStatus) {
    const status = cleanStr(paymentStatus, 30).toLowerCase();
    if (status === 'pending') return '1003';
    const ch = cleanStr(paymentChannel, 50).toLowerCase();
    if (ch === 'cash') return '1001';
    if (ch.includes('credit') || ch.includes('corporate')) return '1003';
    return '1002';
  }

  function resolveOutflowChannelAccountCode(paymentChannel, paymentStatus) {
    const status = cleanStr(paymentStatus, 30).toLowerCase();
    if (status === 'pending') return '2002';
    const ch = cleanStr(paymentChannel, 50).toLowerCase();
    if (ch === 'cash') return '1001';
    return '1002';
  }

  function isIncomingReceiptCategory(catRaw) {
    const cat = cleanStr(catRaw, 80).toLowerCase();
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

  function classifyDeterministicPaymentAccount(catRaw) {
    const cat = cleanStr(catRaw, 80).toLowerCase();
    if (!cat) return { certain: false, reasonCode: 'AMBIGUOUS_PAYMENT_CATEGORY' };

    if (cat === 'emi' || cat === 'emi payment' || cat === 'emi payments' || cat.includes('emi')) {
      return { certain: true, kind: 'EMI' };
    }
    if (cat === 'salaries' || cat === 'salary' || cat === 'staff salary' || cat === 'driver salary' || cat === 'driver salaries') {
      return { certain: true, kind: 'EXPENSE', accountCode: '6003' };
    }
    if (cat === 'rent' || cat === 'office rent') {
      return { certain: true, kind: 'EXPENSE', accountCode: '6004' };
    }
    if (cat === 'office / business expenses' || cat === 'office/business expenses' || cat === 'office & business expenses' || cat === 'office expenses' || cat === 'utilities' || cat === 'electricity' || cat === 'internet') {
      return { certain: true, kind: 'EXPENSE', accountCode: '6004' };
    }
    if (cat === 'food & beverages' || cat === 'food') {
      return { certain: true, kind: 'EXPENSE', accountCode: '6005' };
    }
    if (cat === 'vehicle expenses' || cat === 'vehicle expense' || cat === 'vehicle insurance' || cat === 'insurance' || cat === 'permit' || cat === 'road tax') {
      return { certain: true, kind: 'EXPENSE', accountCode: '6002' };
    }
    if (cat === 'maintenance' || cat === 'maintenance expense' || cat === 'maintenance expenses' || cat === 'vehicle maintenance' || cat === 'service' || cat === 'repair' || cat === 'repairs') {
      return { certain: true, kind: 'MAINTENANCE', accountCode: '6001' };
    }

    // Uncertain / ambiguous categories MUST require user confirmation
    return {
      certain: false,
      reasonCode: 'AMBIGUOUS_PAYMENT_CATEGORY',
      suggestedAccounts: ['6006', '1004', '3002', '1101', '2006', '6003']
    };
  }

  function findCustomerGstinForBooking(booking, customersList) {
    if (!booking || !Array.isArray(customersList)) return '';
    const bName = cleanStr(booking.customerName, 100).toLowerCase();
    const bPhone = String(booking.customerPhone || '').replace(/\D/g, '').slice(-10);
    const match = customersList.find(c => {
      if (!c) return false;
      const cName = cleanStr(c.name, 100).toLowerCase();
      const cPhone = String(c.phone || '').replace(/\D/g, '').slice(-10);
      if (bPhone && cPhone && bPhone === cPhone) return true;
      return bName && cName && bName === cName;
    });
    return match ? cleanStr(match.gstin, 30).toUpperCase() : '';
  }

  function computeGstSplitLines(gstAmount, agencyGstin, customerGstin) {
    const gst = roundMoney(gstAmount);
    if (gst <= 0) return [];
    const agencyState = parseStateCodeFromGstin(agencyGstin);
    const custState = parseStateCodeFromGstin(customerGstin);
    const isInterState = Boolean(agencyState && custState && agencyState !== custState);
    if (isInterState) {
      return [{ accountCode: '2005', debit: 0, credit: gst, memo: 'Output IGST' }];
    }
    const cgst = Math.floor(gst / 2);
    const sgst = gst - cgst;
    const lines = [];
    if (cgst > 0) lines.push({ accountCode: '2003', debit: 0, credit: cgst, memo: 'Output CGST' });
    if (sgst > 0) lines.push({ accountCode: '2004', debit: 0, credit: sgst, memo: 'Output SGST' });
    return lines;
  }

  /* ==========================================================================
     5. NON-DESTRUCTIVE DRY-RUN ENGINE & REVIEW QUEUE
     ========================================================================== */
  function createDefaultAccountingState() {
    const curFy = getCurrentFinancialYear();
    return {
      version: 1,
      activeFy: curFy.fy,
      entityType: 'INDIVIDUAL_PROPRIETOR',
      defaultTripExpenseChannel: 'Cash', // 'Cash' (1001) or 'Bank' (1002)
      taxRuleSets: {},         // keyed by FY e.g. '2026-27' -> configurable tax/dep/ITR rules
      openingBalancesByFy: {}, // keyed by FY -> { accountCode: { debit: n, credit: n } }
      fyLocks: {},             // keyed by FY -> { locked: bool, lockedAtMs, lockedBy, notes }
      loans: [],               // Vehicle Loan masters for Principal vs Interest split
      assets: [],              // Fleet / Office Fixed Asset register for configurable depreciation
      reviewDecisions: {},     // keyed by sourceKey -> { action: 'CONFIRMED_ACCOUNT'|'CONFIRMED_EMI_SPLIT'|'MARK_DUPLICATE_IGNORE'|'OVERRIDE_VOUCHER', ... }
      postedJournals: [],      // Immutable posted journal entries
      adjustments: [],         // Manual / correction double-entry vouchers & capital/drawings
      auditLogs: []            // Append-only audit log entries
    };
  }

  function normalizeAccountingState(raw) {
    const def = createDefaultAccountingState();
    const s = raw && typeof raw === 'object' ? raw : {};
    return {
      ...def,
      ...s,
      taxRuleSets: (s.taxRuleSets && typeof s.taxRuleSets === 'object') ? s.taxRuleSets : {},
      openingBalancesByFy: (s.openingBalancesByFy && typeof s.openingBalancesByFy === 'object') ? s.openingBalancesByFy : {},
      fyLocks: (s.fyLocks && typeof s.fyLocks === 'object') ? s.fyLocks : {},
      loans: Array.isArray(s.loans) ? s.loans : [],
      assets: Array.isArray(s.assets) ? s.assets : [],
      reviewDecisions: (s.reviewDecisions && typeof s.reviewDecisions === 'object') ? s.reviewDecisions : {},
      postedJournals: Array.isArray(s.postedJournals) ? s.postedJournals : [],
      adjustments: Array.isArray(s.adjustments) ? s.adjustments : [],
      auditLogs: Array.isArray(s.auditLogs) ? s.auditLogs : []
    };
  }

  function matchUniqueLoanForPayment(payment, loansList) {
    const loans = Array.isArray(loansList) ? loansList : [];
    if (payment.loanId) {
      const exact = loans.find(l => l && l.id === payment.loanId);
      return exact ? { loan: exact, ambiguous: false } : { loan: null, ambiguous: false };
    }
    const paidTo = cleanStr(payment.paidTo, 120).toLowerCase();
    const notes = cleanStr(payment.paymentNotes, 300).toLowerCase();
    const amt = roundMoney(payment.amount);
    const candidates = loans.filter(l => {
      if (!l) return false;
      const lender = cleanStr(l.lenderName, 120).toLowerCase();
      const lname = cleanStr(l.loanName, 120).toLowerCase();
      const veh = cleanStr(l.vehicleNumber, 40).toLowerCase();
      const textHit = (lender && (paidTo.includes(lender) || notes.includes(lender))) ||
        (lname && (paidTo.includes(lname) || notes.includes(lname))) ||
        (veh && notes.includes(veh));
      const emiMatch = roundMoney(l.emiAmount) > 0 && Math.abs(roundMoney(l.emiAmount) - amt) <= 10;
      return textHit || (loans.length === 1 && emiMatch);
    });
    if (candidates.length === 1) return { loan: candidates[0], ambiguous: false };
    if (candidates.length > 1) return { loan: null, ambiguous: true };
    return { loan: null, ambiguous: false };
  }

  function detectPotentialMaintenanceDuplicate(serviceDateIso, cost, paymentsList) {
    const targetAmt = roundMoney(cost);
    const svcParsed = parseAnyDate(serviceDateIso);
    if (targetAmt <= 0 || !svcParsed) return null;
    return (paymentsList || []).find(p => {
      if (!p) return false;
      const cls = classifyDeterministicPaymentAccount(p.paymentCategory);
      if (cls.kind !== 'MAINTENANCE') return false;
      if (roundMoney(p.amount) !== targetAmt) return false;
      const payParsed = parseAnyDate(p.paymentDate);
      if (!payParsed) return false;
      return Math.abs(payParsed.epochMs - svcParsed.epochMs) <= 3 * 86400000;
    }) || null;
  }

  /**
   * Non-destructive Dry-Run: evaluates ALL CRM records read-only and outputs:
   * - proposedJournals (ready to post cleanly with Dr == Cr)
   * - pendingReviewItems (uncertain transactions stopped for user confirmation)
   * - alreadyPosted (idempotent duplicate prevention)
   * - trialBalancePreview, plPreview, balanceSheetPreview, gstSummaryPreview, validationChecks
   */
  function runAccountingDryRun(crmState, rawAccountingState, options = {}) {
    const crm = crmState || {};
    const acct = normalizeAccountingState(rawAccountingState);
    const fyFilter = options.fyFilter ? cleanStr(options.fyFilter, 20) : '';
    const bookings = Array.isArray(crm.bookings) ? crm.bookings : [];
    const payments = Array.isArray(crm.payments) ? crm.payments : [];
    const vehicles = Array.isArray(crm.vehicles) ? crm.vehicles : [];
    const customers = Array.isArray(crm.customers) ? crm.customers : [];
    const agencyGstin = cleanStr(crm.companyRegistration?.gstin || crm.settings?.agencyGstin || '', 30);

    const postedBySourceKey = new Map();
    acct.postedJournals.forEach(j => {
      if (j && j.sourceKey && j.status !== 'REVERSED') {
        postedBySourceKey.set(j.sourceKey, j);
      }
    });

    // Track running loan principals deterministically across sorted EMIs
    const loanOutstandingMap = new Map();
    acct.loans.forEach(l => {
      if (l && l.id) {
        loanOutstandingMap.set(
          l.id,
          Math.max(0, roundMoney(l.openingPrincipal != null ? l.openingPrincipal : l.principalSanctioned))
        );
      }
    });

    const proposedJournals = [];
    const pendingReviewItems = [];
    const alreadyPosted = [];
    const ignoredDuplicates = [];

    function evaluateCandidate(candidate) {
      const { sourceKey, sourceModule, sourceId, dateIso, fy, ay, narration, lines, fingerprint, meta } = candidate;
      if (fyFilter && fy !== fyFilter) return;

      const decision = acct.reviewDecisions[sourceKey] || null;
      if (decision && decision.action === 'MARK_DUPLICATE_IGNORE') {
        ignoredDuplicates.push({ sourceKey, sourceModule, sourceId, fy, dateIso, narration, reason: decision.reason || 'Confirmed duplicate/ignore' });
        return;
      }

      const existingPosted = postedBySourceKey.get(sourceKey);
      if (existingPosted) {
        if (existingPosted.sourceFingerprint === fingerprint) {
          alreadyPosted.push({ sourceKey, voucherNo: existingPosted.voucherNo, fy, dateIso });
          return;
        }
        pendingReviewItems.push({
          sourceKey,
          sourceModule,
          sourceId,
          fy,
          ay,
          dateIso,
          narration,
          amount: candidate.amount || 0,
          reasonCode: 'SOURCE_MODIFIED_AFTER_POSTING',
          reasonMessage: 'Source transaction changed after journal posting. Confirm an adjustment voucher instead of overwriting.',
          suggestedAccounts: [],
          meta
        });
        return;
      }

      if (acct.fyLocks[fy]?.locked) {
        pendingReviewItems.push({
          sourceKey,
          sourceModule,
          sourceId,
          fy,
          ay,
          dateIso,
          narration,
          amount: candidate.amount || 0,
          reasonCode: 'LOCKED_FY_PERIOD',
          reasonMessage: `Financial Year ${fy} is locked. Post an adjustment voucher in an open period or unlock FY.`,
          suggestedAccounts: [],
          meta
        });
        return;
      }

      const check = validateVoucherLines(lines);
      if (!check.valid) {
        pendingReviewItems.push({
          sourceKey,
          sourceModule,
          sourceId,
          fy,
          ay,
          dateIso,
          narration,
          amount: candidate.amount || 0,
          reasonCode: check.reason,
          reasonMessage: 'Double-entry lines failed balance validation.',
          suggestedAccounts: [],
          meta
        });
        return;
      }

      proposedJournals.push({
        sourceKey,
        sourceModule,
        sourceId,
        sourceFingerprint: fingerprint,
        dateIso,
        fy,
        ay,
        narration,
        totalDebit: check.totalDebit,
        totalCredit: check.totalCredit,
        lines,
        meta,
        status: 'PROPOSED'
      });
    }

    // ----------------------------------------------------------------------
    // A. BOOKING REVENUE, RECEIVABLES, OUTPUT GST & TRIP EXPENSES
    // ----------------------------------------------------------------------
    bookings.forEach((b, idx) => {
      if (!b) return;
      const bId = cleanStr(b.id || `bk_idx_${idx}`, 120);
      const parsedDate = parseAnyDate(b.tripDate);
      const fyInfo = parsedDate ? getFinancialYearForDate(parsedDate.isoDate) : null;
      const statusLower = cleanStr(b.tripStatus, 30).toLowerCase();

      if (statusLower === 'cancelled') {
        const postedRev = postedBySourceKey.get(`BOOKING:${bId}`);
        if (postedRev) {
          pendingReviewItems.push({
            sourceKey: `BOOKING_CANCEL_CHECK:${bId}`,
            sourceModule: 'BOOKING',
            sourceId: bId,
            fy: postedRev.fy,
            ay: postedRev.ay,
            dateIso: parsedDate ? parsedDate.isoDate : postedRev.dateIso,
            narration: `Cancelled Booking ${b.customerName || bId}`,
            amount: postedRev.totalDebit,
            reasonCode: 'CANCELLED_AFTER_POSTING',
            reasonMessage: 'Booking is now Cancelled after having been posted. Review and post a reversal voucher.',
            suggestedAccounts: ['4001', '1003']
          });
        }
        return;
      }

      if (!parsedDate || !fyInfo) {
        pendingReviewItems.push({
          sourceKey: `BOOKING:${bId}`,
          sourceModule: 'BOOKING',
          sourceId: bId,
          fy: acct.activeFy,
          ay: getFyDateBounds(acct.activeFy)?.ay || '',
          dateIso: '',
          narration: `Booking: ${b.customerName || bId}`,
          amount: roundMoney(b.totalAmount),
          reasonCode: 'INVALID_OR_MISSING_DATE',
          reasonMessage: 'Trip date is missing or invalid; confirm date/FY before posting.',
          suggestedAccounts: ['4001']
        });
        return;
      }

      const baseAmt = Math.max(0, roundMoney(b.baseAmount));
      const tollChg = Math.max(0, roundMoney(b.tollCharges));
      const parkChg = Math.max(0, roundMoney(b.parkingCharges));
      const gstAmt = Math.max(0, roundMoney(b.gstAmount));
      const totalAmt = Math.max(0, roundMoney(b.totalAmount != null ? b.totalAmount : (baseAmt + tollChg + parkChg + gstAmt)));

      const bookingKey = `BOOKING:${bId}`;
      const decision = acct.reviewDecisions[bookingKey] || null;
      const expectedTotal = baseAmt + tollChg + parkChg + gstAmt;
      const hasTotalMismatch = Math.abs(expectedTotal - totalAmt) > 1;
      const hasIncompleteGst = (Number(b.gstPercent) > 0 && gstAmt === 0 && baseAmt > 0) || (gstAmt > 0 && baseAmt === 0);

      if ((hasTotalMismatch || hasIncompleteGst) && !(decision && decision.action === 'CONFIRM_BOOKING_AS_IS')) {
        pendingReviewItems.push({
          sourceKey: bookingKey,
          sourceModule: 'BOOKING',
          sourceId: bId,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          dateIso: parsedDate.isoDate,
          narration: `Booking: ${b.customerName || 'Customer'} (${b.pickupLocation || ''} -> ${b.dropLocation || ''})`,
          amount: totalAmt,
          reasonCode: hasTotalMismatch ? 'BOOKING_TOTAL_MISMATCH' : 'INCOMPLETE_GST_BREAKUP',
          reasonMessage: hasTotalMismatch
            ? `Base+Toll+Parking+GST (${expectedTotal}) differs from Total (${totalAmt}). Confirm handling before posting.`
            : 'GST % is set while GST amount is 0 (or GST > 0 with Base 0). Confirm tax treatment.',
          suggestedAccounts: ['4001', '2003', '2004'],
          meta: { baseAmt, tollChg, parkChg, gstAmt, totalAmt, expectedTotal }
        });
      } else if (totalAmt > 0) {
        const custGstin = findCustomerGstinForBooking(b, customers);
        const drCode = resolveChannelAccountCode(b.paymentChannel, b.paymentStatus);
        const lines = [{ accountCode: drCode, debit: totalAmt, credit: 0, memo: `${b.paymentStatus || 'Paid'} via ${b.paymentChannel || 'UPI'}` }];

        if (baseAmt > 0) lines.push({ accountCode: '4001', debit: 0, credit: baseAmt, memo: 'Trip Fare' });
        if (tollChg + parkChg > 0) lines.push({ accountCode: '4002', debit: 0, credit: tollChg + parkChg, memo: 'Toll & Parking Billed' });
        const gstLines = computeGstSplitLines(gstAmt, agencyGstin, custGstin);
        lines.push(...gstLines);

        // If confirmed-as-is with slight rounding variance (<= ₹1 or user override), absorb into 4001 cleanly
        const sumCr = lines.reduce((s, l) => s + l.credit, 0);
        if (totalAmt !== sumCr) {
          const diff = totalAmt - sumCr;
          if (diff > 0) {
            lines.push({ accountCode: '4001', debit: 0, credit: diff, memo: 'Confirmed fare rounding' });
          } else {
            lines.push({ accountCode: '4003', debit: Math.abs(diff), credit: 0, memo: 'Confirmed fare discount/rounding' });
          }
        }

        const fingerprint = stableHash({ baseAmt, tollChg, parkChg, gstAmt, totalAmt, drCode, dateIso: parsedDate.isoDate, custGstin });
        evaluateCandidate({
          sourceKey: bookingKey,
          sourceModule: 'BOOKING',
          sourceId: bId,
          dateIso: parsedDate.isoDate,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          narration: `Booking Revenue: ${b.customerName || 'Customer'} (${b.pickupLocation || ''} -> ${b.dropLocation || ''})`,
          amount: totalAmt,
          lines,
          fingerprint,
          meta: { tripStatus: b.tripStatus, paymentStatus: b.paymentStatus, gstAmount: gstAmt, baseAmount: baseAmt }
        });
      }

      // Trip Direct Expenses on the Booking
      const fuel = Math.max(0, roundMoney(b.fuelExpense));
      const bata = Math.max(0, roundMoney(b.driverBata));
      const tollExp = Math.max(0, roundMoney(b.tollExpense));
      const parkExp = Math.max(0, roundMoney(b.parkingExpense));
      const otherExp = Math.max(0, roundMoney(b.otherExpense));
      const tripExpTotal = fuel + bata + tollExp + parkExp + otherExp;

      if (tripExpTotal > 0) {
        const expLines = [];
        if (fuel > 0) expLines.push({ accountCode: '5001', debit: fuel, credit: 0, memo: 'Fuel Expense' });
        if (bata > 0) expLines.push({ accountCode: '5002', debit: bata, credit: 0, memo: 'Driver Bata' });
        if (tollExp > 0) expLines.push({ accountCode: '5003', debit: tollExp, credit: 0, memo: 'Toll Expense' });
        if (parkExp > 0) expLines.push({ accountCode: '5004', debit: parkExp, credit: 0, memo: 'Parking Expense' });
        if (otherExp > 0) expLines.push({ accountCode: '5005', debit: otherExp, credit: 0, memo: 'Other Trip Expense' });
        const paidCode = cleanStr(acct.defaultTripExpenseChannel, 20).toLowerCase() === 'bank' ? '1002' : '1001';
        expLines.push({ accountCode: paidCode, debit: 0, credit: tripExpTotal, memo: 'Trip Expenses Paid' });

        const expKey = `BOOKING_EXPENSE:${bId}`;
        const expFp = stableHash({ fuel, bata, tollExp, parkExp, otherExp, paidCode, dateIso: parsedDate.isoDate });
        evaluateCandidate({
          sourceKey: expKey,
          sourceModule: 'BOOKING_EXPENSE',
          sourceId: bId,
          dateIso: parsedDate.isoDate,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          narration: `Trip Expenses: ${b.customerName || 'Trip'} (${b.vehicleNumber || 'Fleet'})`,
          amount: tripExpTotal,
          lines: expLines,
          fingerprint: expFp,
          meta: { fuel, bata, tollExp, parkExp, otherExp }
        });
      }
    });

    // ----------------------------------------------------------------------
    // B. PAYMENTS LEDGER (EMI SPLIT, RECEIPTS, SALARIES, RENT, OPEX, REVIEW)
    // ----------------------------------------------------------------------
    const sortedPayments = [...payments].filter(Boolean).sort((a, b) => {
      const da = parseAnyDate(a.paymentDate)?.epochMs || 0;
      const db = parseAnyDate(b.paymentDate)?.epochMs || 0;
      return da - db;
    });

    sortedPayments.forEach((p, idx) => {
      const pId = cleanStr(p.id || `pay_idx_${idx}`, 120);
      const amt = Math.max(0, roundMoney(p.amount));
      if (amt <= 0) return;
      const parsedDate = parseAnyDate(p.paymentDate);
      const fyInfo = parsedDate ? getFinancialYearForDate(parsedDate.isoDate) : null;
      const payKey = `PAYMENT:${pId}`;
      const decision = acct.reviewDecisions[payKey] || null;

      if (!parsedDate || !fyInfo) {
        pendingReviewItems.push({
          sourceKey: payKey,
          sourceModule: 'PAYMENT',
          sourceId: pId,
          fy: acct.activeFy,
          ay: getFyDateBounds(acct.activeFy)?.ay || '',
          dateIso: '',
          narration: `Payment: ${p.paymentCategory || ''} - ${p.paidTo || ''}`,
          amount: amt,
          reasonCode: 'INVALID_OR_MISSING_DATE',
          reasonMessage: 'Payment date is missing or invalid; confirm date/FY before posting.',
          suggestedAccounts: ['6006']
        });
        return;
      }

      if (decision && decision.action === 'MARK_DUPLICATE_IGNORE') {
        ignoredDuplicates.push({ sourceKey: payKey, sourceModule: 'PAYMENT', sourceId: pId, fy: fyInfo.fy, dateIso: parsedDate.isoDate, narration: p.paymentCategory, reason: decision.reason || 'Marked duplicate' });
        return;
      }

      // 1) Incoming customer receipts
      if (isIncomingReceiptCategory(p.paymentCategory)) {
        if (cleanStr(p.paymentStatus, 30).toLowerCase() !== 'paid') return;
        const cashOrBank = resolveChannelAccountCode(p.paymentChannel, 'Paid');
        let creditAcc = null;
        if (decision && decision.action === 'CONFIRMED_ACCOUNT' && getAccount(decision.accountCode)) {
          creditAcc = decision.accountCode;
        } else if (p.bookingId || p.customerId) {
          creditAcc = '1003';
        }

        if (!creditAcc) {
          pendingReviewItems.push({
            sourceKey: payKey,
            sourceModule: 'PAYMENT',
            sourceId: pId,
            fy: fyInfo.fy,
            ay: fyInfo.ay,
            dateIso: parsedDate.isoDate,
            narration: `Customer Receipt: ${p.paidTo || p.paymentNotes || 'Unlinked Receipt'}`,
            amount: amt,
            reasonCode: 'UNLINKED_CUSTOMER_RECEIPT',
            reasonMessage: 'Incoming receipt has no booking link. Confirm whether to credit Trade Receivables (1003), Customer Advances (2007), or Other Income (4003).',
            suggestedAccounts: ['1003', '2007', '4003'],
            meta: { paymentCategory: p.paymentCategory, paidTo: p.paidTo, notes: p.paymentNotes }
          });
          return;
        }

        const lines = [
          { accountCode: cashOrBank, debit: amt, credit: 0, memo: `Receipt via ${p.paymentChannel || 'UPI'}` },
          { accountCode: creditAcc, debit: 0, credit: amt, memo: 'Customer collection' }
        ];
        evaluateCandidate({
          sourceKey: payKey,
          sourceModule: 'PAYMENT',
          sourceId: pId,
          dateIso: parsedDate.isoDate,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          narration: `Receipt: ${p.paidTo || p.paymentCategory}`,
          amount: amt,
          lines,
          fingerprint: stableHash({ amt, cashOrBank, creditAcc, dateIso: parsedDate.isoDate }),
          meta: { paymentCategory: p.paymentCategory, bookingId: p.bookingId || '' }
        });
        return;
      }

      // 2) Outgoing payments classification
      const cls = classifyDeterministicPaymentAccount(p.paymentCategory);
      const crCode = resolveOutflowChannelAccountCode(p.paymentChannel, p.paymentStatus);

      // 2a) EMI Payment -> Principal vs Interest separation
      if (cls.kind === 'EMI') {
        const loanMatch = matchUniqueLoanForPayment(p, acct.loans);
        const linkedLoan = decision && decision.loanId
          ? acct.loans.find(l => l && l.id === decision.loanId)
          : loanMatch.loan;

        const explicitSplit = decision && decision.action === 'CONFIRMED_EMI_SPLIT'
          ? { principalAmount: decision.principalAmount, interestAmount: decision.interestAmount }
          : (p.principalAmount != null && p.interestAmount != null
              ? { principalAmount: p.principalAmount, interestAmount: p.interestAmount }
              : null);

        const outstandingBefore = linkedLoan && loanOutstandingMap.has(linkedLoan.id)
          ? loanOutstandingMap.get(linkedLoan.id)
          : null;

        const split = computeEmiSplit(amt, linkedLoan, explicitSplit, outstandingBefore);
        if (!split.ok) {
          pendingReviewItems.push({
            sourceKey: payKey,
            sourceModule: 'PAYMENT',
            sourceId: pId,
            fy: fyInfo.fy,
            ay: fyInfo.ay,
            dateIso: parsedDate.isoDate,
            narration: `EMI Payment: ${p.paidTo || p.paymentNotes || 'Lender'}`,
            amount: amt,
            reasonCode: loanMatch.ambiguous ? 'AMBIGUOUS_EMI_LOAN_MATCH' : split.reason,
            reasonMessage: 'EMI Principal and Interest cannot be verified automatically. Link a Vehicle Loan or confirm exact Principal & Interest split.',
            suggestedAccounts: ['2001', '7001'],
            meta: { paidTo: p.paidTo, notes: p.paymentNotes, availableLoans: acct.loans.map(l => ({ id: l.id, name: l.loanName || l.lenderName, emiAmount: l.emiAmount })) }
          });
          return;
        }

        if (linkedLoan && loanOutstandingMap.has(linkedLoan.id)) {
          loanOutstandingMap.set(linkedLoan.id, Math.max(0, loanOutstandingMap.get(linkedLoan.id) - split.principal));
        }

        const emiLines = [];
        if (split.principal > 0) emiLines.push({ accountCode: '2001', debit: split.principal, credit: 0, memo: 'Loan Principal Repayment' });
        if (split.interest > 0) emiLines.push({ accountCode: '7001', debit: split.interest, credit: 0, memo: 'Loan Interest Expense' });
        emiLines.push({ accountCode: crCode, debit: 0, credit: amt, memo: `EMI via ${p.paymentChannel || 'Bank Transfer'}` });

        evaluateCandidate({
          sourceKey: payKey,
          sourceModule: 'PAYMENT',
          sourceId: pId,
          dateIso: parsedDate.isoDate,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          narration: `EMI Payment: ${p.paidTo || linkedLoan?.lenderName || 'Vehicle Loan'} (Principal ₹${split.principal} + Interest ₹${split.interest})`,
          amount: amt,
          lines: emiLines,
          fingerprint: stableHash({ amt, principal: split.principal, interest: split.interest, crCode, dateIso: parsedDate.isoDate }),
          meta: {
            kind: 'EMI_SPLIT',
            loanId: linkedLoan?.id || '',
            principalAmount: split.principal,
            interestAmount: split.interest,
            splitMode: split.mode
          }
        });
        return;
      }

      // 2b) User-confirmed override account for any payment
      let debitCode = null;
      if (decision && decision.action === 'CONFIRMED_ACCOUNT' && getAccount(decision.accountCode)) {
        debitCode = decision.accountCode;
      } else if (cls.certain) {
        debitCode = cls.accountCode;
      }

      if (!debitCode) {
        pendingReviewItems.push({
          sourceKey: payKey,
          sourceModule: 'PAYMENT',
          sourceId: pId,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          dateIso: parsedDate.isoDate,
          narration: `${p.paymentCategory || 'Uncategorized Payment'}: ${p.paidTo || p.paymentNotes || '—'}`,
          amount: amt,
          reasonCode: cls.reasonCode || 'AMBIGUOUS_PAYMENT_CATEGORY',
          reasonMessage: `Category "${p.paymentCategory || 'Empty'}" requires ledger confirmation before double-entry posting.`,
          suggestedAccounts: cls.suggestedAccounts || ['6006', '1004', '3002', '1101', '2006'],
          meta: { paymentCategory: p.paymentCategory, paidTo: p.paidTo, notes: p.paymentNotes }
        });
        return;
      }

      const lines = [
        { accountCode: debitCode, debit: amt, credit: 0, memo: p.paymentCategory || 'Expense' },
        { accountCode: crCode, debit: 0, credit: amt, memo: `${p.paymentStatus || 'Paid'} via ${p.paymentChannel || 'UPI'}` }
      ];

      evaluateCandidate({
        sourceKey: payKey,
        sourceModule: 'PAYMENT',
        sourceId: pId,
        dateIso: parsedDate.isoDate,
        fy: fyInfo.fy,
        ay: fyInfo.ay,
        narration: `${p.paymentCategory}: ${p.paidTo || p.paymentNotes || 'Payment'}`,
        amount: amt,
        lines,
        fingerprint: stableHash({ amt, debitCode, crCode, dateIso: parsedDate.isoDate }),
        meta: { paymentCategory: p.paymentCategory, paymentStatus: p.paymentStatus }
      });
    });

    // ----------------------------------------------------------------------
    // C. VEHICLE MAINTENANCE RECORDS (WITH DUPLICATE CROSS-CHECK VS PAYMENTS)
    // ----------------------------------------------------------------------
    vehicles.forEach((v, vIdx) => {
      if (!v) return;
      const vId = cleanStr(v.id || `veh_idx_${vIdx}`, 120);
      const historyList = Array.isArray(v.serviceHistory) && v.serviceHistory.length > 0
        ? v.serviceHistory
        : (roundMoney(v.maintenanceCost) > 0
            ? [{ id: `${vId}_legacy`, serviceDate: v.serviceDate || '', cost: roundMoney(v.maintenanceCost), note: v.serviceNotes || 'Vehicle Maintenance', serviceDetails: 'Vehicle Maintenance' }]
            : []);

      historyList.forEach((rec, rIdx) => {
        if (!rec) return;
        const cost = Math.max(0, roundMoney(rec.cost));
        if (cost <= 0) return;
        const recId = cleanStr(rec.id || `${vId}_svc_${rIdx}`, 120);
        const maintKey = `VEHICLE_MAINT:${vId}:${recId}`;
        const decision = acct.reviewDecisions[maintKey] || null;

        if (decision && decision.action === 'MARK_DUPLICATE_IGNORE') {
          ignoredDuplicates.push({ sourceKey: maintKey, sourceModule: 'VEHICLE_MAINTENANCE', sourceId: recId, fy: acct.activeFy, dateIso: rec.serviceDate || '', narration: v.registrationNumber, reason: decision.reason || 'Confirmed duplicate with Payment' });
          return;
        }

        const parsedDate = parseAnyDate(rec.serviceDate);
        const fyInfo = parsedDate ? getFinancialYearForDate(parsedDate.isoDate) : null;
        if (!parsedDate || !fyInfo) {
          pendingReviewItems.push({
            sourceKey: maintKey,
            sourceModule: 'VEHICLE_MAINTENANCE',
            sourceId: recId,
            fy: acct.activeFy,
            ay: getFyDateBounds(acct.activeFy)?.ay || '',
            dateIso: '',
            narration: `Vehicle Maintenance: ${v.modelName || ''} (${v.registrationNumber || vId})`,
            amount: cost,
            reasonCode: 'INVALID_OR_MISSING_DATE',
            reasonMessage: 'Service date is missing or invalid; confirm date/FY before posting.',
            suggestedAccounts: ['6001']
          });
          return;
        }

        // Cross-check potential duplicate with Maintenance payment
        const possibleDup = detectPotentialMaintenanceDuplicate(parsedDate.isoDate, cost, sortedPayments);
        if (possibleDup && !(decision && decision.action === 'CONFIRM_SEPARATE_EXPENSE')) {
          pendingReviewItems.push({
            sourceKey: maintKey,
            sourceModule: 'VEHICLE_MAINTENANCE',
            sourceId: recId,
            fy: fyInfo.fy,
            ay: fyInfo.ay,
            dateIso: parsedDate.isoDate,
            narration: `Vehicle Maintenance: ${v.registrationNumber || v.modelName} (${rec.serviceDetails || 'Service'})`,
            amount: cost,
            reasonCode: 'POSSIBLE_MAINTENANCE_DUPLICATE',
            reasonMessage: `Matches a Maintenance payment (₹${cost} on ${possibleDup.paymentDate}). Confirm if this is a separate expense or duplicate entry.`,
            suggestedAccounts: ['6001'],
            meta: { conflictingPaymentId: possibleDup.id || '', paidTo: possibleDup.paidTo || '' }
          });
          return;
        }

        const creditAcc = (decision && decision.creditAccountCode && getAccount(decision.creditAccountCode))
          ? decision.creditAccountCode
          : '1002';

        const lines = [
          { accountCode: '6001', debit: cost, credit: 0, memo: `Maintenance: ${v.registrationNumber || v.modelName}` },
          { accountCode: creditAcc, debit: 0, credit: cost, memo: 'Maintenance settlement' }
        ];
        evaluateCandidate({
          sourceKey: maintKey,
          sourceModule: 'VEHICLE_MAINTENANCE',
          sourceId: recId,
          dateIso: parsedDate.isoDate,
          fy: fyInfo.fy,
          ay: fyInfo.ay,
          narration: `Vehicle Maintenance: ${v.modelName || ''} (${v.registrationNumber || ''})`,
          amount: cost,
          lines,
          fingerprint: stableHash({ cost, creditAcc, dateIso: parsedDate.isoDate }),
          meta: { vehicleId: vId, registrationNumber: v.registrationNumber || '' }
        });
      });
    });

    // ----------------------------------------------------------------------
    // D. PREVIEW STATEMENTS (POSTED + ADJUSTMENTS + PROPOSED)
    // ----------------------------------------------------------------------
    const targetFy = fyFilter || acct.activeFy || getCurrentFinancialYear().fy;
    const allEffectiveVouchers = [
      ...acct.postedJournals.filter(j => j && j.status !== 'REVERSED' && (!fyFilter || j.fy === targetFy)),
      ...acct.adjustments.filter(a => a && a.status !== 'REVERSED' && (!fyFilter || a.fy === targetFy)),
      ...proposedJournals.filter(p => !fyFilter || p.fy === targetFy)
    ];

    const openingForFy = acct.openingBalancesByFy[targetFy] || {};
    const trialBalancePreview = computeTrialBalance(allEffectiveVouchers, openingForFy);
    const plPreview = computeProfitAndLossFromTrialBalance(trialBalancePreview);
    const balanceSheetPreview = computeBalanceSheetFromTrialBalance(trialBalancePreview, plPreview.netProfit);
    const gstSummaryPreview = computeGstLedgerSummary(allEffectiveVouchers);

    const totalProposedDebit = proposedJournals.reduce((s, v) => s + v.totalDebit, 0);
    const totalProposedCredit = proposedJournals.reduce((s, v) => s + v.totalCredit, 0);

    return {
      targetFy,
      ay: getFyDateBounds(targetFy)?.ay || '',
      proposedJournals,
      pendingReviewItems,
      alreadyPosted,
      ignoredDuplicates,
      trialBalancePreview,
      plPreview,
      balanceSheetPreview,
      gstSummaryPreview,
      validationChecks: {
        allVouchersBalanced: totalProposedDebit === totalProposedCredit &&
          allEffectiveVouchers.every(v => validateVoucherLines(v.lines).valid),
        totalProposedDebit,
        totalProposedCredit,
        trialBalanceBalanced: trialBalancePreview.isBalanced,
        trialBalanceDiff: trialBalancePreview.difference,
        balanceSheetBalanced: balanceSheetPreview.isBalanced,
        balanceSheetDiff: balanceSheetPreview.difference,
        duplicateSourceKeysFound: findDuplicateSourceKeys(allEffectiveVouchers).length,
        pendingReviewCount: pendingReviewItems.length
      }
    };
  }

  function findDuplicateSourceKeys(vouchers) {
    const seen = new Set();
    const dups = [];
    (vouchers || []).forEach(v => {
      if (!v || !v.sourceKey || v.status === 'REVERSED') return;
      if (seen.has(v.sourceKey)) dups.push(v.sourceKey);
      seen.add(v.sourceKey);
    });
    return dups;
  }

  /* ==========================================================================
     6. TRIAL BALANCE, P&L, BALANCE SHEET & GST LEDGER SUMMARIZATION
     ========================================================================== */
  function computeTrialBalance(vouchersList, openingBalances = {}) {
    const map = new Map();
    CHART_OF_ACCOUNTS.forEach(acc => {
      const ob = openingBalances[acc.code] || {};
      map.set(acc.code, {
        code: acc.code,
        name: acc.name,
        group: acc.group,
        subGroup: acc.subGroup,
        statement: acc.statement,
        normalBalance: acc.normalBalance,
        openingDebit: Math.max(0, roundMoney(ob.debit || 0)),
        openingCredit: Math.max(0, roundMoney(ob.credit || 0)),
        periodDebit: 0,
        periodCredit: 0,
        closingDebit: 0,
        closingCredit: 0
      });
    });

    (vouchersList || []).forEach(v => {
      if (!v || v.status === 'REVERSED' || !Array.isArray(v.lines)) return;
      v.lines.forEach(ln => {
        const row = map.get(ln.accountCode);
        if (!row) return;
        row.periodDebit += Math.max(0, roundMoney(ln.debit || 0));
        row.periodCredit += Math.max(0, roundMoney(ln.credit || 0));
      });
    });

    let totalOpeningDr = 0;
    let totalOpeningCr = 0;
    let totalPeriodDr = 0;
    let totalPeriodCr = 0;
    let totalClosingDr = 0;
    let totalClosingCr = 0;
    const rows = [];

    map.forEach(row => {
      const net = (row.openingDebit + row.periodDebit) - (row.openingCredit + row.periodCredit);
      if (net >= 0) {
        row.closingDebit = net;
        row.closingCredit = 0;
      } else {
        row.closingDebit = 0;
        row.closingCredit = Math.abs(net);
      }

      totalOpeningDr += row.openingDebit;
      totalOpeningCr += row.openingCredit;
      totalPeriodDr += row.periodDebit;
      totalPeriodCr += row.periodCredit;
      totalClosingDr += row.closingDebit;
      totalClosingCr += row.closingCredit;

      if (row.openingDebit > 0 || row.openingCredit > 0 || row.periodDebit > 0 || row.periodCredit > 0) {
        rows.push(row);
      }
    });

    return {
      rows,
      totalOpeningDr,
      totalOpeningCr,
      totalPeriodDr,
      totalPeriodCr,
      totalClosingDr,
      totalClosingCr,
      difference: totalClosingDr - totalClosingCr,
      isBalanced: totalClosingDr === totalClosingCr
    };
  }

  function computeProfitAndLossFromTrialBalance(tb) {
    let totalIncome = 0;
    let directExpenses = 0;
    let indirectExpenses = 0;
    let financeCosts = 0;
    let depreciation = 0;
    let taxExpense = 0;

    (tb.rows || []).forEach(r => {
      const netCredit = r.closingCredit - r.closingDebit;
      const netDebit = r.closingDebit - r.closingCredit;
      if (r.group === 'INCOME') totalIncome += netCredit;
      else if (r.group === 'DIRECT_EXPENSE') directExpenses += netDebit;
      else if (r.group === 'INDIRECT_EXPENSE') indirectExpenses += netDebit;
      else if (r.group === 'FINANCE_COST') financeCosts += netDebit;
      else if (r.group === 'DEPRECIATION') depreciation += netDebit;
      else if (r.group === 'TAX_EXPENSE') taxExpense += netDebit;
    });

    const grossProfit = totalIncome - directExpenses;
    const ebitda = grossProfit - indirectExpenses;
    const ebit = ebitda - depreciation;
    const pbt = ebit - financeCosts;
    const netProfit = pbt - taxExpense;

    return {
      totalIncome,
      directExpenses,
      grossProfit,
      indirectExpenses,
      ebitda,
      depreciation,
      ebit,
      financeCosts,
      pbt,
      taxExpense,
      netProfit
    };
  }

  function computeBalanceSheetFromTrialBalance(tb, currentNetProfit) {
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquityCapital = 0;
    const assetItems = [];
    const liabilityItems = [];
    const equityItems = [];

    (tb.rows || []).forEach(r => {
      if (r.statement !== 'BS') return;
      const drMinusCr = r.closingDebit - r.closingCredit;
      const crMinusDr = r.closingCredit - r.closingDebit;
      if (r.group === 'ASSET') {
        // Contra assets (e.g. Accumulated Depreciation 1102) naturally hold credit -> negative asset value
        totalAssets += drMinusCr;
        assetItems.push({ code: r.code, name: r.name, amount: drMinusCr });
      } else if (r.group === 'LIABILITY') {
        totalLiabilities += crMinusDr;
        liabilityItems.push({ code: r.code, name: r.name, amount: crMinusDr });
      } else if (r.group === 'EQUITY') {
        // Drawings (3002) hold debit -> negative equity
        totalEquityCapital += crMinusDr;
        equityItems.push({ code: r.code, name: r.name, amount: crMinusDr });
      }
    });

    const totalEquityWithProfit = totalEquityCapital + roundMoney(currentNetProfit);
    const totalLiabilitiesAndEquity = totalLiabilities + totalEquityWithProfit;

    return {
      assetItems,
      liabilityItems,
      equityItems,
      totalAssets,
      totalLiabilities,
      totalEquityCapital,
      currentNetProfit: roundMoney(currentNetProfit),
      totalEquityWithProfit,
      totalLiabilitiesAndEquity,
      difference: totalAssets - totalLiabilitiesAndEquity,
      isBalanced: totalAssets === totalLiabilitiesAndEquity
    };
  }

  function computeGstLedgerSummary(vouchersList) {
    let outputCgst = 0, outputSgst = 0, outputIgst = 0;
    let inputCgst = 0, inputSgst = 0, inputIgst = 0;
    (vouchersList || []).forEach(v => {
      if (!v || v.status === 'REVERSED' || !Array.isArray(v.lines)) return;
      v.lines.forEach(ln => {
        const netCr = roundMoney(ln.credit || 0) - roundMoney(ln.debit || 0);
        const netDr = roundMoney(ln.debit || 0) - roundMoney(ln.credit || 0);
        if (ln.accountCode === '2003') outputCgst += netCr;
        else if (ln.accountCode === '2004') outputSgst += netCr;
        else if (ln.accountCode === '2005') outputIgst += netCr;
        else if (ln.accountCode === '1005') inputCgst += netDr;
        else if (ln.accountCode === '1006') inputSgst += netDr;
        else if (ln.accountCode === '1007') inputIgst += netDr;
      });
    });
    const totalOutputGst = outputCgst + outputSgst + outputIgst;
    const totalInputGst = inputCgst + inputSgst + inputIgst;
    return {
      outputCgst,
      outputSgst,
      outputIgst,
      totalOutputGst,
      inputCgst,
      inputSgst,
      inputIgst,
      totalInputGst,
      netGstPayable: totalOutputGst - totalInputGst
    };
  }

  /* ==========================================================================
     7. IMMUTABLE POSTING, ADJUSTMENTS, FY LOCK & AUDIT LOG OPERATIONS
     ========================================================================== */
  function appendAuditLog(acct, { action, fy = '', targetType = '', targetId = '', actorEmail = 'owner', reason = '', beforeSummary = '', afterSummary = '' }) {
    const entry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      timestampMs: Date.now(),
      fy: cleanStr(fy || acct.activeFy || '', 20),
      action: cleanStr(action, 60),
      targetType: cleanStr(targetType, 60),
      targetId: cleanStr(targetId, 120),
      actorEmail: cleanStr(actorEmail, 120),
      reason: cleanStr(reason, 300),
      beforeSummary: cleanStr(beforeSummary, 300),
      afterSummary: cleanStr(afterSummary, 300)
    };
    return [entry, ...(acct.auditLogs || [])].slice(0, 1000);
  }

  function postValidatedDryRun(rawAccountingState, dryRunResult, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const existingKeys = new Set(
      acct.postedJournals.filter(j => j && j.status !== 'REVERSED').map(j => j.sourceKey)
    );
    const newlyPosted = [];
    let seq = acct.postedJournals.length + acct.adjustments.length;

    (dryRunResult?.proposedJournals || []).forEach(prop => {
      if (!prop || existingKeys.has(prop.sourceKey)) return;
      if (acct.fyLocks[prop.fy]?.locked) return;
      const chk = validateVoucherLines(prop.lines);
      if (!chk.valid) return;
      seq += 1;
      const id = `jr_${stableHash(prop.sourceKey)}_${seq}`;
      const voucherNo = `JV-${prop.fy}-${String(seq).padStart(4, '0')}`;
      newlyPosted.push({
        id,
        voucherNo,
        sourceKey: prop.sourceKey,
        sourceModule: prop.sourceModule,
        sourceId: prop.sourceId,
        sourceFingerprint: prop.sourceFingerprint,
        dateIso: prop.dateIso,
        fy: prop.fy,
        ay: prop.ay,
        narration: cleanStr(prop.narration, 250),
        totalDebit: chk.totalDebit,
        totalCredit: chk.totalCredit,
        lines: prop.lines,
        meta: prop.meta || {},
        status: 'POSTED',
        postedAtMs: Date.now()
      });
      existingKeys.add(prop.sourceKey);
    });

    if (newlyPosted.length === 0) {
      return { accountingState: acct, postedCount: 0, newlyPosted: [] };
    }

    const updated = {
      ...acct,
      postedJournals: [...newlyPosted, ...acct.postedJournals],
      auditLogs: appendAuditLog(acct, {
        action: 'JOURNALS_POSTED',
        fy: dryRunResult.targetFy || acct.activeFy,
        targetType: 'JOURNAL_BATCH',
        targetId: `${newlyPosted[0].voucherNo}..${newlyPosted[newlyPosted.length - 1].voucherNo}`,
        actorEmail,
        reason: 'Posted validated double-entry dry-run vouchers',
        beforeSummary: `Existing posted: ${acct.postedJournals.length}`,
        afterSummary: `Added ${newlyPosted.length} vouchers; total debit ₹${newlyPosted.reduce((s, x) => s + x.totalDebit, 0)}`
      })
    };

    return { accountingState: updated, postedCount: newlyPosted.length, newlyPosted };
  }

  function resolvePendingReviewItem(rawAccountingState, sourceKey, decisionInput, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    if (!sourceKey || !decisionInput || !decisionInput.action) {
      throw new Error('sourceKey and decision action are required.');
    }
    const cleanDecision = {
      action: cleanStr(decisionInput.action, 40),
      accountCode: decisionInput.accountCode ? cleanStr(decisionInput.accountCode, 20) : '',
      creditAccountCode: decisionInput.creditAccountCode ? cleanStr(decisionInput.creditAccountCode, 20) : '',
      loanId: decisionInput.loanId ? cleanStr(decisionInput.loanId, 80) : '',
      principalAmount: decisionInput.principalAmount != null ? roundMoney(decisionInput.principalAmount) : null,
      interestAmount: decisionInput.interestAmount != null ? roundMoney(decisionInput.interestAmount) : null,
      reason: cleanStr(decisionInput.reason || '', 250),
      confirmedBy: cleanStr(actorEmail, 120),
      confirmedAtMs: Date.now()
    };

    const nextDecisions = { ...acct.reviewDecisions, [sourceKey]: cleanDecision };
    const nextAcct = {
      ...acct,
      reviewDecisions: nextDecisions,
      auditLogs: appendAuditLog(acct, {
        action: 'REVIEW_CONFIRMED',
        fy: acct.activeFy,
        targetType: 'REVIEW_QUEUE',
        targetId: sourceKey,
        actorEmail,
        reason: cleanDecision.reason || cleanDecision.action,
        beforeSummary: acct.reviewDecisions[sourceKey] ? JSON.stringify(acct.reviewDecisions[sourceKey]) : 'Unresolved',
        afterSummary: `${cleanDecision.action} (${cleanDecision.accountCode || cleanDecision.loanId || 'confirmed'})`
      })
    };
    return nextAcct;
  }

  function postAdjustmentVoucher(rawAccountingState, voucherInput, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const parsedDate = parseAnyDate(voucherInput?.date || voucherInput?.dateIso);
    if (!parsedDate) throw new Error('Valid adjustment date is required.');
    const fyInfo = getFinancialYearForDate(parsedDate.isoDate);
    if (acct.fyLocks[fyInfo.fy]?.locked) {
      throw new Error(`Financial Year ${fyInfo.fy} is locked. Post adjustment in an open Financial Year.`);
    }
    const chk = validateVoucherLines(voucherInput.lines);
    if (!chk.valid) {
      throw new Error(`Adjustment voucher imbalance or invalid account (${chk.reason}).`);
    }

    const seq = acct.postedJournals.length + acct.adjustments.length + 1;
    const voucherNo = `ADJ-${fyInfo.fy}-${String(seq).padStart(4, '0')}`;
    const adj = {
      id: `adj_${Date.now()}_${seq}`,
      voucherNo,
      sourceKey: `ADJUSTMENT:${seq}:${Date.now()}`,
      sourceModule: 'ADJUSTMENT_VOUCHER',
      sourceId: cleanStr(voucherInput.linkedSourceKey || voucherNo, 120),
      dateIso: parsedDate.isoDate,
      fy: fyInfo.fy,
      ay: fyInfo.ay,
      narration: cleanStr(voucherInput.narration || 'Manual Accounting Adjustment', 250),
      reason: cleanStr(voucherInput.reason || 'Auditable accounting adjustment', 250),
      totalDebit: chk.totalDebit,
      totalCredit: chk.totalCredit,
      lines: voucherInput.lines,
      status: 'POSTED',
      postedAtMs: Date.now()
    };

    return {
      ...acct,
      adjustments: [adj, ...acct.adjustments],
      auditLogs: appendAuditLog(acct, {
        action: 'ADJUSTMENT_POSTED',
        fy: fyInfo.fy,
        targetType: 'ADJUSTMENT_VOUCHER',
        targetId: voucherNo,
        actorEmail,
        reason: adj.reason,
        beforeSummary: adj.sourceId,
        afterSummary: `${voucherNo} Dr=Cr=₹${chk.totalDebit}: ${adj.narration}`
      })
    };
  }

  function saveOpeningBalancesForFy(rawAccountingState, fyLabel, balancesByCode, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const bounds = getFyDateBounds(fyLabel);
    if (!bounds) throw new Error('Invalid Financial Year (expected YYYY-YY).');
    if (acct.fyLocks[bounds.fy]?.locked) throw new Error(`Financial Year ${bounds.fy} is locked.`);

    const sanitized = {};
    let totalDr = 0;
    let totalCr = 0;
    Object.entries(balancesByCode || {}).forEach(([code, val]) => {
      if (!getAccount(code) || !val) return;
      const debit = Math.max(0, roundMoney(val.debit || 0));
      const credit = Math.max(0, roundMoney(val.credit || 0));
      if (debit > 0 || credit > 0) {
        sanitized[code] = { debit, credit };
        totalDr += debit;
        totalCr += credit;
      }
    });

    if (totalDr !== totalCr) {
      throw new Error(`Opening balances must reconcile (Total Debit ₹${totalDr} !== Total Credit ₹${totalCr}).`);
    }

    return {
      ...acct,
      openingBalancesByFy: { ...acct.openingBalancesByFy, [bounds.fy]: sanitized },
      auditLogs: appendAuditLog(acct, {
        action: 'OPENING_BALANCE_SAVED',
        fy: bounds.fy,
        targetType: 'FY_OPENING_BALANCE',
        targetId: bounds.fy,
        actorEmail,
        reason: 'Configured FY Opening Balances',
        beforeSummary: `${Object.keys(acct.openingBalancesByFy[bounds.fy] || {}).length} ledgers`,
        afterSummary: `${Object.keys(sanitized).length} ledgers, Dr=Cr=₹${totalDr}`
      })
    };
  }

  function lockFinancialYear(rawAccountingState, fyLabel, crmStateForClosing, actorEmail = 'owner', reason = 'Year-end FY Closing') {
    const acct = normalizeAccountingState(rawAccountingState);
    const bounds = getFyDateBounds(fyLabel);
    if (!bounds) throw new Error('Invalid Financial Year.');

    const dry = runAccountingDryRun(crmStateForClosing || {}, acct, { fyFilter: bounds.fy });
    if (dry.pendingReviewItems.length > 0) {
      throw new Error(`Cannot lock ${bounds.fy}: ${dry.pendingReviewItems.length} pending review item(s) remain unresolved.`);
    }
    if (!dry.trialBalancePreview.isBalanced || !dry.balanceSheetPreview.isBalanced) {
      throw new Error(`Cannot lock ${bounds.fy}: Trial Balance or Balance Sheet is not balanced.`);
    }

    // Carry forward Balance Sheet closing balances + Retained Earnings into Next FY Opening Balances
    const nextStart = bounds.endYear;
    const nextFy = `${nextStart}-${String(nextStart + 1).slice(-2)}`;
    const nextOpening = {};
    let retainedDelta = dry.plPreview.netProfit;

    dry.trialBalancePreview.rows.forEach(r => {
      if (r.statement !== 'BS') return;
      if (r.code === '3003') {
        const net = r.closingCredit - r.closingDebit + retainedDelta;
        retainedDelta = 0;
        if (net >= 0) nextOpening['3003'] = { debit: 0, credit: net };
        else nextOpening['3003'] = { debit: Math.abs(net), credit: 0 };
        return;
      }
      if (r.closingDebit > 0 || r.closingCredit > 0) {
        nextOpening[r.code] = { debit: r.closingDebit, credit: r.closingCredit };
      }
    });
    if (retainedDelta !== 0) {
      if (retainedDelta >= 0) nextOpening['3003'] = { debit: 0, credit: retainedDelta };
      else nextOpening['3003'] = { debit: Math.abs(retainedDelta), credit: 0 };
    }

    return {
      ...acct,
      fyLocks: {
        ...acct.fyLocks,
        [bounds.fy]: {
          locked: true,
          lockedAtMs: Date.now(),
          lockedBy: cleanStr(actorEmail, 120),
          notes: cleanStr(reason, 250),
          closingNetProfit: dry.plPreview.netProfit
        }
      },
      openingBalancesByFy: {
        ...acct.openingBalancesByFy,
        [nextFy]: nextOpening
      },
      auditLogs: appendAuditLog(acct, {
        action: 'FY_LOCKED',
        fy: bounds.fy,
        targetType: 'FINANCIAL_YEAR',
        targetId: bounds.fy,
        actorEmail,
        reason,
        beforeSummary: 'OPEN',
        afterSummary: `LOCKED; Net Profit ₹${dry.plPreview.netProfit} rolled into ${nextFy} opening balances`
      })
    };
  }

  function saveLoanMaster(rawAccountingState, loanInput, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const id = cleanStr(loanInput?.id || `loan_${Date.now()}`, 80);
    const loan = {
      id,
      loanName: cleanStr(loanInput.loanName || 'Vehicle Loan', 100),
      lenderName: cleanStr(loanInput.lenderName || '', 120),
      vehicleId: cleanStr(loanInput.vehicleId || '', 80),
      vehicleNumber: cleanStr(loanInput.vehicleNumber || '', 30),
      principalSanctioned: Math.max(0, roundMoney(loanInput.principalSanctioned || 0)),
      openingPrincipal: Math.max(0, roundMoney(loanInput.openingPrincipal != null ? loanInput.openingPrincipal : loanInput.principalSanctioned)),
      annualInterestRatePct: Math.max(0, Number(loanInput.annualInterestRatePct) || 0),
      tenureMonths: Math.max(1, roundMoney(loanInput.tenureMonths || 12)),
      emiAmount: Math.max(0, roundMoney(loanInput.emiAmount || 0)),
      startDate: cleanStr(loanInput.startDate || '', 30),
      updatedAtMs: Date.now()
    };
    const existsIdx = acct.loans.findIndex(l => l.id === id);
    const nextLoans = existsIdx >= 0
      ? acct.loans.map((l, i) => (i === existsIdx ? loan : l))
      : [loan, ...acct.loans];

    return {
      ...acct,
      loans: nextLoans,
      auditLogs: appendAuditLog(acct, {
        action: 'LOAN_SAVED',
        fy: acct.activeFy,
        targetType: 'LOAN_MASTER',
        targetId: id,
        actorEmail,
        reason: 'Configured vehicle loan & EMI schedule',
        beforeSummary: existsIdx >= 0 ? 'Updated loan' : 'New loan',
        afterSummary: `${loan.lenderName} (${loan.vehicleNumber || 'Fleet'}) Principal ₹${loan.openingPrincipal} @ ${loan.annualInterestRatePct}%`
      })
    };
  }

  function saveFixedAsset(rawAccountingState, assetInput, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const id = cleanStr(assetInput?.id || `ast_${Date.now()}`, 80);
    const asset = {
      id,
      assetName: cleanStr(assetInput.assetName || assetInput.registrationNumber || 'Fleet Vehicle', 120),
      assetCategory: cleanStr(assetInput.assetCategory || 'MOTOR_CAR_COMMERCIAL', 40),
      depreciationBlockCode: cleanStr(assetInput.depreciationBlockCode || 'BLOCK_MOTOR_VEHICLES', 40),
      depreciationMethod: cleanStr(assetInput.depreciationMethod || 'WDV', 20),
      registrationNumber: cleanStr(assetInput.registrationNumber || '', 30),
      vehicleId: cleanStr(assetInput.vehicleId || '', 80),
      purchaseDate: cleanStr(assetInput.purchaseDate || '', 30),
      putToUseDate: cleanStr(assetInput.putToUseDate || assetInput.purchaseDate || '', 30),
      purchaseCost: Math.max(0, roundMoney(assetInput.purchaseCost || 0)),
      openingWdv: assetInput.openingWdv != null ? Math.max(0, roundMoney(assetInput.openingWdv)) : null,
      customRatePct: assetInput.customRatePct != null ? Math.max(0, Number(assetInput.customRatePct)) : null,
      disposalDate: cleanStr(assetInput.disposalDate || '', 30),
      disposalProceeds: Math.max(0, roundMoney(assetInput.disposalProceeds || 0)),
      updatedAtMs: Date.now()
    };
    const existsIdx = acct.assets.findIndex(a => a.id === id);
    const nextAssets = existsIdx >= 0
      ? acct.assets.map((a, i) => (i === existsIdx ? asset : a))
      : [asset, ...acct.assets];

    return {
      ...acct,
      assets: nextAssets,
      auditLogs: appendAuditLog(acct, {
        action: 'ASSET_SAVED',
        fy: acct.activeFy,
        targetType: 'FIXED_ASSET',
        targetId: id,
        actorEmail,
        reason: 'Configured Fixed Asset for depreciation',
        beforeSummary: existsIdx >= 0 ? 'Updated asset' : 'New asset',
        afterSummary: `${asset.assetName} Cost ₹${asset.purchaseCost} (${asset.depreciationMethod})`
      })
    };
  }

  function saveTaxRuleSetForFy(rawAccountingState, ruleSetInput, actorEmail = 'owner') {
    const acct = normalizeAccountingState(rawAccountingState);
    const ruleSet = createConfigurableTaxRuleSet(ruleSetInput);
    const validation = validateTaxRuleSet(ruleSet);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }
    return {
      ...acct,
      taxRuleSets: { ...acct.taxRuleSets, [ruleSet.fy]: ruleSet },
      auditLogs: appendAuditLog(acct, {
        action: 'TAX_RULESET_SAVED',
        fy: ruleSet.fy,
        targetType: 'TAX_RULESET',
        targetId: `${ruleSet.fy}_${ruleSet.ay}`,
        actorEmail,
        reason: 'Saved configurable FY/AY tax, depreciation & ITR rules',
        beforeSummary: acct.taxRuleSets[ruleSet.fy] ? `v${acct.taxRuleSets[ruleSet.fy].ruleVersion || 1}` : 'None',
        afterSummary: `FY ${ruleSet.fy} / AY ${ruleSet.ay} (${ruleSet.entityType})`
      })
    };
  }

  const api = {
    ACCOUNT_GROUPS,
    CHART_OF_ACCOUNTS,
    getAccount,
    parseAnyDate,
    getFinancialYearForDate,
    getCurrentFinancialYear,
    getFyDateBounds,
    validateTaxRuleSet,
    createConfigurableTaxRuleSet,
    computeConfigurableTaxEstimate,
    computeConfigurableDepreciation,
    evaluateConfigurableItrEligibility,
    computeEmiSplit,
    validateVoucherLines,
    isIncomingReceiptCategory,
    createDefaultAccountingState,
    normalizeAccountingState,
    runAccountingDryRun,
    computeTrialBalance,
    computeProfitAndLossFromTrialBalance,
    computeBalanceSheetFromTrialBalance,
    computeGstLedgerSummary,
    postValidatedDryRun,
    resolvePendingReviewItem,
    postAdjustmentVoucher,
    saveOpeningBalancesForFy,
    lockFinancialYear,
    saveLoanMaster,
    saveFixedAsset,
    saveTaxRuleSetForFy
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FleetCrmAccountingEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
