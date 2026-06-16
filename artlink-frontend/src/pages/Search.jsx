import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { searchUsers } from '../api/search';
import { getUserByKeycloakId } from '../api/users';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import FollowButton from '../components/user/FollowButton';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Search.css';

function fmtN(n) {
  if (!n) return '0';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

function UserCard({ user, index }) {
  // Resolve keycloak UUID → numeric DB id for profile link
  const { data: dbUser } = useQuery({
    queryKey: ['userByKC', user.id],
    queryFn: () => getUserByKeycloakId(user.id),
    staleTime: 1000 * 60 * 10,
    retry: false,
    enabled: !!user.id,
  });

  const profileId = dbUser?.id ?? null;

  return (
    <motion.div
      className="search-user-card glass"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Link
        to={profileId ? `/profile/${profileId}` : '#'}
        className="search-user-link"
      >
        <div className="search-user-avatar-wrap">
          {user.profilePicture
            ? <img src={user.profilePicture} alt={user.username} className="avatar avatar-lg" />
            : <AvatarPlaceholder name={user.username || user.fullName} size={56} />
          }
          {user.isVerified && (
            <span className="search-verified-badge" title="Verified">✓</span>
          )}
        </div>

        <div className="search-user-info">
          <div className="search-user-name">
            {user.username}
            {user.fullName && user.fullName !== user.username && (
              <span className="search-user-fullname"> · {user.fullName}</span>
            )}
          </div>
          {user.artCategory && (
            <div className="search-user-category">{user.artCategory}</div>
          )}
          {user.bio && (
            <div className="search-user-bio">{user.bio.slice(0, 100)}{user.bio.length > 100 ? '…' : ''}</div>
          )}
          {user.skills?.length > 0 && (
            <div className="search-user-skills">
              {user.skills.slice(0, 4).map((s) => (
                <span key={s} className="tag-chip" style={{ cursor: 'default', fontSize: '0.72rem', padding: '2px 10px' }}>{s}</span>
              ))}
            </div>
          )}
        </div>
      </Link>

      <div className="search-user-stats">
        <div className="search-stat">
          <span className="search-stat-num">{fmtN(user.followersCount)}</span>
          <span className="search-stat-label">followers</span>
        </div>
        <div className="search-stat">
          <span className="search-stat-num">{fmtN(user.postsCount)}</span>
          <span className="search-stat-label">posts</span>
        </div>
        {profileId && <FollowButton targetUserId={profileId.toString()} />}
      </div>
    </motion.div>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const q = searchParams.get('q') ?? '';

  const { data: results, isLoading, isError } = useQuery({
    queryKey: ['search', q],
    queryFn: () => searchUsers(q),
    enabled: !!q.trim(),
    staleTime: 1000 * 30,
    retry: 1,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const val = e.target.elements.q.value.trim();
    if (val) setSearchParams({ q: val });
  };

  return (
    <div className="page search-page">
      {/* Header */}
      <div className="search-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="search-title">Search Artists</h2>
      </div>

      {/* Search bar */}
      <form className="search-form" onSubmit={handleSearch}>
        <div className="search-input-wrap">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="search-form-icon">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            name="q"
            className="input search-input"
            defaultValue={q}
            placeholder="Search by name, category, skills, bio…"
            autoFocus
            id="search-page-input"
          />
        </div>
        <button type="submit" className="btn btn-primary" id="search-page-submit">Search</button>
      </form>

      {/* Results */}
      {!q.trim() ? (
        <div className="empty-state" style={{ marginTop: 48 }}>
          <div className="emoji">🔍</div>
          <h3>Search for artists</h3>
          <p>Find musicians, dancers, photographers, and more.</p>
        </div>
      ) : isLoading ? (
        <LoadingSpinner center />
      ) : isError ? (
        <div className="empty-state" style={{ marginTop: 48 }}>
          <div className="emoji">⚠️</div>
          <p>Search service unavailable. Make sure Elasticsearch is running.</p>
        </div>
      ) : !results || results.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 48 }}>
          <div className="emoji">👤</div>
          <h3>No artists found</h3>
          <p>No results for "<strong>{q}</strong>". Try a different search.</p>
        </div>
      ) : (
        <>
          <div className="search-results-meta">
            {results.length} result{results.length !== 1 ? 's' : ''} for "<strong>{q}</strong>"
          </div>
          <div className="search-results-list">
            {results.map((user, i) => (
              <UserCard key={user.id} user={user} index={i} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
