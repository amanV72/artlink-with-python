import React from 'react';
import './RightSidebar.css';

export default function RightSidebar() {
  const suggestedUsers = [
    { id: 1, name: 'User_@63', avatar: 'https://i.pravatar.cc/150?img=11' },
    { id: 2, name: 'User_@63', avatar: 'https://i.pravatar.cc/150?img=12' },
    { id: 3, name: 'User_@63', avatar: 'https://i.pravatar.cc/150?img=13' },
    { id: 4, name: 'User_@63', avatar: 'https://i.pravatar.cc/150?img=14' },
    { id: 5, name: 'User_@63', avatar: 'https://i.pravatar.cc/150?img=15' },
  ];

  return (
    <aside className="right-sidebar">
      <div className="suggested-box">
        <h3 className="suggested-title">Suggested for you</h3>
        <ul className="suggested-list">
          {suggestedUsers.map(user => (
            <li key={user.id} className="suggested-item">
              <div className="suggested-avatar">
                <img src={user.avatar} alt={user.name} />
              </div>
              <span className="suggested-name">{user.name}</span>
              <button className="follow-btn">Follow</button>
            </li>
          ))}
        </ul>
        <button className="see-more-btn">See more</button>
      </div>

      <div className="sidebar-footer">
        <p>About . Help . API . Privacy . Terms . Locations . Language</p>
        <p>© 2026 ArtLink</p>
      </div>
    </aside>
  );
}
