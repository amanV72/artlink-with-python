import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { getUser, getFollowers, getFollowing } from '../api/users';
import FollowButton from '../components/user/FollowButton';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import LoadingSpinner from '../components/common/LoadingSpinner';
import useAuthStore from '../store/authStore';
import './FollowList.css';

function UserRow({ user, index }) {
  return (
    <motion.div
      className="follow-list-row"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link to={`/profile/${user.id}`} className="follow-list-user">
        {user.profilePicture
          ? <img src={user.profilePicture} alt={user.username} className="follow-list-avatar" />
          : <AvatarPlaceholder name={user.username || user.fullName} size={46} />
        }
        <div className="follow-list-info">
          <span className="follow-list-name">{user.username || user.fullName}</span>
          {user.fullName && user.username && (
            <span className="follow-list-meta">{user.fullName}</span>
          )}
          {user.category && (
            <span className="follow-list-cat">{user.category}</span>
          )}
        </div>
      </Link>
      <FollowButton targetUserId={user.id?.toString()} />
    </motion.div>
  );
}

export default function FollowList({ mode }) {
  const { userId } = useParams();          // numeric DB id from URL
  const { userId: myUserId } = useAuthStore();

  const { data: profileUser } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId),
    staleTime: 1000 * 60 * 5,
  });

  const { data: users, isLoading, isError } = useQuery({
    queryKey: [mode, userId],
    queryFn: () => mode === 'followers' ? getFollowers(userId) : getFollowing(userId),
    staleTime: 1000 * 30,
    retry: 1,
  });

  const title = mode === 'followers' ? 'Followers' : 'Following';
  const emptyMsg = mode === 'followers'
    ? 'No followers yet.'
    : 'Not following anyone yet.';

  return (
    <div className="page follow-list-page">
      {/* Header */}
      <div className="follow-list-header">
        <Link to={`/profile/${userId}`} className="follow-list-back">
          ← {profileUser?.username || 'Profile'}
        </Link>
        <h2 className="follow-list-title">{title}</h2>
        <span className="follow-list-count">{users?.length ?? '…'}</span>
      </div>

      {/* List */}
      <div className="follow-list-body">
        {isLoading && <LoadingSpinner center />}

        {isError && (
          <div className="empty-state">
            <div className="emoji">⚠️</div>
            <p>Failed to load {title.toLowerCase()}.</p>
          </div>
        )}

        {!isLoading && !isError && (!users || users.length === 0) && (
          <div className="empty-state">
            <div className="emoji">👥</div>
            <p>{emptyMsg}</p>
          </div>
        )}

        {users?.map((user, i) => (
          <UserRow key={user.id} user={user} index={i} />
        ))}
      </div>
    </div>
  );
}
