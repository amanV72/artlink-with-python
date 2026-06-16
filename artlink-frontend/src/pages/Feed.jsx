import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFeed } from '../api/posts';
import useAuthStore from '../store/authStore';
import PostCard from '../components/post/PostCard';
import PostModal from '../components/post/PostModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Feed.css';

function PostSkeleton() {
  return (
    <div className="post-card" style={{ overflow: 'hidden', marginBottom: 16, borderRadius: 'var(--radius-xl)' }}>
      <div style={{ padding: '14px 16px 10px', display: 'flex', gap: 11, alignItems: 'center' }}>
        <div className="skeleton" style={{ width: 44, height: 44, borderRadius: '50%', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ height: 13, width: '45%', marginBottom: 7 }} />
          <div className="skeleton" style={{ height: 10, width: '28%' }} />
        </div>
      </div>
      <div className="skeleton" style={{ height: 320, borderRadius: 0 }} />
      <div style={{ padding: '12px 16px' }}>
        <div className="skeleton" style={{ height: 12, width: '30%', marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 10, width: '60%' }} />
      </div>
    </div>
  );
}

export default function Feed() {
  const { keycloakId } = useAuthStore();
  const [selectedPost, setSelectedPost] = useState(null);

  const { data: posts, isLoading, isError, refetch } = useQuery({
    queryKey: ['feed', keycloakId],
    queryFn: getFeed,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  return (
    <div className="feed-layout">
      <div className="feed-main">
        {isLoading && <>{[0, 1, 2].map(i => <PostSkeleton key={i} />)}</>}

        {isError && (
          <div className="empty-state">
            <div className="emoji">🔌</div>
            <h3>Backend offline</h3>
            <p>Start your Spring Boot services at localhost:8080 to see your feed.</p>
            <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => refetch()}>
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && posts?.length === 0 && (
          <div className="empty-state">
            <div className="emoji">🎨</div>
            <h3>Your feed is empty</h3>
            <p>Follow artists or create a post to fill your feed with art!</p>
          </div>
        )}

        {posts?.map((post) => (
          <PostCard key={post.id} post={post} onCommentClick={setSelectedPost} />
        ))}
      </div>

      {selectedPost && (
        <PostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
}
