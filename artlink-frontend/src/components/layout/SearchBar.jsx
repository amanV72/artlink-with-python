import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchSuggestions } from '../../api/search';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import './SearchBar.css';

/* Debounce helper */
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchBar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const debouncedQ = useDebounce(query.trim(), 280);

  /* Fetch suggestions when debounced query changes */
  useEffect(() => {
    if (!debouncedQ || debouncedQ.length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    searchSuggestions(debouncedQ)
      .then((data) => {
        if (!cancelled) {
          setResults(data ?? []);
          setOpen(true);
          setActiveIdx(-1);
        }
      })
      .catch(() => { if (!cancelled) setResults([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQ]);

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (!containerRef.current?.contains(e.target)) {
        setOpen(false);
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const goToProfile = useCallback((user) => {
    setQuery('');
    setOpen(false);
    setResults([]);
    // user.id from search service is the keycloak UUID — use keycloak route
    navigate(`/search-profile/${user.id}`);
  }, [navigate]);

  const goToSearch = useCallback(() => {
    if (!query.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }, [query, navigate]);

  const handleKeyDown = (e) => {
    if (!open || !results.length) {
      if (e.key === 'Enter') goToSearch();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0) goToProfile(results[activeIdx]);
      else goToSearch();
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className={`searchbar-wrap ${focused ? 'searchbar-wrap--focused' : ''}`} ref={containerRef}>
      <div className="searchbar-inner">
        <span className="searchbar-icon">
          {loading
            ? <span className="searchbar-spinner" />
            : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
          }
        </span>
        <input
          ref={inputRef}
          className="searchbar-input"
          type="text"
          placeholder="Search artists…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { setFocused(true); if (results.length) setOpen(true); }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          id="global-search-input"
        />
        {query && (
          <button
            className="searchbar-clear"
            type="button"
            onClick={() => { setQuery(''); setResults([]); setOpen(false); inputRef.current?.focus(); }}
            aria-label="Clear search"
          >×</button>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="searchbar-dropdown">
          {results.length === 0 && !loading ? (
            <div className="searchbar-empty">No artists found for "<strong>{debouncedQ}</strong>"</div>
          ) : (
            <>
              {results.slice(0, 8).map((user, i) => (
                <button
                  key={user.id}
                  className={`searchbar-result ${activeIdx === i ? 'searchbar-result--active' : ''}`}
                  onMouseDown={() => goToProfile(user)}
                  onMouseEnter={() => setActiveIdx(i)}
                >
                  <div className="searchbar-result-avatar">
                    {user.profilePicture
                      ? <img src={user.profilePicture} alt={user.username} className="avatar avatar-xs" />
                      : <AvatarPlaceholder name={user.username || user.fullName} size={32} />
                    }
                    {user.isVerified && <span className="searchbar-verified">✓</span>}
                  </div>
                  <div className="searchbar-result-info">
                    <span className="searchbar-result-name">{user.username}</span>
                    {user.fullName && user.fullName !== user.username && (
                      <span className="searchbar-result-full">{user.fullName}</span>
                    )}
                    {user.artCategory && (
                      <span className="searchbar-result-cat">{user.artCategory}</span>
                    )}
                  </div>
                  {user.followersCount > 0 && (
                    <span className="searchbar-result-followers">{fmtN(user.followersCount)} followers</span>
                  )}
                </button>
              ))}
              <button className="searchbar-see-all" onMouseDown={goToSearch}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                See all results for "<strong>{debouncedQ}</strong>"
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function fmtN(n) {
  if (!n) return '0';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}
