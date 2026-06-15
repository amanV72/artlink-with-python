import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import RightSidebar from '../components/RightSidebar';
import OnboardingModal from '../components/OnboardingModal';
import { Heart, MessageCircle, Send } from 'lucide-react';
import starryNight from '../assets/starry-night.png';
import { postService, userService, getUserIdFromToken, getUsernameFromToken } from '../services/api';
import './Home.css';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [dbUserId, setDbUserId] = useState(null);

  const currentUserId = getUserIdFromToken();
  const currentUsername = getUsernameFromToken();

  // Mock stories
  const stories = [
    { id: 1, name: 'user_12536...', avatar: starryNight, isViewed: false },
    { id: 2, name: 'user_125', avatar: 'https://i.pravatar.cc/150?img=11', isViewed: false },
    { id: 3, name: 'user_1253', avatar: 'https://i.pravatar.cc/150?img=12', isViewed: true },
    { id: 4, name: 'user_123', avatar: 'https://i.pravatar.cc/150?img=13', isViewed: true },
    { id: 5, name: 'user_12536...', avatar: 'https://i.pravatar.cc/150?img=14', isViewed: true },
  ];

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        // Fetch posts
        const res = await postService.getFeed();
        setPosts(res.data);

        // Fetch user profile by username to check if onboarding is needed
        if (currentUsername) {
          try {
            const profileRes = await userService.getProfileByUsername(currentUsername);
            setDbUserId(profileRes.data.id); // Save the database ID for the PUT request
            if (!profileRes.data.category) {
              setShowOnboarding(true);
            }
          } catch (profileErr) {
            console.error("Failed to fetch user profile", profileErr);
          }
        }
      } catch (err) {
        console.error("Failed to fetch feed", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHomeData();
  }, [currentUsername]);

  const handleLike = async (postId) => {
    try {
      const res = await postService.toggleLike(postId);
      // Optimistically update the UI
      setPosts(prevPosts => prevPosts.map(p => {
        if (p.id === postId) {
          return {
            ...p,
            likeCount: res.data.likeCount,
            // Assuming the UI tracks if current user liked it, but we can just toggle it for now
            // or rely on a generic style update
          };
        }
        return p;
      }));
    } catch (err) {
      console.error("Failed to toggle like", err);
    }
  };

  const handleAddComment = async (postId, e) => {
    e.preventDefault();
    const content = commentInputs[postId];
    if (!content) return;
    
    try {
      await postService.addComment(postId, content);
      setCommentInputs(prev => ({ ...prev, [postId]: '' }));
      // Optimistically update the comment count
      setPosts(prevPosts => prevPosts.map(p => {
        if (p.id === postId) {
          return {
            ...p,
            commentCount: (p.commentCount || 0) + 1
          };
        }
        return p;
      }));
    } catch (err) {
      console.error("Failed to add comment", err);
    }
  };

  return (
    <div className="home-layout">
      <div className="feed-container">
        {/* Stories Horizontal Scroll */}
        <div className="stories-container">
          {stories.map(story => (
            <div key={story.id} className="story-item">
              <div className={`story-avatar-ring ${story.isViewed ? 'viewed' : ''}`}>
                <div className="story-avatar">
                  <img src={story.avatar} alt={story.name} />
                </div>
              </div>
              <span className="story-name">{story.name}</span>
            </div>
          ))}
        </div>

        {/* Posts Feed */}
        <div className="posts-feed">
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>Loading feed...</div>
          ) : posts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>No posts found in feed. Create one!</div>
          ) : (
            posts.map(post => (
              <div key={post.id} className="post-card">
                <div className="post-header">
                  <div className="post-user-avatar">
                    <img src={'https://i.pravatar.cc/150?u=' + post.userId} alt="user" />
                  </div>
                  <div className="post-user-info">
                    <h4 className="post-username">
                      <Link to={`/profile/${post.userId}`} style={{color: 'inherit', textDecoration: 'none'}}>
                        User {post.userId.substring(0, 8)}
                      </Link>
                    </h4>
                    <span className="post-time">{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                
                {post.media && post.media.length > 0 && post.media[0].url && (
                  <div className="post-image-container">
                    <img src={post.media[0].url} alt="Post content" className="post-image" />
                  </div>
                )}
                
                <div className="post-actions">
                  <button className="action-btn" onClick={() => handleLike(post.id)}>
                    <Heart size={24} /> 
                    <span style={{fontSize: 12, marginLeft: 4}}>{post.likeCount || 0}</span>
                  </button>
                  <button className="action-btn">
                    <MessageCircle size={24} />
                    <span style={{fontSize: 12, marginLeft: 4}}>{post.commentCount || 0}</span>
                  </button>
                  <button className="action-btn"><Send size={24} /></button>
                </div>
                
                <div className="post-content">
                  <p className="post-caption">
                    <span className="caption-username">User {post.userId.substring(0, 8)}</span> {post.caption}
                  </p>
                  <p className="view-comments">View all {post.commentCount || 0} comments</p>
                  
                  <form className="add-comment" onSubmit={(e) => handleAddComment(post.id, e)}>
                    <input 
                      type="text" 
                      placeholder="Add a comment..." 
                      value={commentInputs[post.id] || ''}
                      onChange={(e) => setCommentInputs(prev => ({...prev, [post.id]: e.target.value}))}
                    />
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      
      <RightSidebar />
      {showOnboarding && <OnboardingModal dbUserId={dbUserId} onComplete={() => setShowOnboarding(false)} />}
    </div>
  );
}
