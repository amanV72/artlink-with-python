import React, { useState, useEffect } from 'react';
import { postService } from '../services/api';
import './Explore.css';

export default function Explore() {
  const [explorePosts, setExplorePosts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  
  const categories = [
    'All', 'Dance', 'Singing/Rap', 'Visual Art', 'Digital Art', 'Literature', 'Media Art'
  ];

  useEffect(() => {
    const fetchExplore = async () => {
      try {
        const query = activeCategory === 'All' ? '' : activeCategory;
        const res = await postService.getExplore(query);
        setExplorePosts(res.data);
      } catch (err) {
        console.error('Failed to load explore feed', err);
      }
    };
    fetchExplore();
  }, [activeCategory]);

  return (
    <div className="explore-container">
      <div className="category-chips">
        {categories.map((cat, idx) => (
          <button 
            key={idx} 
            className={`chip ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="explore-grid">
        {explorePosts.map((post, index) => {
          // Calculate random size class for masonry effect based on index
          const sizeClasses = ['medium', 'tall', 'wide', 'large', 'small'];
          const size = sizeClasses[index % sizeClasses.length];
          const mediaUrl = post.media?.[0]?.url;

          if (!mediaUrl) return null;

          return (
            <div key={post.postId} className={`masonry-item ${size}`}>
              <img src={mediaUrl} alt="Explore content" />
              <div className="text-post" style={{ position: 'absolute', bottom: 0, background: 'rgba(0,0,0,0.5)', width: '100%', height: 'auto', padding: '10px' }}>
                <div className="text-author" style={{ color: 'white' }}>{post.caption}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
