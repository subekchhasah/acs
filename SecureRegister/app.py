import os
import html
from datetime import datetime, timedelta
from flask import Flask, render_template, request, jsonify, session
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

import database
from password_checker import check_password_strength
from otp_manager import generate_otp
from captcha_manager import generate_captcha

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "fallback-dev-secret-key")

limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://"
)

# Initialize Database
database.init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/check-username', methods=['POST'])
def check_username():
    data = request.get_json()
    username = html.escape(data.get('username', '').strip())
    email = html.escape(data.get('email', '').strip())
    password = data.get('password', '')
    
    if not username or not email:
        return jsonify({"valid": False, "error": "Username or Email cannot be empty"})
        
    conn = database.get_db_connection()
    user = conn.execute('SELECT id FROM users WHERE username = ? OR email = ?', (username, email)).fetchone()
    conn.close()
    
    if user:
        return jsonify({"valid": False, "error": "Username or Email already taken", "exists": True})
        
    # Check password strength
    strength = check_password_strength(password)
    if not strength['valid']:
        return jsonify({"valid": False, "error": "Password does not meet requirements", "strength": strength})
        
    # Valid step 1, setup session for step 2
    session['registration_username'] = username
    session['registration_email'] = email
    session['registration_password'] = password # Plaintext temporary store just for registration flow
    
    return jsonify({"valid": True})

@app.route('/get-captcha', methods=['GET'])
def get_captcha():
    captcha_data = generate_captcha()
    session['captcha_indices'] = captcha_data['correct_indices']
    return jsonify({
        "grid": captcha_data['grid'],
        "target": f"{captcha_data['target_animal']} {captcha_data['target_name']}"
    })

@app.route('/verify-captcha', methods=['POST'])
def verify_captcha():
    data = request.get_json()
    selected_indices = data.get('selections', [])
    correct_indices = session.get('captcha_indices', [])
    
    if sorted(selected_indices) == sorted(correct_indices) and len(correct_indices) > 0:
        session['captcha_verified'] = True
        return jsonify({"valid": True})
    else:
        return jsonify({"valid": False, "error": "Wrong selection, try again"})

@app.route('/send-otp', methods=['POST'])
@limiter.limit("5 per minute")
def send_otp():
    if not session.get('captcha_verified'):
        return jsonify({"valid": False, "error": "CAPTCHA not verified"}), 403
        
    otp = generate_otp()
    session['otp'] = otp
    session['otp_expiry'] = (datetime.now() + timedelta(minutes=5)).timestamp()
    session['otp_attempts'] = 0
    
    # In a real app we would email this. Here we just return it to display in the UI.
    return jsonify({"valid": True, "mock_otp": otp})

@app.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json()
    submitted_otp = data.get('otp', '')
    
    if 'otp' not in session or 'otp_expiry' not in session:
        return jsonify({"valid": False, "error": "Session expired or OTP not requested", "restart": True})
        
    if session.get('otp_attempts', 0) >= 3:
        return jsonify({"valid": False, "error": "Too many attempts. Please restart.", "lockout": True})
        
    if datetime.now().timestamp() > session['otp_expiry']:
        return jsonify({"valid": False, "error": "OTP expired", "restart": True})
        
    session['otp_attempts'] += 1
    
    if submitted_otp == session['otp']:
        session['otp_verified'] = True
        return jsonify({"valid": True})
        
    return jsonify({"valid": False, "error": "Invalid code", "attempts": session['otp_attempts']})

@app.route('/register', methods=['POST'])
def register():
    if not session.get('otp_verified'):
        return jsonify({"valid": False, "error": "Security validation failed"}), 403
        
    username = session.get('registration_username')
    email = session.get('registration_email')
    password = session.get('registration_password')
    
    if not username or not password or not email:
        return jsonify({"valid": False, "error": "Session expired"}), 400
        
    pw_hash = generate_password_hash(password, method='pbkdf2:sha256', salt_length=16)
    
    conn = database.get_db_connection()
    try:
        conn.execute('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', (username, email, pw_hash))
        # Get new user id
        user = conn.execute('SELECT id FROM users WHERE username = ?', (username,)).fetchone()
        
        conn.execute('INSERT INTO password_history (user_id, password_hash) VALUES (?, ?)', (user['id'], pw_hash))
        conn.commit()
    except Exception as e:
        conn.rollback()
        return jsonify({"valid": False, "error": "Registration failed"})
    finally:
        conn.close()
        
    # Clear sensitive session data
    session.pop('registration_password', None)
    session.pop('registration_email', None)
    session.pop('otp', None)
    session.pop('otp_verified', None)
    session.pop('captcha_verified', None)
        
    return jsonify({"valid": True, "message": "created"})

@app.route('/login', methods=['POST'])
@limiter.limit("10 per minute")
def login():
    data = request.get_json()
    identifier = html.escape(data.get('identifier', '').strip())
    password = data.get('password', '')

    if not identifier or not password:
        return jsonify({"valid": False, "error": "Fields cannot be empty"})

    conn = database.get_db_connection()
    user = conn.execute('SELECT id, username, password_hash FROM users WHERE username = ? OR email = ?', (identifier, identifier)).fetchone()
    conn.close()

    if user and check_password_hash(user['password_hash'], password):
        session['user_id'] = user['id']
        session['username'] = user['username']
        return jsonify({"valid": True, "message": "Logged in successfully"})
    else:
        return jsonify({"valid": False, "error": "Invalid username/email or password"})

@app.route('/dashboard')
def dashboard():
    if 'user_id' not in session:
        return render_template('index.html')
    return render_template('dashboard.html', username=session.get('username'), ip_address=request.remote_addr)

@app.route('/logout')
def logout():
    session.clear()
    return render_template('index.html')

if __name__ == '__main__':
    app.run(debug=True, port=5001)
