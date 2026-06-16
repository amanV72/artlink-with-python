import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getComments, addComment } from '../../api/posts';
import { getUserByKeycloakId } from '../../api/users';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import LoadingSpinner from '../common/LoadingSpinner';
import TagBadge from '../common/TagBadge';
import './PostModal.css';

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24"
      fill={filled ? '#EF4444' : 'none'}
      stroke={filled ? '#EF4444' : 'currentColor'}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(iso).toLocaleDateString();
}

function CommentItem({ comment }) {
  const { data: author } = useQuery({
    queryKey: ['userByKC', comment.userId],
    queryFn: () => getUserByKeycloakId(comment.userId),
    staleTime: 1000 * 60 * 10,
    retry: false,
    enabled: !!comment.userId,
  });
  const name = author?.username || author?.fullName || 'User';

  return (
    <div className="comment-item">
      {author?.profilePicture ? (
        <img src={author.profilePicture} alt={name} className="avatar avatar-sm" style={{ flexShrink: 0 }} />
      ) : (
        <AvatarPlaceholder name={name} size={30} />
      )}
      <div className="comment-body">
        <div className="comment-text">
          <span className="comment-author">{name}</span>{' '}
          <span>{comment.content}</span>
        </div>
        <div className="comment-meta">{timeAgo(comment.createdAt)}</div>
      </div>
    </div>
  );
}

export default function PostModal({ post, onClose }) {
  const { keycloakId } = useAuthStore();
  const [commentText, setCommentText] = useState('');
  const inputRef = useRef(null);
  const qc = useQueryClient();

  const { data: author } = useQuery({
    queryKey: ['userByKC', post.userId],
    queryFn: () => getUserByKeycloakId(post.userId),
    staleTime: 1000 * 60 * 10,
    retry: false,
    enabled: !!post.userId,
  });

  const { data: commentsPage, isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', post.id],
    queryFn: () => getComments(post.id, 0, 30),
    staleTime: 1000 * 30,
  });

  const commentMutation = useMutation({
    mutationFn: (text) => addComment(post.id, text),
    onSuccess: () => {
      setCommentText('');
      qc.invalidateQueries({ queryKey: ['comments', post.id] });
    },
  });

  const handleSubmitComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    commentMutation.mutate(commentText.trim());
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const media = post.media?.[0];
  const displayName = author?.username || author?.fullName || 'Artist';
  const comments = commentsPage?.content ?? commentsPage ?? [];

  return (
    <AnimatePresence>
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="post-modal glass"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left: media */}
          <div className="post-modal-media">
            {media?.url ? (
              media.type === 'VIDEO' ? (
                <video src={media.url} className="post-modal-media-content" controls autoPlay playsInline />
              ) : (
                <img src={media.url} alt={post.caption} className="post-modal-media-content" />
              )
            ) : (
              <div className="post-modal-no-media">
                <div style={{ fontSize: '4rem' }}>🎨</div>
                <p>Text post</p>
              </div>
            )}
          </div>

          {/* Right: comments panel */}
          <div className="post-modal-panel">
            {/* Header */}
            <div className="post-modal-header">
              <div className="post-author" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
                {author?.profilePicture ? (
                  <img src={author.profilePicture} alt={displayName} className="avatar avatar-sm" />
                ) : (
                  <AvatarPlaceholder name={displayName} size={34} />
                )}
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{displayName}</div>
                  {author?.category && <div style={{ fontSize: '0.72rem', color: 'var(--text-accent)' }}>{author.category}</div>}
                </div>
              </div>
              <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close">
                <CloseIcon />
              </button>
            </div>

            <div className="divider" />

            {/* Caption */}
            {post.caption && (
              <div className="post-modal-caption">
                <span style={{ fontWeight: 600, marginRight: 6 }}>{displayName}</span>
                <span style={{ color: 'var(--text-secondary)' }}>{post.caption}</span>
              </div>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '0 16px 12px' }}>
                {post.tags.map((t) => <TagBadge key={t} tag={t} />)}
              </div>
            )}

            <div className="divider" />

            {/* Comments */}
            <div className="post-modal-comments">
              {commentsLoading ? (
                <LoadingSpinner center />
              ) : comments.length === 0 ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div className="emoji">💬</div>
                  <p>Be the first to comment</p>
                </div>
              ) : (
                comments.map((c) => <CommentItem key={c.id} comment={c} />)
              )}
            </div>

            {/* Comment input */}
            {keycloakId && (
              <form className="post-modal-input" onSubmit={handleSubmitComment}>
                <input
                  ref={inputRef}
                  className="input"
                  placeholder="Add a comment…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  style={{ borderRadius: 'var(--radius-full)', fontSize: '0.85rem' }}
                  maxLength={500}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={!commentText.trim() || commentMutation.isPending}
                >
                  Post
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
