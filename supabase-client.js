(function (global) {
  'use strict';

  const config = global.SCD_CONFIG;
  if (!config || !config.url || !config.publishableKey) {
    throw new Error('Falta la configuración pública de Supabase.');
  }

  const baseUrl = config.url.replace(/\/+$/, '');
  const apiKey = config.publishableKey;
  const sessionKey = 'scd_auth_session_v1';

  function readSession() {
    try {
      const raw = localStorage.getItem(sessionKey);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveSession(session) {
    if (!session) {
      localStorage.removeItem(sessionKey);
      return;
    }

    if (!session.expires_at && session.expires_in) {
      session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in);
    }

    localStorage.setItem(sessionKey, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(sessionKey);
  }

  async function parseResponse(response) {
    const text = await response.text();
    let body = null;

    if (text) {
      try {
        body = JSON.parse(text);
      } catch (_) {
        body = text;
      }
    }

    if (!response.ok) {
      const message =
        body?.message ||
        body?.msg ||
        body?.error_description ||
        body?.error ||
        body?.hint ||
        (typeof body === 'string' ? body : null) ||
        `Error HTTP ${response.status}`;

      const error = new Error(message);
      error.status = response.status;
      error.body = body;
      throw error;
    }

    return body;
  }

  async function authRequest(path, options = {}) {
    const headers = {
      apikey: apiKey,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (options.accessToken) {
      headers.Authorization = `Bearer ${options.accessToken}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store'
    });

    return parseResponse(response);
  }

  async function dataRequest(path, options = {}) {
    const headers = {
      apikey: apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {})
    };

    if (options.accessToken) {
      headers.Authorization = `Bearer ${options.accessToken}`;
    }

    const response = await fetch(`${baseUrl}/rest/v1${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store'
    });

    return parseResponse(response);
  }

  async function signIn(email, password) {
    const session = await authRequest('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: {
        email: String(email || '').trim(),
        password: String(password || '')
      }
    });

    saveSession(session);
    return session;
  }

  async function refreshSession() {
    const current = readSession();
    if (!current?.refresh_token) {
      clearSession();
      return null;
    }

    try {
      const refreshed = await authRequest('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: { refresh_token: current.refresh_token }
      });

      saveSession(refreshed);
      return refreshed;
    } catch (error) {
      clearSession();
      throw error;
    }
  }

  async function ensureSession() {
    let session = readSession();
    if (!session?.access_token) return null;

    const expiresAtMs = Number(session.expires_at || 0) * 1000;
    if (!expiresAtMs || expiresAtMs <= Date.now() + 60_000) {
      session = await refreshSession();
    }

    return session;
  }

  async function getProfile() {
    const session = await ensureSession();
    if (!session?.user?.id) return null;

    const rows = await dataRequest(
      `/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,email,full_name,role,active&limit=1`,
      { accessToken: session.access_token }
    );

    return Array.isArray(rows) ? rows[0] || null : null;
  }

  async function requireActiveSession(loginPage = 'login.html') {
    let session = null;

    try {
      session = await ensureSession();
    } catch (_) {
      session = null;
    }

    if (!session) {
      const next = encodeURIComponent(location.pathname.split('/').pop() || 'controlador.html');
      location.replace(`${loginPage}?next=${next}`);
      throw new Error('Sesión no iniciada.');
    }

    const profile = await getProfile();

    if (!profile?.active || !['admin', 'controller', 'auditor'].includes(profile.role)) {
      await signOut();
      const next = encodeURIComponent(location.pathname.split('/').pop() || 'controlador.html');
      location.replace(`${loginPage}?inactive=1&next=${next}`);
      throw new Error('Usuario inactivo o sin autorización.');
    }

    return { session, profile };
  }

  async function signOut() {
    const session = readSession();

    if (session?.access_token) {
      try {
        await authRequest('/auth/v1/logout', {
          method: 'POST',
          accessToken: session.access_token,
          body: {}
        });
      } catch (_) {
        // Aunque falle el cierre remoto, se elimina la sesión local.
      }
    }

    clearSession();
  }

  async function rpc(name, params = {}, options = {}) {
    let accessToken = null;

    if (options.authenticated) {
      const session = await ensureSession();
      if (!session?.access_token) {
        throw new Error('La sesión venció. Inicie sesión nuevamente.');
      }
      accessToken = session.access_token;
    }

    return dataRequest(`/rpc/${encodeURIComponent(name)}`, {
      method: 'POST',
      accessToken,
      headers: { Prefer: 'return=representation' },
      body: params
    });
  }

  global.SCD = Object.freeze({
    signIn,
    signOut,
    readSession,
    ensureSession,
    getProfile,
    requireActiveSession,
    rpc
  });
})(window);
