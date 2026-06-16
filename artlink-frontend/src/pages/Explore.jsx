import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { getFeed } from '../api/posts';
import { searchPostsByTagES, suggestTags } from '../api/search';
import PostModal from '../components/post/PostModal';
import PostCard from '../components/post/PostCard';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getUserByKeycloakId } from '../api/users';
import './Explore.css';

/* ── Category tabs ───────────────────────────────────────── */
const CATEGORIES = [
  { label: 'All',            tag: '',               emoji: '✨' },
  { label: 'Digital Art',    tag: 'digital',        emoji: '🖥️' },
  { label: 'Painting',       tag: 'paint',          emoji: '🎨' },
  { label: 'Fashion',        tag: 'fashion',        emoji: '👗' },
  { label: 'Music',          tag: 'music',          emoji: '🎵' },
  { label: 'Dance',          tag: 'dance',          emoji: '💃' },
  { label: 'Photography',    tag: 'photography',    emoji: '📸' },
  { label: 'Film',           tag: 'film',           emoji: '🎬' },
  { label: 'Modeling',       tag: 'modeling',       emoji: '🧍' },
  { label: 'Acting',         tag: 'acting',         emoji: '🎭' },
];

/* ── Masonry tile ────────────────────────────────────────── */
function MasonryPost({ post, index, onClick }) {
  // Handle both PostCard shape (media[]) and ES shape (mediaUrl / mediaType)
  const media = post.media?.[0] ?? (post.mediaUrl ? { url: post.mediaUrl, type: post.mediaType } : null);
  const isVideo = media?.type === 'VIDEO';
  const isAudio = media?.type === 'AUDIO';

  const { data: author } = useQuery({
    queryKey: ['userByKC', post.userId],
    queryFn: () => getUserByKeycloakId(post.userId),
    staleTime: 1000 * 60 * 10,
    retry: false,
    enabled: !!post.userId,
  });

  return (
    <motion.button
      className="masonry-item"
      onClick={() => onClick(post)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
    >
      {/* Media */}
      {media?.url && !isAudio ? (
        <>
          {isVideo ? (
            <video
              src={media.url}
              className="masonry-img"
              muted
              playsInline
              preload="metadata"
              onMouseEnter={e => e.target.play()}
              onMouseLeave={e => { e.target.pause(); e.target.currentTime = 0; }}
            />
          ) : (
            <img src={media.url} alt={post.caption || 'Post'} className="masonry-img" loading="lazy" />
          )}
          {isVideo && <div className="masonry-play">▶</div>}
        </>
      ) : isAudio ? (
        <div className="masonry-audio-tile">
          <span>🎵</span>
          <span className="masonry-audio-label">{post.caption?.slice(0, 40) || 'Audio'}</span>
        </div>
      ) : (
        /* Text-only post */
        <div className="masonry-text-post">
          <div className="masonry-text-inner">{post.caption?.slice(0, 160)}</div>
        </div>
      )}

      {/* Hover overlay */}
      <div className="masonry-overlay">
        <div className="masonry-overlay-info">
          {author?.profilePicture
            ? <img src={author.profilePicture} alt={author.username} className="avatar avatar-xs" />
            : <AvatarPlaceholder name={author?.username || 'A'} size={22} />
          }
          <span>{author?.username || 'Artist'}</span>
        </div>
        <div className="masonry-overlay-stats">
          <span>❤ {post.likeCount || 0}</span>
          <span>💬 {post.commentCount || 0}</span>
        </div>
        {post.caption && (
          <div className="masonry-overlay-caption">{post.caption.slice(0, 80)}{post.caption.length > 80 ? '…' : ''}</div>
        )}
      </div>
    </motion.button>
  );
}

/* ── View toggle icons ───────────────────────────────────── */
function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  );
}
function ListIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  );
}

