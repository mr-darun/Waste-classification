import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiUploadCloud, FiTrash2, FiRefreshCw, FiCheckCircle, 
  FiAlertCircle, FiClock, FiActivity, FiLayers, FiCompass, 
  FiShield, FiMapPin, FiNavigation, FiPhone, FiGlobe, FiStar, FiChevronRight, FiSearch
} from 'react-icons/fi';
import { FaRecycle } from 'react-icons/fa';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getNearbyCenters } from '../data/recyclingCenters';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { token } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // App States
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState(null);

  // Geolocation & Map States
  const [userCoords, setUserCoords] = useState(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [manualAddress, setManualAddress] = useState({ city: '', pincode: '', address: '' });
  const [centers, setCenters] = useState([]);
  const [highlightedCenterId, setHighlightedCenterId] = useState(null);
  
  // Map Filters
  const [searchCity, setSearchCity] = useState('');
  const [searchCategory, setSearchCategory] = useState('All');
  const [maxDistance, setMaxDistance] = useState(25); // km

  const fileInputRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersGroupRef = useRef(null);

  // Clean up object URL to prevent memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }
    };
  }, [previewUrl]);

  // Request user location when prediction is complete
  const handleLocationRequest = (predictedCategory) => {
    setSearchCategory(predictedCategory || 'All');

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setShowLocationModal(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserCoords(coords);
        loadCenters(coords.lat, coords.lng, predictedCategory);
      },
      (err) => {
        console.warn("Geolocation permission denied/failed: ", err);
        setShowLocationModal(true);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const loadCenters = (lat, lng, category) => {
    // Generate nearby centers relative to user coordinates
    const nearby = getNearbyCenters(lat, lng);
    setCenters(nearby);
  };

  const handleManualLocationSubmit = (e) => {
    e.preventDefault();
    if (!manualAddress.city) return;

    // Use default coordinates with offset based on city name or fallback
    // Cupertino: [37.33182, -122.03118]
    // New York: [40.7128, -74.0060]
    // Otherwise generic [37.7749, -122.4194] (SF)
    let baseCoords = { lat: 37.7749, lng: -122.4194 }; // SF Fallback
    
    const cityLower = manualAddress.city.toLowerCase();
    if (cityLower.includes('cupertino')) {
      baseCoords = { lat: 37.33182, lng: -122.03118 };
    } else if (cityLower.includes('new york') || cityLower.includes('nyc') || cityLower.includes('ny')) {
      baseCoords = { lat: 40.7128, lng: -74.0060 };
    } else if (cityLower.includes('london')) {
      baseCoords = { lat: 51.5074, lng: -0.1278 };
    } else if (cityLower.includes('bengaluru') || cityLower.includes('bangalore')) {
      baseCoords = { lat: 12.9716, lng: 77.5946 };
    }

    setUserCoords(baseCoords);
    loadCenters(baseCoords.lat, baseCoords.lng, prediction?.category);
    setShowLocationModal(false);
  };

  // Map Rendering Lifecycle
  useEffect(() => {
    if (!userCoords || !mapContainerRef.current) return;

    // Destroy existing map instance to avoid re-initialization errors
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Initialize Leaflet Map
    const map = L.map(mapContainerRef.current, {
      center: [userCoords.lat, userCoords.lng],
      zoom: 13,
      zoomControl: true,
      fadeAnimation: true
    });

    mapInstanceRef.current = map;

    // OpenStreetMap Dark/Light hybrid style tile layers
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(map);

    // Initialize markers group layer
    markersGroupRef.current = L.layerGroup().addTo(map);

    // Initial marker rendering
    renderMapMarkers();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [userCoords]);

  // Render/Update markers whenever map filter dependencies change
  useEffect(() => {
    if (mapInstanceRef.current && userCoords) {
      renderMapMarkers();
    }
  }, [centers, searchCity, searchCategory, maxDistance]);

  const renderMapMarkers = () => {
    if (!mapInstanceRef.current || !markersGroupRef.current) return;

    // Clear previous markers
    markersGroupRef.current.clearLayers();

    // Custom SVG marker icons creators
    const createCustomIcon = (color, shadowColor) => {
      return L.divIcon({
        html: `
          <div style="
            position: relative;
            width: 30px;
            height: 30px;
            background-color: ${color};
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #FFFFFF;
            box-shadow: 0 4px 10px ${shadowColor};
          ">
            <div style="
              width: 9px;
              height: 9px;
              background-color: #FFFFFF;
              border-radius: 50%;
            "></div>
          </div>
        `,
        className: '',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30]
      });
    };

    const userIcon = createCustomIcon('#0A84FF', 'rgba(10, 132, 255, 0.4)'); // Blue User Marker
    const centerIcon = createCustomIcon('#34C759', 'rgba(52, 199, 89, 0.4)'); // Green Recycling Center Marker

    // 1. Add User Location Marker
    L.marker([userCoords.lat, userCoords.lng], { icon: userIcon })
      .addTo(markersGroupRef.current)
      .bindPopup(`
        <div class="map-popup-detail">
          <h4>Your Current Location</h4>
          <p>Scans centered from this point.</p>
        </div>
      `);

    // 2. Add Filtered Recycling Centers Markers
    const filtered = getFilteredCenters();
    
    filtered.forEach(center => {
      const popupHtml = `
        <div class="map-popup-detail">
          <h4>${center.name}</h4>
          <p><strong>Distance:</strong> ${center.distance} km away (~${center.travel_time})</p>
          <p><strong>Hours:</strong> ${center.opening_hours}</p>
          <p><strong>Types:</strong> ${center.accepted_types.join(', ')}</p>
          <div class="map-popup-actions">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${center.latitude},${center.longitude}" target="_blank" class="btn btn-primary" style="color: #000; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
              Navigate
            </a>
            <a href="tel:${center.phone}" class="btn btn-secondary" style="display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
              Call
            </a>
          </div>
        </div>
      `;

      L.marker([center.latitude, center.longitude], { icon: centerIcon })
        .addTo(markersGroupRef.current)
        .bindPopup(popupHtml);
    });

    // Auto fit map bounds if markers exist
    if (filtered.length > 0) {
      const boundsPoints = [[userCoords.lat, userCoords.lng], ...filtered.map(c => [c.latitude, c.longitude])];
      mapInstanceRef.current.fitBounds(boundsPoints, { padding: [40, 40] });
    } else {
      mapInstanceRef.current.setView([userCoords.lat, userCoords.lng], 13);
    }
  };

  const getFilteredCenters = () => {
    return centers.filter(center => {
      // 1. Waste type filter
      const matchesCategory = searchCategory === 'All' || center.accepted_types.includes(searchCategory);
      
      // 2. City search filter
      const matchesCity = searchCity === '' || 
        center.address.toLowerCase().includes(searchCity.toLowerCase()) ||
        center.name.toLowerCase().includes(searchCity.toLowerCase());

      // 3. Distance threshold filter
      const matchesDistance = center.distance <= maxDistance;

      return matchesCategory && matchesCity && matchesDistance;
    });
  };

  const handleCenterClick = (center) => {
    setHighlightedCenterId(center.id);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([center.latitude, center.longitude], 15);
      
      // Open Leaflet marker popup dynamically
      markersGroupRef.current.eachLayer(layer => {
        if (layer.getLatLng && layer.getLatLng().lat === center.latitude && layer.getLatLng().lng === center.longitude) {
          layer.openPopup();
        }
      });
    }
  };

  const validateAndSetFile = (file) => {
    setError(null);
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError("Unsupported file format. Please upload a JPG, JPEG, or PNG image.");
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setError("File size exceeds 10 MB limit. Please select a smaller image.");
      return;
    }

    setSelectedFile(file);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
    setPrediction(null);
    setUserCoords(null);
    setCenters([]);

    // Pre-fetch Geolocation coordinates to be sent with the prediction log
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => {
          console.warn("Pre-fetch location rejected/unavailable: ", err);
        }
      );
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const triggerFileBrowser = () => {
    fileInputRef.current.click();
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPrediction(null);
    setError(null);
    setUploadProgress(0);
    setUserCoords(null);
    setCenters([]);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    setError(null);
    setIsUploading(true);
    setUploadProgress(0);

    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setIsUploading(false);
          setIsAnalyzing(true);
          return 100;
        }
        return prev + 10;
      });
    }, 85);

    const formData = new FormData();
    formData.append('image', selectedFile);
    
    // Append coordinates if successfully pre-fetched
    if (userCoords) {
      formData.append('latitude', userCoords.lat);
      formData.append('longitude', userCoords.lng);
    }

    try {
      const response = await fetch('http://localhost:5000/predict', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server error occurred during analysis.');
      }

      const result = await response.json();
      
      setTimeout(() => {
        setPrediction(result);
        setIsAnalyzing(false);
        
        // Auto map trigger: if we have user coordinates load them, otherwise show address prompt modal
        if (userCoords) {
          loadCenters(userCoords.lat, userCoords.lng, result.category);
        } else {
          setSearchCategory(result.category || 'All');
          setShowLocationModal(true);
        }
      }, 1000);

    } catch (err) {
      clearInterval(progressInterval);
      setError(err.message || "Failed to connect to classification backend. Make sure the API is active.");
      setIsUploading(false);
      setIsAnalyzing(false);
    }
  };

  const getBadgeClass = (category) => {
    switch (category?.toLowerCase()) {
      case 'plastic':
      case 'metal':
      case 'paper':
      case 'glass':
        return 'tag-recyclable';
      case 'hazardous':
        return 'tag-hazardous';
      case 'organic':
        return 'tag-organic';
      default:
        return 'tag-landfill';
    }
  };

  const getAlternativesSuggestion = (category) => {
    switch (category?.toLowerCase()) {
      case 'hazardous':
        return "Nearest County Hazardous Drop-Off Site or electronic collection points.";
      case 'organic':
        return "Local community garden composting program or green waste bins.";
      case 'glass':
        return "Local glass return container scheme or general municipal bins.";
      default:
        return "Centralized municipal sorting yard or sorting containers.";
    }
  };

  const filteredCentersList = getFilteredCenters();

  return (
    <div className="page-wrapper">
      <div className="section-header">
        <h1 className="section-title">Waste Classifier</h1>
        <p className="section-subtitle">Upload an image of packaging or waste products to run environmental intelligence scans.</p>
      </div>

      <div className="dashboard-grid">
        <AnimatePresence mode="wait">
          
          {/* Phase 1: Upload Card / Image Preview */}
          {!isUploading && !isAnalyzing && !prediction && (
            <motion.div
              key="upload-phase"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="upload-card-wrapper"
            >
              <div 
                className={`glass-panel upload-card ${isDragging ? 'dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={!previewUrl ? triggerFileBrowser : undefined}
                style={{ cursor: previewUrl ? 'default' : 'pointer' }}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                  accept=".jpg,.jpeg,.png"
                />

                {!previewUrl ? (
                  <>
                    <div className="upload-icon-pulse">
                      <FiUploadCloud />
                    </div>
                    <h3>Drag & Drop Waste Image</h3>
                    <p>Or click to browse from local files</p>
                    <button className="btn btn-secondary" onClick={(e) => {
                      e.stopPropagation();
                      triggerFileBrowser();
                    }}>
                      Select File
                    </button>
                    <span className="file-specs">Supports JPEG, JPG, PNG up to 10 MB</span>
                  </>
                ) : (
                  <>
                    <div className="preview-container">
                      <img src={previewUrl} alt="Waste source preview" className="preview-image" />
                    </div>
                    
                    {error && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-error)', marginBottom: '16px', fontSize: '0.9rem' }}>
                        <FiAlertCircle /> {error}
                      </div>
                    )}

                    <div className="upload-controls">
                      <button className="btn btn-danger" onClick={handleRemoveImage}>
                        <FiTrash2 /> Remove
                      </button>
                      <button className="btn btn-primary eco-glow" onClick={handleSubmit}>
                        Classify Waste <FaRecycle />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* Phase 2: Upload Animation */}
          {isUploading && (
            <motion.div
              key="uploading-phase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="upload-card-wrapper glass-panel"
              style={{ padding: '40px', textAlign: 'center' }}
            >
              <h3>Uploading waste snapshot...</h3>
              <div className="progress-container">
                <div className="progress-bar-bg">
                  <div 
                    className="progress-bar-fill" 
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="progress-text">
                  <span>Transferring data</span>
                  <span>{uploadProgress}%</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Phase 3: Loading AI Spinner & Skeleton */}
          {isAnalyzing && (
            <motion.div
              key="analyzing-phase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="result-card-container"
            >
              <div className="glass-panel" style={{ height: '350px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div className="skeleton" style={{ flex: 1, borderRadius: 'var(--radius-md)' }} />
              </div>

              <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="skeleton skeleton-title" />
                <div className="skeleton skeleton-text" />
                <div className="skeleton skeleton-text" style={{ width: '80%' }} />
                
                <div className="loading-spinner-wrapper" style={{ marginTop: '20px' }}>
                  <div className="spinner" />
                  <div className="loading-message">
                    <strong>AI classification in progress...</strong>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Extracting features & calculating decomposition cycles...
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Phase 4: Prediction Result Card & Leaflet Maps */}
          {prediction && (
            <motion.div
              key="result-phase"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="result-header">
                <h2>Analysis Complete</h2>
                <button className="btn btn-secondary" onClick={handleRemoveImage}>
                  <FiRefreshCw /> Scan Another Item
                </button>
              </div>

              <div className="result-card-container">
                <div className="result-image-panel glass-panel">
                  <img src={previewUrl} alt="Classified item representation" />
                  <div className="category-overlay-badge">
                    <FaRecycle style={{ color: 'var(--color-primary)' }} />
                    <span>{prediction.category}</span>
                  </div>
                </div>

                <div className="result-details-panel">
                  <div className="glass-panel info-header">
                    <div className="badge-row">
                      <span className={`tag-badge ${getBadgeClass(prediction.category)}`}>
                        {prediction.category}
                      </span>
                      {prediction.recyclable ? (
                        <span className="tag-badge tag-recyclable" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <FiCheckCircle /> Recyclable
                        </span>
                      ) : (
                        <span className="tag-badge tag-landfill">Non-Recyclable</span>
                      )}
                    </div>
                    
                    <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>{prediction.object_name}</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{prediction.description}</p>
                    
                    <div className="confidence-metric">
                      <div className="confidence-header">
                        <span>Model Confidence</span>
                        <span>{prediction.confidence}%</span>
                      </div>
                      <div className="confidence-track">
                        <div className="confidence-bar" style={{ width: `${prediction.confidence}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="result-grids">
                    <div className="glass-panel stat-item">
                      <h4>Decomposition Time</h4>
                      <p style={{ color: 'var(--color-warning)' }}><FiClock style={{ verticalAlign: 'middle', marginRight: '6px' }} />{prediction.decomposition_time}</p>
                    </div>
                    <div className="glass-panel stat-item">
                      <h4>Disposal Method</h4>
                      <p style={{ fontSize: '1rem', color: 'var(--color-info)' }}><FiCompass style={{ verticalAlign: 'middle', marginRight: '6px' }} />{prediction.disposal_method}</p>
                    </div>
                  </div>

                  <div className="glass-panel details-full-width">
                    <h4><FiLayers /> Circular Reuse Suggestions</h4>
                    <ul className="suggestion-list">
                      {prediction.reuse_suggestions.map((suggestion, idx) => (
                        <li key={idx}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="glass-panel details-full-width">
                    <h4><FiShield /> Environmental Eco Tip</h4>
                    <p style={{ fontWeight: 500 }}>{prediction.eco_tip}</p>
                  </div>
                </div>
              </div>

              {/* MAPS & RECOMMENDATION CARD VIEW */}
              {userCoords && (
                <div className="map-outer-container">
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FiMapPin style={{ color: 'var(--color-primary)' }} /> Nearby Recycling Depots
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                          Showing collection stations matching waste class: <strong>{prediction.category}</strong>
                        </p>
                      </div>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowLocationModal(true)}>
                        Change Address
                      </button>
                    </div>

                    {/* Filter and Search Bar */}
                    <div className="map-filters-bar glass-panel" style={{ padding: '12px', border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.15)', marginBottom: '16px' }}>
                      <div className="search-input-wrapper" style={{ maxWidth: 'none' }}>
                        <FiSearch />
                        <input 
                          type="text" 
                          placeholder="Search center name or address..." 
                          className="form-input"
                          value={searchCity}
                          onChange={(e) => setSearchCity(e.target.value)}
                        />
                      </div>
                      
                      <div>
                        <select value={searchCategory} onChange={(e) => setSearchCategory(e.target.value)}>
                          <option value="All">All Categories</option>
                          <option value="Plastic">Plastic</option>
                          <option value="Metal">Metal</option>
                          <option value="Paper">Paper</option>
                          <option value="Glass">Glass</option>
                          <option value="Organic">Organic</option>
                          <option value="Hazardous">Hazardous</option>
                        </select>
                      </div>

                      <div>
                        <select value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))}>
                          <option value={5}>Within 5 km</option>
                          <option value={10}>Within 10 km</option>
                          <option value={25}>Within 25 km</option>
                          <option value={50}>Within 50 km</option>
                        </select>
                      </div>
                    </div>

                    {/* Map Canvas */}
                    <div className="map-card">
                      <div ref={mapContainerRef} className="map-canvas" />
                    </div>

                    {/* Centers List & Recommendation Cards */}
                    <div className="centers-list-container">
                      {filteredCentersList.length > 0 ? (
                        filteredCentersList.map((center) => (
                          <div 
                            key={center.id} 
                            onClick={() => handleCenterClick(center)}
                            className={`glass-panel center-recommendation-card ${highlightedCenterId === center.id ? 'highlighted' : ''}`}
                            style={{ cursor: 'pointer', transition: 'var(--transition-smooth)' }}
                          >
                            <div>
                              <div className="center-card-header">
                                <h4>{center.name}</h4>
                                <span className="rating-badge"><FiStar /> {center.rating}</span>
                              </div>
                              <div className="center-card-details" style={{ marginTop: '12px' }}>
                                <span><FiMapPin /> {center.address} ({center.distance} km)</span>
                                <span><FiClock /> {center.opening_hours} | Travel: <strong>{center.travel_time}</strong></span>
                                <span><FiLayers /> Accepts: {center.accepted_types.join(', ')}</span>
                              </div>
                            </div>

                            <div className="center-card-actions" style={{ marginTop: '16px' }} onClick={(e) => e.stopPropagation()}>
                              <a 
                                href={`tel:${center.phone}`} 
                                className="btn btn-secondary"
                              >
                                <FiPhone /> Call Center
                              </a>
                              <a 
                                href={`https://www.google.com/maps/dir/?api=1&destination=${center.latitude},${center.longitude}`} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="btn btn-primary eco-glow"
                              >
                                <FiNavigation /> Directions
                              </a>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="glass-panel" style={{ gridColumn: 'span 3', padding: '40px', textAlign: 'center', border: '1px dashed var(--color-error)' }}>
                          <FiAlertCircle size={40} style={{ color: 'var(--color-error)', marginBottom: '12px' }} />
                          <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No nearby recycling centers found.</h4>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>
                            We couldn't locate active recycling facilities matching your distance or category query nearby.
                          </p>
                          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: '20px', borderLeft: '3px solid var(--color-warning)', textAlign: 'left', display: 'inline-block' }}>
                            <strong>Nearest alternative recommendation:</strong>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              {getAlternativesSuggestion(prediction.category)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Manual Location Dialog Fallback Popup */}
      <AnimatePresence>
        {showLocationModal && (
          <div className="modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel location-modal"
            >
              <h3><FiMapPin style={{ color: 'var(--color-primary)' }} /> Enter Disposal Location</h3>
              <p>Geolocation is blocked or unavailable. Provide your city or address details to locate matching recycling facilities nearby.</p>
              
              <form onSubmit={handleManualLocationSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="city-input">City Name</label>
                  <input 
                    type="text" 
                    id="city-input"
                    className="form-input" 
                    placeholder="e.g. Cupertino, New York"
                    value={manualAddress.city}
                    onChange={(e) => setManualAddress({ ...manualAddress, city: e.target.value })}
                    required
                  />
                </div>

                <div className="modal-row">
                  <div className="form-group">
                    <label htmlFor="pin-input">Pincode</label>
                    <input 
                      type="text" 
                      id="pin-input"
                      className="form-input" 
                      placeholder="95014"
                      value={manualAddress.pincode}
                      onChange={(e) => setManualAddress({ ...manualAddress, pincode: e.target.value })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="address-input">Street Address (Optional)</label>
                    <input 
                      type="text" 
                      id="address-input"
                      className="form-input" 
                      placeholder="Apple Park Way"
                      value={manualAddress.address}
                      onChange={(e) => setManualAddress({ ...manualAddress, address: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowLocationModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary eco-glow" style={{ flex: 1 }}>
                    Locate Centers
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
