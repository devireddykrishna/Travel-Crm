// Master Admin API Client (compatible with HTTP/HTTPS server AND direct local drive file://)
// Holds Bearer token and CSRF token strictly in JS memory (never localStorage/sessionStorage).

(function () {
  'use strict';

  window.MasterAdmin = window.MasterAdmin || {};

  let authToken = null;
  let csrfToken = null;
  let forceLocalEngine = window.location.protocol === 'file:';

  function setSessionTokens(token, csrf) {
    authToken = token || null;
    csrfToken = csrf || null;
  }

  function clearSessionTokens() {
    authToken = null;
    csrfToken = null;
  }

  function hasSession() {
    return Boolean(authToken);
  }

  function isLocalMode() {
    return forceLocalEngine;
  }

  async function apiRequest(path, { method = 'GET', body = null, query = null } = {}) {
    // When opened directly from local PC hard drive (file://) or when no HTTP backend is active,
    // use the built-in Local Engine so login and all 10 Master Admin modules work seamlessly.
    if (forceLocalEngine && window.MasterAdminLocalEngine) {
      return window.MasterAdminLocalEngine.handleRequest(path, { method, body, query, authToken });
    }

    let url = path;
    if (query && typeof query === 'object') {
      const sp = new URLSearchParams();
      Object.entries(query).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v) !== '') sp.set(k, String(v));
      });
      const qs = sp.toString();
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }

    const headers = {
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    if (csrfToken && method !== 'GET' && method !== 'HEAD') {
      headers['X-CSRF-Token'] = csrfToken;
    }
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }

    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined,
        credentials: 'same-origin'
      });
    } catch (networkErr) {
      // If opened on a static local server (e.g. VS Code Live Server / python -m http.server)
      // with no /api backend running, fall back cleanly to Local Engine.
      if (window.MasterAdminLocalEngine && path === '/api/master-admin/auth/status') {
        forceLocalEngine = true;
        return window.MasterAdminLocalEngine.handleRequest(path, { method, body, query, authToken });
      }
      throw networkErr;
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json') && res.status === 404 && window.MasterAdminLocalEngine && path === '/api/master-admin/auth/status') {
      forceLocalEngine = true;
      return window.MasterAdminLocalEngine.handleRequest(path, { method, body, query, authToken });
    }

    let data = {};
    try {
      data = await res.json();
    } catch (_) {}

    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  window.MasterAdmin.api = {
    setSessionTokens,
    clearSessionTokens,
    hasSession,
    isLocalMode,
    apiRequest
  };
})();
