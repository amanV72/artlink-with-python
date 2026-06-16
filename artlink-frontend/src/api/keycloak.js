/**
 * Keycloak Auth Module
 *
 * Realm   : artlink-app
 * Client  : oauth2-artlink-pkce  (public, PKCE S256, directAccessGrantsEnabled)
 * KC URL  : http://localhost:8440
 * Admin   : admin / admin
 */

const KC_BASE = 'http://localhost:8440';
const KC_REALM = 'artlink-app';
const CLIENT_ID = 'oauth2-artlink-pkce';

const TOKEN_URL = `${KC_BASE}/realms/${KC_REALM}/protocol/openid-connect/token`;
const AUTH_URL = `${KC_BASE}/realms/${KC_REALM}/protocol/openid-connect/auth`;
const LOGOUT_URL = `${KC_BASE}/realms/${KC_REALM}/protocol/openid-connect/logout`;
const USERINFO_URL = `${KC_BASE}/realms/${KC_REALM}/protocol/openid-connect/userinfo`;
const ADMIN_USERS = `${KC_BASE}/admin/realms/${KC_REALM}/users`;

/* ───────────────────────────────────────────────────────────
   PKCE helpers (used for the redirect flow fallback)
─────────────────────────────────────────────────────────── */
function randomBase64Url(length) {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
async function sha256Base64Url(plain) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain));
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/* ───────────────────────────────────────────────────────────
   LOGIN — Direct Access Grant (ROPC)
   POST /token  grant_type=password
─────────────────────────────────────────────────────────── */
export async function loginWithPassword(username, password) {
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: CLIENT_ID,
    username,
    password,
    scope: 'openid profile email',
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err.error_description || err.error || `Login failed (${res.status})`;
    // Map Keycloak error messages to user-friendly ones
    if (msg.includes('Invalid user credentials') || msg.includes('Account is not fully set up')) {
      throw new Error('Incorrect username or password.');
    }
    throw new Error(msg);
  }

  return res.json(); // { access_token, refresh_token, id_token, expires_in }
}

/* ───────────────────────────────────────────────────────────
   REGISTER — Keycloak Admin API
   1. Get admin token
   2. Create user in Keycloak
─────────────────────────────────────────────────────────── */
async function getAdminToken() {
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: 'admin-cli',
    username: 'admin',
    password: 'admin',
  });

  const res = await fetch(`${KC_BASE}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) throw new Error('Could not authenticate as Keycloak admin');
  const data = await res.json();
  return data.access_token;
}

export async function registerKeycloakUser({ username, email, password, firstName, lastName }) {
  const adminToken = await getAdminToken();

  // Check if username or email already exists first
  const checkRes = await fetch(`${ADMIN_USERS}?username=${encodeURIComponent(username)}&exact=true`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    if (existing.length > 0) throw new Error('Username already taken. Please choose another.');
  }

  const userPayload = {
    username,
    email: email || undefined,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    enabled: true,
    emailVerified: true,
    credentials: [{
      type: 'password',
      value: password,
      temporary: false,
    }],
  };

  const res = await fetch(ADMIN_USERS, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(userPayload),
  });

  if (!res.ok) {
    if (res.status === 409) throw new Error('Username or email already exists.');
    const err = await res.json().catch(() => ({}));
    throw new Error(err.errorMessage || `Registration failed (${res.status})`);
  }

  // Keycloak returns 201 with Location header containing the new user ID
  const location = res.headers.get('Location');
  const kcUserId = location?.split('/').pop() ?? null;
  return kcUserId; // Keycloak UUID (sub)
}

/* ───────────────────────────────────────────────────────────
   Fetch Keycloak userinfo
─────────────────────────────────────────────────────────── */
export async function getKeycloakUserInfo(accessToken) {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Userinfo fetch failed');
  return res.json(); // { sub, preferred_username, given_name, family_name, email }
}

/* ───────────────────────────────────────────────────────────
   Token refresh
─────────────────────────────────────────────────────────── */
export async function refreshTokens(refreshToken) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: CLIENT_ID,
    refresh_token: refreshToken,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) throw new Error('Token refresh failed');
  return res.json();
}

/* ───────────────────────────────────────────────────────────
   PKCE Redirect flow (kept as fallback)
─────────────────────────────────────────────────────────── */
const REDIRECT = 'http://localhost:5173/auth/callback';

export async function buildAuthUrl() {
  const verifier = randomBase64Url(64);
  const challenge = await sha256Base64Url(verifier);
  const state = randomBase64Url(32);

  sessionStorage.setItem('pkce_verifier', verifier);
  sessionStorage.setItem('pkce_state', state);

  return `${AUTH_URL}?${new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    response_type: 'code',
    scope: 'openid profile email',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
  })}`;
}

export async function exchangeCode(code, returnedState) {
  const verifier = sessionStorage.getItem('pkce_verifier');
  const savedState = sessionStorage.getItem('pkce_state');

  if (!verifier) throw new Error('No PKCE verifier found');
  if (savedState && returnedState && savedState !== returnedState) throw new Error('State mismatch');

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    code,
    code_verifier: verifier,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error_description || `Token exchange failed: ${res.status}`);
  }

  sessionStorage.removeItem('pkce_verifier');
  sessionStorage.removeItem('pkce_state');
  return res.json();
}

/* ───────────────────────────────────────────────────────────
   Logout URL
─────────────────────────────────────────────────────────── */
export function buildLogoutUrl(idToken) {
  return `${LOGOUT_URL}?${new URLSearchParams({
    client_id: CLIENT_ID,
    post_logout_redirect_uri: 'http://localhost:5173/login',
    ...(idToken ? { id_token_hint: idToken } : {}),
  })}`;
}

/* ───────────────────────────────────────────────────────────
   Token storage helpers
─────────────────────────────────────────────────────────── */
export function saveTokens({ access_token, refresh_token, id_token, expires_in }) {
  localStorage.setItem('kc_access_token', access_token || '');
  localStorage.setItem('kc_refresh_token', refresh_token || '');
  localStorage.setItem('kc_id_token', id_token || '');
  localStorage.setItem('kc_token_expiry', String(Date.now() + (expires_in - 30) * 1000));
}

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem('kc_access_token'),
    refreshToken: localStorage.getItem('kc_refresh_token'),
    idToken: localStorage.getItem('kc_id_token'),
    expiry: Number(localStorage.getItem('kc_token_expiry') || 0),
  };
}

export function clearTokens() {
  ['kc_access_token', 'kc_refresh_token', 'kc_id_token', 'kc_token_expiry']
    .forEach(k => localStorage.removeItem(k));
}

export function isTokenExpired() {
  const { expiry } = getStoredTokens();
  return !expiry || Date.now() >= expiry;
}
