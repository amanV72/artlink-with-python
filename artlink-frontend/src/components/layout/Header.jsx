import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import { searchSuggestions } from '../../api/search';
import './Header.css';

/* ── Icons ─────────────────────────────────────────────────── */
function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  );
}
function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}

/* ── Debounce ───────────────────────────────────────────────── */
function useDebounce(value, ms) {
  const [dv, setDv] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDv(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return dv;
}

function fmtN(n) {
  if (!n) return '0';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

export default function Header() {
  const navigate = useNavigate();
  const { userId, username, profilePicture, keycloakId } = useAuthStore();
  const [notifActive, setNotifActive] = useState(true);

  /* ── Search state ───────────────────────────────────────── */
  const [query, setQuery]       = useState('');
  const [results, setResults]   = useState([]);
  const [open, setOpen]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [focused, setFocused]   = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef    = useRef(null);
  const containerRef = useRef(null);
  const debouncedQ  = useDebounce(query.trim(), 280);

  /* Fetch suggestions */
  useEffect(() => {
    if (!debouncedQ) { setResults([]); setOpen(false); return; }
    let cancelled = false;
    setLoading(true);
    searchSuggestions(debouncedQ)
      .then((data) => {
        if (!cancelled) { setResults(data ?? []); setOpen(true); setActiveIdx(-1); }
      })
      .catch(() => { if (!cancelled) setResults([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQ]);

  /* Close on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (!containerRef.current?.contains(e.target)) { setOpen(false); setFocused(false); }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const goToProfile = (user) => {
    setQuery(''); setOpen(false); setResults([]);
    navigate(`/search-profile/${user.id}`);
  };

  const goToSearch = () => {
    if (!query.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleKeyDown = (e) => {
    if (!open || !results.length) { if (e.key === 'Enter') goToSearch(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); activeIdx >= 0 ? goToProfile(results[activeIdx]) : goToSearch(); }
    else if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
  };

  return (
    <header className="app-header">
      {/* Search */}
      <div
        className={`header-search ${focused ? 'header-search--focused' : ''}`}
        ref={containerRef}
      >
        <span className="header-search-icon">
          {loading
            ? <span className="header-search-spinner" />
            : <SearchIcon />
          }
        </span>
        <input
          ref={inputRef}
          className="header-search-input"
          placeholder="Search for artists, categories, skills…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { setFocused(true); if (results.length) setOpen(true); }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          id="header-search"
        />
        {query && (
          <button
            className="header-search-clear"
            type="button"
            onClick={() => { setQuery(''); setResults([]); setOpen(false); inputRef.current?.focus(); }}
            aria-label="Clear"
          >×</button>
        )}

        {/* Autocomplete Dropdown */}
        {open && (
          <div className="header-search-dropdown">
            {results.length === 0 ? (
              <div className="header-search-empty">No results for "<strong>{debouncedQ}</strong>"</div>
            ) : (
              <>
                {results.slice(0, 7).map((user, i) => (
                  <button
                    key={user.id}
                    className={`header-search-result ${activeIdx === i ? 'header-search-result--active' : ''}`}
                    onMouseDown={() => goToProfile(user)}
                    onMouseEnter={() => setActiveIdx(i)}
                  >
                    <div className="header-search-avatar">
                      {user.profilePicture
                        ? <img src={user.profilePicture} alt={user.username} className="avatar avatar-xs" />
                        : <span className="header-search-initials">{(user.username || 'A')[0].toUpperCase()}</span>
                      }
                      {user.isVerified && <span className="header-search-verified">✓</span>}
                    </div>
                    <div className="header-search-info">
                      <span className="header-search-name">{user.username}</span>
                      {user.artCategory && (
                        <span className="header-search-cat">{user.artCategory}</span>
                      )}
                    </div>
                    {user.followersCount > 0 && (
                      <span className="header-search-followers">{fmtN(user.followersCount)} followers</span>
                    )}
                  </button>
                ))}
                <button className="header-search-see-all" onMouseDown={goToSearch}>
                  <SearchIcon />
                  See all results for "<strong>{debouncedQ}</strong>"
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right actions */}
      <div className="header-actions">
        <button
          className={`header-icon-btn ${notifActive ? 'header-icon-btn--active' : ''}`}
          onClick={() => setNotifActive(v => !v)}
          title="Notifications"
        >
          <BellIcon />
          {notifActive && <span className="header-badge" />}
        </button>

        {/* Avatar — use numeric userId for profile link */}
        <button
          className="header-avatar-btn"
          onClick={() => userId && navigate(`/profile/${userId}`)}
          title="My profile"
        >
          {profilePicture
            ? <img src={profilePicture} alt={username} className="avatar avatar-sm" />
            : <AvatarPlaceholder name={username} size={34} />
          }
        </button>
      </div>
    </header>
  );
}
