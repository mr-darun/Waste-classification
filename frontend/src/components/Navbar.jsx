import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { FiMenu, FiX, FiUser, FiLogOut, FiSettings } from 'react-icons/fi';
import { FaLeaf } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();

  const toggleMenu = () => setIsOpen(!isOpen);
  const toggleDropdown = () => setShowDropdown(!showDropdown);

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
    setIsOpen(false);
    navigate('/');
  };

  // Only logged in users can see Dashboard, History, and Analytics links
  const navLinks = user 
    ? [
        { path: '/', label: 'Home' },
        { path: '/dashboard', label: 'Dashboard' },
        { path: '/history', label: 'History' },
        { path: '/analytics', label: 'Analytics' },
        { path: '/about', label: 'About' },
        { path: '/contact', label: 'Contact' },
      ]
    : [
        { path: '/', label: 'Home' },
        { path: '/about', label: 'About' },
        { path: '/contact', label: 'Contact' },
      ];

  return (
    <nav className="navbar-container glass-panel">
      <Link to="/" className="nav-brand" onClick={() => setIsOpen(false)}>
        <FaLeaf />
        <span>SnapNSort <span className="eco-gradient-text">Pro</span></span>
      </Link>

      {/* Desktop Links */}
      <div className="nav-links">
        {navLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
      </div>

      {/* Desktop Auth drop down menu */}
      <div className="nav-auth" style={{ position: 'relative' }}>
        {user ? (
          <div 
            onMouseEnter={() => setShowDropdown(true)}
            onMouseLeave={() => setShowDropdown(false)}
            style={{ display: 'flex', alignItems: 'center', height: '100%' }}
          >
            <button 
              onClick={toggleDropdown}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <img 
                src={user.profile_pic} 
                alt={user.full_name} 
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--color-primary)'
                }}
              />
              <span style={{ fontSize: '0.9rem' }}>{user.full_name.split(' ')[0]}</span>
            </button>

            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className="glass-panel"
                  style={{
                    position: 'absolute',
                    top: '50px',
                    right: 0,
                    width: '180px',
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    zIndex: 2000
                  }}
                >
                  <Link 
                    to="/profile" 
                    className="btn btn-secondary" 
                    onClick={() => setShowDropdown(false)}
                    style={{ justifyContent: 'flex-start', padding: '8px 12px', fontSize: '0.85rem' }}
                  >
                    <FiSettings /> Profile & Settings
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="btn btn-danger" 
                    style={{ justifyContent: 'flex-start', padding: '8px 12px', fontSize: '0.85rem', width: '100%' }}
                  >
                    <FiLogOut /> Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary">
              <FiUser /> Login
            </Link>
            <Link to="/register" className="btn btn-primary eco-glow">
              Register
            </Link>
          </>
        )}
      </div>

      {/* Mobile Hamburger menu */}
      <div className="menu-toggle" onClick={toggleMenu}>
        {isOpen ? <FiX /> : <FiMenu />}
      </div>

      {/* Mobile menu panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="mobile-menu glass-panel"
          >
            <div className="mobile-menu-links">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setIsOpen(false)}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            <div className="mobile-menu-auth">
              {user ? (
                <>
                  <Link 
                    to="/profile" 
                    className="btn btn-secondary" 
                    onClick={() => setIsOpen(false)}
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <FiSettings /> Profile & Settings
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="btn btn-danger" 
                    style={{ justifyContent: 'flex-start', width: '100%' }}
                  >
                    <FiLogOut /> Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary" onClick={() => setIsOpen(false)}>
                    <FiUser /> Login
                  </Link>
                  <Link to="/register" className="btn btn-primary" onClick={() => setIsOpen(false)}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
