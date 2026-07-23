import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiCloud, FiDroplet, FiZap, FiTrash2, FiAward, FiActivity, FiShield, 
  FiFileText, FiDownload, FiSearch, FiSliders, FiClock, FiCheckCircle, 
  FiAlertTriangle, FiRefreshCw, FiBookOpen, FiStar, FiChevronRight, FiGrid, FiList
} from 'react-icons/fi';
import { FaTree, FaRecycle, FaGlobeAmericas, FaAward } from 'react-icons/fa';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import { useAuth } from '../context/AuthContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

// Register ChartJS
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

function AnimatedCounter({ value }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseFloat(value);
    if (isNaN(end) || end === 0) {
      setCount(value);
      return;
    }
    
    const duration = 1000; // ms
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = end / steps;
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        if (value.toString().includes('.')) {
          // Adjust decimal places dynamically based on size
          const decimals = value < 1 ? 3 : (value < 100 ? 2 : 1);
          setCount(parseFloat(start.toFixed(decimals)));
        } else {
          setCount(Math.floor(start));
        }
      }
    }, stepTime);
    
    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}</span>;
}

export default function Analytics() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('impact'); // impact, ledger
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // APIs state variables
  const [ecoData, setEcoData] = useState(null);
  const [scansList, setScansList] = useState([]);

  // Search & Filter state variables
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDate, setFilterDate] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const ecoRes = await fetch('http://localhost:5000/api/eco_impact', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!ecoRes.ok) throw new Error("Failed to load environmental coefficients stats.");
      const ecoJson = await ecoRes.json();
      setEcoData(ecoJson);

      const scansRes = await fetch('http://localhost:5000/api/scans', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!scansRes.ok) throw new Error("Failed to load scans activity ledger.");
      const scansJson = await scansRes.json();
      setScansList(scansJson);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to establish connection to Flask backend database.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (scansList.length === 0) return;
    const headers = ["ID", "Waste Name", "Category", "Confidence (%)", "Recyclable", "Date", "Time", "Status"];
    const rows = scansList.map(item => [
      item.id,
      `"${item.object_name}"`,
      item.category,
      item.confidence,
      item.recyclable ? "Yes" : "No",
      item.date,
      item.time,
      item.status
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "snapnsort_environmental_impact.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const getProcessedScans = () => {
    let list = [...scansList];
    if (searchTerm) {
      list = list.filter(item => item.object_name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (filterCategory !== 'All') {
      list = list.filter(item => item.category === filterCategory);
    }
    if (filterDate) {
      list = list.filter(item => item.date === filterDate);
    }
    list.sort((a, b) => {
      if (sortBy === 'newest') return b.id - a.id;
      if (sortBy === 'oldest') return a.id - b.id;
      if (sortBy === 'confidence-high') return b.confidence - a.confidence;
      if (sortBy === 'confidence-low') return a.confidence - b.confidence;
      return 0;
    });
    return list;
  };

  // Achievements Definition mapping points thresholds
  const BADGES = [
    { id: 'beginner', name: "Eco Beginner", key: "🌱", points: 0, desc: "Log your first sorted item." },
    { id: 'recycler', name: "Recycler", key: "♻", points: 150, desc: "Successfully recycle 3 items." },
    { id: 'saver', name: "Earth Saver", key: "🌍", points: 400, desc: "Prevent 10kg of CO2 emissions." },
    { id: 'hero', name: "Green Hero", key: "🌳", points: 800, desc: "Offset water usage of manufacturing." },
    { id: 'champion', name: "Sust. Champion", key: "🏆", points: 1500, desc: "Divert 50kg of plastic from landfill." }
  ];

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '30px', padding: '100px 24px' }}>
        <div className="skeleton skeleton-title" />
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '30px' }}>
          <div className="skeleton" style={{ height: '150px' }} />
          <div className="skeleton" style={{ height: '150px' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          <div className="skeleton" style={{ height: '120px' }} />
          <div className="skeleton" style={{ height: '120px' }} />
          <div className="skeleton" style={{ height: '120px' }} />
          <div className="skeleton" style={{ height: '120px' }} />
        </div>
      </div>
    );
  }

  if (error || !ecoData) {
    return (
      <div className="page-wrapper" style={{ textAlign: 'center', padding: '100px 24px' }}>
        <div className="glass-panel" style={{ padding: '60px', border: '1px solid var(--color-error)' }}>
          <FiAlertTriangle size={54} style={{ color: 'var(--color-error)', marginBottom: '20px' }} />
          <h2>Database Connectivity Issue</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>{error || "Make sure the Flask application server is active on port 5000."}</p>
          <button className="btn btn-primary eco-glow" onClick={fetchData} style={{ marginTop: '24px' }}>
            <FiRefreshCw /> Reconnect Database
          </button>
        </div>
      </div>
    );
  }

  const { metrics, gamification, monthly_impact, insights, charts } = ecoData;

  // Chart 1: Area Chart (Monthly Environmental Contribution)
  const areaData = {
    labels: charts.monthly_contribution.map(w => w.week),
    datasets: [{
      label: 'CO₂ Prevention (kg)',
      data: charts.monthly_contribution.map(w => w.co2),
      borderColor: '#34C759',
      backgroundColor: 'rgba(52, 199, 89, 0.15)',
      fill: true,
      tension: 0.35,
      pointRadius: 4,
      pointHoverRadius: 6
    }]
  };

  // Chart 2: Line Chart (Eco Score Growth)
  const lineData = {
    labels: charts.eco_growth.map(d => d.date),
    datasets: [{
      label: 'Eco Points Timeline',
      data: charts.eco_growth.map(d => d.score),
      borderColor: '#FFD60A',
      backgroundColor: 'rgba(255, 214, 10, 0.05)',
      tension: 0.25,
      fill: true,
      pointBackgroundColor: '#FFD60A',
      pointBorderColor: '#FFF'
    }]
  };

  // Chart 3: Bar Chart (CO₂ Prevented by category)
  const barData = {
    labels: Object.keys(charts.co2_category_distribution || charts.co2_per_category || {}),
    datasets: [{
      label: 'CO₂ Prevented (kg)',
      data: Object.values(charts.co2_category_distribution || charts.co2_per_category || {}),
      backgroundColor: 'rgba(16, 185, 129, 0.7)',
      borderColor: '#10B981',
      borderWidth: 1,
      borderRadius: 6
    }]
  };

  // Chart 4: Doughnut Chart (Recyclable vs Non-Recyclable shares)
  const recyclableQty = scansList.filter(s => s.recyclable).length;
  const nonRecyclableQty = scansList.length - recyclableQty;
  const doughnutData = {
    labels: ['Recyclable', 'Non-Recyclable'],
    datasets: [{
      data: [recyclableQty, nonRecyclableQty],
      backgroundColor: ['rgba(52, 199, 89, 0.85)', 'rgba(255, 69, 58, 0.85)'],
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.08)'
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#8E8E93', font: { family: 'Outfit', size: 11 } }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#8E8E93' } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8E8E93' } }
    }
  };

  const cardsList = [
    { title: "Trees Saved", value: metrics.trees_saved, unit: "trees", icon: <FaTree />, color: "var(--color-primary)" },
    { title: "CO₂ Avoided", value: metrics.co2_prevented, unit: "kg CO₂", icon: <FiCloud />, color: "var(--color-info)" },
    { title: "Water Conserved", value: metrics.water_saved, unit: "Liters", icon: <FiDroplet />, color: "#64D2FF" },
    { title: "Energy Saved", value: metrics.energy_saved, unit: "kWh", icon: <FiZap />, color: "#FFD60A" },
    { title: "Plastic Diverted", value: metrics.plastic_diverted, unit: "kg", icon: <FaRecycle />, color: "#FF9F0A" },
    { title: "Landfill Diversion", value: metrics.waste_diverted, unit: "kg", icon: <FiTrash2 />, color: "var(--color-success)" },
    { title: "Ocean Protection", value: metrics.ocean_pollution, unit: "kg plastic", icon: <FaGlobeAmericas />, color: "#BF5AF2" },
    { title: "Recycling Success Rate", value: metrics.recycling_success_rate, unit: "%", icon: <FiAward />, color: "#FF453A" }
  ];

  const processedScansList = getProcessedScans();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="page-wrapper"
    >
      {/* Header and Export bar */}
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 className="section-title">Environmental Impact</h1>
          <p className="section-subtitle">Intelligent calculations estimating packaging redirection carbon footprints.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            <FiDownload /> Download CSV
          </button>
          <button className="btn btn-primary eco-glow" onClick={handleExportPDF}>
            Print Report
          </button>
        </div>
      </div>

      {/* Tab Selectors */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
        <button 
          className={`btn ${activeTab === 'impact' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
          onClick={() => setActiveTab('impact')}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FiGrid /> Sustainability Impact
        </button>
        <button 
          className={`btn ${activeTab === 'ledger' ? 'btn-primary eco-glow' : 'btn-secondary'}`}
          onClick={() => setActiveTab('ledger')}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FiList /> Scans Ledger
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'impact' ? (
          <motion.div
            key="impact-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {/* GAMIFICATION & BADGES SECTION */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px', marginBottom: '32px' }}>
              
              {/* Left: Eco Score */}
              <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', justifySpaceBetween: 'space-between', gap: '20px' }}>
                <div>
                  <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Eco Score Status</span>
                  <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: '#FFD60A', display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
                    <FiStar /> <AnimatedCounter value={gamification.eco_score} /> <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>pts</span>
                  </h2>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-success)' }}>{gamification.level}</span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Next Level: {gamification.next_level_points} pts</span>
                  </div>
                  {/* Progress Track */}
                  <div className="confidence-track" style={{ height: '8px' }}>
                    <div className="confidence-bar" style={{ width: `${gamification.progress}%`, background: 'linear-gradient(90deg, #FFD60A 0%, #34C759 100%)' }} />
                  </div>
                </div>
              </div>

              {/* Right: Achievements Badges */}
              <div className="glass-panel" style={{ padding: '30px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiAward style={{ color: 'var(--color-primary)' }} /> Sustainability Badges
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', textAlign: 'center' }}>
                  {BADGES.map((badge) => {
                    const isUnlocked = gamification.eco_score >= badge.points;
                    return (
                      <motion.div 
                        key={badge.id}
                        whileHover={isUnlocked ? { scale: 1.05 } : {}}
                        style={{ 
                          padding: '12px 6px', 
                          borderRadius: 'var(--radius-md)', 
                          background: isUnlocked ? 'rgba(52, 199, 89, 0.05)' : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${isUnlocked ? 'rgba(52, 199, 89, 0.25)' : 'var(--glass-border)'}`,
                          opacity: isUnlocked ? 1 : 0.45,
                          filter: isUnlocked ? 'none' : 'grayscale(100%)',
                          transition: 'var(--transition-smooth)'
                        }}
                      >
                        <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px', filter: isUnlocked ? 'drop-shadow(0 0 8px rgba(52,199,89,0.3))' : 'none' }}>
                          {badge.key}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', color: isUnlocked ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                          {badge.name}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                          {badge.points} pts
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* 8 ECO IMPACT CARDS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              {cardsList.map((card, idx) => (
                <motion.div 
                  key={idx}
                  whileHover={{ y: -6, borderColor: 'var(--glass-border-hover)', boxShadow: 'var(--glass-shadow)' }}
                  className="glass-panel stat-item"
                  style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '24px' }}
                >
                  <div className="feature-icon-wrapper" style={{ margin: 0, width: '46px', height: '46px', color: card.color, background: 'rgba(255,255,255,0.02)' }}>
                    {card.icon}
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{card.title}</span>
                    <h3 style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '4px' }}>
                      <AnimatedCounter value={card.value} />
                      <span style={{ fontSize: '0.8rem', fontWeight: 'normal', color: 'var(--text-secondary)', marginLeft: '6px' }}>{card.unit}</span>
                    </h3>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* MONTHLY SUMMARY ROW */}
            <div className="glass-panel" style={{ padding: '30px', marginBottom: '32px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px' }}>Monthly Impact Contribution</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', textAlign: 'center' }}>
                <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                  <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Monthly CO₂ Saved</h4>
                  <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '8px' }}>
                    <AnimatedCounter value={monthly_impact.co2_saved} /> <span style={{ fontSize: '0.9rem' }}>kg</span>
                  </p>
                </div>
                <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                  <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Waste Recycled</h4>
                  <p style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '8px' }}>
                    <AnimatedCounter value={monthly_impact.waste_recycled} /> <span style={{ fontSize: '0.9rem' }}>kg</span>
                  </p>
                </div>
                <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                  <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Trees Preserved</h4>
                  <p style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '8px' }}>
                    <AnimatedCounter value={monthly_impact.trees_saved} /> <span style={{ fontSize: '0.9rem' }}>trees</span>
                  </p>
                </div>
                <div>
                  <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Water Conserved</h4>
                  <p style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '8px' }}>
                    <AnimatedCounter value={monthly_impact.water_saved} /> <span style={{ fontSize: '0.9rem' }}>L</span>
                  </p>
                </div>
              </div>
            </div>

            {/* CHARTS CONTAINER GRID */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px', marginBottom: '32px' }}>
              
              {/* Chart 1: Area Chart (Monthly Environmental Contribution) */}
              <div className="glass-panel" style={{ padding: '24px', height: '300px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px' }}><FiCloud style={{ marginRight: '6px' }} /> Monthly Environmental Offset</h4>
                <div style={{ height: 'calc(100% - 32px)' }}>
                  <Line data={areaData} options={chartOptions} />
                </div>
              </div>

              {/* Chart 2: Line Chart (Eco Score Growth) */}
              <div className="glass-panel" style={{ padding: '24px', height: '300px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px' }}><FiStar style={{ marginRight: '6px' }} /> Eco Points Growth</h4>
                <div style={{ height: 'calc(100% - 32px)' }}>
                  <Line data={lineData} options={chartOptions} />
                </div>
              </div>

              {/* Chart 3: Bar Chart (CO2 category distribution) */}
              <div className="glass-panel" style={{ padding: '24px', height: '300px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px' }}><FiActivity style={{ marginRight: '6px' }} /> CO₂ Avoided by Material</h4>
                <div style={{ height: 'calc(100% - 32px)' }}>
                  <Bar data={barData} options={chartOptions} />
                </div>
              </div>

              {/* Chart 4: Doughnut Chart (Recyclable division) */}
              <div className="glass-panel" style={{ padding: '24px', height: '300px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px' }}><FiCheckCircle style={{ marginRight: '6px' }} /> Classification Recyclability</h4>
                <div style={{ height: 'calc(100% - 32px)' }}>
                  <Doughnut data={doughnutData} options={chartOptions} />
                </div>
              </div>

            </div>

            {/* AI ECO INSIGHTS */}
            <div className="glass-panel" style={{ padding: '30px', background: 'rgba(16, 185, 129, 0.05)', borderLeft: '4px solid var(--color-primary)' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FiBookOpen /> AI Sustainability Insights & Tips
              </h3>
              <ul className="suggestion-list" style={{ gap: '12px' }}>
                {insights.map((insight, idx) => (
                  <li key={idx} style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {insight}
                  </li>
                ))}
                <li style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                  <strong>Daily Recommendation:</strong> Carry stainless steel mugs to cafes to fully skip takeaway plastic linings!
                </li>
              </ul>
            </div>

          </motion.div>
        ) : (
          <motion.div
            key="ledger-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {/* SEARCH LEDGER CONTAINER */}
            <div className="glass-panel" style={{ padding: '30px', overflowX: 'auto' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '20px' }}>Scans Activity Ledger</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                <div className="search-input-wrapper" style={{ maxWidth: 'none' }}>
                  <FiSearch />
                  <input 
                    type="text" 
                    placeholder="Search by waste item name..." 
                    className="form-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <select 
                    value={filterCategory} 
                    onChange={(e) => setFilterCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none' }}
                  >
                    <option value="All">All Categories</option>
                    <option value="Plastic">Plastic</option>
                    <option value="Metal">Metal</option>
                    <option value="Paper">Paper</option>
                    <option value="Glass">Glass</option>
                    <option value="Organic">Organic</option>
                    <option value="Battery">Battery</option>
                    <option value="Cardboard">Cardboard</option>
                    <option value="Textile">Textile</option>
                  </select>
                </div>

                <div>
                  <input 
                    type="date" 
                    className="form-input" 
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <select 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none' }}
                  >
                    <option value="newest">Sort by: Newest</option>
                    <option value="oldest">Sort by: Oldest</option>
                    <option value="confidence-high">Confidence: High</option>
                    <option value="confidence-low">Confidence: Low</option>
                  </select>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <th style={{ padding: '16px' }}>Image</th>
                    <th style={{ padding: '16px' }}>Waste Name</th>
                    <th style={{ padding: '16px' }}>Category</th>
                    <th style={{ padding: '16px' }}>Confidence</th>
                    <th style={{ padding: '16px' }}>Date</th>
                    <th style={{ padding: '16px' }}>Time</th>
                    <th style={{ padding: '16px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {processedScansList.length > 0 ? (
                    processedScansList.map((scan) => (
                      <tr key={scan.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '0.9rem' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <img 
                            src={scan.image_url} 
                            alt={scan.object_name} 
                            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--glass-border)' }}
                            onError={(e) => {
                              e.target.src = "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60";
                            }}
                          />
                        </td>
                        <td style={{ padding: '16px', fontWeight: 600 }}>{scan.object_name}</td>
                        <td style={{ padding: '16px' }}>{scan.category}</td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="confidence-track" style={{ width: '60px', height: '4px', margin: 0 }}>
                              <div className="confidence-bar" style={{ width: `${scan.confidence}%` }} />
                            </div>
                            <span>{scan.confidence}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px' }}>{scan.date}</td>
                        <td style={{ padding: '16px' }}>{scan.time}</td>
                        <td style={{ padding: '16px' }}>
                          <span 
                            className={`tag-badge ${
                              scan.status === 'Recycled' || scan.status === 'Composted' 
                                ? 'tag-recyclable' 
                                : scan.status === 'Hazardous' 
                                  ? 'tag-hazardous' 
                                  : 'tag-landfill'
                            }`}
                          >
                            {scan.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No logged activity matching search query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
