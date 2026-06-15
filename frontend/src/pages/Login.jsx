import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import { login } from '../services/api';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      await login(email, password);
      setIsLoading(false);
      navigate('/');
    } catch (err) {
      console.error('Login error', err);
      setError('Invalid email or password');
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      {/* Background with abstract dark shapes */}
      <div className="login-background"></div>
      
      <div className="login-card glass-panel hover-lift">
        {/* Left Side: Art Graphic */}
        <div className="login-graphic-section">
          <img src={loginBg} alt="ArtLink Welcome" className="login-graphic" />
        </div>
        
        {/* Right Side: Form */}
        <div className="login-form-section">
          <div className="login-header">
            <div className="brand-logo">ARTLINK</div>
            <button className="lang-selector">
              <Globe size={14} /> EN <span>▾</span>
            </button>
          </div>
          
          <div className="login-content">
            <h1 className="welcome-title">Hi Artist!</h1>
            <p className="welcome-subtitle">Welcome to ArtLink</p>
            
            {error && <div className="error-message" style={{marginBottom: 16}}>{error}</div>}
            
            <form onSubmit={handleLogin} className="login-form">
              <div className="input-group">
                <input 
                  type="text" 
                  placeholder="Username" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="input-group">
                <input 
                  type="password" 
                  placeholder="Password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              
              <div className="forgot-password">
                <a href="#">Forget password?</a>
              </div>
              
              <div className="divider">
                <span>or</span>
              </div>
              
              <button type="button" className="google-btn">
                <span>Login with Google</span>
              </button>
              
              <button type="submit" className="primary-btn" disabled={isLoading}>
                {isLoading ? 'Logging in...' : 'Login'}
              </button>
              
              <div className="signup-prompt">
                Don't have an account? <Link to="/signup">Sign up</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
