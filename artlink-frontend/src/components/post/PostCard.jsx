import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toggleLike, getLikeStatus, addComment, getComments } from '../../api/posts';
import { getUserByKeycloakId } from '../../api/users';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../common/AvatarPlaceholder';
import TagBadge from '../common/TagBadge';
import './PostCard.css';

/* ── Icons ─────────────────────────────────────────────────── */
const HeartIcon = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24"
    fill={filled ? '#EF4444' : 'none'}
    stroke={filled ? '#EF4444' : 'currentColor'}
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>
);
const CommentIcon = () => (
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const SparkleIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
  </svg>
);
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

function fmtCount(n) {
  if (!n) return '0';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}
function timeAgo(iso) {
  if (!iso) return '';
  const d = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (d < 1) return 'just now';
  if (d < 60) return `${d}m ago`;
  const h = Math.floor(d / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* ── Inline comment ─────────────────────────────────────────── */
function InlineComment({ postId, onPosted, currentUser }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: (content) => addComment(postId, content),
    onSuccess: () => {
      setText('');
      qc.invalidateQueries({ queryKey: ['comments', postId] });
      onPosted?.();
    },
  });

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim() || mutation.isPending) return;
    mutation.mutate(text.trim());
  };

  return (
    <form className="post-comment-form" onSubmit={submit}>
      {currentUser?.profilePicture
        ? <img src={currentUser.profilePicture} alt="" className="avatar avatar-xs post-comment-avatar" />
        : <AvatarPlaceholder name={currentUser?.username || 'U'} size={26} />
      }
      <input
        ref={inputRef}
        className="post-comment-input"
        placeholder="Add a comment…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        id={`comment-input-${postId}`}
      />
      {text.trim() && (
        <motion.button
          type="submit"
          className="post-comment-send"
          disabled={mutation.isPending}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
        >
          <SendIcon />
        </motion.button>
      )}
    </form>
  );
}

/* ── Main PostCard ───────────────────────────────────────────── */
export default function PostCard({ post, onCommentClick, reason }) {
  const { keycloakId } = useAuthStore();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(Number(post.likeCount) || 0);
  const [commentCount, setCommentCount] = useState(Number(post.commentCount) || 0);
  const [bounce, setBounce] = useState(false);
  const qc = useQueryClient();

  // Author resolve
  const { data: author } = useQuery({
    queryKey: ['userByKC', post.userId],
    queryFn: () => getUserByKeycloakId(post.userId),
    staleTime: 1000 * 60 * 10,
    enabled: !!post.userId,
    retry: false,
  });

  // Current logged-in user for avatar in comment box
  const { data: currentUser } = useQuery({
    queryKey: ['userByKC', keycloakId],
    queryFn: () => getUserByKeycloakId(keycloakId),
    staleTime: 1000 * 60 * 10,
    enabled: !!keycloakId,
    retry: false,
  });

  // Like status from backend
  const { data: likeStatus } = useQuery({
    queryKey: ['likeStatus', post.id],
    queryFn: () => getLikeStatus(post.id),
    enabled: !!keycloakId && !!post.id,
    staleTime: 1000 * 30,
    retry: false,
  });

  useEffect(() => {
    if (likeStatus?.liked !== undefined) setLiked(likeStatus.liked);
    if (likeStatus?.likeCount !== undefined) setLikeCount(Number(likeStatus.likeCount));
  }, [likeStatus]);

  // Like toggle
  const likeMutation = useMutation({
    mutationFn: () => toggleLike(post.id),
    onMutate: () => {
      const wasLiked = liked;
      setLiked(!wasLiked);
      setLikeCount(c => wasLiked ? c - 1 : c + 1);
      if (!wasLiked) { setBounce(true); setTimeout(() => setBounce(false), 400); }
    },
    onSuccess: (data) => {
      if (data?.liked !== undefined) setLiked(data.liked);
      if (data?.likeCount !== undefined) setLikeCount(Number(data.likeCount));
    },
    onError: () => {
      setLiked(l => !l);
      setLikeCount(c => liked ? c - 1 : c + 1);
    },
  });

  const handleCommentPosted = () => {
    setCommentCount(c => c + 1);
  };

  const media = post.media?.[0];
  const isVideo = media?.type === 'VIDEO';
  const displayName = author?.username || author?.fullName || 'Artist';
  const profileLink = author?.id ? `/profile/${author.id}` : '#';

  return (
    <motion.article
      className="post-card"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header */}
      <div className="post-card-header">
        <Link to={profileLink} className="post-author-link">
          <div className="post-author-ring">
            {author?.profilePicture
              ? <img src={author.profilePicture} alt={displayName} className="post-author-img" />
              : <AvatarPlaceholder name={displayName} size={40} className="post-author-img" />
            }
          </div>
          <div className="post-author-info">
            <span className="post-author-name">{displayName}</span>
            <span className="post-author-meta">
              {author?.category && <span className="post-author-cat">{author.category} · </span>}
              {timeAgo(post.createdAt)}
            </span>
          </div>
        </Link>

        {reason && (
          <div className="post-ai-chip">
            <SparkleIcon /> <span>{reason}</span>
          </div>
        )}
      </div>

      {/* Caption — above media */}
      {post.caption && (
        <div className="post-caption">
          <span className="post-caption-author">{displayName}</span>
          {' '}{post.caption}
        </div>
      )}

      {/* Media */}
      {media?.url && (
        <div className="post-media-wrap">
          {isVideo
            ? <video src={media.url} className="post-media-content" controls playsInline preload="metadata" />
            : <img src={media.url} alt={post.caption || 'Post'} className="post-media-content" loading="lazy" />
          }
        </div>
      )}

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="post-tags-row">
          {post.tags.slice(0, 5).map(t => <TagBadge key={t} tag={t} />)}
        </div>
      )}

      {/* Action bar */}
      <div className="post-actions-bar">
        <div className="post-actions-left">
          {/* Like */}
          <motion.button
            className={`post-action-btn ${liked ? 'post-action-btn--liked' : ''}`}
            onClick={() => likeMutation.mutate()}
            animate={bounce ? { scale: [1, 1.35, 0.9, 1.1, 1] } : {}}
            transition={{ duration: 0.4 }}
            id={`like-btn-${post.id}`}
            aria-label="Like"
          >
            <HeartIcon filled={liked} />
          </motion.button>

          {/* Comment (opens modal) */}
          <button
            className="post-action-btn"
            onClick={() => onCommentClick?.(post)}
            id={`comment-btn-${post.id}`}
            aria-label="Comment"
          >
            <CommentIcon />
          </button>
        </div>
      </div>

      {/* Counts row */}
      <div className="post-counts-row">
        {likeCount > 0 && (
          <span className="post-like-count">{fmtCount(likeCount)} {likeCount === 1 ? 'like' : 'likes'}</span>
        )}
        {commentCount > 0 && (
          <button className="post-comment-count-btn" onClick={() => onCommentClick?.(post)}>
            View all {fmtCount(commentCount)} comments
          </button>
        )}
      </div>

      {/* Inline comment input */}
      {keycloakId && (
        <InlineComment
          postId={post.id}
          onPosted={handleCommentPosted}
          currentUser={currentUser}
        />
      )}
    </motion.article>
  );
}
