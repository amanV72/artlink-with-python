import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAllUsers } from '../../api/users';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import FollowButton from '../user/FollowButton';
import './RightSidebar.css';

export default function RightSidebar() {
  const { data: users } = useQuery({
    queryKey: ['all-users'],
    queryFn: getAllUsers,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const suggested = users?.slice(0, 5) ?? [];

  return (
    <aside className="right-sidebar">
      <div className="right-sidebar-section">
        <h4 className="right-sidebar-title">Suggested for you</h4>

        {suggested.length === 0
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="suggestion-item">
                <div className="skeleton" style={{ width: 38, height: 38, borderRadius: '50%' }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ height: 11, width: '60%', marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 9, width: '40%' }} />
                </div>
              </div>
            ))
          : suggested.map((user) => (
              <div key={user.id} className="suggestion-item">
                <Link to={`/profile/${user.id}`}>
                  {user.profilePicture
                    ? <img src={user.profilePicture} alt={user.username} className="avatar avatar-sm" />
                    : <AvatarPlaceholder name={user.username || user.fullName} size={38} />
                  }
                </Link>
                <Link to={`/profile/${user.id}`} className="suggestion-info">
                  <div className="suggestion-name">{user.username}</div>
                  {user.category && <div className="suggestion-category">{user.category}</div>}
                </Link>
                <FollowButton targetUserId={user.id?.toString()} />
              </div>
            ))
        }

        {users?.length > 5 && (
          <Link to="/explore" className="see-more-link">See more →</Link>
        )}
      </div>

      {/* Footer links */}
      <div className="right-sidebar-footer">
        <p>About · Help · API · Privacy · Terms</p>
        <p style={{ marginTop: 4 }}>© 2025 ArtLink</p>
      </div>
    </aside>
  );
}
