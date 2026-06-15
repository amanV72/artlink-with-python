import React, { useState, useEffect } from 'react';
import { userService, mediaService } from '../services/api';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import './OnboardingModal.css'; // Reusing modal styles

export default function EditProfileModal({ profile, onComplete, onCancel }) {
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || '',
    bio: profile?.bio || '',
    portfolioUrl: profile?.portfolioUrl || '',
    skills: profile?.skills ? profile.skills.join(', ') : ''
  });
  
  const [categories, setCategories] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(profile?.profilePicture || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await userService.getCategories();
        setCategories(res.data);
      } catch (err) {
        console.error("Failed to load categories", err);
      }
    };
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      let profilePictureUrl = profile?.profilePicture;

      // Upload new profile picture if selected
      if (file) {
        const mediaResponse = await mediaService.uploadMedia(file);
        profilePictureUrl = mediaResponse.data.url || mediaResponse.data;
      }

      const skillsList = formData.skills.split(',').map(s => s.trim()).filter(s => s);
      
      // categoryId is not needed since the backend preserves it if null
      const categoryId = null;
      
      const updateData = {
        categoryId: categoryId, 
        fullName: formData.fullName,
        bio: formData.bio,
        portfolioUrl: formData.portfolioUrl,
        skillsList: skillsList,
        profilePicture: profilePictureUrl
      };

      await userService.updateProfile(profile.id, updateData);
      onComplete(); // Close modal and refresh
    } catch (err) {
      console.error('Update failed', err);
      setError('Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal glass-panel" style={{ position: 'relative' }}>
        <button className="icon-btn" style={{ position: 'absolute', top: 16, right: 16 }} onClick={onCancel}>
          <X size={24} />
        </button>
        
        <h2 className="onboarding-title">Edit Profile</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="onboarding-form" style={{ marginTop: 24 }}>
          
          <div className="form-section" style={{ alignItems: 'center' }}>
            <label>Profile Picture</label>
            <div className="profile-avatar-large" style={{ marginBottom: 16 }}>
              <img 
                src={preview || `https://ui-avatars.com/api/?name=${profile?.username || profile?.fullName || 'User'}&background=2a2a35&color=fff&size=150`} 
                alt="Profile Preview" 
              />
            </div>
            <label className="secondary-btn hover-lift" style={{ cursor: 'pointer', padding: '8px 16px', borderRadius: 20, border: '1px solid var(--border-color)' }}>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange} 
                style={{ display: 'none' }}
              />
              <ImageIcon size={16} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
              Change Photo
            </label>
          </div>

          <div className="form-section">
            <label>Full Name</label>
            <input 
              type="text" 
              name="fullName"
              placeholder="e.g. Jane Doe"
              value={formData.fullName}
              onChange={handleChange}
            />
          </div>

          <div className="form-section">
            <label>Bio</label>
            <textarea 
              name="bio"
              placeholder="Tell the community about yourself..."
              rows={3}
              value={formData.bio}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-section">
            <label>Portfolio Link</label>
            <input 
              type="text" 
              name="portfolioUrl"
              placeholder="https://myart.com"
              value={formData.portfolioUrl}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-section">
            <label>Skills (comma separated)</label>
            <input 
              type="text" 
              name="skills"
              placeholder="e.g. Photoshop, Oil Painting"
              value={formData.skills}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-actions" style={{ justifyContent: 'center', marginTop: 16 }}>
            <button type="submit" className="primary-btn" disabled={isLoading} style={{ width: '100%' }}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
