import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPost } from '../../api/posts';
import { uploadMedia } from '../../api/media';
import useAuthStore from '../../store/authStore';
import './CreatePostModal.css';

/* ── Icons ─────────────────────────────────────────────────── */
function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}
function UploadIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  );
}

/* ── Media type definitions ─────────────────────────────────── */
const MEDIA_TYPES = [
  { id: 'IMAGE',    label: 'Image',    emoji: '🖼️',  accept: 'image/*',                     hint: 'JPG, PNG, GIF, WebP'       },
  { id: 'VIDEO',    label: 'Video',    emoji: '🎬',  accept: 'video/*',                     hint: 'MP4, MOV, WebM'            },
  { id: 'AUDIO',    label: 'Audio',    emoji: '🎵',  accept: 'audio/*',                     hint: 'MP3, WAV, OGG, FLAC'       },
  { id: 'DOCUMENT', label: 'Document', emoji: '📄',  accept: '.pdf,.doc,.docx,.ppt,.pptx',  hint: 'PDF, Word, PowerPoint'     },
  { id: 'TEXT',     label: 'Text',     emoji: '✍️',  accept: null,                          hint: 'Caption only, no file'     },
  { id: 'OTHER',    label: 'Other',    emoji: '📎',  accept: '*/*',                         hint: 'Any file type'             },
];

function detectMediaType(file, selectedType) {
  if (selectedType !== 'IMAGE' && selectedType !== 'OTHER') return selectedType;
  if (file.type.startsWith('video/')) return 'VIDEO';
  if (file.type.startsWith('audio/')) return 'AUDIO';
  if (file.type.startsWith('image/')) return 'IMAGE';
  return selectedType;
}

