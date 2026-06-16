import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { exchangeCode, getKeycloakUserInfo, saveTokens } from '../api/keycloak';
import { getUserByUsername, createUser } from '../api/users';
import useAuthStore from '../store/authStore';

/**
 * OAuth Callback Page
 *
 * Keycloak redirects here after login with ?code=...&state=...
 * We exchange the code for tokens, fetch userinfo, then look up
 * (or create) the matching user in our backend DB.
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [error, setError] = useState('');

  useEffect(() => {
    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code  = params.get('code');
      const state = params.get('state');
      const errParam = params.get('error');

      if (errParam) {
        setError(`Keycloak error: ${params.get('error_description') || errParam}`);
        return;
      }

      if (!code) {
        setError('No authorization code received.');
        return;
      }

      try {
        // 1. Exchange code → tokens
        const tokens = await exchangeCode(code, state);
        saveTokens(tokens);

        // 2. Fetch Keycloak userinfo
        const kcUser = await getKeycloakUserInfo(tokens.access_token);
        // kcUser: { sub, preferred_username, given_name, family_name, email, ... }

        const keycloakId = kcUser.sub;                 // UUID
        const username   = kcUser.preferred_username;
        const fullName   = [kcUser.given_name, kcUser.family_name].filter(Boolean).join(' ') || username;
        const email      = kcUser.email;

        // 3. Look up user in our DB by keycloakId or username
        let dbUser = null;
        try {
          // Try by keycloakId first (stored as keycloakId on our user entity)
          dbUser = await getUserByUsername(username);
        } catch {
          // User doesn't exist in our DB yet — register them
          try {
            await createUser({ username, fullName, bio: '', category: '', keycloakId, email });
            dbUser = await getUserByUsername(username);
          } catch (regErr) {
            throw new Error(`Failed to register user in DB: ${regErr.message}`);
          }
        }

        // 4. Login to local store
        login({
          ...dbUser,
          keycloakId,   // always use KC sub as keycloakId
        });

        // 5. Navigate to intended destination
        const from = sessionStorage.getItem('auth_redirect') || '/';
        sessionStorage.removeItem('auth_redirect');
        navigate(from, { replace: true });

      } catch (err) {
        console.error('[AuthCallback]', err);
        setError(err.message || 'Authentication failed. Please try again.');
      }
    }

    handleCallback();
  }, []);

  if (error) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', gap: 16, padding: 24, textAlign: 'center',
        background: 'var(--bg-primary)', color: 'var(--text-primary)'
      }}>
        <div style={{ fontSize: '3rem' }}>⚠️</div>
        <h2>Login Failed</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 400 }}>{error}</p>
        <button className="btn btn-primary" onClick={() => navigate('/login')}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', gap: 20,
      background: 'var(--bg-primary)', color: 'var(--text-primary)'
    }}>
      {/* Spinner */}
      <div style={{
        width: 48, height: 48, borderRadius: '50%',
        border: '3px solid var(--border-card)',
        borderTopColor: 'var(--accent-mid)',
        animation: 'spin 0.8s linear infinite'
      }} />
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Signing you in…
      </p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
