import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiSearch, FiClock, FiCheckCircle, FiInfo, FiTrash2, FiMaximize2,
  FiRefreshCw, FiAlertTriangle, FiDownload, FiFileText, FiFilter, FiSliders
} from 'react-icons/fi';
import { FaRecycle, FaLeaf } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

export default function History() {
  const { token } = useAuth();
  const [scansList, setScansList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters, Search & Sorting States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All"); // All, Plastic, Paper, Glass, Metal, Organic, Battery, E-Waste
  const [selectedRecyclable, setSelectedRecyclable] = useState("All"); // All, Recyclable, Non-Recyclable
  const [selectedDateRange, setSelectedDateRange] = useState("All"); // All, Today, This Week, This Month
  const [selectedSort, setSelectedSort] = useState("newest"); // newest, oldest, confidence-high, confidence-low, category

  // Modals States
  const [previewItem, setPreviewItem] = useState(null);
  const [deleteItemId, setDeleteItemId] = useState(null);
  const [showWipeModal, setShowWipeModal] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5000/api/scans', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Failed to load historical scan logs.");
      const data = await response.json();
      setScansList(data);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to retrieve logs from backend SQLite database.");
    } finally {
      setLoading(false);
    }
  };

  // Delete Handlers
  const handleDeleteItem = async () => {
    if (!deleteItemId || !token) return;
    try {
      const response = await fetch(`http://localhost:5000/api/scans/${deleteItemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Deletion request failed.");
      
      // Update scans list state instantly
      setScansList(prev => prev.filter(item => item.id !== deleteItemId));
      setDeleteItemId(null);
    } catch (err) {
      alert("Error deleting record: " + err.message);
    }
  };

  const handleWipeHistory = async () => {
    if (!token) return;
    try {
      const response = await fetch('http://localhost:5000/api/scans', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Wipe request failed.");
      
      setScansList([]);
      setShowWipeModal(false);
    } catch (err) {
      alert("Error clearing history: " + err.message);
    }
  };

  const handleToggleFavorite = async (itemId) => {
    if (!token) return;
    try {
      const response = await fetch(`http://localhost:5000/api/scans/${itemId}/favorite`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Failed to toggle favorite status.");
      const data = await response.json();
      
      setScansList(prev => prev.map(item => 
        item.id === itemId ? { ...item, favorite: data.favorite } : item
      ));
    } catch (err) {
      alert("Error toggling favorite: " + err.message);
    }
  };

  // Exporters
  const handleExportCSV = () => {
    if (scansList.length === 0) return;
    const headers = ["ID", "Waste Name", "Category", "Confidence (%)", "Recyclable", "Date", "Time", "Location", "Nearest Center", "Eco Score", "Eco Impact"];
    const rows = scansList.map(item => [
      item.id,
      `"${item.object_name}"`,
      item.category,
      item.confidence,
      item.recyclable ? "Yes" : "No",
      item.date,
      item.time,
      `"${item.user_location}"`,
      `"${item.nearest_center}"`,
      item.eco_score,
      `"${item.eco_impact}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "snapnsort_history_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  // Stats Calculations
  const getStatistics = () => {
    const total = scansList.length;
    if (total === 0) return { total: 0, common: "N/A", avgConf: 0, recRate: 0 };

    // Most common waste category
    const catCounts = {};
    let maxCat = "N/A";
    let maxCount = 0;
    
    // Average confidence & recycling rate sum
    let confSum = 0;
    let recCount = 0;

    scansList.forEach(item => {
      catCounts[item.category] = (catCounts[item.category] || 0) + 1;
      if (catCounts[item.category] > maxCount) {
        maxCount = catCounts[item.category];
        maxCat = item.category;
      }
      confSum += item.confidence;
      if (item.recyclable) recCount += 1;
    });

    return {
      total,
      common: maxCat,
      avgConf: Math.round(confSum / total),
      recRate: Math.round((recCount / total) * 100)
    };
  };

  // Date Range Checker
  const checkWithinDateRange = (dateStr, range) => {
    if (range === "All") return true;
    
    const recordDate = new Date(dateStr);
    const today = new Date();
    
    // Reset hours to compare dates only
    today.setHours(0,0,0,0);
    recordDate.setHours(0,0,0,0);
    
    const diffTime = Math.abs(today - recordDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (range === "Today") {
      return diffDays === 0 || today.toDateString() === recordDate.toDateString();
    }
    if (range === "This Week") {
      return diffDays <= 7;
    }
    if (range === "This Month") {
      return diffDays <= 30;
    }
    return true;
  };

  // Filter & Search & Sort processor
  const getProcessedHistory = () => {
    let list = [...scansList];

    // 1. Search filter matches Name, Category, Date, Center
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(item => 
        item.object_name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.date.includes(q) ||
        item.nearest_center.toLowerCase().includes(q)
      );
    }

    // 2. Category Filter
    if (selectedCategory !== "All") {
      list = list.filter(item => item.category === selectedCategory);
    }

    // 3. Recyclability Filter
    if (selectedRecyclable !== "All") {
      const targetRec = selectedRecyclable === "Recyclable";
      list = list.filter(item => item.recyclable === targetRec);
    }

    // 4. Date Range Filter
    if (selectedDateRange !== "All") {
      list = list.filter(item => checkWithinDateRange(item.date, selectedDateRange));
    }

    // 5. Sorting
    list.sort((a, b) => {
      if (selectedSort === "newest") return b.id - a.id;
      if (selectedSort === "oldest") return a.id - b.id;
      if (selectedSort === "confidence-high") return b.confidence - a.confidence;
      if (selectedSort === "confidence-low") return a.confidence - b.confidence;
      if (selectedSort === "category") return a.category.localeCompare(b.category);
      return 0;
    });

    return list;
  };

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '30px', padding: '100px 24px' }}>
        <div className="skeleton skeleton-title" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          <div className="skeleton" style={{ height: '100px' }} />
          <div className="skeleton" style={{ height: '100px' }} />
          <div className="skeleton" style={{ height: '100px' }} />
          <div className="skeleton" style={{ height: '100px' }} />
        </div>
        <div className="skeleton" style={{ height: '350px', borderRadius: 'var(--radius-lg)' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-wrapper" style={{ textAlign: 'center', padding: '100px 24px' }}>
        <div className="glass-panel" style={{ padding: '60px', border: '1px solid var(--color-error)' }}>
          <FiAlertTriangle size={54} style={{ color: 'var(--color-error)', marginBottom: '20px' }} />
          <h2>Logs Connectivity Issue</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>{error}</p>
          <button className="btn btn-primary eco-glow" onClick={fetchHistory} style={{ marginTop: '24px' }}>
            <FiRefreshCw /> Reconnect Database
          </button>
        </div>
      </div>
    );
  }

  const stats = getStatistics();
  const processedList = getProcessedHistory();
  const latestTen = scansList.slice(0, 10);

  return (
    <div className="page-wrapper print-area">
      
      {/* Header and Print block */}
      <div className="section-header print-hide" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 className="section-title">History & Reports</h1>
          <p className="section-subtitle">Store, inspect, search, and export waste classification records persistent in SQLite.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            <FiDownload /> Export CSV
          </button>
          <button className="btn btn-primary eco-glow" onClick={handleExportPDF}>
            <FiFileText /> Print PDF Report
          </button>
        </div>
      </div>

      {/* Printable Report Title Header (Hidden by default in screens, visible in prints) */}
      <div className="print-only" style={{ marginBottom: '30px', borderBottom: '2px solid #10B981', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaLeaf size={24} style={{ color: '#10B981' }} />
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>SnapNSort Pro - Environmental Scan Report</h2>
        </div>
        <p style={{ color: '#8E8E93', fontSize: '0.85rem', marginTop: '6px' }}>
          Database report compiled on: {new Date().toLocaleString()}
        </p>
      </div>

      {/* STATISTICS ROW */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '32px' }} className="print-full-width">
        <div className="glass-panel stat-item" style={{ padding: '20px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total Scans</span>
          <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '4px' }}>{stats.total}</h3>
        </div>
        <div className="glass-panel stat-item" style={{ padding: '20px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Most Common Category</span>
          <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '4px' }}>{stats.common}</h3>
        </div>
        <div className="glass-panel stat-item" style={{ padding: '20px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Avg Confidence</span>
          <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '4px' }}>{stats.avgConf}%</h3>
        </div>
        <div className="glass-panel stat-item" style={{ padding: '20px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Recycling Success Rate</span>
          <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-success)', marginTop: '4px' }}>{stats.recRate}%</h3>
        </div>
      </div>

      {/* RECENT ACTIVITY TICKER (latest 10 scans preview) */}
      {scansList.length > 0 && (
        <div className="print-hide" style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px' }}>Latest Activity Overview</h3>
          <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '10px' }}>
            {latestTen.map(item => (
              <div 
                key={item.id} 
                className="glass-panel" 
                onClick={() => setPreviewItem(item)}
                style={{ padding: '12px', minWidth: '160px', textAlign: 'center', cursor: 'pointer', flexShrink: 0, transition: 'var(--transition-smooth)' }}
              >
                <img 
                  src={item.image_url} 
                  alt={item.object_name} 
                  style={{ width: '100%', height: '80px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                />
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.object_name}
                </h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FILTER & SEARCH PANEL */}
      <div className="glass-panel print-hide" style={{ padding: '24px', marginBottom: '24px' }}>
        
        {/* Search input */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div className="search-input-wrapper" style={{ maxWidth: 'none' }}>
            <FiSearch />
            <input 
              type="text" 
              placeholder="Search by Waste Name, Category, Date, Center..." 
              className="form-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <select 
              value={selectedSort} 
              onChange={(e) => setSelectedSort(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none' }}
            >
              <option value="newest">Sort by: Newest First</option>
              <option value="oldest">Sort by: Oldest First</option>
              <option value="confidence-high">Confidence: Highest</option>
              <option value="confidence-low">Confidence: Lowest</option>
              <option value="category">Sort by: Category</option>
            </select>
          </div>

          <div style={{ textAlign: 'right' }}>
            <button className="btn btn-danger" onClick={() => setShowWipeModal(true)} style={{ width: '100%' }}>
              <FiTrash2 /> Wipe History
            </button>
          </div>
        </div>

        {/* Filter tags controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, marginRight: '8px' }}><FiFilter style={{ verticalAlign: 'text-bottom' }} /> Filters:</span>
          
          {/* Category Filters */}
          <select 
            value={selectedCategory} 
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '100px', fontSize: '0.8rem' }}
          >
            <option value="All">All Waste Types</option>
            <option value="Plastic">Plastic</option>
            <option value="Paper">Paper</option>
            <option value="Glass">Glass</option>
            <option value="Metal">Metal</option>
            <option value="Organic">Organic</option>
            <option value="Battery">Battery</option>
            <option value="Cardboard">Cardboard</option>
            <option value="E-Waste">E-Waste</option>
          </select>

          {/* Recyclability Filter */}
          <select 
            value={selectedRecyclable} 
            onChange={(e) => setSelectedRecyclable(e.target.value)}
            style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '100px', fontSize: '0.8rem' }}
          >
            <option value="All">All Divisions</option>
            <option value="Recyclable">Recyclable Only</option>
            <option value="Non-Recyclable">Non-Recyclable Only</option>
          </select>

          {/* Date range Filter */}
          <select 
            value={selectedDateRange} 
            onChange={(e) => setSelectedDateRange(e.target.value)}
            style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '100px', fontSize: '0.8rem' }}
          >
            <option value="All">All Timeframes</option>
            <option value="Today">Today Only</option>
            <option value="This Week">This Week</option>
            <option value="This Month">This Month</option>
          </select>
        </div>

      </div>

      {/* LEDGER TABLE */}
      <div className="glass-panel" style={{ padding: '24px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '950px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              <th style={{ padding: '16px' }}>Image</th>
              <th style={{ padding: '16px' }}>Waste Name</th>
              <th style={{ padding: '16px' }}>Category</th>
              <th style={{ padding: '16px' }}>Confidence</th>
              <th style={{ padding: '16px' }}>Date</th>
              <th style={{ padding: '16px' }}>Time</th>
              <th style={{ padding: '16px' }}>Recyclable</th>
              <th style={{ padding: '16px' }}>Nearest Center</th>
              <th style={{ padding: '16px' }}>Eco Score</th>
              <th style={{ padding: '16px' }} className="print-hide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {processedList.length > 0 ? (
              processedList.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '0.9rem' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <img 
                      src={item.image_url} 
                      alt={item.object_name} 
                      onClick={() => setPreviewItem(item)}
                      style={{ width: '42px', height: '42px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--glass-border)', cursor: 'pointer' }}
                      onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60";
                      }}
                    />
                  </td>
                  <td style={{ padding: '16px', fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button 
                        onClick={() => handleToggleFavorite(item.id)}
                        style={{ background: 'transparent', color: item.favorite ? '#FFD60A' : 'rgba(255,255,255,0.2)', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', padding: 0 }}
                        title="Toggle Favorite"
                        className="print-hide"
                      >
                        <FiStar fill={item.favorite ? '#FFD60A' : 'none'} size={15} />
                      </button>
                      <span>{item.object_name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px' }}>{item.category}</td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className="confidence-track" style={{ width: '50px', height: '3px', margin: 0 }}>
                        <div className="confidence-bar" style={{ width: `${item.confidence}%` }} />
                      </div>
                      <span>{item.confidence}%</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px' }}>{item.date}</td>
                  <td style={{ padding: '16px' }}>{item.time}</td>
                  <td style={{ padding: '16px' }}>
                    {item.recyclable ? (
                      <span className="tag-badge tag-recyclable">Yes</span>
                    ) : (
                      <span className="tag-badge tag-landfill">No</span>
                    )}
                  </td>
                  <td style={{ padding: '16px', fontSize: '0.85rem' }}>{item.nearest_center}</td>
                  <td style={{ padding: '16px', fontWeight: 'bold' }}>
                    <span style={{ color: 'var(--color-primary)' }}>+{item.eco_score}</span>
                  </td>
                  <td style={{ padding: '16px' }} className="print-hide">
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => setPreviewItem(item)}
                        style={{ padding: '6px 10px', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)' }}
                      >
                        <FiMaximize2 /> Preview
                      </button>
                      <button 
                        className="btn btn-danger btn-sm" 
                        onClick={() => setDeleteItemId(item.id)}
                        style={{ padding: '6px 10px', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)' }}
                      >
                        <FiTrash2 /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No historical waste classification scans found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 1. IMAGE PREVIEW MODAL */}
      <AnimatePresence>
        {previewItem && (
          <div className="modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel"
              style={{ maxWidth: '500px', width: '100%', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', itemsAlign: 'center' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Scan Record Preview</h3>
                <span className="tag-badge tag-recyclable">ID: {previewItem.id}</span>
              </div>

              <img 
                src={previewItem.image_url} 
                alt={previewItem.object_name} 
                style={{ width: '100%', height: '240px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}
                onError={(e) => {
                  e.target.src = "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60";
                }}
              />

              <div>
                <h4 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{previewItem.object_name}</h4>
                <div style={{ display: 'flex', gap: '10px', marginTop: '6px', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>{previewItem.category}</span>
                  <span>•</span>
                  <span>{previewItem.confidence}% Confidence</span>
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span><strong>Date/Time:</strong> {previewItem.date} {previewItem.time}</span>
                <span><strong>Sorted Location:</strong> {previewItem.user_location}</span>
                <span><strong>Nearest Depot:</strong> {previewItem.nearest_center}</span>
                <span><strong>Eco Score Awarded:</strong> +{previewItem.eco_score} points</span>
              </div>

              <div>
                <h5 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>Environmental Details</h5>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{previewItem.eco_impact}</p>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setPreviewItem(null)}>
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. CONFIRM SINGLE DELETE MODAL */}
      <AnimatePresence>
        {deleteItemId && (
          <div className="modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel"
              style={{ maxWidth: '380px', width: '100%', padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <FiAlertTriangle size={48} style={{ color: 'var(--color-error)', margin: '0 auto' }} />
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Delete Scan Record?</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '8px', lineHeight: '1.4' }}>
                  Are you sure you want to permanently delete scan ID: {deleteItemId}? This action cannot be undone.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDeleteItemId(null)}>
                  Cancel
                </button>
                <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleDeleteItem}>
                  Delete Record
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. CONFIRM WIPE HISTORY MODAL */}
      <AnimatePresence>
        {showWipeModal && (
          <div className="modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel"
              style={{ maxWidth: '380px', width: '100%', padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <FiAlertTriangle size={48} style={{ color: 'var(--color-error)', margin: '0 auto' }} />
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Wipe Entire Scan History?</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '8px', lineHeight: '1.4' }}>
                  This will permanently clear all classifications from the SQLite database. There is no fallback retrieval.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowWipeModal(false)}>
                  Cancel
                </button>
                <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleWipeHistory}>
                  Wipe Database
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
