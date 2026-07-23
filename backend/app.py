import os
import time
import random
import sqlite3
import hmac
import hashlib
import base64
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app)

# Configuration
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database.db')
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}
MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10MB
JWT_SECRET = "snapnsort-pro-super-secret-key-1024"

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Custom JWT Tokens Helpers (HMAC HS256)
def base64url_encode(payload_bytes):
    return base64.urlsafe_b64encode(payload_bytes).rstrip(b'=').decode('utf-8')

def base64url_decode(payload_str):
    padding = '=' * (4 - len(payload_str) % 4)
    return base64.urlsafe_b64decode(payload_str + padding)

def create_jwt(user_id, email):
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": user_id,
        "email": email,
        "exp": int(time.time()) + (7 * 86400) # 7 days expiry
    }
    header_encoded = base64url_encode(json.dumps(header).encode('utf-8'))
    payload_encoded = base64url_encode(json.dumps(payload).encode('utf-8'))
    
    signature_base = f"{header_encoded}.{payload_encoded}".encode('utf-8')
    signature = hmac.new(JWT_SECRET.encode('utf-8'), signature_base, hashlib.sha256).digest()
    signature_encoded = base64url_encode(signature)
    
    return f"{header_encoded}.{payload_encoded}.{signature_encoded}"

def verify_jwt(token):
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header_encoded, payload_encoded, signature_encoded = parts
        signature_base = f"{header_encoded}.{payload_encoded}".encode('utf-8')
        expected_sig = hmac.new(JWT_SECRET.encode('utf-8'), signature_base, hashlib.sha256).digest()
        expected_sig_encoded = base64url_encode(expected_sig)
        
        if not hmac.compare_digest(signature_encoded, expected_sig_encoded):
            return None
            
        payload = json.loads(base64url_decode(payload_encoded).decode('utf-8'))
        if payload["exp"] < int(time.time()):
            return None # Expired
            
        return payload
    except Exception:
        return None

# Auth check helper
def get_current_user_id(req):
    auth_header = req.headers.get('Authorization')
    if not auth_header or not auth_header.startswith('Bearer '):
        return None
    token = auth_header.split(' ')[1]
    payload = verify_jwt(token)
    if not payload:
        return None
    return payload["sub"]

