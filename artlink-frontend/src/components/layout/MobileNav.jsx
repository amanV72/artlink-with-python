import { NavLink } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import './MobileNav.css';

const HomeIcon = ({ active }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);
const ExploreIcon = ({ active }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const CreateIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="3"/>
    <line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
  </svg>
);
const ProfileIcon = ({ active }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

export default function MobileNav() {
  const { keycloakId } = useAuthStore();
  return (
    <nav className="mobile-nav">
      <NavLink to="/" end className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
        {({ isActive }) => <><HomeIcon active={isActive} /><span>Feed</span></>}
      </NavLink>
      <NavLink to="/explore" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
        {({ isActive }) => <><ExploreIcon active={isActive} /><span>Explore</span></>}
      </NavLink>
      <NavLink to="/create" className={({ isActive }) => `mobile-nav-link mobile-nav-create ${isActive ? 'active' : ''}`}>
        <CreateIcon />
      </NavLink>
      <NavLink to={keycloakId ? `/profile/${keycloakId}` : '/login'} className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
        {({ isActive }) => <><ProfileIcon active={isActive} /><span>Profile</span></>}
      </NavLink>
    </nav>
  );
}
