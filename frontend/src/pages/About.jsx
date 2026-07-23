import React from 'react';
import { FaLeaf, FaGithub, FaLinkedin } from 'react-icons/fa';
import { FiTarget, FiGlobe, FiUsers } from 'react-icons/fi';

export default function About() {
  const team = [
    {
      name: "Dr. Elena Rostova",
      role: "Chief Environmental Scientist",
      bio: "Elena specializes in circular resource cycles and waste management policy frameworks.",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
    },
    {
      name: "Marcus Thorne",
      role: "Lead AI Engineer",
      bio: "Marcus designs and optimizes the deep-learning vision models running on our platform.",
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80"
    },
    {
      name: "Sienna Martinez",
      role: "Product & UX Director",
      bio: "Sienna leads the design team, making complex classification pipelines feel fluid and Apple-like.",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80"
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="section-header">
        <h1 className="section-title">About SnapNSort Pro</h1>
        <p className="section-subtitle">Our mission is to translate complex waste regulations into intuitive consumer habits.</p>
      </div>

      <div className="about-grid">
        {/* Left text panel */}
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FaLeaf style={{ color: 'var(--color-primary)' }} /> The Vision
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '20px' }}>
            Sorting trash has become incredibly complex due to localized regulations, composite packaging materials, and lack of visual clarity. 
            SnapNSort Pro removes the guesswork by using advanced device vision recognition models to analyze composition.
          </p>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            By providing instant, actionable recycling metrics, carbon analytics, and creative circular suggestions, we help households and organizations build circular behaviors, ensuring recyclable resources make their way back into raw production streams.
          </p>
        </div>

        {/* Right card panel */}
        <div className="glass-panel" style={{ padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div className="feature-icon-wrapper" style={{ margin: 0, flexShrink: 0 }}>
              <FiTarget />
            </div>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '4px' }}>Target Zero Landfill</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Our models are designed to find circular paths for 100% of household waste items.</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div className="feature-icon-wrapper" style={{ margin: 0, flexShrink: 0 }}>
              <FiGlobe />
            </div>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '4px' }}>Global Carbon Offsets</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Accurately calculating offset metrics to motivate green community practices globally.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Team Section */}
      <section style={{ marginTop: '60px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, textAlign: 'center', marginBottom: '12px' }}>
          Meet the Innovators
        </h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
          A cross-disciplinary team of climate advocates, vision scientists, and interface designers.
        </p>

        <div className="team-grid">
          {team.map((member, idx) => (
            <div key={idx} className="glass-panel team-card">
              <img src={member.avatar} alt={member.name} className="team-avatar" />
              <h3>{member.name}</h3>
              <p>{member.role}</p>
              <span className="team-bio">{member.bio}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
