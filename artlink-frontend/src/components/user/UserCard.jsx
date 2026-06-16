import { Link } from 'react-router-dom';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import FollowButton from './FollowButton';
import useAuthStore from '../../store/authStore';

export default function UserCard({ user }) {
  const { userId } = useAuthStore();

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '10px 0',
      borderBottom: '1px solid var(--border-subtle)',
    }}>
      <Link to={`/profile/${user.keycloakId || user.id}`}>
        {user.profilePicture ? (
          <img
            src={user.profilePicture}
            alt={user.username}
            className="avatar avatar-md"
          />
        ) : (
          <AvatarPlaceholder name={user.username || user.fullName} size={44} />
        )}
      </Link>

      <Link
        to={`/profile/${user.keycloakId || user.id}`}
        style={{ flex: 1, minWidth: 0 }}
      >
        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
          {user.username}
        </div>
        {user.fullName && (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 1 }}>
            {user.fullName}
          </div>
        )}
        {user.category && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-accent)', marginTop: 2 }}>
            {user.category}
          </div>
        )}
      </Link>

      <FollowButton
        targetUserId={user.keycloakId || user.id?.toString()}
      />
    </div>
  );
}
