import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUploadCloud, FiShield, FiTrendingUp, FiArrowRight, FiActivity } from 'react-icons/fi';
import { FaLeaf, FaGlobeAmericas, FaRecycle } from 'react-icons/fa';

export default function Home() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
    }
  };

  const cardHoverVariants = {
    hover: {
      y: -8,
      borderColor: 'var(--glass-border-hover)',
      boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), 0 0 15px rgba(16, 185, 129, 0.1)'
    }
  };

  const features = [
    {
      icon: <FiUploadCloud />,
      title: "Instant Scan & Sort",
      desc: "Drag, drop, or take a photo. Our advanced classification engine identifies the item, composition materials, and category in milliseconds."
    },
    {
      icon: <FaRecycle />,
      title: "Actionable Disposal Guides",
      desc: "Get precise instructions on clean-up, correct recycling bins, and alternative reuse suggestions to maximize circular resource usage."
    },
    {
      icon: <FiTrendingUp />,
      title: "Carbon Impact Logging",
      desc: "Every item you scan and sort translates to concrete carbon savings. Track your environmental contribution in real-time."
    }
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="page-wrapper"
    >
      {/* Hero Section */}
      <section className="hero-container">
        <motion.div variants={itemVariants} className="hero-pill">
          <FaLeaf /> Introducing SnapNSort Pro 1.0
        </motion.div>
        
        <motion.h1 variants={itemVariants} className="hero-title">
          Smart Waste Classification. <br />
          <span className="eco-gradient-text">Zero Guesswork.</span>
        </motion.h1>

        <motion.p variants={itemVariants} className="hero-subtitle">
          An Apple-inspired environmental platform designed to identify, categorize, and track household waste. 
          Maximize your recycling output and reduce your carbon footprint instantly.
        </motion.p>

        <motion.div variants={itemVariants} className="hero-actions">
          <Link to="/dashboard" className="btn btn-primary eco-glow">
            Start Sorting Now <FiArrowRight />
          </Link>
          <Link to="/about" className="btn btn-secondary">
            Learn More
          </Link>
        </motion.div>
      </section>

      {/* Statistics Highlights Section */}
      <motion.section variants={itemVariants} style={{ margin: '40px 0 80px 0' }}>
        <div className="glass-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', padding: '40px', gap: '30px', textAlign: 'center' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--color-primary)' }}>98.7%</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>AI Sorting Precision</p>
          </div>
          <div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>12,840 kg</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>Carbon Emissions Saved</p>
          </div>
          <div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>84,200+</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>Items Sorted Globally</p>
          </div>
        </div>
      </motion.section>

      {/* Features Section */}
      <section className="features-section">
        <div className="section-header">
          <motion.h2 variants={itemVariants} className="section-title">Engineered for a Greener Tomorrow</motion.h2>
          <motion.p variants={itemVariants} className="section-subtitle">A high-fidelity layout with advanced features designed for seamless everyday classification.</motion.p>
        </div>

        <div className="features-grid">
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              whileHover="hover"
              custom={idx}
              className="feature-card glass-panel"
              style={{ position: 'relative', overflow: 'hidden' }}
            >
              {/* Card hover anims using framer-motion */}
              <motion.div 
                variants={cardHoverVariants}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '1px solid transparent', borderRadius: 'inherit', pointerEvents: 'none' }}
              />
              <div className="feature-icon-wrapper">
                {feature.icon}
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
