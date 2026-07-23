import React from 'react';
import { Link } from 'react-router-dom';
import { FaLeaf, FaGithub, FaTwitter, FaLinkedin } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="footer-container">
      <div className="footer-grid">
        <div className="footer-info">
          <Link to="/" className="footer-brand">
            <FaLeaf />
            <span>SnapNSort <span className="eco-gradient-text">Pro</span></span>
          </Link>
          <p className="footer-desc">
            Empowering individuals and organizations to sort waste effectively using intelligent vision recognition. 
            Designed with carbon tracking to maximize recycling and environmental preservation.
          </p>
        </div>

        <div className="footer-col">
          <h4>Platform</h4>
          <ul className="footer-links">
            <li><Link to="/dashboard">Dashboard</Link></li>
            <li><Link to="/history">Scan History</Link></li>
            <li><Link to="/analytics">Carbon Analytics</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Company</h4>
          <ul className="footer-links">
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact Support</Link></li>
            <li><a href="#privacy">Privacy Policy</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Connect</h4>
          <ul className="footer-links" style={{ flexDirection: 'row', gap: '16px' }}>
            <li><a href="#twitter" aria-label="Twitter"><FaTwitter size={20} /></a></li>
            <li><a href="#github" aria-label="GitHub"><FaGithub size={20} /></a></li>
            <li><a href="#linkedin" aria-label="LinkedIn"><FaLinkedin size={20} /></a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} SnapNSort Pro. All rights reserved.</p>
        <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          Made with <span style={{ color: 'var(--color-primary)' }}>♥</span> for a cleaner planet.
        </p>
      </div>
    </footer>
  );
}