# SQLite helper
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# Database Initialization
def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Drop tables to recreate with Auth link schema
    cursor.execute('DROP TABLE IF EXISTS scans')
    cursor.execute('DROP TABLE IF EXISTS users')
    
    # 1. Create Users Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            phone TEXT,
            city TEXT,
            country TEXT,
            profile_pic TEXT,
            dark_mode BOOLEAN DEFAULT 1,
            notifications BOOLEAN DEFAULT 1
        )
    ''')
    
    # 2. Create Scans Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            object_name TEXT NOT NULL,
            category TEXT NOT NULL,
            confidence REAL NOT NULL,
            recyclable BOOLEAN NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT NOT NULL,
            image_url TEXT,
            user_location TEXT,
            nearest_center TEXT,
            eco_score INTEGER,
            eco_impact TEXT,
            favorite BOOLEAN DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    ''')
    
    # 3. Seed Mock User and Scans
    demo_email = "darun@snapnsort.org"
    demo_pass_hash = generate_password_hash("Password123")
    
    cursor.execute('''
        INSERT INTO users (email, password_hash, full_name, phone, city, country, profile_pic)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (
        demo_email,
        demo_pass_hash,
        "Darun Eco",
        "+1 (408) 555-0100",
        "Cupertino",
        "United States",
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
    ))
    user_id = cursor.lastrowid
    
    # Seed scans linked to the mock user
    mock_data = [
        (user_id, "Plastic Water Bottle", "Plastic", 98.74, 1, "2026-07-09", "14:23", "Recycled", 
         "https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "EcoCycle Resources", 50, "Diverted 0.02 kg of plastic. Avoided 0.12 kg CO2. Saved 2.0 L water.", 0),
        
        (user_id, "Cardboard Delivery Box", "Cardboard", 97.45, 1, "2026-07-08", "09:15", "Recycled", 
         "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "Universal Paper & Pulp", 50, "Diverted 0.15 kg of cardboard. Saved 0.0075 trees. Saved 1.5 L water.", 1),
        
        (user_id, "Apple Core", "Organic", 96.89, 0, "2026-07-07", "18:40", "Composted", 
         "https://images.unsplash.com/photo-1568393691622-c7ba131d63b6?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "BioCompost Organics Facility", 30, "Diverted 0.1 kg of organic compost. Avoided 0.08 kg CO2.", 0),
        
        (user_id, "Aluminum Beverage Can", "Metal", 99.12, 1, "2026-07-07", "12:04", "Recycled", 
         "https://images.unsplash.com/photo-1527960656366-ee2a999e32e6?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "EcoCycle Resources", 50, "Diverted 0.015 kg of metal. Avoided 0.95 kg CO2. Saved 0.35 kWh energy.", 1),
        
        (user_id, "Alkaline AA Battery", "Battery", 94.21, 0, "2026-07-05", "11:30", "Hazardous", 
         "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "HazardSafe Solutions", 40, "Diverted 0.05 kg of battery toxins.", 0),
        
        (user_id, "Newspaper", "Paper", 95.80, 1, "2026-07-04", "10:10", "Recycled", 
         "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "Universal Paper & Pulp", 50, "Diverted 0.15 kg of paper. Saved 0.0075 trees. Saved 3.5 L water.", 0),
        
        (user_id, "Glass Pickle Jar", "Glass", 92.15, 1, "2026-07-03", "16:45", "Recycled", 
         "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "ClearGlass Bottle Depot", 50, "Diverted 0.25 kg of glass. Avoided 0.22 kg CO2.", 0),
        
        (user_id, "Broken Smartphone Screen", "E-Waste", 91.50, 0, "2026-06-25", "14:15", "Hazardous", 
         "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "HazardSafe Solutions", 40, "Diverted 0.05 kg of electronics toxins.", 0),
        
        (user_id, "Plastic Grocery Bag", "Plastic", 93.62, 1, "2026-07-09", "16:30", "Recycled", 
         "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60", 
         "37.3318, -122.0312", "EcoCycle Resources", 50, "Diverted 0.02 kg of plastic packaging. Avoided 0.12 kg CO2.", 0)
    ]
    
    cursor.executemany('''
        INSERT INTO scans (user_id, object_name, category, confidence, recyclable, date, time, status, image_url, user_location, nearest_center, eco_score, eco_impact, favorite)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', mock_data)
    
    conn.commit()
    conn.close()

init_db()

# Models & Factors Configuration
MOCK_PREDICTIONS = [
    {
        "object_name": "Plastic Water Bottle",
        "category": "Plastic",
        "confidence": 98.74,
        "recyclable": True,
        "description": "A PET plastic bottle commonly used for beverages.",
        "decomposition_time": "450 Years",
        "environmental_impact": "Plastic waste pollutes oceans and takes centuries to decompose.",
        "reuse_suggestions": ["Reuse as a planter", "Store small objects", "DIY craft"],
        "recycling_process": "Collected → Sorted → Cleaned → Shredded → Melted → Manufactured into new products.",
        "disposal_method": "Place in Plastic Recycling Bin",
        "eco_tip": "Reduce single-use plastics by carrying reusable bottles."
    },
    {
        "object_name": "Aluminum Beverage Can",
        "category": "Metal",
        "confidence": 99.12,
        "recyclable": True,
        "description": "An aluminum can commonly used for sodas and carbonated drinks.",
        "decomposition_time": "200-500 Years",
        "environmental_impact": "Bauxite mining is highly energy-intensive. Recycling saves 95% of that energy.",
        "reuse_suggestions": ["Use as a penholder", "Organize desk items"],
        "recycling_process": "Sorted → Melted down → Cast into ingots → Rolled into sheets.",
        "disposal_method": "Wash and toss in Aluminum Recycling Bin",
        "eco_tip": "Aluminum is infinitely recyclable. Always recycle your cans!"
    },
    {
        "object_name": "Cardboard Delivery Box",
        "category": "Cardboard",
        "confidence": 97.45,
        "recyclable": True,
        "description": "Corrugated cardboard shipping container used for delivery.",
        "decomposition_time": "2 Months",
        "environmental_impact": "Decomposes quickly, but logging trees impacts global carbon offset buffers.",
        "reuse_suggestions": ["Storage container", "Compost bin structural component"],
        "recycling_process": "Pulped → De-inked → Mixed with water → Flattened and dried.",
        "disposal_method": "Flatten and place in Cardboard Recycling Bin",
        "eco_tip": "Always flatten your boxes to save space in collection trucks."
    },
    {
        "object_name": "Apple Core",
        "category": "Organic",
        "confidence": 96.89,
        "recyclable": False,
        "description": "Organic fruit remains from eating an apple.",
        "decomposition_time": "1-2 Months",
        "environmental_impact": "In landfills, organic waste decomposes anaerobically producing methane.",
        "reuse_suggestions": ["Add to backyard compost", "Vermicomposting food"],
        "recycling_process": "Composting → Decomposition by microbes → Nutrient-rich soil.",
        "disposal_method": "Toss into Green Organic Waste / Compost Bin",
        "eco_tip": "Start a home compost bin to turn food waste into gold for your garden."
    },
    {
        "object_name": "Glass Jar",
        "category": "Glass",
        "confidence": 95.34,
        "recyclable": True,
        "description": "A glass jar used for food preservation.",
        "decomposition_time": "1 Million Years",
        "environmental_impact": "Glass doesn't degrade, but it's 100% recyclable infinitely.",
        "reuse_suggestions": ["Storage for spices", "Save leftovers"],
        "recycling_process": "Crushed into cullet → Melted in furnace → Molded into new glass.",
        "disposal_method": "Rinse and place in Glass Recycling Bin",
        "eco_tip": "Glass is 100% recyclable, forever. Wash it out first."
    },
    {
        "object_name": "AA Alkaline Battery",
        "category": "Battery",
        "confidence": 94.21,
        "recyclable": False,
        "description": "Common household dry-cell battery.",
        "decomposition_time": "100 Years",
        "environmental_impact": "Contains toxic chemicals that can leach into soil and groundwater.",
        "reuse_suggestions": ["Switch to rechargeable batteries"],
        "recycling_process": "Crushed → Separated into zinc, steel, and chemical compounds.",
        "disposal_method": "Take to a dedicated Battery Recycling Point. Do not throw in trash.",
        "eco_tip": "Never mix batteries with regular trash. Keep a collection jar."
    },
    {
        "object_name": "Newspaper",
        "category": "Paper",
        "confidence": 95.80,
        "recyclable": True,
        "description": "Discarded newsprint papers.",
        "decomposition_time": "6 Weeks",
        "environmental_impact": "Paper mills are energy intensive, but recycling pulp saves logging resources.",
        "reuse_suggestions": ["Window cleaning wiper", "Packing paper padding"],
        "recycling_process": "De-inked → Pulped with water → Dried and pressed.",
        "disposal_method": "Place in Paper Recycling Bin",
        "eco_tip": "Keep paper clean and dry for recycling."
    }
]

MOCK_CENTERS = [
    {"name": "EcoCycle Resources", "latOffset": 0.011, "lngOffset": -0.015, "types": ["Plastic", "Metal", "Glass"]},
    {"name": "BioCompost Organics Facility", "latOffset": -0.018, "lngOffset": 0.022, "types": ["Organic"]},
    {"name": "HazardSafe Solutions", "latOffset": 0.025, "lngOffset": 0.005, "types": ["Hazardous", "Metal", "Battery", "E-Waste"]},
    {"name": "Universal Paper & Pulp", "latOffset": -0.009, "lngOffset": -0.019, "types": ["Paper", "Plastic", "Cardboard"]},
    {"name": "ClearGlass Bottle Depot", "latOffset": 0.005, "lngOffset": 0.018, "types": ["Glass"]}
]

ECO_FACTORS = {
    "Plastic": { "co2": 0.12, "water": 2.0, "energy": 0.08, "trees": 0.0, "waste": 0.02, "ocean": 0.02, "points": 50 },
    "Metal": { "co2": 0.95, "water": 0.1, "energy": 0.35, "trees": 0.0, "waste": 0.015, "ocean": 0.015, "points": 50 },
    "Cardboard": { "co2": 0.38, "water": 1.5, "energy": 0.22, "trees": 0.0075, "waste": 0.15, "ocean": 0.0, "points": 50 },
    "Paper": { "co2": 0.45, "water": 3.5, "energy": 0.22, "trees": 0.0075, "waste": 0.15, "ocean": 0.0, "points": 50 },
    "Glass": { "co2": 0.22, "water": 0.5, "energy": 0.15, "trees": 0.0, "waste": 0.25, "ocean": 0.0, "points": 50 },
    "Organic": { "co2": 0.08, "water": 0.2, "energy": 0.01, "trees": 0.0, "waste": 0.10, "ocean": 0.0, "points": 30 },
    "Battery": { "co2": 0.05, "water": 1.5, "energy": 0.10, "trees": 0.0, "waste": 0.05, "ocean": 0.0, "points": 40 },
    "E-Waste": { "co2": 0.05, "water": 1.5, "energy": 0.10, "trees": 0.0, "waste": 0.05, "ocean": 0.0, "points": 40 },
    "Textile": { "co2": 0.0, "water": 0.0, "energy": 0.0, "trees": 0.0, "waste": 0.15, "ocean": 0.0, "points": 10 },
    "Others": { "co2": 0.0, "water": 0.0, "energy": 0.0, "trees": 0.0, "waste": 0.05, "ocean": 0.0, "points": 10 }
}

def haversine_distance(lat1, lon1, lat2, lon2):
    import math
    R = 6371
    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    a = (math.sin(dLat / 2) * math.sin(dLat / 2) +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dLon / 2) * math.sin(dLon / 2))
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# =====================================================================
# AUTH API ENDPOINTS
# =====================================================================

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    full_name = data.get('full_name')
    
    if not email or not password or not full_name:
        return jsonify({'error': 'Email, password, and full name are required.'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check duplicate
    cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
    if cursor.fetchone():
        conn.close()
        return jsonify({'error': 'An account with this email address already exists.'}), 400
        
    pass_hash = generate_password_hash(password)
    
    try:
        cursor.execute('''
            INSERT INTO users (email, password_hash, full_name, profile_pic)
            VALUES (?, ?, ?, ?)
        ''', (
            email, 
            pass_hash, 
            full_name, 
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" # default
        ))
        user_id = cursor.lastrowid
        conn.commit()
        
        # Log mock stats for this new user so their dashboard doesn't start empty!
        mock_scans = [
            (user_id, "Plastic Water Bottle", "Plastic", 97.5, 1, "2026-07-10", "08:12", "Recycled", "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60", "37.3318, -122.0312", "EcoCycle Resources", 50, "Diverted 0.02 kg. Prevented 0.12 kg CO2.", 0),
            (user_id, "Aluminum Beverage Can", "Metal", 98.2, 1, "2026-07-09", "12:15", "Recycled", "https://images.unsplash.com/photo-1527960656366-ee2a999e32e6?w=100&auto=format&fit=crop&q=60", "37.3318, -122.0312", "EcoCycle Resources", 50, "Diverted 0.015 kg. Prevented 0.95 kg CO2.", 0)
        ]
        cursor.executemany('''
            INSERT INTO scans (user_id, object_name, category, confidence, recyclable, date, time, status, image_url, user_location, nearest_center, eco_score, eco_impact, favorite)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', mock_scans)
        conn.commit()
        
        token = create_jwt(user_id, email)
        conn.close()
        
        return jsonify({
            'token': token,
            'user': {
                'id': user_id,
                'email': email,
                'full_name': full_name,
                'phone': '',
                'city': '',
                'country': '',
                'profile_pic': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                'dark_mode': True,
                'notifications': True
            }
        }), 201
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'error': 'Email and password are required.'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE email = ?', (email,))
    user = cursor.fetchone()
    conn.close()
    
    if not user or not check_password_hash(user['password_hash'], password):
        return jsonify({'error': 'Invalid email address or password.'}), 401
        
    token = create_jwt(user['id'], user['email'])
    
    return jsonify({
        'token': token,
        'user': {
            'id': user['id'],
            'email': user['email'],
            'full_name': user['full_name'],
            'phone': user['phone'] or '',
            'city': user['city'] or '',
            'country': user['country'] or '',
            'profile_pic': user['profile_pic'] or 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            'dark_mode': bool(user['dark_mode']),
            'notifications': bool(user['notifications'])
        }
    }), 200

@app.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email')
    if not email:
        return jsonify({'error': 'Email address is required.'}), 400
        
    # Simulate email dispatch
    return jsonify({'message': f'Password recovery instructions dispatched to {email}.'}), 200

@app.route('/api/auth/me', methods=['GET'])
def get_me():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized. Invalid auth token.'}), 401
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = cursor.fetchone()
    conn.close()
    
    if not user:
        return jsonify({'error': 'User not found.'}), 404
        
    return jsonify({
        'id': user['id'],
        'email': user['email'],
        'full_name': user['full_name'],
        'phone': user['phone'] or '',
        'city': user['city'] or '',
        'country': user['country'] or '',
        'profile_pic': user['profile_pic'] or 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        'dark_mode': bool(user['dark_mode']),
        'notifications': bool(user['notifications'])
    }), 200

@app.route('/api/auth/profile', methods=['PUT'])
def update_profile():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    data = request.get_json() or {}
    full_name = data.get('full_name')
    phone = data.get('phone')
    city = data.get('city')
    country = data.get('country')
    profile_pic = data.get('profile_pic')
    dark_mode = data.get('dark_mode')
    notifications = data.get('notifications')
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        UPDATE users
        SET full_name = COALESCE(?, full_name),
            phone = COALESCE(?, phone),
            city = COALESCE(?, city),
            country = COALESCE(?, country),
            profile_pic = COALESCE(?, profile_pic),
            dark_mode = COALESCE(?, dark_mode),
            notifications = COALESCE(?, notifications)
        WHERE id = ?
    ''', (full_name, phone, city, country, profile_pic, dark_mode, notifications, user_id))
    
    conn.commit()
    
    # fetch updated user
    cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = cursor.fetchone()
    conn.close()
    
    return jsonify({
        'id': user['id'],
        'email': user['email'],
        'full_name': user['full_name'],
        'phone': user['phone'] or '',
        'city': user['city'] or '',
        'country': user['country'] or '',
        'profile_pic': user['profile_pic'] or 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        'dark_mode': bool(user['dark_mode']),
        'notifications': bool(user['notifications'])
    }), 200

@app.route('/api/auth/password', methods=['PUT'])
def change_password():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    data = request.get_json() or {}
    current_password = data.get('current_password')
    new_password = data.get('new_password')
    
    if not current_password or not new_password:
        return jsonify({'error': 'Current and new password are required.'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT password_hash FROM users WHERE id = ?', (user_id,))
    row = cursor.fetchone()
    
    if not row or not check_password_hash(row['password_hash'], current_password):
        conn.close()
        return jsonify({'error': 'Incorrect current password.'}), 400
        
    new_hash = generate_password_hash(new_password)
    cursor.execute('UPDATE users SET password_hash = ? WHERE id = ?', (new_hash, user_id))
    conn.commit()
    conn.close()
    
    return jsonify({'message': 'Password modified successfully.'}), 200

# =====================================================================
# DYNAMIC USER SCANS API
# =====================================================================

@app.route('/predict', methods=['POST'])
def predict():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized. Please login to run AI scans.'}), 401
        
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided in request.'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected.'}), 400
        
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file format.'}), 400
        
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    time.sleep(1.2)
    
    lower_fn = filename.lower()
    prediction_result = None
    if 'bottle' in lower_fn or 'plastic' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[0]
    elif 'can' in lower_fn or 'soda' in lower_fn or 'metal' in lower_fn or 'aluminum' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[1]
    elif 'box' in lower_fn or 'cardboard' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[2]
    elif 'apple' in lower_fn or 'core' in lower_fn or 'organic' in lower_fn or 'food' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[3]
    elif 'jar' in lower_fn or 'glass' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[4]
    elif 'battery' in lower_fn or 'cell' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[5]
    elif 'paper' in lower_fn or 'news' in lower_fn:
        prediction_result = MOCK_PREDICTIONS[6]
    else:
        prediction_result = random.choice(MOCK_PREDICTIONS)
        
    try:
        os.remove(filepath)
    except Exception:
        pass
        
    response_data = prediction_result.copy()
    response_data["confidence"] = round(response_data["confidence"] + random.uniform(-1.0, 0.8), 2)
    response_data["confidence"] = min(max(response_data["confidence"], 80.0), 99.99)
    
    latitude = request.form.get('latitude')
    longitude = request.form.get('longitude')
    
    user_location = "Location Disabled"
    nearest_center = "None (Map Disabled)"
    
    if latitude and longitude:
        try:
            user_lat = float(latitude)
            user_lng = float(longitude)
            user_location = f"{round(user_lat, 4)}, {round(user_lng, 4)}"
            
            category = response_data["category"]
            valid_centers = [c for c in MOCK_CENTERS if category in c["types"]]
            if not valid_centers:
                valid_centers = MOCK_CENTERS
                
            closest = None
            min_dist = float('inf')
            for c in valid_centers:
                c_lat = user_lat + c["latOffset"]
                c_lng = user_lng + c["lngOffset"]
                dist = haversine_distance(user_lat, user_lng, c_lat, c_lng)
                if dist < min_dist:
                    min_dist = dist
                    closest = c
            
            if closest:
                nearest_center = closest["name"]
        except Exception:
            pass
            
    cat = response_data["category"]
    factor = ECO_FACTORS.get(cat, ECO_FACTORS["Others"])
    eco_score = factor["points"]
    
    impact_text = f"Diverted {factor['waste']} kg."
    if factor["co2"] > 0:
         impact_text += f" Prevented {factor['co2']} kg CO2."
    if factor["water"] > 0:
         impact_text += f" Saved {factor['water']} L water."
    
    status = "Disposed"
    if response_data["recyclable"]:
        status = "Recycled"
    elif cat == "Organic":
        status = "Composted"
    elif cat in ["Hazardous", "Battery", "E-Waste"]:
        status = "Hazardous"
        
    image_placeholders = {
        "Plastic": "https://images.unsplash.com/photo-1605647540924-852290f6b0d5?w=100&auto=format&fit=crop&q=60",
        "Metal": "https://images.unsplash.com/photo-1527960656366-ee2a999e32e6?w=100&auto=format&fit=crop&q=60",
        "Cardboard": "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?w=100&auto=format&fit=crop&q=60",
        "Organic": "https://images.unsplash.com/photo-1568393691622-c7ba131d63b6?w=100&auto=format&fit=crop&q=60",
        "Glass": "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=100&auto=format&fit=crop&q=60",
        "Battery": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=100&auto=format&fit=crop&q=60",
        "Paper": "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=100&auto=format&fit=crop&q=60",
    }
    img_url = image_placeholders.get(cat, "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=100&auto=format&fit=crop&q=60")

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        current_date = time.strftime("%Y-%m-%d")
        current_time = time.strftime("%H:%M")
        
        cursor.execute('''
            INSERT INTO scans (user_id, object_name, category, confidence, recyclable, date, time, status, image_url, user_location, nearest_center, eco_score, eco_impact, favorite)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        ''', (
            user_id,
            response_data["object_name"],
            cat,
            response_data["confidence"],
            1 if response_data["recyclable"] else 0,
            current_date,
            current_time,
            status,
            img_url,
            user_location,
            nearest_center,
            eco_score,
            impact_text
        ))
        conn.commit()
        conn.close()
    except Exception as db_err:
        print(f"Failed logging to DB: {db_err}")

    return jsonify(response_data)

@app.route('/api/scans', methods=['GET'])
def get_scans():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        # Filter scans only for the logged in user
        cursor.execute('SELECT * FROM scans WHERE user_id = ? ORDER BY id DESC', (user_id,))
        rows = cursor.fetchall()
        conn.close()
        
        scans_list = []
        for r in rows:
            scans_list.append({
                "id": r["id"],
                "object_name": r["object_name"],
                "category": r["category"],
                "confidence": r["confidence"],
                "recyclable": bool(r["recyclable"]),
                "date": r["date"],
                "time": r["time"],
                "status": r["status"],
                "image_url": r["image_url"],
                "user_location": r["user_location"],
                "nearest_center": r["nearest_center"],
                "eco_score": r["eco_score"],
                "eco_impact": r["eco_impact"],
                "favorite": bool(r["favorite"])
            })
            
        return jsonify(scans_list)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/scans/<int:scan_id>/favorite', methods=['PUT'])
def toggle_favorite(scan_id):
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check ownership
        cursor.execute('SELECT favorite FROM scans WHERE id = ? AND user_id = ?', (scan_id, user_id))
        row = cursor.fetchone()
        if not row:
            conn.close()
            return jsonify({'error': 'Scan record not found or unauthorized.'}), 404
            
        new_fav = 0 if row['favorite'] else 1
        cursor.execute('UPDATE scans SET favorite = ? WHERE id = ?', (new_fav, scan_id))
        conn.commit()
        conn.close()
        
        return jsonify({'favorite': bool(new_fav)}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/scans/<int:scan_id>', methods=['DELETE'])
def delete_scan(scan_id):
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check ownership
        cursor.execute('SELECT id FROM scans WHERE id = ? AND user_id = ?', (scan_id, user_id))
        if not cursor.fetchone():
            conn.close()
            return jsonify({'error': 'Scan record not found or unauthorized.'}), 404
            
        cursor.execute('DELETE FROM scans WHERE id = ?', (scan_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': f'Scan {scan_id} deleted successfully.'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/scans', methods=['DELETE'])
def delete_all_scans():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM scans WHERE user_id = ?', (user_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'All user scans deleted successfully.'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# =====================================================================
# USER ENVIRONMENTAL DATA
# =====================================================================

@app.route('/api/eco_impact', methods=['GET'])
def get_eco_impact():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        # Filter scans only for the logged in user
        cursor.execute('SELECT category, recyclable, date FROM scans WHERE user_id = ?', (user_id,))
        rows = cursor.fetchall()
        conn.close()

        total_scans = len(rows)
        recyclable_items = 0
        plastic_items_count = 0
        
        trees_saved = 0.0
        co2_prevented = 0.0
        water_saved = 0.0
        energy_saved = 0.0
        plastic_diverted = 0.0
        waste_diverted = 0.0
        ocean_pollution = 0.0
        eco_score = 0

        current_month_prefix = time.strftime("%Y-%m")
        monthly_co2 = 0.0
        monthly_waste = 0.0
        monthly_trees = 0.0
        monthly_water = 0.0

        for r in rows:
            category = r["category"]
            recyclable = bool(r["recyclable"])
            date = r["date"]
            
            factor = ECO_FACTORS.get(category, ECO_FACTORS["Others"])
            eco_score += factor["points"]
            
            if recyclable or category == "Organic" or category in ["Battery", "E-Waste"]:
                co2_prevented += factor["co2"]
                water_saved += factor["water"]
                energy_saved += factor["energy"]
                trees_saved += factor["trees"]
                waste_diverted += factor["waste"]
                ocean_pollution += factor["ocean"]
                
                if category == "Plastic":
                    plastic_diverted += factor["waste"]
                    plastic_items_count += 1
                
                if recyclable:
                    recyclable_items += 1
                    
                if date.startswith(current_month_prefix):
                    monthly_co2 += factor["co2"]
                    monthly_waste += factor["waste"]
                    monthly_trees += factor["trees"]
                    monthly_water += factor["water"]

        recycling_success_rate = 0.0
        if total_scans > 0:
            recycling_success_rate = round((recyclable_items / total_scans) * 100, 1)

        # Gamified levels threshold determination
        level = "Eco Beginner"
        next_level_points = 150
        level_progress = 0.0
        
        if eco_score > 1500:
            level = "Top Contributor"
            next_level_points = 3000
            level_progress = min(round((eco_score / 3000) * 100, 1), 100.0)
        elif eco_score > 800:
            level = "Earth Saver"
            next_level_points = 1500
            level_progress = round(((eco_score - 800) / (1500 - 800)) * 100, 1)
        elif eco_score > 400:
            level = "Green Hero"
            next_level_points = 800
            level_progress = round(((eco_score - 400) / (800 - 400)) * 100, 1)
        elif eco_score > 150:
            level = "Recycler"
            next_level_points = 400
            level_progress = round(((eco_score - 150) / (400 - 150)) * 100, 1)
        else:
            level_progress = round((eco_score / 150) * 100, 1)

        trees_saved = round(trees_saved, 3)
        co2_prevented = round(co2_prevented, 2)
        water_saved = round(water_saved, 1)
        energy_saved = round(energy_saved, 2)
        plastic_diverted = round(plastic_diverted, 3)
        waste_diverted = round(waste_diverted, 2)
        ocean_pollution = round(ocean_pollution, 3)
        
        monthly_co2 = round(monthly_co2, 2)
        monthly_waste = round(monthly_waste, 2)
        monthly_trees = round(monthly_trees, 3)
        monthly_water = round(monthly_water, 1)

        insights = [
            f"Great job! You recycled {plastic_items_count} plastic items this month." if plastic_items_count > 0 else "Carry reusable items to reduce single-use plastic loads.",
            f"You prevented approximately {co2_prevented} kg of CO2 emissions.",
            f"You have diverted {waste_diverted} kg of waste from landfills.",
            "Recycling aluminum saves 95% of the energy needed to mine virgin ores."
        ]

        monthly_contribution = []
        for w in range(3, -1, -1):
            date_start = f"-{(w+1)*7}"
            date_end = f"-{w*7}"
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT category, recyclable FROM scans WHERE user_id = ? AND date >= date('now', ? || ' days') AND date < date('now', ? || ' days')", (user_id, date_start, date_end))
            weekly_rows = cursor.fetchall()
            conn.close()
            
            weekly_co2 = 0.0
            for r in weekly_rows:
                factor = ECO_FACTORS.get(r["category"], ECO_FACTORS["Others"])
                weekly_co2 += factor["co2"]
            
            monthly_contribution.append({"week": f"Week {4-w}", "co2": round(weekly_co2, 2)})

        eco_growth = []
        cumulative_score = 0
        for i in range(6, -1, -1):
            date_check = time.strftime("%Y-%m-%d", time.localtime(time.time() - i * 86400))
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT category FROM scans WHERE user_id = ? AND date = ?", (user_id, date_check))
            day_rows = cursor.fetchall()
            conn.close()
            
            day_points = sum(ECO_FACTORS.get(r["category"], ECO_FACTORS["Others"])["points"] for r in day_rows)
            cumulative_score += day_points
            
            label = time.strftime("%b %d", time.localtime(time.time() - i * 86400))
            eco_growth.append({"date": label, "score": max(eco_score - 200 + cumulative_score, 0)})

        co2_per_cat = {}
        for category, factor in ECO_FACTORS.items():
            if factor["co2"] > 0:
                conn = get_db_connection()
                cursor = conn.cursor()
                cursor.execute("SELECT COUNT(*) FROM scans WHERE user_id = ? AND category = ?", (user_id, category))
                qty = cursor.fetchone()[0]
                conn.close()
                co2_per_cat[category] = round(qty * factor["co2"], 2)

        return jsonify({
            "metrics": {
                "trees_saved": trees_saved,
                "co2_prevented": co2_prevented,
                "water_saved": water_saved,
                "energy_saved": energy_saved,
                "plastic_diverted": plastic_diverted,
                "waste_diverted": waste_diverted,
                "ocean_pollution": ocean_pollution,
                "recycling_success_rate": recycling_success_rate
            },
            "gamification": {
                "eco_score": eco_score,
                "level": level,
                "next_level_points": next_level_points,
                "progress": level_progress
            },
            "monthly_impact": {
                "co2_saved": monthly_co2,
                "waste_recycled": monthly_waste,
                "trees_saved": monthly_trees,
                "water_saved": monthly_water
            },
            "insights": insights,
            "charts": {
                "monthly_contribution": monthly_contribution,
                "eco_growth": eco_growth,
                "co2_per_category": co2_per_cat
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    user_id = get_current_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized.'}), 401
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute('SELECT COUNT(*) FROM scans WHERE user_id = ?', (user_id,))
        total_uploads = cursor.fetchone()[0]
        
        cursor.execute('SELECT COUNT(*) FROM scans WHERE user_id = ? AND recyclable = 1', (user_id,))
        recyclable_count = cursor.fetchone()[0]
        non_recyclable_count = total_uploads - recyclable_count
        
        current_date_str = time.strftime("%Y-%m-%d")
        
        cursor.execute('SELECT COUNT(*) FROM scans WHERE user_id = ? AND date = ?', (user_id, current_date_str))
        today_uploads = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM scans WHERE user_id = ? AND date >= date('now', '-7 days')", (user_id,))
        weekly_uploads = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM scans WHERE user_id = ? AND date >= date('now', '-30 days')", (user_id,))
        monthly_uploads = cursor.fetchone()[0]
        
        cursor.execute('SELECT category, COUNT(*) as qty FROM scans WHERE user_id = ? GROUP BY category', (user_id,))
        cat_rows = cursor.fetchall()
        category_counts = {c["category"]: c["qty"] for c in cat_rows}
        
        categories_list = ["Plastic", "Paper", "Glass", "Metal", "Organic", "Battery", "E-Waste", "Cardboard", "Textile", "Others"]
        category_distribution = {cat: category_counts.get(cat, 0) for cat in categories_list}
        
        other_qty = 0
        for category, qty in category_counts.items():
            if category not in categories_list:
                other_qty += qty
        category_distribution["Others"] += other_qty

        daily_trends = []
        for i in range(6, -1, -1):
            date_check = time.strftime("%Y-%m-%d", time.localtime(time.time() - i * 86400))
            cursor.execute('SELECT COUNT(*) FROM scans WHERE user_id = ? AND date = ?', (user_id, date_check))
            qty = cursor.fetchone()[0]
            
            label = time.strftime("%b %d", time.localtime(time.time() - i * 86400))
            daily_trends.append({"date": label, "count": qty})

        weekly_trends = []
        for w in range(3, -1, -1):
            cursor.execute("SELECT COUNT(*) FROM scans WHERE user_id = ? AND date >= date('now', ? || ' days') AND date < date('now', ? || ' days')", (user_id, f"-{(w+1)*7}", f"-{w*7}"))
            qty = cursor.fetchone()[0]
            weekly_trends.append({"week": f"Week {4-w}", "count": qty})

        conn.close()
        
        return jsonify({
            "summary": {
                "total_uploads": total_uploads,
                "total_waste_classified": total_uploads,
                "recyclable_waste": recyclable_count,
                "non_recyclable_waste": non_recyclable_count,
                "today_uploads": today_uploads,
                "weekly_uploads": weekly_uploads,
                "monthly_uploads": monthly_uploads
            },
            "category_distribution": category_distribution,
            "daily_trends": daily_trends,
            "weekly_trends": weekly_trends
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({'error': 'File size exceeds maximum limit of 10 MB.'}), 413

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
