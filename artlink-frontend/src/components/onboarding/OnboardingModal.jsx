import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getCategories, updateUser } from '../../api/users';
import useAuthStore from '../../store/authStore';
import './OnboardingModal.css';

/**
 * OnboardingModal — shown once after a new user signs up.
 *
 * Step 1: Choose an art category (fetched from GET /api/categories)
 * Step 2: Fill in profile details — category pre-filled from step 1
 *
 * On completion → PUT /api/users/{id}  (UpdateUserRequest DTO)
 * Fields: fullName, bio, categoryId (Long), profilePicture, portfolioUrl, skillsList (List<String>)
 */
export default function OnboardingModal({ onComplete }) {
  const { userId, fullName: storedFullName, updateProfile } = useAuthStore();

  /* ── State ──────────────────────────────────────────────── */
  const [step, setStep] = useState(1);          // 1 = category picker, 2 = profile form
  const [categories, setCategories] = useState([]); // array of { id, name }
  const [loadingCats, setLoadingCats] = useState(true);
  const [catError, setCatError] = useState('');

  // Step 1: selected category
  const [selectedCat, setSelectedCat] = useState(null); // { id, name }

  // Step 2: profile fields
  const [fullName, setFullName]       = useState(storedFullName || '');
  const [bio, setBio]                 = useState('');
  const [portfolioUrl, setPortfolio]  = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [saving, setSaving]           = useState(false);
  const [saveError, setSaveError]     = useState('');

  /* ── Fetch categories ───────────────────────────────────── */
  useEffect(() => {
    getCategories()
      .then((items) => {
        if (!items.length) { setCatError('No categories found.'); return; }

        // New backend format: [{ id, name }, ...]
        if (typeof items[0] === 'object' && items[0].id != null) {
          setCategories(items.map(item => ({ id: Number(item.id), name: item.name })));
          return;
        }

        // Old backend format (strings) — IDs are unreliable, block submission
        setCatError(
          'Category service needs a restart. Please restart the user-service in IntelliJ and refresh this page.'
        );
      })
      .catch(() => setCatError('Could not load categories. Please try again.'))
      .finally(() => setLoadingCats(false));
  }, []);

  /* ── Helpers ────────────────────────────────────────────── */
  const goToStep2 = () => {
    if (!selectedCat) return;
    setStep(2);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedCat) return;
    setSaving(true); setSaveError('');
    try {
      const skillsList = skillsInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const payload = {
        fullName:     fullName.trim() || undefined,
        bio:          bio.trim() || undefined,
        categoryId:   selectedCat.id,
        portfolioUrl: portfolioUrl.trim() || undefined,
        skillsList:   skillsList.length ? skillsList : undefined,
      };

      const updated = await updateUser(userId, payload);
      // Sync store with updated profile
      updateProfile({
        fullName:     updated.fullName,
        bio:          updated.bio,
        category:     updated.category,
        portfolioUrl: updated.portfolioUrl,
        skills:       updated.skills ?? [],
      });
      onComplete();
    } catch (err) {
      setSaveError(err.response?.data || err.message || 'Failed to save. Please try again.');
    } finally { setSaving(false); }
  };

  /* ── Step 1: Category Picker ─────────────────────────────── */
  const step1Content = (
    <div className="ob-step">
      <div className="ob-step-header">
        <div className="ob-step-badge">Step 1 of 2</div>
        <h2 className="ob-title">What kind of artist are you?</h2>
        <p className="ob-subtitle">Choose the category that best describes your craft. You can always change this later.</p>
      </div>

      {loadingCats ? (
        <div className="ob-cats-loading">
          {[...Array(8)].map((_, i) => <div key={i} className="ob-cat-skeleton" />)}
        </div>
      ) : catError ? (
        <div className="ob-error">{catError}</div>
      ) : (
        <div className="ob-cats-grid">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`ob-cat-card ${selectedCat?.id === cat.id ? 'ob-cat-card--selected' : ''}`}
              onClick={() => setSelectedCat(cat)}
            >
              <span className="ob-cat-icon">{getCatEmoji(cat.name)}</span>
              <span className="ob-cat-name">{capitalise(cat.name)}</span>
              {selectedCat?.id === cat.id && (
                <span className="ob-cat-check">✓</span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="ob-footer">
        <button
          className="btn btn-primary ob-next-btn"
          onClick={goToStep2}
          disabled={!selectedCat || loadingCats}
        >
          Continue →
        </button>
      </div>
    </div>
  );

  /* ── Step 2: Profile Details ─────────────────────────────── */
  const step2Content = (
    <div className="ob-step">
      <div className="ob-step-header">
        <div className="ob-step-badge">Step 2 of 2</div>
        <h2 className="ob-title">Set up your profile</h2>
        <p className="ob-subtitle">Tell the community about yourself. All fields are optional.</p>
      </div>

      <form className="ob-form" onSubmit={handleSave}>
        {/* Category — read-only from step 1 */}
        <div className="ob-field">
          <label className="ob-label">Art Category</label>
          <div className="ob-field-locked">
            <span>{getCatEmoji(selectedCat?.name)}</span>
            <span>{capitalise(selectedCat?.name)}</span>
            <button type="button" className="ob-change-cat" onClick={() => setStep(1)}>
              Change
            </button>
          </div>
        </div>

        {/* Full Name */}
        <div className="ob-field">
          <label className="ob-label" htmlFor="ob-fullname">Full Name</label>
          <input
            id="ob-fullname"
            className="input"
            type="text"
            placeholder="Alex Rivera"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
          />
        </div>

        {/* Bio */}
        <div className="ob-field">
          <label className="ob-label" htmlFor="ob-bio">Bio</label>
          <textarea
            id="ob-bio"
            className="input ob-textarea"
            placeholder="Tell the world about your art…"
            value={bio}
            onChange={e => setBio(e.target.value)}
            rows={3}
            maxLength={280}
          />
          <span className="ob-char-count">{bio.length}/280</span>
        </div>

        {/* Portfolio URL */}
        <div className="ob-field">
          <label className="ob-label" htmlFor="ob-portfolio">Portfolio URL</label>
          <input
            id="ob-portfolio"
            className="input"
            type="url"
            placeholder="https://myportfolio.com"
            value={portfolioUrl}
            onChange={e => setPortfolio(e.target.value)}
          />
        </div>

        {/* Skills */}
        <div className="ob-field">
          <label className="ob-label" htmlFor="ob-skills">Skills <span className="ob-label-hint">(comma separated)</span></label>
          <input
            id="ob-skills"
            className="input"
            type="text"
            placeholder="e.g. mixing, mastering, beatmaking"
            value={skillsInput}
            onChange={e => setSkillsInput(e.target.value)}
          />
          {/* Skills preview chips */}
          {skillsInput && (
            <div className="ob-skills-preview">
              {skillsInput.split(',').map(s => s.trim()).filter(Boolean).map(s => (
                <span key={s} className="ob-skill-chip">{s}</span>
              ))}
            </div>
          )}
        </div>

        {saveError && <div className="ob-error">{saveError}</div>}

        <div className="ob-footer ob-footer--row">
          <button type="button" className="btn btn-ghost ob-back-btn" onClick={() => setStep(1)}>
            ← Back
          </button>
          <button
            type="submit"
            className="btn btn-primary ob-save-btn"
            disabled={saving}
          >
            {saving ? (
              <><span className="ob-spinner" /> Saving…</>
            ) : 'Finish & Enter ArtLink 🎨'}
          </button>
        </div>
      </form>
    </div>
  );

  /* ── Render ──────────────────────────────────────────────── */
  return (
    <div className="ob-backdrop">
      <motion.div
        className="ob-modal"
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Progress bar */}
        <div className="ob-progress">
          <motion.div
            className="ob-progress-fill"
            animate={{ width: step === 1 ? '50%' : '100%' }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          />
        </div>

        {/* Logo strip */}
        <div className="ob-logo-strip">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="obLogoGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7C3AED"/>
                <stop offset="100%" stopColor="#EC4899"/>
              </linearGradient>
            </defs>
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
              stroke="url(#obLogoGrad)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span>ArtLink · Welcome aboard!</span>
        </div>

        {/* Animated step content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: step === 2 ? 40 : -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: step === 2 ? -40 : 40 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
          >
            {step === 1 ? step1Content : step2Content}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ── Utils ──────────────────────────────────────────────────── */
function capitalise(str = '') {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const EMOJI_MAP = {
  musician: '🎵', music: '🎵', producer: '🎛️', dj: '🎧', singer: '🎤',
  visual: '🎨', artist: '🖌️', illustrator: '✏️', digital: '💻',
  dancer: '💃', filmmaker: '🎬', photographer: '📷', writer: '✍️',
  designer: '🎭', sculptor: '🗿', painter: '🖼️', poet: '📝',
};

function getCatEmoji(name = '') {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(EMOJI_MAP)) {
    if (lower.includes(key)) return emoji;
  }
  return '🎨';
}
