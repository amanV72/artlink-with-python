import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { postService, mediaService } from '../services/api';
import './Create.css';

export default function Create() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const removeImage = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an image to upload.');
      return;
    }
    
    setIsSubmitting(true);
    setError('');

    try {
      // 1. Upload media
      const mediaResponse = await mediaService.uploadMedia(file);
      // Ensure we get the URL back. Assuming API returns { url: "..." } or the url as a string
      const mediaUrl = mediaResponse.data.url || mediaResponse.data;

      // 2. Create Post
      const tagList = tags.split(',').map(t => t.trim()).filter(t => t);
      
      const postData = {
        caption,
        tags: tagList,
        mediaDto: [
          {
            mediaType: 'IMAGE',
            mediaUrl: mediaUrl,
            mimeType: file.type,
            size: file.size
          }
        ]
      };

      await postService.createPost(postData);
      
      // Redirect to home feed
      navigate('/');
    } catch (err) {
      console.error(err);
      setError('Failed to create post. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="create-container">
      <div className="create-card glass-panel">
        <h2 className="create-title">Create New Post</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="create-form">
          <div className="image-upload-section">
            {!preview ? (
              <label className="upload-placeholder hover-lift">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="hidden-input"
                />
                <div className="upload-icon-box">
                  <ImageIcon size={32} />
                  <span className="upload-text">Click to browse or drag image here</span>
                </div>
              </label>
            ) : (
              <div className="preview-container">
                <img src={preview} alt="Preview" className="image-preview" />
                <button type="button" onClick={removeImage} className="remove-btn">
                  <X size={20} />
                </button>
              </div>
            )}
          </div>
          
          <div className="input-group">
            <label>Caption</label>
            <textarea 
              placeholder="Write a caption for your art..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              required
            />
          </div>
          
          <div className="input-group">
            <label>Tags (comma separated)</label>
            <input 
              type="text" 
              placeholder="e.g. digitalart, painting, landscape"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
          
          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={() => navigate('/')}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isSubmitting || !file}
            >
              {isSubmitting ? (
                <>
                  <Upload size={16} className="spinning" /> Uploading...
                </>
              ) : (
                'Share Post'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
