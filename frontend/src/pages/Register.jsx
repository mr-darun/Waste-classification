import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiArrowRight, FiAlertCircle } from 'react-icons/fi';
import { FaLeaf } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password, fullName);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || "Failed to create user account. Email might be in use.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-panel auth-container">
        
        <div className="auth-header">
          <div className="feature-icon-wrapper" style={{ margin: '0 auto 16px auto', width: '50px', height: '50px' }}>
            <FaLeaf />
          </div>
          <h2>Join SnapNSort Pro</h2>
          <p>Create an account to start carbon tracking.</p>
        </div>

        {error && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            color: 'var(--color-error)', 
            marginBottom: '16px', 
            fontSize: '0.9rem',
            background: 'rgba(255, 69, 58, 0.08)',
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)'
          }}>
            <FiAlertCircle /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input 
              type="text" 
              id="reg-name" 
              className="form-input" 
              placeholder="Steve Wozniak"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input 
              type="email" 
              id="reg-email" 
              className="form-input" 
              placeholder="woz@apple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input 
              type="password" 
              id="reg-password" 
              className="form-input" 
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group form-checkbox" style={{ marginBottom: '24px' }}>
            <input type="checkbox" id="reg-terms" required />
            <label htmlFor="reg-terms" style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>
              I agree to the Terms of Service & Privacy Policy
            </label>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary eco-glow" style={{ width: '100%' }}>
            {loading ? "Creating Account..." : "Register Account"} <FiArrowRight />
          </button>
        </form>

        <p className="auth-footer-text">
          Already have an account? <Link to="/login">Login instead</Link>
        </p>

      </div>
    </div>
  );
}
