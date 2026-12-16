// Local Drive Fallback Engine for Master Admin Dashboard
// Enables full Master Admin login, setup, and all 10 modules when opened directly
// from a PC local drive (file://) or static server without a live Node/Laravel backend.
// Strictly preserves ZERO default/example seed data — only user-saved data is stored.

(function () {
  'use strict';

  const STORAGE_KEY = 'travel_crm_master_admin_local_db_v1';
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  let activeSession = null;

  function createEmptyDb() {
    return {
      seq: {
        admins: 0, companies: 0, users: 0, subscriptions: 0, subscription_plans: 0,
        payments: 0, invoices: 0, notifications: 0, support_tickets: 0,
        audit_logs: 0, login_history: 0, company_bookings: 0,
        company_storage_files: 0, company_storage_monthly_history: 0
      },
      admins: [],
      companies: [],
      users: [],
      subscriptions: [],
      subscription_plans: [],
      payments: [],
      invoices: [],
      notifications: [],
      support_tickets: [],
      audit_logs: [],
      login_history: [],
      company_bookings: [],
      company_storage_files: [],
      company_storage_monthly_history: [],
      platform_settings: {}
    };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyDb();
      const parsed = JSON.parse(raw);
      return Object.assign(createEmptyDb(), parsed, {
        seq: Object.assign(createEmptyDb().seq, parsed.seq || {})
      });
    } catch (_) {
      return createEmptyDb();
    }
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_) {}
  }

  function nextId(db, table) {
    db.seq[table] = (Number(db.seq[table]) || 0) + 1;
    return db.seq[table];
  }

  function nowIso() {
    return new Date().toISOString().replace('T', ' ').slice(0, 19);
  }

  function todayStr(offsetDays = 0) {
    return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
  }

  function addDaysToIso(baseIso, days) {
    const start = baseIso ? new Date(baseIso) : new Date();
    const safeBase = Number.isNaN(start.getTime()) ? new Date() : start;
    const target = new Date(Math.max(safeBase.getTime(), Date.now()) + Number(days) * 86400000);
    return target.toISOString().slice(0, 10);
  }

  function sanitizeStr(val, maxLen = 250) {
    return String(val ?? '').trim().slice(0, maxLen);
  }

  function isValidEmail(email) {
    return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 150;
  }

  function isValidPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }

  function generateSalt() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function hashPassword(password, existingSalt = null) {
    const salt = existingSalt || generateSalt();
    const text = `${salt}:${String(password)}`;
    if (window.crypto && window.crypto.subtle) {
      try {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        return `${salt}:sha256:${hex}`;
      } catch (_) {}
    }
    // Deterministic fallback for file:// contexts where subtle crypto is unavailable
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + i), 2246822519);
    }
    const hex = ((h1 >>> 0).toString(16).padStart(8, '0')) + ((h2 >>> 0).toString(16).padStart(8, '0'));
    return `${salt}:fnv:${hex}`;
  }

  async function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const salt = storedHash.split(':')[0];
    const computed = await hashPassword(password, salt);
    return computed === storedHash;
  }

  function createSession(admin) {
    const token = 'local_ma_' + generateSalt() + generateSalt();
    const csrfToken = 'csrf_' + generateSalt();
    activeSession = {
      token,
      csrfToken,
      adminId: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      expiresAt: Date.now() + SESSION_TTL_MS
    };
    return activeSession;
  }

  function writeAudit(db, { actorType = 'master_admin', actorId = '', actorEmail = '', companyId = null, action, resourceType, resourceId = '', details = '' }) {
    db.audit_logs.unshift({
      id: nextId(db, 'audit_logs'),
      actor_type: actorType,
      actor_id: String(actorId),
      actor_email: sanitizeStr(actorEmail, 150),
      company_id: companyId ? Number(companyId) : null,
      action: sanitizeStr(action, 100),
      resource_type: sanitizeStr(resourceType, 80),
      resource_id: sanitizeStr(resourceId, 80),
      details: sanitizeStr(details, 500),
      ip_address: '127.0.0.1 (local)',
      created_at: nowIso()
    });
    if (db.audit_logs.length > 500) db.audit_logs.length = 500;
  }

  function writeLogin(db, { actorType = 'master_admin', actorId = null, email, status, failureReason = '' }) {
    db.login_history.unshift({
      id: nextId(db, 'login_history'),
      actor_type: actorType,
      actor_id: actorId,
      email: sanitizeStr(email, 150),
      status,
      failure_reason: sanitizeStr(failureReason, 200),
      ip_address: '127.0.0.1 (local)',
      user_agent: (navigator.userAgent || 'Local Browser').slice(0, 220),
      created_at: nowIso()
    });
    if (db.login_history.length > 200) db.login_history.length = 200;
  }

  function measureUtf8Bytes(val) {
    if (val === null || val === undefined) return 0;
    const str = typeof val === 'string' ? val : JSON.stringify(val);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
    try {
      return unescape(encodeURIComponent(str)).length;
    } catch (_) {
      return str.length;
    }
  }

  function dataUrlByteSize(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string') return 0;
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return measureUtf8Bytes(dataUrl);
    const meta = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    if (meta.includes(';base64')) {
      const padding = body.endsWith('==') ? 2 : (body.endsWith('=') ? 1 : 0);
      return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
    }
    return measureUtf8Bytes(body);
  }

  function currentYearMonth(d = new Date()) {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  function previousYearMonth(d = new Date()) {
    const prev = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
    return currentYearMonth(prev);
  }

  function normalizeYearMonth(rawDate) {
    const s = String(rawDate || '').trim();
    if (!s) return currentYearMonth();
    const iso = s.match(/^(\d{4})-(\d{2})/);
    if (iso && Number(iso[2]) >= 1 && Number(iso[2]) <= 12) return `${iso[1]}-${iso[2]}`;
    const dmy = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
    if (dmy && Number(dmy[2]) >= 1 && Number(dmy[2]) <= 12) return `${dmy[3]}-${dmy[2]}`;
    const parsed = new Date(s.replace(' ', 'T'));
    return Number.isNaN(parsed.getTime()) ? currentYearMonth() : currentYearMonth(parsed);
  }

  function classifyFileCategory(explicitCategory, mimeType, fileName) {
    const cat = String(explicitCategory || '').trim().toLowerCase();
    const mime = String(mimeType || '').trim().toLowerCase();
    const name = String(fileName || '').trim().toLowerCase();
    if (cat === 'pdf' || mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
    if (
      cat === 'document' || cat === 'doc' || cat === 'documents' ||
      /\.(docx?|xlsx?|csv|txt|rtf|odt|ods|ppt|pptx)$/.test(name) ||
      mime.includes('word') || mime.includes('excel') || mime.includes('spreadsheet') || mime.includes('document') || mime.startsWith('text/')
    ) return 'document';
    return 'other';
  }

  function formatBytesReadable(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024 * 1024) return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    if (b >= 1024) return `${(b / 1024).toFixed(2)} KB`;
    return `${b} B`;
  }

  function deduplicateLocalFiles(rows) {
    const seenKey = new Set();
    const seenHash = new Set();
    const out = [];
    for (const r of rows) {
      const fk = String(r.file_key || `id:${r.id}`).trim();
      if (seenKey.has(fk)) continue;
      const ch = String(r.content_hash || '').trim();
      const sig = ch ? `${r.booking_ref || ''}::${ch}` : '';
      if (sig && seenHash.has(sig)) continue;
      seenKey.add(fk);
      if (sig) seenHash.add(sig);
      out.push(r);
    }
    return out;
  }

  function recalculateCompanyStorageLocal(db, companyId) {
    const cid = Number(companyId);
    const company = db.companies.find(c => Number(c.id) === cid);
    if (!company) return null;

    const bookings = db.company_bookings.filter(b => Number(b.company_id) === cid);
    let bookingDataBytes = 0;
    for (const bk of bookings) {
      if (!bk.data_size_bytes || bk.data_size_bytes <= 0) {
        bk.data_size_bytes = measureUtf8Bytes(bk);
      }
      if (!bk.created_month || !/^\d{4}-\d{2}$/.test(bk.created_month)) {
        bk.created_month = normalizeYearMonth(bk.booking_date || bk.created_at);
      }
      bookingDataBytes += Math.max(0, Number(bk.data_size_bytes) || 0);
    }

    const users = db.users.filter(u => Number(u.company_id) === cid);
    const usersBytes = users.reduce((s, u) => {
      const { password_hash, ...safe } = u;
      return s + measureUtf8Bytes(safe);
    }, 0);
    const customerDataBytes = Math.max(0, Number(company.customer_data_bytes) || 0) + usersBytes;
    const totalCustomers = Math.max(0, Number(company.customers_count) || 0);

    const uniqueFiles = deduplicateLocalFiles(db.company_storage_files.filter(f => Number(f.company_id) === cid));
    let pdfBytes = 0;
    let documentBytes = 0;
    let otherUploadedFileBytes = 0;
    let pdfCount = 0;
    let documentCount = 0;
    let otherFileCount = 0;

    for (const f of uniqueFiles) {
      const sz = Math.max(0, Number(f.size_bytes) || 0);
      const cat = classifyFileCategory(f.file_category, f.mime_type, f.file_name);
      if (cat === 'pdf') { pdfBytes += sz; pdfCount += 1; }
      else if (cat === 'document') { documentBytes += sz; documentCount += 1; }
      else { otherUploadedFileBytes += sz; otherFileCount += 1; }
    }

    const platformRowsBytes = [
      ...db.subscriptions.filter(x => Number(x.company_id) === cid),
      ...db.payments.filter(x => Number(x.company_id) === cid),
      ...db.invoices.filter(x => Number(x.company_id) === cid),
      ...db.support_tickets.filter(x => Number(x.company_id) === cid),
      ...db.notifications.filter(x => Number(x.company_id) === cid)
    ].reduce((s, row) => s + measureUtf8Bytes(row), 0);

    const profileBytes = measureUtf8Bytes({
      company_code: company.company_code,
      company_name: company.company_name,
      owner_name: company.owner_name,
      mobile_number: company.mobile_number,
      email_address: company.email_address,
      address: company.address,
      subscription_plan: company.subscription_plan
    });
    const otherDbBytes = Math.max(0, Number(company.other_db_bytes) || 0) + profileBytes + platformRowsBytes;
    const otherFileStorageBytes = otherUploadedFileBytes + otherDbBytes;
    const totalStorageBytes = bookingDataBytes + customerDataBytes + pdfBytes + documentBytes + otherFileStorageBytes;
    const totalBookings = Math.max(bookings.length, Math.max(0, Number(company.bookings_count) || 0));

    const curYm = currentYearMonth();
    const prevYm = previousYearMonth();
    const createdYm = normalizeYearMonth(company.created_at);

    const monthMap = new Map();
    const ensureMonth = (ym) => {
      if (!monthMap.has(ym)) {
        monthMap.set(ym, {
          year_month: ym,
          newBookingBytes: 0, newBookingsCount: 0,
          newPdfBytes: 0, newDocumentBytes: 0, newOtherFileBytes: 0,
          uploadedFilesCount: 0, uploadedPdfsCount: 0
        });
      }
      return monthMap.get(ym);
    };
    ensureMonth(curYm);
    ensureMonth(prevYm);
    ensureMonth(createdYm);

    for (const bk of bookings) {
      const b = ensureMonth(bk.created_month || normalizeYearMonth(bk.booking_date || bk.created_at));
      b.newBookingBytes += Math.max(0, Number(bk.data_size_bytes) || 0);
      b.newBookingsCount += 1;
    }
    for (const f of uniqueFiles) {
      const b = ensureMonth(normalizeYearMonth(f.uploaded_at));
      const sz = Math.max(0, Number(f.size_bytes) || 0);
      const cat = classifyFileCategory(f.file_category, f.mime_type, f.file_name);
      b.uploadedFilesCount += 1;
      if (cat === 'pdf') { b.newPdfBytes += sz; b.uploadedPdfsCount += 1; }
      else if (cat === 'document') { b.newDocumentBytes += sz; }
      else { b.newOtherFileBytes += sz; }
    }

    const sortedMonths = Array.from(monthMap.keys()).sort();
    let cumBk = 0; let cumPdf = 0; let cumDoc = 0; let cumOtherUp = 0;
    let assignedBase = false;
    let curRow = null; let prevRow = null;

    for (const ym of sortedMonths) {
      const m = monthMap.get(ym);
      cumBk += m.newBookingBytes;
      cumPdf += m.newPdfBytes;
      cumDoc += m.newDocumentBytes;
      cumOtherUp += m.newOtherFileBytes;

      let baseAdded = 0;
      if (!assignedBase && ym >= createdYm) {
        assignedBase = true;
        baseAdded = customerDataBytes + otherDbBytes;
      }

      const custSnap = assignedBase ? customerDataBytes : 0;
      const otherDbSnap = assignedBase ? otherDbBytes : 0;
      const snapBk = ym === curYm ? bookingDataBytes : cumBk;
      const snapPdf = ym === curYm ? pdfBytes : cumPdf;
      const snapDoc = ym === curYm ? documentBytes : cumDoc;
      const snapOther = ym === curYm ? otherFileStorageBytes : (cumOtherUp + otherDbSnap);
      const snapTotal = snapBk + custSnap + snapPdf + snapDoc + snapOther;
      const newAdded = m.newBookingBytes + m.newPdfBytes + m.newDocumentBytes + m.newOtherFileBytes + baseAdded;

      let hist = db.company_storage_monthly_history.find(h => Number(h.company_id) === cid && h.year_month === ym);
      if (!hist) {
        hist = { id: nextId(db, 'company_storage_monthly_history'), company_id: cid, year_month: ym };
        db.company_storage_monthly_history.push(hist);
      }
      Object.assign(hist, {
        booking_data_bytes: snapBk,
        customer_data_bytes: custSnap,
        pdf_bytes: snapPdf,
        document_bytes: snapDoc,
        other_file_bytes: snapOther,
        total_storage_bytes: snapTotal,
        new_storage_added_bytes: newAdded,
        new_bookings_count: m.newBookingsCount,
        uploaded_files_count: m.uploadedFilesCount,
        uploaded_pdfs_count: m.uploadedPdfsCount,
        updated_at: nowIso()
      });

      if (ym === curYm) curRow = hist;
      if (ym === prevYm) prevRow = hist;
    }

    const curMonthBytes = curRow ? curRow.new_storage_added_bytes : 0;
    const prevMonthBytes = prevRow ? prevRow.new_storage_added_bytes : 0;
    const growthBytes = curMonthBytes - prevMonthBytes;
    const growthPct = prevMonthBytes > 0
      ? Number(((growthBytes / prevMonthBytes) * 100).toFixed(1))
      : (curMonthBytes > 0 ? 100 : 0);

    return {
      company_id: company.id,
      company_code: company.company_code,
      company_name: company.company_name,
      owner_name: company.owner_name,
      email_address: company.email_address,
      subscription_plan: company.subscription_plan,
      account_status: company.account_status,
      total_bookings: totalBookings,
      tracked_bookings_count: bookings.length,
      total_customers: totalCustomers,
      booking_data_bytes: bookingDataBytes,
      customer_data_bytes: customerDataBytes,
      pdf_bytes: pdfBytes,
      document_bytes: documentBytes,
      other_file_bytes: otherFileStorageBytes,
      total_storage_bytes: totalStorageBytes,
      current_month: curYm,
      previous_month: prevYm,
      current_month_storage_bytes: curMonthBytes,
      previous_month_storage_bytes: prevMonthBytes,
      new_storage_added_this_month_bytes: curMonthBytes,
      monthly_growth_bytes: growthBytes,
      monthly_growth_pct: growthPct,
      new_bookings_this_month: curRow ? curRow.new_bookings_count : 0,
      uploaded_files_this_month: curRow ? curRow.uploaded_files_count : 0,
      uploaded_pdfs_this_month: curRow ? curRow.uploaded_pdfs_count : 0,
      total_files_count: uniqueFiles.length,
      total_pdfs_count: pdfCount,
      total_documents_count: documentCount,
      total_other_files_count: otherFileCount
    };
  }

  function buildPlatformStorageOverviewLocal(db, q = {}) {
    const summaries = db.companies.map(c => recalculateCompanyStorageLocal(db, c.id)).filter(Boolean);
    const totalRegisteredCompanies = summaries.length;
    const totalCloudStorageBytes = summaries.reduce((s, x) => s + x.total_storage_bytes, 0);
    const totalStorageThisMonthBytes = summaries.reduce((s, x) => s + x.current_month_storage_bytes, 0);
    const totalStoragePrevMonthBytes = summaries.reduce((s, x) => s + x.previous_month_storage_bytes, 0);
    const totalBookingsAcrossCompanies = summaries.reduce((s, x) => s + x.total_bookings, 0);
    const totalUploadedFiles = summaries.reduce((s, x) => s + x.total_files_count, 0);
    const totalUploadedPdfs = summaries.reduce((s, x) => s + x.total_pdfs_count, 0);

    const trackedBookingsCount = db.company_bookings.length;
    const totalBkData = db.company_bookings.reduce((s, b) => s + Math.max(0, Number(b.data_size_bytes) || 0), 0);
    const totalBkFiles = deduplicateLocalFiles(db.company_storage_files.filter(f => f.booking_ref))
      .reduce((s, f) => s + Math.max(0, Number(f.size_bytes) || 0), 0);
    const averageStoragePerBookingBytes = trackedBookingsCount > 0
      ? Math.round((totalBkData + totalBkFiles) / trackedBookingsCount)
      : (totalBookingsAcrossCompanies > 0 ? Math.round(totalCloudStorageBytes / totalBookingsAcrossCompanies) : 0);

    const monthlyGrowthBytes = totalStorageThisMonthBytes - totalStoragePrevMonthBytes;
    const monthlyGrowthPct = totalStoragePrevMonthBytes > 0
      ? Number(((monthlyGrowthBytes / totalStoragePrevMonthBytes) * 100).toFixed(1))
      : (totalStorageThisMonthBytes > 0 ? 100 : 0);

    const search = sanitizeStr(q.search || '', 120).toLowerCase();
    let list = summaries;
    if (search) {
      list = summaries.filter(s =>
        [s.company_name, s.company_code, s.email_address].some(v => String(v || '').toLowerCase().includes(search))
      );
    }
    const sort = q.sort || 'storage_desc';
    list = [...list].sort((a, b) => {
      if (sort === 'storage_asc') return a.total_storage_bytes - b.total_storage_bytes;
      if (sort === 'bookings_desc') return b.total_bookings - a.total_bookings;
      if (sort === 'month_desc') return b.current_month_storage_bytes - a.current_month_storage_bytes;
      if (sort === 'name_asc') return a.company_name.localeCompare(b.company_name);
      return b.total_storage_bytes - a.total_storage_bytes;
    });

    const paged = paginate(list, q);
    const trendMap = new Map();
    for (const h of db.company_storage_monthly_history) {
      if (!trendMap.has(h.year_month)) {
        trendMap.set(h.year_month, {
          year_month: h.year_month, total_storage_bytes: 0, new_storage_added_bytes: 0,
          new_bookings_count: 0, uploaded_files_count: 0, uploaded_pdfs_count: 0
        });
      }
      const t = trendMap.get(h.year_month);
      t.total_storage_bytes += Number(h.total_storage_bytes) || 0;
      t.new_storage_added_bytes += Number(h.new_storage_added_bytes) || 0;
      t.new_bookings_count += Number(h.new_bookings_count) || 0;
      t.uploaded_files_count += Number(h.uploaded_files_count) || 0;
      t.uploaded_pdfs_count += Number(h.uploaded_pdfs_count) || 0;
    }
    const monthlyTrend = Array.from(trendMap.values()).sort((a, b) => a.year_month.localeCompare(b.year_month)).slice(-12);

    return {
      cards: {
        totalRegisteredCompanies,
        totalCloudStorageBytes,
        totalStorageThisMonthBytes,
        totalStoragePrevMonthBytes,
        monthlyGrowthBytes,
        monthlyGrowthPct,
        averageStoragePerBookingBytes,
        totalBookingsAcrossCompanies,
        trackedBookingsCount,
        totalUploadedFiles,
        totalUploadedPdfs
      },
      companies: paged.items,
      allCompaniesList: summaries.map(s => ({ id: s.company_id, company_code: s.company_code, company_name: s.company_name, total_storage_bytes: s.total_storage_bytes })),
      monthlyTrend,
      total: paged.total,
      page: paged.page,
      pageSize: paged.pageSize,
      totalPages: paged.totalPages
    };
  }

  function buildCompanyStorageDetailLocal(db, companyId, q = {}) {
    const cid = Number(companyId);
    const summary = recalculateCompanyStorageLocal(db, cid);
    if (!summary) return null;

    const files = deduplicateLocalFiles(db.company_storage_files.filter(f => Number(f.company_id) === cid))
      .sort((a, b) => String(b.uploaded_at || '').localeCompare(String(a.uploaded_at || '')));

    const filesByBooking = new Map();
    for (const f of files) {
      if (!f.booking_ref) continue;
      if (!filesByBooking.has(f.booking_ref)) {
        filesByBooking.set(f.booking_ref, { bytes: 0, count: 0, pdfCount: 0, docCount: 0 });
      }
      const entry = filesByBooking.get(f.booking_ref);
      entry.bytes += Math.max(0, Number(f.size_bytes) || 0);
      entry.count += 1;
      const cat = classifyFileCategory(f.file_category, f.mime_type, f.file_name);
      if (cat === 'pdf') entry.pdfCount += 1;
      else if (cat === 'document') entry.docCount += 1;
    }

    const search = sanitizeStr(q.search || '', 120).toLowerCase();
    const allBookings = db.company_bookings
      .filter(b => Number(b.company_id) === cid)
      .sort((a, b) => String(b.booking_date || '').localeCompare(String(a.booking_date || '')))
      .map(bk => {
        const dataBytes = Math.max(0, Number(bk.data_size_bytes) || 0);
        const att = filesByBooking.get(bk.booking_ref) || { bytes: 0, count: 0, pdfCount: 0, docCount: 0 };
        return {
          id: bk.id,
          booking_ref: bk.booking_ref,
          display_booking_id: String(bk.booking_ref || '').replace(new RegExp(`^C${cid}-`), ''),
          customer_name: bk.customer_name,
          route: bk.route,
          booking_date: bk.booking_date,
          status: bk.status,
          booking_data_bytes: dataBytes,
          attached_files_bytes: att.bytes,
          attached_files_count: att.count,
          attached_pdfs_count: att.pdfCount,
          attached_docs_count: att.docCount,
          total_booking_storage_bytes: dataBytes + att.bytes
        };
      })
      .filter(item => !search || [item.display_booking_id, item.booking_ref, item.customer_name, item.route].some(v => String(v || '').toLowerCase().includes(search)));

    const bookingsPaged = paginate(allBookings, q);
    const monthlyHistory = db.company_storage_monthly_history
      .filter(h => Number(h.company_id) === cid)
      .sort((a, b) => b.year_month.localeCompare(a.year_month))
      .slice(0, 24);

    const yearlyMap = new Map();
    for (const row of monthlyHistory) {
      const year = String(row.year_month || '').slice(0, 4);
      if (!year) continue;
      if (!yearlyMap.has(year)) {
        yearlyMap.set(year, { year, months_tracked: 0, peak_total_storage_bytes: 0, new_storage_added_bytes: 0, new_bookings_count: 0, uploaded_files_count: 0, uploaded_pdfs_count: 0 });
      }
      const yr = yearlyMap.get(year);
      yr.months_tracked += 1;
      yr.peak_total_storage_bytes = Math.max(yr.peak_total_storage_bytes, Number(row.total_storage_bytes) || 0);
      yr.new_storage_added_bytes += Number(row.new_storage_added_bytes) || 0;
      yr.new_bookings_count += Number(row.new_bookings_count) || 0;
      yr.uploaded_files_count += Number(row.uploaded_files_count) || 0;
      yr.uploaded_pdfs_count += Number(row.uploaded_pdfs_count) || 0;
    }

    return {
      company: summary,
      breakdown: {
        booking_data_bytes: summary.booking_data_bytes,
        customer_data_bytes: summary.customer_data_bytes,
        pdf_bytes: summary.pdf_bytes,
        document_bytes: summary.document_bytes,
        other_file_bytes: summary.other_file_bytes,
        total_storage_bytes: summary.total_storage_bytes
      },
      monthlyAnalytics: {
        current_month: summary.current_month,
        previous_month: summary.previous_month,
        storage_used_this_month_bytes: summary.current_month_storage_bytes,
        new_storage_added_this_month_bytes: summary.new_storage_added_this_month_bytes,
        previous_month_storage_bytes: summary.previous_month_storage_bytes,
        total_storage_used_bytes: summary.total_storage_bytes,
        monthly_storage_growth_bytes: summary.monthly_growth_bytes,
        monthly_storage_growth_pct: summary.monthly_growth_pct,
        new_bookings_count: summary.new_bookings_this_month,
        uploaded_pdfs_and_docs_this_month: summary.uploaded_files_this_month,
        uploaded_pdfs_this_month: summary.uploaded_pdfs_this_month,
        total_files_count: summary.total_files_count,
        total_pdfs_count: summary.total_pdfs_count,
        total_documents_count: summary.total_documents_count
      },
      bookings: bookingsPaged,
      monthlyHistory,
      yearlyHistory: Array.from(yearlyMap.values()).sort((a, b) => b.year.localeCompare(a.year)),
      files: files.slice(0, 100),
      allCompaniesList: db.companies.map(c => ({ id: c.id, company_code: c.company_code, company_name: c.company_name }))
    };
  }

  function buildStorageUsageReportLocal(db, q = {}) {
    db.companies.forEach(c => recalculateCompanyStorageLocal(db, c.id));
    const granularity = q.granularity === 'yearly' ? 'yearly' : 'monthly';
    const companyId = q.companyId && q.companyId !== 'ALL' ? Number(q.companyId) : null;
    const fromYm = q.from ? String(q.from).slice(0, 7) : '';
    const toYm = q.to ? String(q.to).slice(0, 7) : '';

    const filtered = db.company_storage_monthly_history.filter(h => {
      if (companyId && Number(h.company_id) !== companyId) return false;
      if (fromYm && h.year_month < fromYm) return false;
      if (toYm && h.year_month > toYm) return false;
      return true;
    });

    if (granularity === 'yearly') {
      const yrMap = new Map();
      for (const h of filtered) {
        const y = String(h.year_month || '').slice(0, 4);
        const key = `${y}::${h.company_id}`;
        const c = db.companies.find(x => Number(x.id) === Number(h.company_id)) || {};
        if (!yrMap.has(key)) {
          yrMap.set(key, {
            period_year: y, company_code: c.company_code || '', company_name: c.company_name || '',
            total_storage_bytes: 0, new_storage_added_bytes: 0, new_bookings_count: 0,
            uploaded_files_count: 0, uploaded_pdfs_count: 0
          });
        }
        const r = yrMap.get(key);
        r.total_storage_bytes = Math.max(r.total_storage_bytes, Number(h.total_storage_bytes) || 0);
        r.new_storage_added_bytes += Number(h.new_storage_added_bytes) || 0;
        r.new_bookings_count += Number(h.new_bookings_count) || 0;
        r.uploaded_files_count += Number(h.uploaded_files_count) || 0;
        r.uploaded_pdfs_count += Number(h.uploaded_pdfs_count) || 0;
      }
      const rawRows = Array.from(yrMap.values()).sort((a, b) => b.period_year.localeCompare(a.period_year) || b.total_storage_bytes - a.total_storage_bytes);
      return {
        granularity: 'yearly',
        title: 'Yearly Cloud Storage Usage Report',
        columns: ['Year', 'Company ID', 'Company Name', 'Peak Total Storage', 'New Storage Added (Year)', 'New Bookings', 'Uploaded Files', 'Uploaded PDFs'],
        rows: rawRows.map(r => [r.period_year, r.company_code, r.company_name, formatBytesReadable(r.total_storage_bytes), formatBytesReadable(r.new_storage_added_bytes), r.new_bookings_count, r.uploaded_files_count, r.uploaded_pdfs_count]),
        rawRows
      };
    }

    const rawRows = filtered
      .map(h => {
        const c = db.companies.find(x => Number(x.id) === Number(h.company_id)) || {};
        return { ...h, company_code: c.company_code || '', company_name: c.company_name || '' };
      })
      .sort((a, b) => b.year_month.localeCompare(a.year_month) || b.total_storage_bytes - a.total_storage_bytes);

    return {
      granularity: 'monthly',
      title: 'Monthly Cloud Storage Usage Report',
      columns: ['Month', 'Company ID', 'Company Name', 'New Storage Added', 'Total Storage Used', 'Booking Data', 'Customer Data', 'PDF Storage', 'Document Storage', 'Other Storage', 'New Bookings', 'Uploaded Files & PDFs'],
      rows: rawRows.map(r => [
        r.year_month, r.company_code, r.company_name,
        formatBytesReadable(r.new_storage_added_bytes), formatBytesReadable(r.total_storage_bytes),
        formatBytesReadable(r.booking_data_bytes), formatBytesReadable(r.customer_data_bytes),
        formatBytesReadable(r.pdf_bytes), formatBytesReadable(r.document_bytes),
        formatBytesReadable(r.other_file_bytes), Number(r.new_bookings_count) || 0,
        `${Number(r.uploaded_files_count) || 0} (${Number(r.uploaded_pdfs_count) || 0} PDFs)`
      ]),
      rawRows
    };
  }

  // Pull any locally saved Travel CRM Website records on the same PC/browser (with real byte measurements)
  function importLocalTravelCrmData(db) {
    try {
      const prefix = 'fleetcrm_user_data_';
      let changed = false;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(prefix)) continue;
        const email = k.slice(prefix.length).trim().toLowerCase();
        if (!isValidEmail(email)) continue;
        let data;
        try { data = JSON.parse(localStorage.getItem(k) || '{}'); } catch (_) { continue; }
        const sub = data.subscription || null;
        const bookings = Array.isArray(data.bookings) ? data.bookings : [];
        const customers = Array.isArray(data.customers) ? data.customers : [];
        const drivers = Array.isArray(data.drivers) ? data.drivers : [];
        const vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];
        const leads = Array.isArray(data.leads) ? data.leads : [];
        const payments = Array.isArray(data.payments) ? data.payments : [];
        const reg = data.companyRegistration || {};
        const settings = data.settings || {};
        const defaultName = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Travel Agency';
        const companyName = sanitizeStr(reg.companyName || settings.agencyName, 140) || `${defaultName} Travels`;
        const ownerName = sanitizeStr(reg.ownerName || settings.agencyName, 120) || defaultName;
        const firstPhone = sanitizeStr(reg.mobileNumber, 25) || (customers.find(c => c.phone)?.phone || 'Not Provided');

        let planName = 'Free Trial';
        let billingCycle = 'Pending';
        let subAmount = 0;
        let startDate = todayStr(0);
        let expiryDate = startDate;
        let status = 'Trial';
        if (sub && sub.planId) {
          const isTrial = Boolean(sub.isTrial) || String(sub.planId).includes('TRIAL');
          subAmount = Math.max(0, Number(sub.priceInr) || 0);
          startDate = new Date(Number(sub.activatedAt) || Date.now()).toISOString().slice(0, 10);
          expiryDate = new Date(Number(sub.expiresAt) || Date.now()).toISOString().slice(0, 10);
          const expired = (Number(sub.expiresAt) || 0) <= Date.now();
          if (isTrial) {
            planName = 'Free Trial';
            billingCycle = '1-Day Trial';
            status = expired ? 'Expired' : 'Trial';
          } else {
            planName = sub.planName || (subAmount >= 999 ? '1 Year Plan' : subAmount >= 599 ? '6 Months Plan' : 'Monthly Plan');
            billingCycle = subAmount >= 999 ? 'Yearly' : subAmount >= 599 ? '6 Months' : 'Monthly';
            status = expired ? 'Expired' : 'Active';
          }
        }

        // Measure exact UTF-8 byte sizes of customer records and non-file operational tables
        const customerDataBytes = customers.reduce((sum, c) => sum + measureUtf8Bytes(c), 0);
        const driversMetaBytes = drivers.reduce((sum, d) => {
          const { uploadedDocs, selfiePhotoUri, ...meta } = d || {};
          return sum + measureUtf8Bytes(meta);
        }, 0);
        const otherDbBytes = vehicles.reduce((s, v) => s + measureUtf8Bytes(v), 0) +
          leads.reduce((s, l) => s + measureUtf8Bytes(l), 0) +
          payments.reduce((s, p) => s + measureUtf8Bytes(p), 0) +
          driversMetaBytes + measureUtf8Bytes(settings);

        let company = db.companies.find(c => c.email_address.toLowerCase() === email);
        if (!company) {
          const id = nextId(db, 'companies');
          company = {
            id,
            company_code: `CMP-${1000 + id}`,
            company_name: companyName,
            owner_name: ownerName,
            mobile_number: firstPhone,
            email_address: email,
            address: reg.companyAddress || (settings.agencyGstin ? `GSTIN: ${settings.agencyGstin}` : ''),
            subscription_plan: planName,
            subscription_start_date: startDate,
            subscription_expiry_date: expiryDate,
            account_status: status,
            bookings_count: bookings.length,
            customers_count: customers.length,
            customer_data_bytes: customerDataBytes,
            other_db_bytes: otherDbBytes,
            created_at: nowIso(),
            updated_at: nowIso()
          };
          db.companies.unshift(company);
          db.users.unshift({
            id: nextId(db, 'users'),
            company_id: company.id,
            name: ownerName,
            email,
            mobile_number: firstPhone,
            role: 'Company Owner',
            status: 'Active',
            last_login_at: nowIso(),
            created_at: nowIso()
          });
          if (sub && sub.planId) {
            db.subscriptions.unshift({
              id: nextId(db, 'subscriptions'),
              company_id: company.id,
              plan_id: null,
              plan_name: planName,
              billing_cycle: billingCycle,
              amount_inr: subAmount,
              start_date: startDate,
              expiry_date: expiryDate,
              status,
              auto_renew: status === 'Active' ? 1 : 0,
              coupon_code: sub.couponCode || '',
              created_at: nowIso(),
              updated_at: nowIso()
            });
          }
          changed = true;
        } else {
          company.bookings_count = bookings.length;
          company.customers_count = customers.length;
          company.customer_data_bytes = customerDataBytes;
          company.other_db_bytes = otherDbBytes;
          if (sub && sub.planId) {
            company.subscription_plan = planName;
            company.subscription_start_date = startDate;
            company.subscription_expiry_date = expiryDate;
            company.account_status = status;
          }
          changed = true;
        }

        // Reconcile real individual bookings for this company
        const activeBkRefs = new Set();
        bookings.forEach((b, idx) => {
          const rawRef = sanitizeStr(b.id || `WEB-${idx + 1}`, 60);
          const scopedRef = `C${company.id}-${rawRef}`.slice(0, 80);
          activeBkRefs.add(scopedRef);
          const { attachedFiles, generatedPdfs, ...cleanBooking } = b || {};
          const bkDataBytes = measureUtf8Bytes(cleanBooking);
          const bkDate = sanitizeStr(b.tripDate || startDate, 20);
          const bkYm = normalizeYearMonth(bkDate);
          const route = [b.pickupLocation, b.dropLocation].filter(Boolean).join(' -> ') || b.tripPackage || 'Trip';
          let row = db.company_bookings.find(x => x.booking_ref === scopedRef && Number(x.company_id) === company.id);
          if (!row) {
            row = { id: nextId(db, 'company_bookings'), company_id: company.id, booking_ref: scopedRef, created_at: nowIso() };
            db.company_bookings.unshift(row);
          }
          Object.assign(row, {
            customer_name: sanitizeStr(b.customerName || 'Customer', 120),
            route: sanitizeStr(route, 180),
            amount_inr: Math.max(0, Math.round(Number(b.totalAmount || b.baseAmount || 0))),
            status: sanitizeStr(b.tripStatus || 'Active', 40),
            booking_date: bkDate,
            data_size_bytes: bkDataBytes,
            created_month: bkYm
          });
        });
        db.company_bookings = db.company_bookings.filter(x => Number(x.company_id) !== company.id || activeBkRefs.has(x.booking_ref));

        // Reconcile deduplicated uploaded files & generated PDFs from local CRM data
        const activeFileKeys = new Set();
        const upsertLocalFile = (fileKey, payload) => {
          activeFileKeys.add(fileKey);
          let existing = db.company_storage_files.find(f => Number(f.company_id) === company.id && f.file_key === fileKey);
          if (!existing) {
            existing = { id: nextId(db, 'company_storage_files'), company_id: company.id, file_key: fileKey };
            db.company_storage_files.unshift(existing);
          }
          Object.assign(existing, payload, { updated_at: nowIso() });
        };

        // 1. Booking-level generated PDFs & attachments
        const storedFilesList = Array.isArray(data.storageFiles) ? data.storageFiles : [];
        storedFilesList.forEach(sf => {
          if (!sf || !sf.fileKey) return;
          const scopedBk = sf.bookingId ? `C${company.id}-${String(sf.bookingId).trim()}`.slice(0, 80) : '';
          upsertLocalFile(String(sf.fileKey).slice(0, 140), {
            booking_ref: scopedBk,
            content_hash: String(sf.contentHash || sf.fileKey),
            file_name: sanitizeStr(sf.fileName || 'file.pdf', 180),
            file_category: classifyFileCategory(sf.category, sf.mimeType, sf.fileName),
            mime_type: sanitizeStr(sf.mimeType || 'application/pdf', 100),
            size_bytes: Math.max(0, Math.round(Number(sf.sizeBytes) || 0)),
            source: 'crm_local',
            uploaded_at: sanitizeStr(sf.uploadedAt || nowIso(), 32)
          });
        });

        // 2. Driver uploaded documents & selfies
        drivers.forEach(drv => {
          const docs = Array.isArray(drv?.uploadedDocs) ? drv.uploadedDocs : [];
          docs.forEach(doc => {
            if (!doc) return;
            const fKey = `drv-doc:${drv.id || 'd'}:${doc.id || doc.fileName}`;
            const realBytes = doc.sizeBytes
              ? Number(doc.sizeBytes)
              : (doc.dataUrl ? dataUrlByteSize(doc.dataUrl) : Math.max(0, Math.round((Number(doc.sizeKb) || 0) * 1024)));
            const cat = doc.docKey === 'SELFIE' ? 'other' : classifyFileCategory('document', doc.mimeType, doc.fileName);
            upsertLocalFile(fKey.slice(0, 140), {
              booking_ref: '',
              content_hash: `${fKey}:${realBytes}`,
              file_name: sanitizeStr(doc.fileName || doc.docLabel || 'driver-doc', 180),
              file_category: cat,
              mime_type: sanitizeStr(doc.mimeType || '', 100),
              size_bytes: Math.max(0, Math.round(realBytes)),
              source: 'crm_local',
              uploaded_at: sanitizeStr(doc.uploadedAt || nowIso(), 32)
            });
          });
        });

        // 3. Company Logo DataURL
        if (reg && typeof reg.companyLogoDataUrl === 'string' && reg.companyLogoDataUrl.startsWith('data:image/')) {
          const logoBytes = dataUrlByteSize(reg.companyLogoDataUrl);
          if (logoBytes > 0) {
            upsertLocalFile('company-logo', {
              booking_ref: '',
              content_hash: `company-logo:${logoBytes}`,
              file_name: 'company-logo.png',
              file_category: 'other',
              mime_type: 'image/png',
              size_bytes: logoBytes,
              source: 'crm_local',
              uploaded_at: sanitizeStr(company.created_at || nowIso(), 32)
            });
          }
        }

        db.company_storage_files = db.company_storage_files.filter(f =>
          Number(f.company_id) !== company.id || f.source === 'master_admin_manual' || activeFileKeys.has(f.file_key)
        );
        recalculateCompanyStorageLocal(db, company.id);
      }
      if (changed) saveDb(db);
    } catch (_) {}
  }

  function paginate(items, query = {}) {
    const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(query.pageSize || '8', 10) || 8));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const offset = (page - 1) * pageSize;
    return { items: items.slice(offset, offset + pageSize), total, page, pageSize, totalPages };
  }

  function makeError(message, status = 400) {
    const err = new Error(message);
    err.status = status;
    return err;
  }

  function requireAuth(authToken) {
    if (!activeSession || !authToken || activeSession.token !== authToken || Date.now() > activeSession.expiresAt) {
      throw makeError('Master Admin authentication required.', 401);
    }
    return activeSession;
  }

  async function handleRequest(path, { method = 'GET', body = null, query = null, authToken = null } = {}) {
    const m = String(method || 'GET').toUpperCase();
    const q = query || {};
    const db = loadDb();

    // 1. Public Auth Routes
    if (path === '/api/master-admin/auth/status' && m === 'GET') {
      return {
        needsInitialSetup: db.admins.length === 0,
        envOverrideActive: false,
        localMode: true
      };
    }

    if (path === '/api/master-admin/auth/bootstrap' && m === 'POST') {
      if (db.admins.length > 0) {
        throw makeError('Master Admin account is already initialized. Please sign in.', 403);
      }
      const name = sanitizeStr(body?.name || 'Super Admin', 100);
      const email = sanitizeStr(body?.email, 150).toLowerCase();
      const password = String(body?.password || '');
      const confirmPassword = String(body?.confirmPassword || '');

      if (!name || !isValidEmail(email)) throw makeError('Enter a valid admin name and email address.', 400);
      if (password.length < 8) throw makeError('Master Admin password must be at least 8 characters.', 400);
      if (password !== confirmPassword) throw makeError('Passwords do not match.', 400);

      const admin = {
        id: nextId(db, 'admins'),
        name,
        email,
        password_hash: await hashPassword(password),
        role: 'super_admin',
        status: 'Active',
        last_login_at: nowIso(),
        created_at: nowIso(),
        updated_at: nowIso()
      };
      db.admins.push(admin);
      writeLogin(db, { actorId: admin.id, email, status: 'Success' });
      writeAudit(db, {
        actorId: admin.id, actorEmail: email, action: 'MASTER_ADMIN_BOOTSTRAPPED',
        resourceType: 'admins', resourceId: String(admin.id), details: 'Initial Super Admin created in local drive mode'
      });
      saveDb(db);
      const session = createSession(admin);
      return {
        token: session.token,
        csrfToken: session.csrfToken,
        admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role }
      };
    }

    if (path === '/api/master-admin/auth/login' && m === 'POST') {
      const email = sanitizeStr(body?.email, 150).toLowerCase();
      const password = String(body?.password || '');
      if (!isValidEmail(email) || !password) throw makeError('Enter a valid email address and password.', 400);

      const row = db.admins.find(a => a.email.toLowerCase() === email);
      const ok = row && row.status === 'Active' && (await verifyPassword(password, row.password_hash));
      if (!ok) {
        writeLogin(db, { actorId: row?.id || null, email, status: 'Failed', failureReason: row ? 'Invalid password' : 'Unknown admin email' });
        saveDb(db);
        throw makeError('Invalid email or password.', 401);
      }

      row.last_login_at = nowIso();
      row.updated_at = nowIso();
      writeLogin(db, { actorId: row.id, email: row.email, status: 'Success' });
      writeAudit(db, {
        actorId: row.id, actorEmail: row.email, action: 'ADMIN_LOGIN',
        resourceType: 'session', details: `Signed in locally with role ${row.role}`
      });
      saveDb(db);
      const session = createSession(row);
      return {
        token: session.token,
        csrfToken: session.csrfToken,
        admin: { id: row.id, name: row.name, email: row.email, role: row.role }
      };
    }

    // 2. Protected Master Admin Routes
    const session = requireAuth(authToken);

    if (path === '/api/master-admin/auth/logout' && m === 'POST') {
      writeAudit(db, {
        actorId: session.adminId, actorEmail: session.email, action: 'ADMIN_LOGOUT',
        resourceType: 'session', details: 'Master Admin signed out'
      });
      saveDb(db);
      activeSession = null;
      return { ok: true };
    }

    if (path === '/api/master-admin/auth/credentials' && m === 'PUT') {
      const name = sanitizeStr(body?.name, 100);
      const email = sanitizeStr(body?.email, 150).toLowerCase();
      const currentPassword = String(body?.currentPassword || '');
      const newPassword = String(body?.newPassword || '');
      const confirmNewPassword = String(body?.confirmNewPassword || '');

      if (!name || name.length < 2) throw makeError('Admin name must be at least 2 characters.', 400);
      if (!isValidEmail(email)) throw makeError('Please enter a valid admin email address.', 400);
      if (!currentPassword) throw makeError('Current password is required to save credential changes.', 400);
      if (newPassword) {
        if (newPassword.length < 8) throw makeError('New password must be at least 8 characters.', 400);
        if (newPassword !== confirmNewPassword) throw makeError('New password and confirm password do not match.', 400);
      }

      const adminRow = db.admins.find(a => a.id === session.adminId);
      if (!adminRow || adminRow.status !== 'Active') throw makeError('Admin account not found or inactive.', 404);
      const ok = await verifyPassword(currentPassword, adminRow.password_hash);
      if (!ok) {
        writeAudit(db, {
          actorId: session.adminId, actorEmail: session.email, action: 'ADMIN_CREDENTIALS_UPDATE_FAILED',
          resourceType: 'admins', resourceId: String(adminRow.id), details: 'Incorrect current password supplied'
        });
        saveDb(db);
        throw makeError('Current password is incorrect.', 401);
      }
      if (db.admins.some(a => a.email.toLowerCase() === email && a.id !== adminRow.id)) {
        throw makeError('Another Master Admin account already uses that email address.', 409);
      }

      adminRow.name = name;
      adminRow.email = email;
      if (newPassword) {
        adminRow.password_hash = await hashPassword(newPassword);
      }
      adminRow.updated_at = nowIso();

      const nextSession = createSession(adminRow);
      writeAudit(db, {
        actorId: adminRow.id, actorEmail: email, action: 'ADMIN_CREDENTIALS_UPDATED',
        resourceType: 'admins', resourceId: String(adminRow.id),
        details: newPassword ? 'Updated Master Admin profile and rotated password' : 'Updated Master Admin profile details'
      });
      saveDb(db);
      return {
        ok: true,
        token: nextSession.token,
        csrfToken: nextSession.csrfToken,
        admin: { id: adminRow.id, name: adminRow.name, email: adminRow.email, role: adminRow.role },
        passwordChanged: Boolean(newPassword)
      };
    }

    // Sync any local Travel CRM website data stored in this browser
    importLocalTravelCrmData(db);

    // DASHBOARD
    if (path === '/api/master-admin/dashboard' && m === 'GET') {
      const today = todayStr(0);
      const yesterday = todayStr(-1);
      const thisYm = today.slice(0, 7);
      const prevDate = new Date();
      prevDate.setMonth(prevDate.getMonth() - 1);
      const prevYm = prevDate.toISOString().slice(0, 7);
      const plus7 = todayStr(7);

      const totalCompanies = db.companies.length;
      const totalUsers = db.users.length;
      const activeSubs = db.subscriptions.filter(s => s.status === 'Active').length;
      const trialSubs = db.subscriptions.filter(s => s.status === 'Trial').length;
      const expiredSubs = db.subscriptions.filter(s => s.status === 'Expired' || s.status === 'Cancelled').length;
      const expiringSoon = db.subscriptions.filter(s => (s.status === 'Active' || s.status === 'Trial') && s.expiry_date >= today && s.expiry_date <= plus7).length;

      const netPay = (p) => Math.max(0, (Number(p.amount_inr) || 0) - (Number(p.refund_amount) || 0));
      const successPays = db.payments.filter(p => p.status === 'Successful');
      const totalRevenue = successPays.reduce((s, p) => s + netPay(p), 0);
      const monthlyRevenue = successPays.filter(p => String(p.paid_at || '').slice(0, 7) === thisYm).reduce((s, p) => s + netPay(p), 0);
      const prevMonthRevenue = successPays.filter(p => String(p.paid_at || '').slice(0, 7) === prevYm).reduce((s, p) => s + netPay(p), 0);
      const dailyRevenue = successPays.filter(p => String(p.paid_at || '').slice(0, 10) === today).reduce((s, p) => s + netPay(p), 0);
      const yesterdayRevenue = successPays.filter(p => String(p.paid_at || '').slice(0, 10) === yesterday).reduce((s, p) => s + netPay(p), 0);
      const totalBookings = db.companies.reduce((s, c) => s + (Number(c.bookings_count) || 0), 0);

      const dailyReg = db.companies.filter(c => String(c.created_at || '').slice(0, 10) === today).length;
      const yesterdayReg = db.companies.filter(c => String(c.created_at || '').slice(0, 10) === yesterday).length;
      const thisMoComp = db.companies.filter(c => String(c.created_at || '').slice(0, 7) === thisYm).length;
      const prevMoComp = db.companies.filter(c => String(c.created_at || '').slice(0, 7) === prevYm).length;
      const thisMoUsers = db.users.filter(u => String(u.created_at || '').slice(0, 7) === thisYm).length;
      const prevMoUsers = db.users.filter(u => String(u.created_at || '').slice(0, 7) === prevYm).length;
      const thisMoSubs = db.subscriptions.filter(s => s.status === 'Active' && String(s.created_at || '').slice(0, 7) === thisYm).length;
      const prevMoSubs = db.subscriptions.filter(s => s.status === 'Active' && String(s.created_at || '').slice(0, 7) === prevYm).length;
      const calcPct = (curr, prev) => (prev > 0 ? Number((((curr - prev) / prev) * 100).toFixed(1)) : (curr > 0 ? 100 : 0));

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const now = new Date();
      const companyGrowth = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const count = db.companies.filter(c => String(c.created_at || '').slice(0, 7) <= ym).length;
        companyGrowth.push({ month: monthNames[d.getMonth()], count });
      }

      const recentCompanies = db.companies.slice(0, 6).map(c => ({
        ...c,
        users_count: db.users.filter(u => u.company_id === c.id).length
      }));
      const recentActivities = db.notifications.slice(0, 6);

      const storageOverview = buildPlatformStorageOverviewLocal(db, { page: 1, pageSize: 5 });
      saveDb(db);

      return {
        cards: {
          totalCompanies: { value: totalCompanies, growthPct: calcPct(thisMoComp, prevMoComp) },
          dailyRegisteredCompanies: { value: dailyReg, yesterday: yesterdayReg, growthPct: calcPct(dailyReg, yesterdayReg) },
          totalUsers: { value: totalUsers, growthPct: calcPct(thisMoUsers, prevMoUsers) },
          activeSubscriptions: { value: activeSubs, growthPct: calcPct(thisMoSubs, prevMoSubs) },
          expiredSubscriptions: { value: expiredSubs, expiringSoon },
          dailyRevenue: { value: dailyRevenue, yesterday: yesterdayRevenue, growthPct: calcPct(dailyRevenue, yesterdayRevenue) },
          monthlyRevenue: { value: monthlyRevenue, totalRevenue, growthPct: calcPct(monthlyRevenue, prevMonthRevenue) },
          totalBookings: { value: totalBookings, growthPct: 0 }
        },
        storageCards: storageOverview.cards,
        subscriptionsOverview: { total: totalCompanies, active: activeSubs, expired: expiredSubs, trial: trialSubs },
        companyGrowth,
        recentCompanies,
        recentActivities
      };
    }

    // CLOUD STORAGE MONITORING
    if (path === '/api/master-admin/storage/overview' && m === 'GET') {
      const res = buildPlatformStorageOverviewLocal(db, q);
      saveDb(db);
      return res;
    }

    const storageCompMatch = path.match(/^\/api\/master-admin\/storage\/companies\/(\d+)$/);
    if (storageCompMatch && m === 'GET') {
      const detail = buildCompanyStorageDetailLocal(db, Number(storageCompMatch[1]), q);
      if (!detail) throw makeError('Registered company not found.', 404);
      saveDb(db);
      return detail;
    }

    if (path === '/api/master-admin/storage/reports' && m === 'GET') {
      const rep = buildStorageUsageReportLocal(db, q);
      saveDb(db);
      return rep;
    }

    const storageFileDel = path.match(/^\/api\/master-admin\/storage\/files\/(\d+)$/);
    if (storageFileDel && m === 'DELETE') {
      const fid = Number(storageFileDel[1]);
      const existing = db.company_storage_files.find(f => Number(f.id) === fid);
      if (!existing) throw makeError('Stored file record not found.', 404);
      db.company_storage_files = db.company_storage_files.filter(f => Number(f.id) !== fid);
      const updated = recalculateCompanyStorageLocal(db, existing.company_id);
      writeAudit(db, {
        actorId: session.adminId, actorEmail: session.email, companyId: existing.company_id,
        action: 'STORAGE_FILE_REMOVED', resourceType: 'company_storage_files', resourceId: String(fid),
        details: `Removed stored file ${existing.file_name} (${existing.size_bytes} bytes)`
      });
      saveDb(db);
      return { ok: true, updatedStorageBytes: updated ? updated.total_storage_bytes : 0 };
    }

    // COMPANIES
    if (path === '/api/master-admin/companies' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      let list = db.companies.map(c => ({
        ...c,
        users_count: db.users.filter(u => u.company_id === c.id).length
      }));
      if (search) {
        list = list.filter(c =>
          [c.company_code, c.company_name, c.owner_name, c.email_address, c.mobile_number]
            .some(v => String(v || '').toLowerCase().includes(search))
        );
      }
      if (q.status && q.status !== 'ALL') list = list.filter(c => c.account_status === q.status);
      if (q.plan && q.plan !== 'ALL') list = list.filter(c => c.subscription_plan === q.plan);
      return paginate(list, q);
    }

    if (path === '/api/master-admin/companies' && m === 'POST') {
      const companyName = sanitizeStr(body?.company_name, 140);
      const ownerName = sanitizeStr(body?.owner_name, 120);
      const mobileNumber = sanitizeStr(body?.mobile_number, 25);
      const emailAddress = sanitizeStr(body?.email_address, 150).toLowerCase();
      if (!companyName || !ownerName || !isValidPhone(mobileNumber) || !isValidEmail(emailAddress)) {
        throw makeError('Company name, owner name, valid 10+ digit mobile number, and valid email are required.', 400);
      }
      if (db.companies.some(c => c.email_address.toLowerCase() === emailAddress)) {
        throw makeError('A company with that email already exists.', 409);
      }
      const planName = sanitizeStr(body?.subscription_plan || 'Starter Plan', 60);
      const startDate = sanitizeStr(body?.subscription_start_date || todayStr(0), 20);
      const planRow = db.subscription_plans.find(p => p.name === planName);
      const expiryDate = sanitizeStr(body?.subscription_expiry_date || addDaysToIso(startDate, planRow?.duration_days || 30), 20);
      const accountStatus = ['Active', 'Trial', 'Suspended', 'Expired'].includes(body?.account_status) ? body.account_status : (planName === 'Free Trial' ? 'Trial' : 'Active');

      const id = nextId(db, 'companies');
      const companyCode = `CMP-${1000 + id}`;
      db.companies.unshift({
        id, company_code: companyCode, company_name: companyName, owner_name: ownerName,
        mobile_number: mobileNumber, email_address: emailAddress, address: sanitizeStr(body?.address, 250),
        subscription_plan: planName, subscription_start_date: startDate, subscription_expiry_date: expiryDate,
        account_status: accountStatus, bookings_count: 0, created_at: nowIso(), updated_at: nowIso()
      });
      db.subscriptions.unshift({
        id: nextId(db, 'subscriptions'), company_id: id, plan_id: planRow?.id || null, plan_name: planName,
        billing_cycle: planName === 'Free Trial' ? '1-Day Trial' : 'Monthly', amount_inr: planRow?.price_monthly || 0,
        start_date: startDate, expiry_date: expiryDate, status: accountStatus === 'Trial' ? 'Trial' : 'Active',
        auto_renew: 1, coupon_code: planName === 'Free Trial' ? 'Demo1day' : '', created_at: nowIso(), updated_at: nowIso()
      });
      db.notifications.unshift({
        id: nextId(db, 'notifications'), company_id: id, title: `New company registered: ${companyName}`,
        message: `${ownerName} registered ${companyName} on ${planName}.`, category: 'Registration',
        channel: 'In-App & Email', status: 'Sent', is_read: 0, created_at: nowIso()
      });
      writeAudit(db, {
        actorId: session.adminId, actorEmail: session.email, companyId: id,
        action: 'COMPANY_CREATED', resourceType: 'companies', resourceId: companyCode, details: `Registered ${companyName}`
      });
      saveDb(db);
      return { id, company_code: companyCode };
    }

    const compMatch = path.match(/^\/api\/master-admin\/companies\/(\d+)$/);
    if (compMatch && m === 'PUT') {
      const id = Number(compMatch[1]);
      const c = db.companies.find(x => x.id === id);
      if (!c) throw makeError('Company not found.', 404);
      c.company_name = sanitizeStr(body?.company_name || c.company_name, 140);
      c.owner_name = sanitizeStr(body?.owner_name || c.owner_name, 120);
      c.mobile_number = sanitizeStr(body?.mobile_number || c.mobile_number, 25);
      c.email_address = sanitizeStr(body?.email_address || c.email_address, 150).toLowerCase();
      c.address = sanitizeStr(body?.address ?? c.address, 250);
      c.subscription_plan = sanitizeStr(body?.subscription_plan || c.subscription_plan, 60);
      c.subscription_start_date = sanitizeStr(body?.subscription_start_date || c.subscription_start_date, 20);
      c.subscription_expiry_date = sanitizeStr(body?.subscription_expiry_date || c.subscription_expiry_date, 20);
      c.account_status = ['Active', 'Trial', 'Suspended', 'Expired'].includes(body?.account_status) ? body.account_status : c.account_status;
      c.updated_at = nowIso();
      db.subscriptions.filter(s => s.company_id === id).forEach(s => {
        s.plan_name = c.subscription_plan;
        s.start_date = c.subscription_start_date;
        s.expiry_date = c.subscription_expiry_date;
        s.status = c.account_status === 'Suspended' ? 'Cancelled' : c.account_status;
        s.updated_at = nowIso();
      });
      writeAudit(db, { actorId: session.adminId, actorEmail: session.email, companyId: id, action: 'COMPANY_UPDATED', resourceType: 'companies', resourceId: c.company_code, details: `Updated ${c.company_name}` });
      saveDb(db);
      return { ok: true };
    }

    if (compMatch && m === 'DELETE') {
      const id = Number(compMatch[1]);
      const c = db.companies.find(x => x.id === id);
      if (!c) throw makeError('Company not found.', 404);
      db.companies = db.companies.filter(x => x.id !== id);
      db.users = db.users.filter(x => x.company_id !== id);
      db.subscriptions = db.subscriptions.filter(x => x.company_id !== id);
      db.payments = db.payments.filter(x => x.company_id !== id);
      db.notifications = db.notifications.filter(x => x.company_id !== id);
      db.support_tickets = db.support_tickets.filter(x => x.company_id !== id);
      db.company_bookings = db.company_bookings.filter(x => x.company_id !== id);
      db.company_storage_files = db.company_storage_files.filter(x => x.company_id !== id);
      db.company_storage_monthly_history = db.company_storage_monthly_history.filter(x => x.company_id !== id);
      writeAudit(db, { actorId: session.adminId, actorEmail: session.email, action: 'COMPANY_DELETED', resourceType: 'companies', resourceId: c.company_code, details: `Removed ${c.company_name}` });
      saveDb(db);
      return { ok: true };
    }

    // SUBSCRIPTIONS
    if (path === '/api/master-admin/subscriptions' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      const today = todayStr(0);
      const plus7 = todayStr(7);
      let list = db.subscriptions.map(s => {
        const c = db.companies.find(x => x.id === s.company_id) || {};
        return { ...s, company_code: c.company_code || '', company_name: c.company_name || '', owner_name: c.owner_name || '', email_address: c.email_address || '', mobile_number: c.mobile_number || '' };
      });
      if (search) {
        list = list.filter(s => [s.company_name, s.company_code, s.plan_name].some(v => String(v || '').toLowerCase().includes(search)));
      }
      if (q.status === 'EXPIRING_SOON') {
        list = list.filter(s => (s.status === 'Active' || s.status === 'Trial') && s.expiry_date >= today && s.expiry_date <= plus7);
      } else if (q.status && q.status !== 'ALL') {
        list = list.filter(s => s.status === q.status);
      }
      return paginate(list, q);
    }

    const subAction = path.match(/^\/api\/master-admin\/subscriptions\/(\d+)\/(upgrade|renew|cancel|notify-expiry)$/);
    if (subAction && m === 'POST') {
      const subId = Number(subAction[1]);
      const action = subAction[2];
      const sub = db.subscriptions.find(s => s.id === subId);
      if (!sub) throw makeError('Subscription not found.', 404);
      const comp = db.companies.find(c => c.id === sub.company_id);

      if (action === 'upgrade') {
        const planName = sanitizeStr(body?.plan_name || 'Premium Plan', 60);
        const cycle = sanitizeStr(body?.billing_cycle || 'Yearly', 30);
        const planRow = db.subscription_plans.find(p => p.name === planName);
        const days = cycle === 'Yearly' ? 365 : (cycle === '6 Months' ? 180 : (planRow?.duration_days || 30));
        const amount = planRow ? (cycle === 'Yearly' ? planRow.price_yearly : (cycle === '6 Months' ? planRow.price_six_months : planRow.price_monthly)) : (cycle === 'Yearly' ? 999 : cycle === '6 Months' ? 599 : 99);
        const newStart = todayStr(0);
        const newExpiry = addDaysToIso(newStart, days);
        const newStatus = planName === 'Free Trial' ? 'Trial' : 'Active';
        Object.assign(sub, { plan_id: planRow?.id || null, plan_name: planName, billing_cycle: cycle, amount_inr: amount, start_date: newStart, expiry_date: newExpiry, status: newStatus, updated_at: nowIso() });
        if (comp) Object.assign(comp, { subscription_plan: planName, subscription_start_date: newStart, subscription_expiry_date: newExpiry, account_status: newStatus, updated_at: nowIso() });
        if (amount > 0) {
          const pid = nextId(db, 'payments');
          db.payments.unshift({ id: pid, receipt_number: `RCP-2026-${1000 + pid}`, company_id: sub.company_id, subscription_id: subId, plan_name: planName, amount_inr: amount, payment_method: 'UPI', transaction_ref: `UPG${Date.now().toString().slice(-7)}`, status: 'Successful', refund_amount: 0, refund_reason: '', paid_at: nowIso(), created_at: nowIso() });
        }
        saveDb(db);
        return { ok: true, plan_name: planName, expiry_date: newExpiry };
      }

      if (action === 'renew') {
        const days = Number(body?.days) || 30;
        const planRow = db.subscription_plans.find(p => p.name === sub.plan_name);
        const amount = days >= 365 ? (planRow?.price_yearly || 999) : (days >= 180 ? (planRow?.price_six_months || 599) : (planRow?.price_monthly || 99));
        const newExpiry = addDaysToIso(sub.expiry_date, days);
        Object.assign(sub, { expiry_date: newExpiry, status: 'Active', amount_inr: amount, updated_at: nowIso() });
        if (comp) Object.assign(comp, { subscription_expiry_date: newExpiry, account_status: 'Active', updated_at: nowIso() });
        if (amount > 0) {
          const pid = nextId(db, 'payments');
          db.payments.unshift({ id: pid, receipt_number: `RCP-2026-${1000 + pid}`, company_id: sub.company_id, subscription_id: subId, plan_name: sub.plan_name, amount_inr: amount, payment_method: 'UPI', transaction_ref: `RNW${Date.now().toString().slice(-7)}`, status: 'Successful', refund_amount: 0, refund_reason: '', paid_at: nowIso(), created_at: nowIso() });
        }
        saveDb(db);
        return { ok: true, expiry_date: newExpiry };
      }

      if (action === 'cancel') {
        sub.status = 'Cancelled';
        sub.auto_renew = 0;
        sub.updated_at = nowIso();
        if (comp) { comp.account_status = 'Expired'; comp.updated_at = nowIso(); }
        saveDb(db);
        return { ok: true };
      }

      if (action === 'notify-expiry') {
        db.notifications.unshift({
          id: nextId(db, 'notifications'), company_id: sub.company_id,
          title: `Subscription expiring: ${comp?.company_name || ''}`,
          message: `Reminder sent to ${comp?.email_address || ''}: Your ${sub.plan_name} expires on ${sub.expiry_date}.`,
          category: 'Expiry Alert', channel: 'Email & SMS', status: 'Sent', is_read: 0, created_at: nowIso()
        });
        saveDb(db);
        return { ok: true };
      }
    }

    // USERS
    if (path === '/api/master-admin/users' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      let list = db.users.map(u => {
        const c = db.companies.find(x => x.id === u.company_id) || {};
        return { ...u, company_code: c.company_code || '', company_name: c.company_name || '' };
      });
      if (search) list = list.filter(u => [u.name, u.email, u.mobile_number, u.company_name].some(v => String(v || '').toLowerCase().includes(search)));
      if (q.companyId && q.companyId !== 'ALL') list = list.filter(u => Number(u.company_id) === Number(q.companyId));
      const paged = paginate(list, q);
      return { ...paged, companiesList: db.companies.map(c => ({ id: c.id, company_code: c.company_code, company_name: c.company_name })) };
    }

    if (path === '/api/master-admin/users' && m === 'POST') {
      const companyId = Number(body?.company_id);
      const name = sanitizeStr(body?.name, 120);
      const email = sanitizeStr(body?.email, 150).toLowerCase();
      const mobile = sanitizeStr(body?.mobile_number, 25);
      const password = String(body?.password || '');
      if (!companyId || !name || !isValidEmail(email) || !isValidPhone(mobile) || password.length < 6) {
        throw makeError('Company, name, valid email, valid phone, and password (min 6 chars) are required.', 400);
      }
      if (db.users.some(u => u.email.toLowerCase() === email)) throw makeError('A user with this email already exists.', 409);
      const id = nextId(db, 'users');
      db.users.unshift({
        id, company_id: companyId, name, email, mobile_number: mobile,
        password_hash: await hashPassword(password), role: sanitizeStr(body?.role || 'Fleet Manager', 50),
        status: 'Active', last_login_at: null, created_at: nowIso()
      });
      writeAudit(db, { actorId: session.adminId, actorEmail: session.email, companyId, action: 'USER_CREATED', resourceType: 'users', resourceId: String(id), details: `Created ${email}` });
      saveDb(db);
      return { id };
    }

    const userStatusMatch = path.match(/^\/api\/master-admin\/users\/(\d+)\/status$/);
    if (userStatusMatch && m === 'PATCH') {
      const u = db.users.find(x => x.id === Number(userStatusMatch[1]));
      if (!u) throw makeError('User not found.', 404);
      u.status = body?.status === 'Inactive' ? 'Inactive' : 'Active';
      saveDb(db);
      return { ok: true, status: u.status };
    }

    const userDelMatch = path.match(/^\/api\/master-admin\/users\/(\d+)$/);
    if (userDelMatch && m === 'DELETE') {
      const id = Number(userDelMatch[1]);
      const u = db.users.find(x => x.id === id);
      if (!u) throw makeError('User not found.', 404);
      db.users = db.users.filter(x => x.id !== id);
      writeAudit(db, { actorId: session.adminId, actorEmail: session.email, companyId: u.company_id, action: 'USER_DELETED', resourceType: 'users', resourceId: String(id), details: `Deleted user ${u.email}` });
      saveDb(db);
      return { ok: true };
    }

    // PLANS
    if (path === '/api/master-admin/plans' && m === 'GET') {
      return { items: [...db.subscription_plans].sort((a, b) => (a.price_monthly || 0) - (b.price_monthly || 0)) };
    }

    if (path === '/api/master-admin/plans' && m === 'POST') {
      const name = sanitizeStr(body?.name, 80);
      if (!name) throw makeError('Plan name is required.', 400);
      const id = nextId(db, 'subscription_plans');
      db.subscription_plans.push({
        id, code: sanitizeStr(body?.code || name.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), 40),
        name, tier: sanitizeStr(body?.tier || name, 50),
        price_monthly: Math.max(0, Number(body?.price_monthly) || 0),
        price_six_months: Math.max(0, Number(body?.price_six_months) || 0),
        price_yearly: Math.max(0, Number(body?.price_yearly) || 0),
        duration_days: Math.max(1, Number(body?.duration_days) || 30),
        max_users: Math.max(1, Number(body?.max_users) || 5),
        max_vehicles: Math.max(1, Number(body?.max_vehicles) || 25),
        features: Array.isArray(body?.features) ? body.features : [],
        is_active: 1
      });
      saveDb(db);
      return { id };
    }

    const planMatch = path.match(/^\/api\/master-admin\/plans\/(\d+)$/);
    if (planMatch && m === 'PUT') {
      const p = db.subscription_plans.find(x => x.id === Number(planMatch[1]));
      if (!p) throw makeError('Plan not found.', 404);
      Object.assign(p, {
        name: sanitizeStr(body?.name || p.name, 80),
        price_monthly: Math.max(0, Number(body?.price_monthly ?? p.price_monthly) || 0),
        price_six_months: Math.max(0, Number(body?.price_six_months ?? p.price_six_months) || 0),
        price_yearly: Math.max(0, Number(body?.price_yearly ?? p.price_yearly) || 0),
        max_users: Math.max(1, Number(body?.max_users ?? p.max_users) || 5),
        max_vehicles: Math.max(1, Number(body?.max_vehicles ?? p.max_vehicles) || 25),
        features: Array.isArray(body?.features) ? body.features : p.features
      });
      saveDb(db);
      return { ok: true };
    }

    // PAYMENTS
    if (path === '/api/master-admin/payments' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      const thisYm = todayStr(0).slice(0, 7);
      let list = db.payments.map(p => {
        const c = db.companies.find(x => x.id === p.company_id) || {};
        return { ...p, company_code: c.company_code || '', company_name: c.company_name || '', owner_name: c.owner_name || '', email_address: c.email_address || '', address: c.address || '' };
      });
      if (search) list = list.filter(p => [p.receipt_number, p.transaction_ref, p.company_name, p.plan_name].some(v => String(v || '').toLowerCase().includes(search)));
      if (q.status && q.status !== 'ALL') list = list.filter(p => p.status === q.status);
      const net = (p) => Math.max(0, (Number(p.amount_inr) || 0) - (Number(p.refund_amount) || 0));
      const summary = {
        totalRevenue: db.payments.filter(p => p.status === 'Successful' || p.status === 'Refunded').reduce((s, p) => s + net(p), 0),
        monthlyRevenue: db.payments.filter(p => (p.status === 'Successful' || p.status === 'Refunded') && String(p.paid_at || '').slice(0, 7) === thisYm).reduce((s, p) => s + net(p), 0),
        successfulCount: db.payments.filter(p => p.status === 'Successful').length,
        failedCount: db.payments.filter(p => p.status === 'Failed').length,
        pendingCount: db.payments.filter(p => p.status === 'Pending').length,
        refundedTotal: db.payments.reduce((s, p) => s + (Number(p.refund_amount) || 0), 0)
      };
      return { summary, ...paginate(list, q) };
    }

    const refundMatch = path.match(/^\/api\/master-admin\/payments\/(\d+)\/refund$/);
    if (refundMatch && m === 'POST') {
      const p = db.payments.find(x => x.id === Number(refundMatch[1]));
      if (!p) throw makeError('Payment not found.', 404);
      if (p.status !== 'Successful') throw makeError('Only successful payments can be refunded.', 400);
      p.status = 'Refunded';
      p.refund_amount = Math.min(p.amount_inr, Math.max(1, Number(body?.refund_amount) || p.amount_inr));
      p.refund_reason = sanitizeStr(body?.refund_reason || 'Requested by customer', 200);
      saveDb(db);
      return { ok: true, refund_amount: p.refund_amount };
    }

    // REPORTS
    if (path === '/api/master-admin/reports' && m === 'GET') {
      const type = q.type || 'company_registrations';
      const inRange = (dStr) => {
        const d = String(dStr || '').slice(0, 10);
        if (q.from && d < q.from) return false;
        if (q.to && d > q.to) return false;
        return true;
      };
      if (type === 'company_registrations') {
        const rows = db.companies.filter(c => inRange(c.created_at));
        return {
          title: 'Company Registrations Report',
          columns: ['Company ID', 'Company Name', 'Owner', 'Email', 'Plan', 'Status', 'Registered On'],
          rows: rows.map(r => [r.company_code, r.company_name, r.owner_name, r.email_address, r.subscription_plan, r.account_status, String(r.created_at).slice(0, 10)])
        };
      }
      if (type === 'active_companies') {
        const rows = db.companies.filter(c => c.account_status === 'Active' && inRange(c.subscription_start_date));
        return {
          title: 'Active Companies Report',
          columns: ['Company ID', 'Company Name', 'Owner', 'Plan', 'Start Date', 'Expiry Date', 'Total Bookings'],
          rows: rows.map(r => [r.company_code, r.company_name, r.owner_name, r.subscription_plan, r.subscription_start_date, r.subscription_expiry_date, r.bookings_count])
        };
      }
      if (type === 'monthly_revenue') {
        const map = {};
        db.payments.filter(p => inRange(p.paid_at)).forEach(p => {
          const ym = String(p.paid_at || '').slice(0, 7) || todayStr(0).slice(0, 7);
          if (!map[ym]) map[ym] = { ym, cnt: 0, gross: 0, ref: 0, net: 0 };
          map[ym].cnt++;
          if (p.status === 'Successful') map[ym].gross += Number(p.amount_inr) || 0;
          map[ym].ref += Number(p.refund_amount) || 0;
          if (p.status === 'Successful' || p.status === 'Refunded') map[ym].net += (Number(p.amount_inr) || 0) - (Number(p.refund_amount) || 0);
        });
        return {
          title: 'Monthly Revenue Report',
          columns: ['Month', 'Transactions', 'Gross Revenue (INR)', 'Refunded (INR)', 'Net Revenue (INR)'],
          rows: Object.values(map).map(r => [r.ym, r.cnt, r.gross, r.ref, r.net])
        };
      }
      if (type === 'subscription_renewals') {
        const rows = db.subscriptions.filter(s => inRange(s.expiry_date)).map(s => {
          const c = db.companies.find(x => x.id === s.company_id) || {};
          return [c.company_code || '', c.company_name || '', s.plan_name, s.billing_cycle, s.amount_inr, s.start_date, s.expiry_date, s.status];
        });
        return { title: 'Subscription Renewals Report', columns: ['Company ID', 'Company Name', 'Plan', 'Cycle', 'Amount (INR)', 'Start Date', 'Expiry Date', 'Status'], rows };
      }
      if (type === 'user_growth') {
        const rows = db.users.filter(u => inRange(u.created_at)).map(u => {
          const c = db.companies.find(x => x.id === u.company_id) || {};
          return [c.company_code || '', c.company_name || '', u.name, u.email, u.role, u.status, String(u.created_at).slice(0, 10)];
        });
        return { title: 'User Growth Report', columns: ['Company ID', 'Company Name', 'User Name', 'Email', 'Role', 'Status', 'Joined On'], rows };
      }
      if (type === 'cloud_storage_monthly') {
        const rep = buildStorageUsageReportLocal(db, { granularity: 'monthly', companyId: 'ALL', from: q.from, to: q.to });
        saveDb(db);
        return rep;
      }
      if (type === 'cloud_storage_yearly') {
        const rep = buildStorageUsageReportLocal(db, { granularity: 'yearly', companyId: 'ALL', from: q.from, to: q.to });
        saveDb(db);
        return rep;
      }
      return {
        title: 'Booking Statistics Report',
        columns: ['Company ID', 'Company Name', 'Plan', 'Platform-Wide Bookings', 'Period Sampled Bookings', 'Period GMV (INR)'],
        rows: db.companies.map(c => [c.company_code, c.company_name, c.subscription_plan, c.bookings_count || 0, 0, 0])
      };
    }

    // NOTIFICATIONS
    if (path === '/api/master-admin/notifications' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      let list = db.notifications.map(n => {
        const c = db.companies.find(x => x.id === n.company_id);
        return { ...n, company_name: c ? c.company_name : '' };
      });
      if (search) list = list.filter(n => [n.title, n.message, n.category].some(v => String(v || '').toLowerCase().includes(search)));
      return { ...paginate(list, q), companiesList: db.companies.map(c => ({ id: c.id, company_name: c.company_name })) };
    }

    if (path === '/api/master-admin/notifications' && m === 'POST') {
      const title = sanitizeStr(body?.title, 150);
      const message = sanitizeStr(body?.message, 500);
      if (!title || !message) throw makeError('Title and message are required.', 400);
      const id = nextId(db, 'notifications');
      db.notifications.unshift({
        id, company_id: body?.company_id ? Number(body.company_id) : null, title, message,
        category: sanitizeStr(body?.category || 'System', 50), channel: sanitizeStr(body?.channel || 'In-App & Email', 50),
        status: 'Sent', is_read: 0, created_at: nowIso()
      });
      saveDb(db);
      return { id };
    }

    const notifDel = path.match(/^\/api\/master-admin\/notifications\/(\d+)$/);
    if (notifDel && m === 'DELETE') {
      const id = Number(notifDel[1]);
      const n = db.notifications.find(x => x.id === id);
      if (!n) throw makeError('Notification not found.', 404);
      db.notifications = db.notifications.filter(x => x.id !== id);
      writeAudit(db, { actorId: session.adminId, actorEmail: session.email, companyId: n.company_id, action: 'NOTIFICATION_DELETED', resourceType: 'notifications', resourceId: String(id), details: `Deleted notification: ${n.title}` });
      saveDb(db);
      return { ok: true };
    }

    // SUPPORT TICKETS
    if (path === '/api/master-admin/tickets' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      let list = db.support_tickets.map(t => {
        const c = db.companies.find(x => x.id === t.company_id) || {};
        return { ...t, company_code: c.company_code || '', company_name: c.company_name || '' };
      });
      if (search) list = list.filter(t => [t.ticket_number, t.subject, t.requester_email, t.company_name].some(v => String(v || '').toLowerCase().includes(search)));
      if (q.status && q.status !== 'ALL') list = list.filter(t => t.status === q.status);
      return { ...paginate(list, q), companiesList: db.companies.map(c => ({ id: c.id, company_name: c.company_name, email_address: c.email_address })) };
    }

    if (path === '/api/master-admin/tickets' && m === 'POST') {
      const companyId = Number(body?.company_id);
      const email = sanitizeStr(body?.requester_email, 150).toLowerCase();
      const subject = sanitizeStr(body?.subject, 160);
      if (!companyId || !isValidEmail(email) || !subject) throw makeError('Company, valid requester email, and subject are required.', 400);
      const id = nextId(db, 'support_tickets');
      const ticketNo = `TKT-2026-${100 + id}`;
      db.support_tickets.unshift({
        id, ticket_number: ticketNo, company_id: companyId, requester_email: email, subject,
        description: sanitizeStr(body?.description, 800), priority: body?.priority || 'Medium',
        status: 'Open', assigned_to: session.name, resolution_notes: '', created_at: nowIso(), updated_at: nowIso()
      });
      saveDb(db);
      return { id, ticket_number: ticketNo };
    }

    const tktMatch = path.match(/^\/api\/master-admin\/tickets\/(\d+)$/);
    if (tktMatch && m === 'PATCH') {
      const t = db.support_tickets.find(x => x.id === Number(tktMatch[1]));
      if (!t) throw makeError('Ticket not found.', 404);
      t.status = body?.status || t.status;
      t.assigned_to = sanitizeStr(body?.assigned_to || t.assigned_to, 80);
      t.resolution_notes = sanitizeStr(body?.resolution_notes ?? t.resolution_notes, 800);
      t.updated_at = nowIso();
      saveDb(db);
      return { ok: true };
    }

    // SETTINGS, ADMINS, SECURITY LOGS & BACKUP
    if (path === '/api/master-admin/settings' && m === 'GET') {
      const admins = db.admins.map(({ password_hash, ...safe }) => safe);
      return { settings: db.platform_settings || {}, admins };
    }

    if (path === '/api/master-admin/settings' && m === 'PUT') {
      Object.assign(db.platform_settings, body || {});
      saveDb(db);
      return { ok: true };
    }

    if (path === '/api/master-admin/admins' && m === 'POST') {
      const name = sanitizeStr(body?.name, 100);
      const email = sanitizeStr(body?.email, 150).toLowerCase();
      const password = String(body?.password || '');
      if (!name || !isValidEmail(email) || password.length < 8) throw makeError('Name, valid email, and password (min 8 chars) are required.', 400);
      if (db.admins.some(a => a.email.toLowerCase() === email)) throw makeError('Admin email already exists.', 409);
      const id = nextId(db, 'admins');
      db.admins.push({ id, name, email, password_hash: await hashPassword(password), role: body?.role || 'operations_admin', status: 'Active', last_login_at: null, created_at: nowIso(), updated_at: nowIso() });
      saveDb(db);
      return { id };
    }

    if (path === '/api/master-admin/security-logs' && m === 'GET') {
      const search = sanitizeStr(q.search || '', 120).toLowerCase();
      let logs = db.audit_logs;
      if (search) logs = logs.filter(l => [l.action, l.actor_email, l.details].some(v => String(v || '').toLowerCase().includes(search)));
      const paged = paginate(logs, q);
      return { auditLogs: paged.items, loginHistory: db.login_history.slice(0, 20), totalAudit: paged.total, page: paged.page, pageSize: paged.pageSize, totalPages: paged.totalPages };
    }

    if (path === '/api/master-admin/backup' && m === 'GET') {
      return {
        exportedAt: new Date().toISOString(),
        tables: {
          companies: db.companies,
          users: db.users.map(({ password_hash, ...u }) => u),
          subscription_plans: db.subscription_plans,
          subscriptions: db.subscriptions,
          payments: db.payments,
          invoices: db.invoices,
          notifications: db.notifications,
          support_tickets: db.support_tickets,
          company_storage_files: db.company_storage_files,
          company_storage_monthly_history: db.company_storage_monthly_history,
          audit_logs: db.audit_logs.slice(0, 200),
          login_history: db.login_history.slice(0, 200)
        }
      };
    }

    throw makeError('Master Admin endpoint not found.', 404);
  }

  window.MasterAdminLocalEngine = { handleRequest };
})();
