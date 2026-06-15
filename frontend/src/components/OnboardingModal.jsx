import React, { useState, useEffect } from 'react';
import { userService, getUserIdFromToken } from '../services/api';
import './OnboardingModal.css';

export default function OnboardingModal({ dbUserId, onComplete }) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  
  const [formData, setFormData] = useState({
    bio: '',
    portfolioUrl: '',
    skills: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await userService.getCategories();
        // Assuming backend returns { category: ["Dance", "Visual Art"] }
        setCategories(res.data.category || []);
      } catch (err) {
        console.error('Failed to fetch categories', err);
      }
    };
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCategorySelect = (cat, index) => {
    setSelectedCategory(cat);
    // HACK: Assuming category IDs are sequentially 1-indexed.
    // If backend provided objects {id, name}, we'd use id here.
    setSelectedCategoryId(index + 1); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCategoryId) {
      setError('Please select an art category.');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      if (!dbUserId) throw new Error("No database user ID found");

      const skillsList = formData.skills.split(',').map(s => s.trim()).filter(s => s);
      
      const updateData = {
        categoryId: selectedCategoryId,
        bio: formData.bio,
        portfolioUrl: formData.portfolioUrl,
        skillsList: skillsList
      };

      await userService.updateProfile(dbUserId, updateData);
      onComplete(); // Close modal and refresh profile
    } catch (err) {
      console.error('Update failed', err);
      setError('Failed to save profile details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal glass-panel">
        <h2 className="onboarding-title">Welcome to ArtLink!</h2>
        <p className="onboarding-subtitle">Let's set up your artist profile so others can discover your work.</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="onboarding-form">
          <div className="form-section">
            <label>What's your primary art category?</label>
            <div className="category-chips">
              {categories.map((cat, index) => (
                <button
                  type="button"
                  key={index}
                  className={`chip ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => handleCategorySelect(cat, index)}
                >
                  {cat}
                </button>
              ))}
              {categories.length === 0 && <span className="loading-text">Loading categories...</span>}
            </div>
          </div>
          
          <div className="form-section">
            <label>Bio</label>
            <textarea 
              name="bio"
              placeholder="Tell the community about yourself and your art style..."
              rows={3}
              value={formData.bio}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-section">
            <label>Portfolio Link (Optional)</label>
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
              placeholder="e.g. Photoshop, Oil Painting, 3D Modeling"
              value={formData.skills}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-actions" style={{ justifyContent: 'center' }}>
            <button type="submit" className="primary-btn" disabled={isLoading} style={{ width: '100%' }}>
              {isLoading ? 'Saving...' : 'Complete Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
