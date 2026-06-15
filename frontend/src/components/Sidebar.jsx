import React from 'react';
import { Home, Compass, PlusSquare, User, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">ARTLINK</div>
      
      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Home size={20} />
          <span>Home</span>
        </NavLink>
        
        <NavLink to="/explore" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Compass size={20} />
          <span>Explore</span>
        </NavLink>
        
        <NavLink to="/create" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <PlusSquare size={20} />
          <span>Create</span>
        </NavLink>
        
        <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <User size={20} />
          <span>Profile</span>
        </NavLink>
      </nav>

      <div className="sidebar-section">
        <h3 className="section-title">
          <Users size={16} /> Your Community
        </h3>
        <ul className="community-list">
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community 1</span>
            <div className="notification-dot"></div>
          </li>
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community xyz..</span>
          </li>
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community 2</span>
            <div className="notification-dot"></div>
          </li>
        </ul>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">Suggested Community</h3>
        <ul className="community-list">
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community 1</span>
          </li>
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community 2</span>
          </li>
          <li className="community-item">
            <div className="community-avatar"></div>
            <span>Community 3</span>
          </li>
        </ul>
      </div>
    </aside>
  );
}
