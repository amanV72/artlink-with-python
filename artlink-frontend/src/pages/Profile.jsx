import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { getUser } from '../api/users';
import { getUserPosts } from '../api/posts';
import useAuthStore from '../store/authStore';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import FollowButton from '../components/user/FollowButton';
import PostModal from '../components/post/PostModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Profile.css';

function PostGridItem({ post, onClick }) {
  const media = post.media?.[0];
  const isVideo = media?.type === 'VIDEO';
  const isAudio = media?.type === 'AUDIO';

  return (
    <button className="profile-grid-item" onClick={() => onClick(post)} aria-label="View post">
      {media?.url ? (
        isVideo ? (
          /* Video — preload="metadata" loads the first frame as a cover */
          <video
            src={media.url}
            className="profile-grid-img"
            preload="metadata"
            muted
            playsInline
          />
        ) : (
          <img src={media.url} alt={post.caption || 'Post'} className="profile-grid-img" loading="lazy" />
        )
      ) : isAudio ? (
        <div className="profile-grid-audio-post">
          <span style={{ fontSize: '2rem' }}>🎵</span>
          <p style={{ fontSize: '0.75rem', marginTop: 6, color: 'var(--text-muted)' }}>
            {post.caption?.slice(0, 40)}
          </p>
        </div>
      ) : (
        <div className="profile-grid-text-post">
          <p>{post.caption?.slice(0, 80)}</p>
        </div>
      )}

      {/* Video play badge */}
      {isVideo && (
        <div className="profile-grid-video-badge">▶</div>
      )}

      <div className="profile-grid-overlay">
        <span>❤️ {post.likeCount}</span>
        <span>💬 {post.commentCount}</span>
      </div>
    </button>
  );
}

export default function Profile() {
  const { userId } = useParams();
  const { keycloakId } = useAuthStore();
  const navigate = useNavigate();
  const [selectedPost, setSelectedPost] = useState(null);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  // Posts are stored by Keycloak UUID (X-User-ID), not numeric DB id.
  // user.keycloakId is the UUID; only fetch once we have it.
  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ['userPosts', user?.keycloakId],
    queryFn: () => getUserPosts(user.keycloakId),
    enabled: !!user?.keycloakId,   // wait until keycloakId is available
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  // Own-profile: compare logged-in keycloakId with the profile's keycloakId
  const isOwnProfile = !!keycloakId && !!user?.keycloakId && keycloakId === user.keycloakId;

  if (userLoading) return <LoadingSpinner center />;

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="emoji">👤</div>
          <h3>User not found</h3>
          <p>This profile doesn't exist or the backend is offline.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page profile-page">
      {/* Profile header */}
      <motion.div
        className="profile-header glass"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="profile-avatar-wrap">
          {user.profilePicture ? (
            <img src={user.profilePicture} alt={user.username} className="avatar avatar-xl" />
          ) : (
            <AvatarPlaceholder name={user.username || user.fullName} size={96} />
          )}
          {user.category && <div className="profile-category-badge">{user.category}</div>}
        </div>

        <div className="profile-info">
          <div className="profile-name-row">
            <h2>{user.username}</h2>
            {isOwnProfile ? (
              <Link to="/settings" className="btn btn-ghost btn-sm">Edit Profile</Link>
            ) : (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <FollowButton targetUserId={userId} />
                <button
                  className="btn btn-ghost btn-sm profile-msg-btn"
                  id={`msg-btn-${userId}`}
                  aria-label={`Message ${user.username}`}
                  onClick={() =>
                    navigate(`/messages?recipient=${user.keycloakId}&username=${encodeURIComponent(user.username || user.fullName || 'User')}`)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                  Message
                </button>
              </div>
            )}
          </div>

          {user.fullName && (
            <p className="profile-fullname">{user.fullName}</p>
          )}

          {user.bio && (
            <p className="profile-bio">{user.bio}</p>
          )}

          {user.portfolioUrl && (
            <a href={user.portfolioUrl} target="_blank" rel="noopener noreferrer" className="profile-portfolio">
              🔗 {user.portfolioUrl.replace(/^https?:\/\//, '')}
            </a>
          )}

          {/* Stats */}
          <div className="profile-stats">
            <div className="profile-stat">
              <span className="profile-stat-num">{posts?.length ?? user.postsCount ?? 0}</span>
              <span className="profile-stat-label">posts</span>
            </div>
            <Link to={`/profile/${userId}/followers`} className="profile-stat">
              <span className="profile-stat-num">{user.followersCount ?? 0}</span>
              <span className="profile-stat-label">followers</span>
            </Link>
            <Link to={`/profile/${userId}/following`} className="profile-stat">
              <span className="profile-stat-num">{user.followingCount ?? 0}</span>
              <span className="profile-stat-label">following</span>
            </Link>
          </div>

          {/* Skills */}
          {user.skills && user.skills.length > 0 && (
            <div className="profile-skills">
              {user.skills.map((skill) => (
                <span key={skill} className="tag-chip" style={{ cursor: 'default' }}>{skill}</span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Posts grid */}
      <div style={{ marginTop: 24 }}>
        <div className="divider" style={{ marginBottom: 16 }} />

        {postsLoading ? (
          <LoadingSpinner center />
        ) : !posts || posts.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">📷</div>
            <p>{isOwnProfile ? "You haven't posted anything yet." : 'No posts yet.'}</p>
            {isOwnProfile && <Link to="/create" className="btn btn-primary" style={{ marginTop: 12 }}>Create your first post</Link>}
          </div>
        ) : (
          <div className="posts-grid">
            {posts.map((post) => (
              <PostGridItem key={post.id} post={post} onClick={setSelectedPost} />
            ))}
          </div>
        )}
      </div>

      {selectedPost && (
        <PostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
}
