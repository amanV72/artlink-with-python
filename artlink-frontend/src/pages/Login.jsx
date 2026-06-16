import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { loginWithPassword, getKeycloakUserInfo, saveTokens } from '../api/keycloak';
import { getUserByUsername, createUser } from '../api/users';
import useAuthStore from '../store/authStore';
import './Login.css';

const CATEGORIES = [
  'Musician', 'Music Producer', 'DJ', 'Singer',
  'Visual Artist', 'Illustrator', 'Digital Artist',
  'Dancer', 'Filmmaker', 'Photographer', 'Writer', 'Designer',
];

/* ── Eye icon ──────────────────────────────────────────────── */
function EyeIcon({ open }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

/* ── Spinner ───────────────────────────────────────────────── */
function Spinner() {
  return <span className="login-spinner" />;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const from = location.state?.from?.pathname || '/';

  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  /* ── Login state ─────────────────────────────────────────── */
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  /* ── Register state ──────────────────────────────────────── */
  const [regUsername, setRegUsername] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  /* ────────────────────────────────────────────────────────── */
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword) return;
    setLoading(true); setError(''); setSuccess('');
    try {
      // 1. Authenticate with Keycloak (ROPC / Direct Access Grant)
      const tokens = await loginWithPassword(loginUsername.trim(), loginPassword);
      saveTokens(tokens);

      // 2. Get Keycloak userinfo
      const kcUser = await getKeycloakUserInfo(tokens.access_token);

      // 3. Look up user in our DB by username
      let dbUser = null;
      try {
        dbUser = await getUserByUsername(kcUser.preferred_username);
      } catch {
        // User authenticated in KC but not in our DB — create them
        await createUser({
          username: kcUser.preferred_username,
          fullName: [kcUser.given_name, kcUser.family_name].filter(Boolean).join(' ') || kcUser.preferred_username,
          bio: '',
          category: '',
          keycloakId: kcUser.sub,
          email: kcUser.email,
        });
        dbUser = await getUserByUsername(kcUser.preferred_username);
      }

      // 4. Login to local store
      login({ ...dbUser, keycloakId: kcUser.sub }, false);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regUsername.trim() || !regPassword || !regConfirm) return;
    if (regPassword !== regConfirm) { setError('Passwords do not match.'); return; }
    if (regPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true); setError(''); setSuccess('');

    // firstName and lastName come directly from the dedicated fields
    const firstName = regFirstName.trim() || regUsername.trim();
    const lastName  = regLastName.trim();
    const username  = regUsername.trim().toLowerCase();

    try {
      // ── Single call to backend which handles Keycloak + DB internally ──
      // POST /api/users  →  CreateUserRequest { username, password, firstName, lastName, email }
      await createUser({
        username,
        password: regPassword,
        firstName,
        lastName,
        email: regEmail.trim() || null,
      });

      // Auto-login via Keycloak ROPC now that the account exists
      const tokens = await loginWithPassword(username, regPassword);
      saveTokens(tokens);
      const kcUser = await getKeycloakUserInfo(tokens.access_token);
      const dbUser = await getUserByUsername(kcUser.preferred_username);
      // isNew = true → triggers onboarding modal on home page
      login({ ...dbUser, keycloakId: kcUser.sub }, true);
      navigate(from, { replace: true });

    } catch (err) {
      // Surface readable error — backend returns plain string on conflict
      const msg = err.response?.data || err.message || 'Registration failed. Please try again.';
      setError(typeof msg === 'string' ? msg : 'Registration failed. Username may already be taken.');
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      {/* ── Left art panel ──────────────────────────────── */}
      <div className="login-art-panel">
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />
        <div className="login-orb login-orb-3" />

        <div className="login-art-overlay">
          <div className="login-art-quote">
            <span className="login-art-quote-mark">"</span>
            <p>Every artist dips his brush in his own soul, and paints his own nature into his pictures.</p>
            <span className="login-art-author">— Henry Ward Beecher</span>
          </div>
          <div className="login-art-categories">
            {CATEGORIES.map((c, i) => (
              <motion.span
                key={c}
                className="login-cat-chip"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.06, duration: 0.4 }}
              >
                {c}
              </motion.span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ────────────────────────────── */}
      <div className="login-form-panel">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <defs>
                <linearGradient id="lgrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#7C3AED"/>
                  <stop offset="100%" stopColor="#EC4899"/>
                </linearGradient>
              </defs>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                stroke="url(#lgrad)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="login-logo-text">ArtLink</span>
        </div>

        <motion.div
          className="login-card"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Heading */}
          <div className="login-card-header">
            <h1>{tab === 'login' ? 'Welcome back' : 'Join ArtLink'}</h1>
            <p>
              {tab === 'login'
                ? 'Sign in to your artist account'
                : 'Create your account and share your art'}
            </p>
          </div>

          {/* Tabs */}
          <div className="login-tabs">
            <button
              className={`login-tab ${tab === 'login' ? 'active' : ''}`}
              onClick={() => { setTab('login'); setError(''); }}
              id="tab-login"
            >
              Sign In
            </button>
            <button
              className={`login-tab ${tab === 'register' ? 'active' : ''}`}
              onClick={() => { setTab('register'); setError(''); }}
              id="tab-register"
            >
              Sign Up
            </button>
          </div>

          {/* Error / success */}
          <AnimatePresence>
            {error && (
              <motion.div
                className="login-alert login-alert--error"
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <span>⚠</span> {error}
              </motion.div>
            )}
            {success && (
              <motion.div
                className="login-alert login-alert--success"
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                ✅ {success}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── LOGIN FORM ────────────────────────────────── */}
          <AnimatePresence mode="wait">
            {tab === 'login' && (
              <motion.form
                key="login"
                className="login-form-body"
                onSubmit={handleLogin}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                <div className="input-group">
                  <label className="input-label" htmlFor="login-username">Username</label>
                  <input
                    id="login-username"
                    className="input"
                    type="text"
                    placeholder="your_username"
                    value={loginUsername}
                    onChange={e => setLoginUsername(e.target.value)}
                    autoComplete="username"
                    autoFocus
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="login-password">Password</label>
                  <div className="login-password-wrap">
                    <input
                      id="login-password"
                      className="input"
                      type={showLoginPwd ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="login-eye-btn"
                      onClick={() => setShowLoginPwd(v => !v)}
                      tabIndex={-1}
                    >
                      <EyeIcon open={showLoginPwd} />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  id="login-submit"
                  className="btn btn-primary login-submit-btn"
                  disabled={loading || !loginUsername.trim() || !loginPassword}
                >
                  {loading ? <><Spinner /> Signing in…</> : 'Sign In'}
                </button>

                <div className="login-switch">
                  Don't have an account?{' '}
                  <button type="button" className="login-link" onClick={() => { setTab('register'); setError(''); }}>
                    Sign up free
                  </button>
                </div>
              </motion.form>
            )}

            {/* ── REGISTER FORM ───────────────────────────── */}
            {tab === 'register' && (
              <motion.form
                key="register"
                className="login-form-body"
                onSubmit={handleRegister}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
              >
                {/* Username row */}
                <div className="login-fields-row">
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-username">Username *</label>
                    <input
                      id="reg-username"
                      className="input"
                      type="text"
                      placeholder="coolartist99"
                      value={regUsername}
                      onChange={e => setRegUsername(e.target.value.replace(/\s/g, ''))}
                      autoComplete="username"
                      autoFocus
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-email">Email</label>
                    <input
                      id="reg-email"
                      className="input"
                      type="email"
                      placeholder="artist@example.com"
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* First Name + Last Name */}
                <div className="login-fields-row">
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-firstname">First Name</label>
                    <input
                      id="reg-firstname"
                      className="input"
                      type="text"
                      placeholder="Alex"
                      value={regFirstName}
                      onChange={e => setRegFirstName(e.target.value)}
                      autoComplete="given-name"
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-lastname">Last Name</label>
                    <input
                      id="reg-lastname"
                      className="input"
                      type="text"
                      placeholder="Rivera"
                      value={regLastName}
                      onChange={e => setRegLastName(e.target.value)}
                      autoComplete="family-name"
                    />
                  </div>
                </div>

                {/* Password row */}
                <div className="login-fields-row">
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-password">Password *</label>
                    <div className="login-password-wrap">
                      <input
                        id="reg-password"
                        className="input"
                        type={showRegPwd ? 'text' : 'password'}
                        placeholder="Min 8 chars"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                      <button type="button" className="login-eye-btn" onClick={() => setShowRegPwd(v => !v)} tabIndex={-1}>
                        <EyeIcon open={showRegPwd} />
                      </button>
                    </div>
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="reg-confirm">Confirm *</label>
                    <div className="login-password-wrap">
                      <input
                        id="reg-confirm"
                        className="input"
                        type={showRegConfirm ? 'text' : 'password'}
                        placeholder="Repeat password"
                        value={regConfirm}
                        onChange={e => setRegConfirm(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                      <button type="button" className="login-eye-btn" onClick={() => setShowRegConfirm(v => !v)} tabIndex={-1}>
                        <EyeIcon open={showRegConfirm} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Password strength */}
                {regPassword && (
                  <div className="login-pwd-strength">
                    {[1,2,3,4].map(n => (
                      <div
                        key={n}
                        className={`login-pwd-bar ${regPassword.length >= n * 3 ? `strength-${Math.min(Math.floor(regPassword.length/3),4)}` : ''}`}
                      />
                    ))}
                    <span className="login-pwd-label">
                      {regPassword.length < 6 ? 'Weak' : regPassword.length < 10 ? 'Fair' : regPassword.length < 14 ? 'Good' : 'Strong'}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  id="register-submit"
                  className="btn btn-primary login-submit-btn"
                  disabled={loading || !regUsername.trim() || !regPassword || !regConfirm}
                >
                  {loading ? <><Spinner /> Creating account…</> : 'Create Account'}
                </button>

                <div className="login-switch">
                  Already have an account?{' '}
                  <button type="button" className="login-link" onClick={() => { setTab('login'); setError(''); }}>
                    Sign in
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Keycloak badge */}
          <div className="login-kc-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Secured by Keycloak SSO
          </div>
        </motion.div>
      </div>
    </div>
  );
}
