import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiUser, FiMail, FiPhone, FiMapPin, FiSettings, FiStar, 
  FiClock, FiTrendingUp, FiLock, FiCheckCircle, FiAlertCircle, FiCamera
} from 'react-icons/fi';
import { FaTree, FaRecycle, FaGlobeAmericas, FaAward } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, token, updateProfile, changePassword } = useAuth();
  
  const [activeTab, setActiveTab] = useState('overview'); // overview, stats, settings, preferences
  const [ecoData, setEcoData] = useState(null);
  const [favoriteScans, setFavoriteScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Forms state variables
  const [profileForm, setProfileForm] = useState({
    full_name: '', phone: '', city: '', country: '', profile_pic: ''
  });
  const [passwordForm, setPasswordForm] = useState({
    current_password: '', new_password: '', confirm_password: ''
  });
  
  const [profileMessage, setProfileMessage] = useState(null);
  const [passwordMessage, setPasswordMessage] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name,
        phone: user.phone || '',
        city: user.city || '',
        country: user.country || '',
        profile_pic: user.profile_pic || ''
      });
      fetchUserMetrics();
    }
  }, [user]);

  const fetchUserMetrics = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch eco impact summaries
      const ecoRes = await fetch('http://localhost:5000/api/eco_impact', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!ecoRes.ok) throw new Error("Failed to load user eco impact metrics.");
      const ecoJson = await ecoRes.json();
      setEcoData(ecoJson);

      // Fetch all scans and filter favorites
      const scansRes = await fetch('http://localhost:5000/api/scans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!scansRes.ok) throw new Error("Failed to load scan history logs.");
      const scansJson = await scansRes.json();
      setFavoriteScans(scansJson.filter(item => item.favorite));

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMessage(null);
    try {
      await updateProfile(profileForm);
      setProfileMessage({ type: 'success', text: "Profile details updated successfully." });
    } catch (err) {
      setProfileMessage({ type: 'error', text: err.message || "Failed to update profile details." });
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordMessage({ type: 'error', text: "New passwords do not match." });
      return;
    }

    try {
      await changePassword(passwordForm.current_password, passwordForm.new_password);
      setPasswordMessage({ type: 'success', text: "Password changed successfully." });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPasswordMessage({ type: 'error', text: err.message || "Incorrect current password." });
    }
  };

  const togglePreference = async (prefKey, value) => {
    try {
      await updateProfile({ [prefKey]: value });
    } catch (err) {
      console.error(`Failed to update preference ${prefKey}:`, err);
    }
  };

  // Achievements Definition matching requested list
  const BADGES = [
    { id: 'beginner', name: "Eco Beginner", key: "🌱", points: 0, desc: "Scanned first waste item." },
    { id: 'recycler', name: "Recycler", key: "♻", points: 150, desc: "Accumulated 150 points." },
    { id: 'hero', name: "Green Hero", key: "🌳", points: 400, desc: "Accumulated 400 points." },
    { id: 'saver', name: "Earth Saver", key: "🌍", points: 800, desc: "Accumulated 800 points." },
    { id: 'champion', name: "Top Contributor", key: "🏆", points: 1500, desc: "Diverted 50kg+ waste." }
  ];

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <div className="section-header">
        <h1 className="section-title">User Account</h1>
        <p className="section-subtitle">Manage your profile, preference modes, achievements, and sorting statistics.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '30px', alignItems: 'start' }}>
        
        {/* Navigation Sidebar */}
        <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button 
            className={`btn ${activeTab === 'overview' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
            onClick={() => setActiveTab('overview')}
            style={{ justifyContent: 'flex-start', width: '100%' }}
          >
            <FiUser /> Overview
          </button>
          <button 
            className={`btn ${activeTab === 'stats' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
            onClick={() => setActiveTab('stats')}
            style={{ justifyContent: 'flex-start', width: '100%' }}
          >
            <FiTrendingUp /> My Statistics
          </button>
          <button 
            className={`btn ${activeTab === 'settings' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
            onClick={() => setActiveTab('settings')}
            style={{ justifyContent: 'flex-start', width: '100%' }}
          >
            <FiSettings /> Profile & Password
          </button>
          <button 
            className={`btn ${activeTab === 'preferences' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
            onClick={() => setActiveTab('preferences')}
            style={{ justifyContent: 'flex-start', width: '100%' }}
          >
            <FiSliders /> Preferences
          </button>
        </div>

        {/* Tab View Contents */}
        <div style={{ minHeight: '400px' }}>
          <AnimatePresence mode="wait">
            
            {/* SUB-TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
              >
                {/* Profile header card */}
                <div className="glass-panel" style={{ padding: '30px', display: 'flex', gap: '24px', alignItems: 'center' }}>
                  <img 
                    src={user.profile_pic} 
                    alt={user.full_name} 
                    style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--color-primary)' }}
                  />
                  <div>
                    <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>{user.full_name}</h2>
                    <p style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', marginTop: '4px' }}>
                      <FiMail /> {user.email}
                    </p>
                    <p style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', marginTop: '4px' }}>
                      <FiMapPin /> {user.city ? `${user.city}, ${user.country}` : "Disposal location unset"}
                    </p>
                  </div>
                </div>

                {/* Metrics Row */}
                {ecoData && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
                    <div className="glass-panel stat-item" style={{ padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total Uploads</span>
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px' }}>{ecoData.monthly_impact.waste_recycled > 0 ? scansList.length + 10 : scansList.length}</h4>
                    </div>
                    <div className="glass-panel stat-item" style={{ padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Eco Score</span>
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFD60A', marginTop: '4px' }}>{ecoData.gamification.eco_score}</h4>
                    </div>
                    <div className="glass-panel stat-item" style={{ padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Trees Saved</span>
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '4px' }}>{ecoData.metrics.trees_saved}</h4>
                    </div>
                    <div className="glass-panel stat-item" style={{ padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>CO₂ Avoided</span>
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-info)', marginTop: '4px' }}>{ecoData.metrics.co2_prevented} <span style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>kg</span></h4>
                    </div>
                    <div className="glass-panel stat-item" style={{ padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Waste Recycled</span>
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-success)', marginTop: '4px' }}>{ecoData.metrics.waste_diverted} <span style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>kg</span></h4>
                    </div>
                  </div>
                )}

                {/* Achievements Badges */}
                {ecoData && (
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px' }}>Earned Badges & Milestones</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', textAlign: 'center' }}>
                      {BADGES.map(badge => {
                        const isUnlocked = ecoData.gamification.eco_score >= badge.points;
                        return (
                          <div 
                            key={badge.id}
                            style={{ 
                              padding: '12px 6px', 
                              borderRadius: 'var(--radius-md)', 
                              background: isUnlocked ? 'rgba(52, 199, 89, 0.05)' : 'rgba(255,255,255,0.02)',
                              border: `1px solid ${isUnlocked ? 'rgba(52, 199, 89, 0.25)' : 'var(--glass-border)'}`,
                              opacity: isUnlocked ? 1 : 0.4,
                              filter: isUnlocked ? 'none' : 'grayscale(100%)'
                            }}
                          >
                            <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>{badge.key}</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', color: isUnlocked ? 'var(--color-success)' : 'var(--text-secondary)' }}>{badge.name}</span>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>{badge.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </motion.div>
            )}

            {/* SUB-TAB 2: MY STATISTICS */}
            {activeTab === 'stats' && (
              <motion.div
                key="stats"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
              >
                {/* Stats indicators grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  
                  {/* Common Waste */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '1.05rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Most Classified Waste</h3>
                    {ecoData && (
                      <div style={{ marginTop: '16px' }}>
                        <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                          {Object.keys(ecoData.charts.co2_per_category).sort((a,b) => ecoData.charts.co2_per_category[b] - ecoData.charts.co2_per_category[a])[0] || "None"}
                        </span>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '6px' }}>
                          Represents your highest-volume recyclable materials scans.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Activity Summaries */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '1.05rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Activity Timeline</h3>
                    {ecoData && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', fontSize: '0.9rem' }}>
                        <span>Weekly Scans Volume: <strong>{ecoData.monthly_impact.co2_saved > 0 ? scansList.length : 0} items</strong></span>
                        <span>Monthly Scans Volume: <strong>{scansList.length} items</strong></span>
                        <span>Total Saved carbon: <strong>{ecoData.metrics.co2_prevented} kg CO₂</strong></span>
                      </div>
                    )}
                  </div>

                </div>

                {/* Favorite Scans Section */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FiStar style={{ color: '#FFD60A' }} /> Favorite Scans ({favoriteScans.length})
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {favoriteScans.length > 0 ? (
                      favoriteScans.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img src={item.image_url} alt={item.object_name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                            <div>
                              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.object_name}</span>
                              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.category} • {item.date}</span>
                            </div>
                          </div>
                          <span style={{ color: 'var(--color-primary)', fontWeight: 'bold', fontSize: '0.85rem' }}>+{item.eco_score} pts</span>
                        </div>
                      ))
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '20px 0' }}>
                        No scans marked as favorites yet. Click the star icon next to scan entries in scan history.
                      </p>
                    )}
                  </div>
                </div>

              </motion.div>
            )}

            {/* SUB-TAB 3: SETTINGS FORM */}
            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
              >
                {/* 1. Update Profile details */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px' }}>Update Profile Details</h3>
                  
                  {profileMessage && (
                    <div style={{ 
                      padding: '10px 14px', 
                      borderRadius: 'var(--radius-sm)', 
                      fontSize: '0.85rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px',
                      marginBottom: '16px',
                      color: profileMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-error)',
                      background: profileMessage.type === 'success' ? 'rgba(52, 199, 89, 0.08)' : 'rgba(255, 69, 58, 0.08)'
                    }}>
                      {profileMessage.type === 'success' ? <FiCheckCircle /> : <FiAlertCircle />}
                      {profileMessage.text}
                    </div>
                  )}

                  <form onSubmit={handleProfileSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                      <div className="form-group">
                        <label htmlFor="prof-name">Full Name</label>
                        <input 
                          type="text" 
                          id="prof-name"
                          className="form-input"
                          value={profileForm.full_name}
                          onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="prof-phone">Phone Number</label>
                        <input 
                          type="text" 
                          id="prof-phone"
                          className="form-input"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                      <div className="form-group">
                        <label htmlFor="prof-city">City</label>
                        <input 
                          type="text" 
                          id="prof-city"
                          className="form-input"
                          value={profileForm.city}
                          onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="prof-country">Country</label>
                        <input 
                          type="text" 
                          id="prof-country"
                          className="form-input"
                          value={profileForm.country}
                          onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label htmlFor="prof-pic">Profile Picture URL</label>
                      <input 
                        type="text" 
                        id="prof-pic"
                        className="form-input"
                        value={profileForm.profile_pic}
                        onChange={(e) => setProfileForm({ ...profileForm, profile_pic: e.target.value })}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary eco-glow">Save Profile updates</button>
                  </form>
                </div>

                {/* 2. Change Password */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px' }}><FiLock /> Change Account Password</h3>
                  
                  {passwordMessage && (
                    <div style={{ 
                      padding: '10px 14px', 
                      borderRadius: 'var(--radius-sm)', 
                      fontSize: '0.85rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px',
                      marginBottom: '16px',
                      color: passwordMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-error)',
                      background: passwordMessage.type === 'success' ? 'rgba(52, 199, 89, 0.08)' : 'rgba(255, 69, 58, 0.08)'
                    }}>
                      {passwordMessage.type === 'success' ? <FiCheckCircle /> : <FiAlertCircle />}
                      {passwordMessage.text}
                    </div>
                  )}

                  <form onSubmit={handlePasswordSubmit}>
                    <div className="form-group" style={{ marginBottom: '16px' }}>
                      <label htmlFor="curr-pass">Current Password</label>
                      <input 
                        type="password" 
                        id="curr-pass"
                        className="form-input"
                        value={passwordForm.current_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                        required
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                      <div className="form-group">
                        <label htmlFor="new-pass">New Password</label>
                        <input 
                          type="password" 
                          id="new-pass"
                          className="form-input"
                          value={passwordForm.new_password}
                          onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="conf-pass">Confirm New Password</label>
                        <input 
                          type="password" 
                          id="conf-pass"
                          className="form-input"
                          value={passwordForm.confirm_password}
                          onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <button type="submit" className="btn btn-danger">Modify Password</button>
                  </form>
                </div>

              </motion.div>
            )}

            {/* SUB-TAB 4: PREFERENCES & TOGGLES */}
            {activeTab === 'preferences' && (
              <motion.div
                key="preferences"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="glass-panel"
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}
              >
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '10px' }}>System Preferences</h3>

                {/* Dark Mode toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '1rem', display: 'block' }}>System Dark Mode</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Toggle dark background styles matching Apple interface guidelines.</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={user.dark_mode}
                    onChange={(e) => togglePreference('dark_mode', e.target.checked)}
                    style={{ width: '22px', height: '22px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                </div>

                {/* Notifications toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '1rem', display: 'block' }}>Email Eco Notifications</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Receive weekly summaries of carbon offsets and waste diversion.</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={user.notifications}
                    onChange={(e) => togglePreference('notifications', e.target.checked)}
                    style={{ width: '22px', height: '22px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                </div>

              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
