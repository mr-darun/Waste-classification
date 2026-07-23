import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiArrowRight, FiAlertCircle } from 'react-icons/fi';
import { FaLeaf } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password, rememberMe);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || "Invalid credentials. Please verify your email and password.");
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
          <h2>Welcome Back</h2>
          <p>Login to log your scans and track carbon footprints.</p>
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
            <label htmlFor="login-email">Email Address</label>
            <input 
              type="email" 
              id="login-email" 
              className="form-input" 
              placeholder="name@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ width: '100%' }}
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="login-password">Password</label>
              <a href="#reset" style={{ fontSize: '0.8rem', color: 'var(--text-link)' }}>Forgot password?</a>
            </div>
            <input 
              type="password" 
              id="login-password" 
              className="form-input" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group form-checkbox" style={{ marginBottom: '24px' }}>
            <input 
              type="checkbox" 
              id="login-remember" 
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <label htmlFor="login-remember" style={{ fontSize: '0.85rem', fontWeight: 'normal' }}>
              Remember me on this browser
            </label>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary eco-glow" style={{ width: '100%' }}>
            {loading ? "Verifying..." : "Login"} <FiArrowRight />
          </button>
        </form>

        <p className="auth-footer-text">
          Don't have an account? <Link to="/register">Create one now</Link>
        </p>

      </div>
    </div>
  );
}
