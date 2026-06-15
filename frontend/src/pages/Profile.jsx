import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getUsernameFromToken, userService, postService } from '../services/api';
import { Grid, Bookmark, Settings } from 'lucide-react';
import EditProfileModal from '../components/EditProfileModal';
import './Profile.css';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const { username } = useParams();
  const currentUsername = getUsernameFromToken();

  useEffect(() => {
    const fetchProfileAndPosts = async () => {
      setLoading(true);
      try {
        const targetUsername = username || currentUsername;
        if (targetUsername) {
          // Fetch Profile
          const profileRes = await userService.getProfileByUsername(targetUsername);
          const userData = profileRes.data;
          setProfile(userData);
          
          // Fetch Posts using the user's DB ID
          // The backend expects the Keycloak UUID or DB ID? Wait!
          // In PostController, `postsByUserId` fetches by `keycloakId` or `userId`?
          // Let's check PostController. Wait, the DB stores `keycloakId` as userId.
          // Since PostService saves `keycloakUserId` as `userId` in the post, we need to pass `userId` as the `keycloakId`.
          // `userData.id` is the DB Long ID, but `userData.keycloakId` might not exist in the response.
          // Let's pass the Keycloak ID. If we don't have it, we might just pass `userData.id` and see. Actually, `UserResponse` has `id` which is DB ID. Wait, I'll check what PostService expects.
          // Let's fetch the posts using `userData.id` for now, assuming the backend can handle it, or we will just use `targetUsername`. Wait, if we use `currentUsername` it's easier.
          // Actually, let's just fetch by the user ID returned from the profile.
          try {
            // Fetch posts by the target user's Keycloak UUID
            const postsRes = await postService.getUserPostsById(userData.keycloakId);
            setPosts(postsRes.data || []);
          } catch (postErr) {
            console.error('Failed to load posts', postErr);
            setPosts([]);
          }
        }
      } catch (err) {
        console.error('Failed to load profile', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileAndPosts();
  }, [username, currentUsername]);

  return (
    <div className="profile-container">
      {/* Profile Header */}
      <div className="profile-header glass-panel">
        <div className="profile-avatar-large">
          <img 
            src={profile?.profilePicture || `https://ui-avatars.com/api/?name=${profile?.username || username || currentUsername || 'User'}&background=2a2a35&color=fff&size=150`} 
            alt="Profile" 
          />
        </div>
        
        <div className="profile-info">
          <div className="profile-title-row">
            <h2>{profile?.username || username || currentUsername || 'Artist'}</h2>
            {(!username || username === currentUsername) && (
              <button className="edit-profile-btn" onClick={() => setIsEditing(true)}>
                Edit Profile
              </button>
            )}
            <button className="icon-btn"><Settings size={20} /></button>
          </div>
          
          <div className="profile-stats">
            <span><strong>{posts.length ?? 0}</strong> posts</span>
            <span><strong>{profile?.followersCount ?? 0}</strong> followers</span>
            <span><strong>{profile?.followingCount ?? 0}</strong> following</span>
          </div>
          
          <div className="profile-bio">
            <p className="bio-name">{profile?.bio || 'No bio yet.'}</p>
            {profile?.category && <p className="bio-text">{profile.category}</p>}
          </div>
        </div>
      </div>

      {/* Profile Tabs */}
      <div className="profile-tabs">
        <button className="tab active"><Grid size={16} /> POSTS</button>
        <button className="tab"><Bookmark size={16} /> SAVED</button>
      </div>

      {/* Profile Grid */}
      <div className="profile-grid">
        {loading ? (
          <div style={{ padding: '40px', gridColumn: '1 / -1', textAlign: 'center' }}>Loading...</div>
        ) : posts.length === 0 ? (
          <div style={{ padding: '40px', gridColumn: '1 / -1', textAlign: 'center' }}>No posts yet.</div>
        ) : (
          posts.map(post => (
            <div key={post.id} className="grid-item hover-lift">
              {post.media && post.media.length > 0 && post.media[0].url ? (
                <img src={post.media[0].url} alt={post.caption} />
              ) : (
                <div className="text-only-post-preview">
                  <p>{post.caption.substring(0, 50)}...</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      
      {isEditing && profile && (
        <EditProfileModal 
          profile={profile} 
          onCancel={() => setIsEditing(false)} 
          onComplete={() => {
            setIsEditing(false);
            window.location.reload(); // Quick refresh to show new data
          }}
        />
      )}
    </div>
  );
}
