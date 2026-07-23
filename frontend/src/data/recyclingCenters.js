// Database of mock recycling centers with relative offsets to simulate local results anywhere in the world.
export const MOCK_CENTERS_TEMPLATE = [
  {
    id: 1,
    name: "EcoCycle Resources",
    latOffset: 0.011,
    lngOffset: -0.015,
    address: "1024 Emerald Way",
    phone: "+1 (408) 555-0199",
    website: "https://ecocyclehub.org",
    opening_hours: "08:00 AM - 06:00 PM",
    accepted_types: ["Plastic", "Metal", "Glass"],
    rating: 4.8,
    travel_time_base: 8 // minutes per km approximation
  },
  {
    id: 2,
    name: "BioCompost Organics Facility",
    latOffset: -0.018,
    lngOffset: 0.022,
    address: "408 Organic Lane",
    phone: "+1 (408) 555-0144",
    website: "https://biosoilcompost.com",
    opening_hours: "09:00 AM - 05:00 PM",
    accepted_types: ["Organic"],
    rating: 4.5,
    travel_time_base: 12
  },
  {
    id: 3,
    name: "HazardSafe Solutions",
    latOffset: 0.025,
    lngOffset: 0.005,
    address: "777 Industrial Blvd",
    phone: "+1 (408) 555-0211",
    website: "https://hazard-safe.com",
    opening_hours: "08:00 AM - 04:00 PM",
    accepted_types: ["Hazardous", "Metal"],
    rating: 4.9,
    travel_time_base: 10
  },
  {
    id: 4,
    name: "Universal Paper & Pulp",
    latOffset: -0.009,
    lngOffset: -0.019,
    address: "232 Forest Ave",
    phone: "+1 (408) 555-0288",
    website: "https://universalreclaim.org",
    opening_hours: "07:00 AM - 07:00 PM",
    accepted_types: ["Paper", "Plastic"],
    rating: 4.6,
    travel_time_base: 7
  },
  {
    id: 5,
    name: "ClearGlass Bottle Depot",
    latOffset: 0.005,
    lngOffset: 0.018,
    address: "90 Silicon Valley Rd",
    phone: "+1 (408) 555-0311",
    website: "https://clearglassinc.net",
    opening_hours: "08:00 AM - 05:00 PM",
    accepted_types: ["Glass"],
    rating: 4.7,
    travel_time_base: 9
  }
];

// Helper to calculate distance in km using the Haversine formula
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(1)); // return rounded distance in km
}

// Generate real coordinate centers relative to base location
export function getNearbyCenters(baseLat, baseLng, selectedCategory) {
  return MOCK_CENTERS_TEMPLATE.map(center => {
    const lat = baseLat + center.latOffset;
    const lng = baseLng + center.lngOffset;
    const distance = getHaversineDistance(baseLat, baseLng, lat, lng);
    const travelTime = Math.ceil(distance * center.travel_time_base);
    
    return {
      ...center,
      latitude: lat,
      longitude: lng,
      distance: distance,
      travel_time: `${travelTime} mins`
    };
  });
}