export default function CreatePostModal({ onClose }) {
  const { keycloakId } = useAuthStore();
  const qc = useQueryClient();
  const fileInputRef = useRef(null);

  const [selectedType, setSelectedType] = useState('IMAGE');
  const [caption, setCaption]           = useState('');
  const [tags, setTags]                 = useState('');
  const [mediaUrl, setMediaUrl]         = useState('');
  const [mediaId, setMediaId]           = useState(null);
  const [mediaType, setMediaType]       = useState('IMAGE');
  const [preview, setPreview]           = useState(null);
  const [previewMime, setPreviewMime]   = useState('');
  const [dragOver, setDragOver]         = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading]       = useState(false);
  const [uploadError, setUploadError]   = useState('');
  const [postStatus, setPostStatus]     = useState(null);

  const currentTypeDef = MEDIA_TYPES.find(t => t.id === selectedType);

  /* ── Switch media type ──────────────────────────────────── */
  const handleTypeSwitch = (typeId) => {
    setSelectedType(typeId);
    handleRemoveMedia();   // clear any existing media when switching type
  };

  /* ── File upload ────────────────────────────────────────── */
  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    setUploadProgress(0);
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setPreviewMime(file.type);
    const detectedType = detectMediaType(file, selectedType);
    setMediaType(detectedType);

    try {
      const data = await uploadMedia(file, setUploadProgress);
      setMediaUrl(data.url);
      setMediaId(data.id);
      setPreview(data.url);
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Upload failed. Try pasting a URL instead.');
      setPreview(null);
      setMediaUrl('');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemoveMedia = () => {
    setPreview(null);
    setPreviewMime('');
    setMediaUrl('');
    setMediaId(null);
    setUploadProgress(0);
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  /* ── Submit post ────────────────────────────────────────── */
  const mutation = useMutation({
    mutationFn: (data) => createPost(data),
    onSuccess: (data) => {
      const action = data.status === 'BLOCKED' ? 'BLOCK'
        : data.status === 'NEEDS_REVIEW' ? 'REVIEW'
        : 'SAFE';
      setPostStatus({ action, reason: null });
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['userPosts'] });
      if (action === 'SAFE') setTimeout(() => onClose(), 1500);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data || err.message;
      setPostStatus({ action: msg?.toLowerCase().includes('block') ? 'BLOCK' : 'ERROR', reason: String(msg) });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!caption.trim() && !mediaUrl.trim()) return;
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    const mediaDto = mediaUrl.trim()
      ? [{ id: mediaId ?? null, url: mediaUrl.trim(), type: mediaType }]
      : [];
    mutation.mutate({ caption: caption.trim(), tags: tagList, mediaDto });
  };

  const statusInfo = {
    SAFE:   { label: '✅ Post published!', cls: 'badge-safe',   desc: 'Your post is now live.' },
    REVIEW: { label: '⏳ Under review',    cls: 'badge-review', desc: 'Our AI flagged this for human review.' },
    BLOCK:  { label: '🚫 Post blocked',   cls: 'badge-block',  desc: 'Content policy violation detected.' },
    ERROR:  { label: '⚠️ Error',          cls: 'badge-review', desc: '' },
  };

  const isSubmitting = mutation.isPending || uploading;
  const isTextOnly   = selectedType === 'TEXT';

  /* ── Render preview based on type ──────────────────────── */
  const renderPreview = () => {
    if (mediaType === 'VIDEO' || previewMime?.startsWith('video/'))
      return <video src={preview} className="create-preview-img" controls />;
    if (mediaType === 'AUDIO' || previewMime?.startsWith('audio/'))
      return (
        <div className="create-audio-preview">
          <div className="create-audio-icon">🎵</div>
          <audio src={preview} controls className="create-audio-player" />
        </div>
      );
    if (mediaType === 'DOCUMENT' || selectedType === 'DOCUMENT')
      return (
        <div className="create-doc-preview">
          <div className="create-doc-icon">📄</div>
          <span>{preview?.split('/').pop() || 'Document uploaded'}</span>
        </div>
      );
    return <img src={preview} alt="Preview" className="create-preview-img" />;
  };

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
          className="create-modal glass"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="create-modal-header">
            <h3>Create Post</h3>
            <button className="btn btn-icon btn-ghost" onClick={onClose}><CloseIcon /></button>
          </div>

          <div className="divider" />

          <form onSubmit={handleSubmit} className="create-modal-body">

            {/* ── Media type selector ─────────────────────── */}
            <div className="create-type-label">Post type</div>
            <div className="create-type-pills">
              {MEDIA_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`create-type-pill ${selectedType === t.id ? 'create-type-pill--active' : ''}`}
                  onClick={() => handleTypeSwitch(t.id)}
                >
                  <span className="create-type-emoji">{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* ── Drop zone (hidden for TEXT type) ─────────── */}
            {!isTextOnly && (
              <>
                <div
                  className={`create-drop-zone ${dragOver ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => !preview && fileInputRef.current?.click()}
                >
                  {preview ? (
                    <div className="create-preview">
                      {renderPreview()}
                      {uploading && (
                        <div className="create-upload-overlay">
                          <div className="create-progress-bar">
                            <div className="create-progress-fill" style={{ width: `${uploadProgress}%` }} />
                          </div>
                          <span>{uploadProgress}%</span>
                        </div>
                      )}
                      {!uploading && (
                        <button type="button" className="create-preview-remove"
                          onClick={(e) => { e.stopPropagation(); handleRemoveMedia(); }}>×</button>
                      )}
                    </div>
                  ) : (
                    <div className="create-drop-hint">
                      <span className="create-drop-type-emoji">{currentTypeDef.emoji}</span>
                      <UploadIcon />
                      <p>Drag &amp; drop or <span className="create-drop-link">browse file</span></p>
                      <span>{currentTypeDef.hint}</span>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={currentTypeDef.accept}
                  style={{ display: 'none' }}
                  onChange={handleFileInput}
                />

                {uploadError && <div className="error-msg">{uploadError}</div>}

                {/* OR paste URL */}
                {!preview && (
                  <div className="create-url-row">
                    <span className="create-url-label">or paste URL</span>
                    <input
                      className="input"
                      placeholder="https://example.com/artwork.jpg"
                      value={mediaUrl}
                      onChange={(e) => { setMediaUrl(e.target.value); setPreview(null); }}
                    />
                  </div>
                )}
              </>
            )}

            {/* Caption */}
            <textarea
              className="input"
              placeholder={isTextOnly
                ? 'Share your thoughts, poem, story…'
                : 'Write a caption… tell the world about your art'}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={isTextOnly ? 5 : 3}
              maxLength={1000}
              style={{ resize: 'vertical' }}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right', marginTop: -8 }}>
              {caption.length}/1000
            </div>

            {/* Tags */}
            <input
              className="input"
              placeholder="Tags (comma separated): hip hop, music, beats"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />

            {/* Status feedback */}
            {postStatus && statusInfo[postStatus.action] && (
              <motion.div
                className={`badge ${statusInfo[postStatus.action].cls}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', display: 'block' }}
              >
                <strong>{statusInfo[postStatus.action].label}</strong>
                <div style={{ marginTop: 4, fontWeight: 400 }}>
                  {postStatus.reason || statusInfo[postStatus.action].desc}
                </div>
              </motion.div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || (!caption.trim() && !mediaUrl.trim())}
              style={{ width: '100%', height: 44 }}
              id="create-post-submit"
            >
              {mutation.isPending ? 'Publishing…' : uploading ? `Uploading ${uploadProgress}%…` : 'Share Post'}
            </button>

            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Your post will be reviewed by our AI moderation system before publishing.
            </p>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
