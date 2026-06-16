import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { updateUser, getCategories } from '../api/users';
import useAuthStore from '../store/authStore';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import './Settings.css';

export default function Settings() {
  const { userId, username, fullName, bio, category, profilePicture, portfolioUrl, skills, updateProfile } = useAuthStore();
  const qc = useQueryClient();

  /* Fetch live categories from the API */
  const { data: categories = [], isLoading: catsLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 1000 * 60 * 10,
    retry: 1,
  });

  const [form, setForm] = useState({
    username: username || '',
    fullName: fullName || '',
    bio: bio || '',
    category: category || '',
    profilePicture: profilePicture || '',
    portfolioUrl: portfolioUrl || '',
    skills: Array.isArray(skills) ? skills.join(', ') : (skills || ''),
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () => updateUser(userId, {
      username: form.username,
      fullName: form.fullName,
      bio: form.bio,
      category: form.category,
      profilePicture: form.profilePicture || null,
      portfolioUrl: form.portfolioUrl || null,
      skills: form.skills ? form.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
    }),
    onSuccess: (data) => {
      updateProfile({
        username: data.username,
        fullName: data.fullName,
        bio: data.bio,
        category: data.category,
        profilePicture: data.profilePicture,
        portfolioUrl: data.portfolioUrl,
        skills: data.skills ?? [],
      });
      qc.invalidateQueries({ queryKey: ['user', userId] });
      setSaved(true);
      setError('');
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (err) => {
      setError(err.response?.data || 'Failed to save. Please try again.');
    },
  });

  const handleChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    mutation.mutate();
  };

  return (
    <div className="page settings-page">
      <h2 style={{ marginBottom: 24 }}>Edit Profile</h2>

      <motion.form
        className="settings-card glass"
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Avatar preview */}
        <div className="settings-avatar-section">
          {form.profilePicture ? (
            <img src={form.profilePicture} alt="Preview" className="avatar avatar-xl" onError={() => setForm((f) => ({ ...f, profilePicture: '' }))} />
          ) : (
            <AvatarPlaceholder name={form.username || form.fullName} size={96} />
          )}
          <div style={{ flex: 1 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>Profile Picture URL</label>
            <input
              id="settings-profile-pic"
              className="input"
              placeholder="https://example.com/your-photo.jpg"
              value={form.profilePicture}
              onChange={handleChange('profilePicture')}
            />
          </div>
        </div>

        <div className="settings-fields">
          <div className="settings-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Username</label>
              <input id="settings-username" className="input" value={form.username} onChange={handleChange('username')} placeholder="username" />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Full Name</label>
              <input id="settings-fullname" className="input" value={form.fullName} onChange={handleChange('fullName')} placeholder="Your name" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Artist Category</label>
            <select
              id="settings-category"
              className="input"
              value={form.category}
              onChange={handleChange('category')}
              style={{ cursor: 'pointer' }}
              disabled={catsLoading}
            >
              <option value="">
                {catsLoading ? 'Loading categories…' : 'Select a category…'}
              </option>
              {categories.map((c) => (
                <option key={c.id ?? c.name} value={c.name}>
                  {c.name.charAt(0).toUpperCase() + c.name.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea
              id="settings-bio"
              className="input"
              placeholder="Tell the world about your art…"
              value={form.bio}
              onChange={handleChange('bio')}
              rows={3}
              maxLength={300}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>{form.bio.length}/300</div>
          </div>

          <div className="form-group">
            <label className="form-label">Portfolio URL</label>
            <input id="settings-portfolio" className="input" placeholder="https://yourportfolio.com" value={form.portfolioUrl} onChange={handleChange('portfolioUrl')} />
          </div>

          <div className="form-group">
            <label className="form-label">Skills (comma separated)</label>
            <input id="settings-skills" className="input" placeholder="Beat Making, Mixing, Mastering, Ableton" value={form.skills} onChange={handleChange('skills')} />
          </div>

          {error && <div className="error-msg">{error}</div>}

          {saved && (
            <motion.div
              className="badge badge-safe"
              style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', display: 'block' }}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              ✅ Profile saved successfully!
            </motion.div>
          )}

          <button
            type="submit"
            id="settings-save"
            className="btn btn-primary"
            style={{ width: '100%', height: 44 }}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
