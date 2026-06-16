import { NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuthStore from '../../store/authStore';
import { buildLogoutUrl, getStoredTokens, clearTokens } from '../../api/keycloak';
import { getConversations } from '../../api/messages';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import './Sidebar.css';

/* ── Icons ─────────────────────────────────────────────────── */
const Logo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <defs>
      <linearGradient id="sideLogoGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#7C3AED"/><stop offset="100%" stopColor="#EC4899"/>
      </linearGradient>
    </defs>
    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
      stroke="url(#sideLogoGrad)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const icons = {
  home: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  explore: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  create: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  ),
  profile: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  messages: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  community: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  logout: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
};

const COLORS = ['#7C3AED','#EC4899','#3B82F6','#10B981','#F59E0B','#6366F1'];
const getColor = (name = '') => COLORS[name.charCodeAt(0) % COLORS.length];

export default function Sidebar() {
  const { userId, keycloakId, username, fullName, profilePicture, logout } = useAuthStore();
  const navigate = useNavigate();

  // Live community list
  const { data: allConvs = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
    staleTime: 1000 * 30,
    enabled: !!keycloakId,
    retry: 1,
  });
  const communities = allConvs.filter((c) => c.type === 'GROUP').slice(0, 5);

  const handleLogout = () => {
    const { idToken } = getStoredTokens();
    logout();
    clearTokens();
    // If we have an idToken, end the Keycloak session too
    if (idToken) {
      window.location.href = buildLogoutUrl(idToken);
    } else {
      navigate('/login');
    }
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo" onClick={() => navigate('/')}>
        <div className="sidebar-logo-icon"><Logo /></div>
        <span className="sidebar-logo-text gradient-text">ARTLINK</span>
      </div>

      <nav className="sidebar-nav">
        {/* Main nav */}
        <NavLink to="/" end className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.home}</span>
          <span>Home</span>
        </NavLink>
        <NavLink to="/explore" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.explore}</span>
          <span>Explore</span>
        </NavLink>
        <NavLink to="/messages" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.messages}</span>
          <span>Messages</span>
        </NavLink>
        <NavLink to="/create" className={({ isActive }) => `sidebar-link sidebar-link-create ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.create}</span>
          <span>Create</span>
        </NavLink>
        {userId && (
          <NavLink to={`/profile/${userId}`} className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
            <span className="sidebar-link-icon">{icons.profile}</span>
            <span>Profile</span>
          </NavLink>
        )}
        <NavLink to="/community" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.community}</span>
          <span>Community</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
          <span className="sidebar-link-icon">{icons.settings}</span>
          <span>Settings</span>
        </NavLink>

        {/* Your Communities */}
        <div className="sidebar-section-label">Your Community</div>
        {communities.length === 0 && (
          <NavLink to="/community" className="sidebar-community sidebar-community--empty">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>+ Create a community</span>
          </NavLink>
        )}
        {communities.map((c) => {
          const color = getColor(c.groupName || c.username || 'G');
          return (
            <NavLink
              key={c.conversationId}
              to="/community"
              className="sidebar-community"
            >
              <div className="sidebar-community-avatar" style={{ background: `linear-gradient(135deg, ${color}88, ${color}33)`, borderColor: `${color}44` }}>
                {(c.groupName || c.username || 'G')[0].toUpperCase()}
              </div>
              <span className="sidebar-community-name">{c.groupName || c.username}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={() => userId && navigate(`/profile/${userId}`)}>
          {profilePicture
            ? <img src={profilePicture} alt={username} className="avatar avatar-sm" />
            : <AvatarPlaceholder name={username || fullName} size={34} />
          }
          <div className="sidebar-user-info">
            <div className="sidebar-username">{username || 'Artist'}</div>
            <div className="sidebar-user-role">Artist</div>
          </div>
        </div>
        <button className="sidebar-logout-btn" onClick={handleLogout} title="Sign out">
          {icons.logout}
        </button>
      </div>
    </aside>
  );
}
