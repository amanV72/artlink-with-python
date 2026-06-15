import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
import loginBg from '../assets/login-bg.png';
import { userService } from '../services/api';
import './Signup.css';

export default function Signup() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      await userService.registerUser(formData);
      setSuccess('Account created successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      console.error('Signup error', err);
      if (err.response) {
        if (err.response.status === 401 || err.response.status === 403) {
          setError('Access Denied. Did you restart the API Gateway?');
        } else if (err.response.status === 500 || err.response.status === 503) {
          setError('Username or Email is already taken! Please try a different one.');
        } else {
          setError(`Failed to create account (Error ${err.response.status}).`);
        }
      } else {
        setError('Network Error. Is the Gateway running?');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signup-container">
      <div className="login-background"></div>
      
      <div className="login-card glass-panel hover-lift">
        <div className="login-graphic-section">
          <img src={loginBg} alt="ArtLink Welcome" className="login-graphic" />
        </div>
        
        <div className="login-form-section">
          <div className="login-header">
            <div className="brand-logo">ARTLINK</div>
            <button className="lang-selector">
              <Globe size={14} /> EN <span>▾</span>
            </button>
          </div>
          
          <div className="login-content" style={{ maxWidth: '340px' }}>
            <h1 className="welcome-title" style={{fontSize: '28px'}}>Join ArtLink</h1>
            <p className="welcome-subtitle">Create an account to share your art</p>
            
            {error && <div className="error-message" style={{marginBottom: 16}}>{error}</div>}
            {success && <div className="success-message" style={{marginBottom: 16, padding: '12px', background: '#dcfce7', color: '#15803d', borderRadius: '8px', fontSize: '14px', fontWeight: '500'}}>{success}</div>}
            
            <form onSubmit={handleSignup} className="signup-form">
              <div className="name-row">
                <div className="input-group">
                  <input type="text" name="firstName" placeholder="First Name" value={formData.firstName} onChange={handleChange} required />
                </div>
                <div className="input-group">
                  <input type="text" name="lastName" placeholder="Last Name" value={formData.lastName} onChange={handleChange} required />
                </div>
              </div>
              
              <div className="input-group">
                <input type="text" name="username" placeholder="Username" value={formData.username} onChange={handleChange} required />
              </div>
              
              <div className="input-group">
                <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleChange} required />
              </div>
              
              <div className="input-group">
                <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} required />
              </div>
              
              <button type="submit" className="primary-btn" disabled={isLoading} style={{ marginTop: '16px' }}>
                {isLoading ? 'Creating account...' : 'Sign Up'}
              </button>
              
              <div className="signup-prompt">
                Already have an account? <Link to="/login">Log in</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
