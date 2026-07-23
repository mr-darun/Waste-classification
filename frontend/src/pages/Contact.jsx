import React, { useState } from 'react';
import { FiMail, FiPhone, FiMapPin, FiSend, FiCheckCircle } from 'react-icons/fi';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    
    // Simulate submission
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ name: '', email: '', message: '' });
    }, 4000);
  };

  return (
    <div className="page-wrapper">
      <div className="section-header">
        <h1 className="section-title">Contact Support</h1>
        <p className="section-subtitle">Have feature suggestions or model inquiries? Get in touch with our operations team.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '40px', marginTop: '30px' }}>
        
        {/* Contact Info Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="feature-icon-wrapper" style={{ margin: 0, width: '48px', height: '48px' }}>
              <FiMail />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Email Us</span>
              <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>support@snapnsortpro.org</p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="feature-icon-wrapper" style={{ margin: 0, width: '48px', height: '48px' }}>
              <FiPhone />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Call Center</span>
              <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>+1 (800) 555-ECO-SORT</p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="feature-icon-wrapper" style={{ margin: 0, width: '48px', height: '48px' }}>
              <FiMapPin />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Global Headquarters</span>
              <p style={{ fontWeight: 600, fontSize: '0.85rem', lineHeight: '1.4' }}>
                One Apple Park Way<br />Cupertino, CA 95014
              </p>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="glass-panel" style={{ padding: '40px' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '40px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <FiCheckCircle size={54} style={{ color: 'var(--color-primary)' }} />
              <h3>Message Dispatched</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '320px' }}>
                Thank you for reaching out. An environmental support agent will verify your request shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="contact-name">Full Name</label>
                <input 
                  type="text" 
                  id="contact-name" 
                  className="form-input" 
                  placeholder="Steve Jobs"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="contact-email">Email Address</label>
                <input 
                  type="email" 
                  id="contact-email" 
                  className="form-input" 
                  placeholder="steve@apple.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label htmlFor="contact-message">Your Message</label>
                <textarea 
                  id="contact-message" 
                  className="form-input" 
                  rows="5" 
                  placeholder="Tell us what you'd like to ask or share..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  style={{ resize: 'none' }}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary eco-glow" style={{ width: '100%' }}>
                Send Message <FiSend />
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