/* ── Main page ───────────────────────────────────────────── */
export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTag, setActiveTag] = useState(searchParams.get('tag') ?? '');
  const [tagInput, setTagInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [view, setView] = useState('grid');
  const tagInputRef = useRef(null);

  /* Feed — all posts when no tag selected */
  const { data: feedPosts, isLoading: feedLoading, isError: feedError } = useQuery({
    queryKey: ['explore-feed'],
    queryFn: getFeed,
    enabled: activeTag === '',
    staleTime: 1000 * 60,
  });

  /* Tag search via Elasticsearch */
  const { data: tagPosts, isLoading: tagLoading, isError: tagError } = useQuery({
    queryKey: ['explore-tag-es', activeTag],
    queryFn: () => searchPostsByTagES(activeTag),
    enabled: activeTag !== '',
    staleTime: 1000 * 30,
    retry: 1,
  });

  /* Tag autocomplete while typing */
  const { data: tagSuggestions } = useQuery({
    queryKey: ['tag-suggestions', tagInput],
    queryFn: () => suggestTags(tagInput),
    enabled: tagInput.trim().length >= 1,
    staleTime: 1000 * 10,
  });

  const posts     = activeTag === '' ? feedPosts : tagPosts;
  const isLoading = activeTag === '' ? feedLoading : tagLoading;
  const isError   = activeTag === '' ? feedError   : tagError;

  const handleTagChange = (tag) => {
    setActiveTag(tag);
    setTagInput('');
    setShowSuggestions(false);
    if (tag) setSearchParams({ tag });
    else setSearchParams({});
  };

  const handleTagSearch = (e) => {
    e.preventDefault();
    const val = tagInput.trim();
    if (!val) return;
    handleTagChange(val);
  };

  return (
    <div className="explore-page">
      {/* ── Sticky category bar ─────────────────────────────── */}
      <div className="explore-cats-bar">
        <div className="explore-cats-scroll">
          {CATEGORIES.map(({ label, tag, emoji }) => (
            <button
              key={label}
              className={`explore-cat-pill ${activeTag === tag ? 'explore-cat-pill--active' : ''}`}
              onClick={() => handleTagChange(tag)}
            >
              <span className="explore-pill-emoji">{emoji}</span>
              {label}
            </button>
          ))}
        </div>

        {/* View toggle */}
        <div className="explore-view-toggle">
          <button
            className={`explore-view-btn ${view === 'grid' ? 'explore-view-btn--active' : ''}`}
            onClick={() => setView('grid')}
            title="Grid view"
          ><GridIcon /></button>
          <button
            className={`explore-view-btn ${view === 'list' ? 'explore-view-btn--active' : ''}`}
            onClick={() => setView('list')}
            title="List view"
          ><ListIcon /></button>
        </div>
      </div>

      {/* ── Tag search input ─────────────────────────────────── */}
      <div className="explore-tag-search-bar">
        <form className="explore-tag-form" onSubmit={handleTagSearch}>
          <span className="explore-tag-icon">🏷️</span>
          <input
            ref={tagInputRef}
            className="explore-tag-input"
            type="text"
            placeholder="Search any tag… e.g. digital, paint, acting"
            value={tagInput}
            onChange={(e) => { setTagInput(e.target.value); setShowSuggestions(true); }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            id="explore-tag-search"
            autoComplete="off"
          />
          {tagInput.trim() && (
            <button type="submit" className="explore-tag-btn">Search</button>
          )}
          {tagInput && (
            <button type="button" className="explore-tag-clear" onClick={() => setTagInput('')}>×</button>
          )}

          {/* Suggestions dropdown */}
          {showSuggestions && tagSuggestions && tagSuggestions.length > 0 && (
            <div className="explore-tag-dropdown">
              {tagSuggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="explore-tag-suggestion"
                  onMouseDown={() => handleTagChange(tag)}
                >
                  🏷️ {tag}
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Active custom tag chip */}
        {activeTag && !CATEGORIES.find(c => c.tag === activeTag) && (
          <div className="explore-active-tag">
            <span>🏷️ #{activeTag}</span>
            <button onClick={() => handleTagChange('')}>×</button>
          </div>
        )}
      </div>

      {/* ── Content ─────────────────────────────────────────── */}
      <div className="explore-content">
        {isLoading && <LoadingSpinner center />}

        {isError && (
          <div className="empty-state">
            <div className="emoji">🔌</div>
            <h3>Can't load posts</h3>
            <p>Make sure your Spring Boot services are running.</p>
          </div>
        )}

        {!isLoading && !isError && (!posts || posts.length === 0) && (
          <div className="empty-state">
            <div className="emoji">{activeTag ? '🔍' : '🎨'}</div>
            <h3>{activeTag ? `No posts for #${activeTag}` : 'No posts yet'}</h3>
            <p>{activeTag ? 'Be the first to post in this category!' : 'Start by creating your first post.'}</p>
          </div>
        )}

        {posts && posts.length > 0 && (
          <AnimatePresence mode="wait">
            {view === 'grid' ? (
              <motion.div
                key="grid"
                className="explore-masonry"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {posts.map((post, i) => (
                  <MasonryPost key={post.id} post={post} index={i} onClick={setSelectedPost} />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                className="explore-list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} onCommentClick={setSelectedPost} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* ── Post modal ──────────────────────────────────────── */}
      {selectedPost && (
        <PostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
}
