PROJECT: SecureRegister - Secure User Registration System
AUTHOR: Antigravity
DATE: April 7, 2026

REQUIREMENTS:
- Python 3.11 or higher
- pip (Python package manager)

SETUP INSTRUCTIONS:
1. Unzip the project folder
2. Open terminal in project root
3. Run: bash run.sh
4. Open browser: http://127.0.0.1:5001

FEATURES:
- Glassmorphism dark UI with 4-step form
- Real-time password strength meter
- Animal emoji CAPTCHA (server-side validated)
- 6-digit OTP Two-Factor Authentication
- bcrypt password hashing (cost factor 12)
- SQLite database with parameterised queries
- Password history (prevents reuse of last 5)
- Rate limiting on OTP (max 3 attempts)
- XSS and SQL injection prevention

SECURITY PRINCIPLES APPLIED:
- NIST SP 800-63B password guidelines
- OWASP Authentication Cheat Sheet
- Cryptographically secure OTP generation
- Defence in depth (client + server validation)
