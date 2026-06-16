import { useQuery } from '@tanstack/react-query';
import { getAllUsers } from '../../api/users';
import { useNavigate } from 'react-router-dom';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import './Stories.css';

export default function Stories() {
  const navigate = useNavigate();
  const { data: users } = useQuery({
    queryKey: ['all-users'],
    queryFn: getAllUsers,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const storyUsers = users?.slice(0, 8) ?? [];

  return (
    <div className="stories-wrap">
      <div className="stories-scroll">
        {storyUsers.length === 0
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="story-item">
                <div className="story-ring">
                  <div className="skeleton" style={{ width: 54, height: 54, borderRadius: '50%' }} />
                </div>
                <div className="skeleton story-name-skeleton" />
              </div>
            ))
          : storyUsers.map((user) => (
              <button
                key={user.id}
                className="story-item"
                onClick={() => navigate(`/profile/${user.keycloakId || user.id}`)}
              >
                <div className="story-ring">
                  {user.profilePicture
                    ? <img src={user.profilePicture} alt={user.username} className="story-avatar" />
                    : <AvatarPlaceholder name={user.username || user.fullName} size={54} className="story-avatar" />
                  }
                </div>
                <span className="story-name">
                  {(user.username || user.fullName || 'User').slice(0, 10)}
                </span>
              </button>
            ))
        }
      </div>
    </div>
  );
}
