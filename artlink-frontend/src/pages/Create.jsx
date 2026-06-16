import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAuthStore from '../store/authStore';
import CreatePostModal from '../components/post/CreatePostModal';
import './Create.css';

export default function Create() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuthStore();
  const [open, setOpen] = useState(true);

  if (!isLoggedIn) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="emoji">🔐</div>
          <h3>Sign in to create posts</h3>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/login')}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="create-page">
      <CreatePostModal onClose={() => navigate(-1)} />
    </div>
  );
}
