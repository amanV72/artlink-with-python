import React from 'react';
import { Search, Bell, MessageSquare } from 'lucide-react';
import './TopNav.css';

export default function TopNav() {
  return (
    <header className="topnav">
      <div className="search-container">
        <Search size={18} className="search-icon" />
        <input 
          type="text" 
          placeholder="Search for art or artist" 
          className="search-input"
        />
      </div>
      
      <div className="nav-actions">
        <button className="icon-btn">
          <MessageSquare size={20} />
          <span className="badge">10</span>
        </button>
        <button className="icon-btn">
          <Bell size={20} />
          <span className="badge">5</span>
        </button>
        
        <div className="user-profile-btn">
          <img 
            src="https://i.pravatar.cc/150?img=68" 
            alt="Profile" 
            className="avatar-small"
          />
        </div>
      </div>
    </header>
  );
}
