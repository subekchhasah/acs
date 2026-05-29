# 🛡️ SecureRegister - Secure User Registration System

`SecureRegister` is a premium, secure, multi-step user registration system built with a Flask backend and a modern Glassmorphism dark-themed frontend. It adheres to key industry security standards including the **NIST SP 800-63B Password Guidelines** and the **OWASP Authentication Cheat Sheet** to ensure robust user authentication and account safety.

---

## ⚡ Quick Start

Use the single helper script from the project root:

```bash
./run.sh
```

This script creates a virtual environment if needed, installs dependencies, and starts the Flask app on port `5001`.

If you prefer manual steps:

### macOS / Linux
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Windows (PowerShell)
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

### Windows (Command Prompt)
```cmd
python -m venv .venv
.venv\Scripts\activate.bat
pip install -r requirements.txt
python app.py
```

Then open your browser and navigate to **[http://127.0.0.1:5001](http://127.0.0.1:5001)**.

---

## 🚀 Key Features

*   **Glassmorphism Dark UI:** A stunning, 4-step registration layout featuring micro-animations, smooth transitions, and responsive styling.
*   **Real-time Password Strength Analyzer:** Active client-side and server-side validation grading password complexity with instant visual feedback (Very Weak ➡️ Very Strong).
*   **Animal Emoji CAPTCHA:** A fun and secure grid-based CAPTCHA validated entirely on the server-side to prevent bot registration.
*   **Two-Factor Authentication (2FA) via OTP:** A cryptographically secure 6-digit OTP is generated and simulated for registration verification.
*   **Secure Password Storage:** Password hashes are generated using PBKDF2-SHA256 via Werkzeug security helpers.
*   **Password History Enforcement:** Password history records are stored for future reuse checks.
*   **Advanced Rate Limiting:** Utilizes `flask-limiter` to protect auth routes (OTP requests, login attempts) against brute force and DDoS attacks.
*   **XSS & SQL Injection Defense:** Input escaping using Flask's template system and standard python sanitization; all database operations utilize SQLite parameterized queries.

---

## 📁 Directory Structure

```text
ACS Source Code/
├── SecureRegister/
│   ├── data/
│   │   └── users.db               # SQLite database file (created on startup)
│   ├── static/
│   │   ├── css/
│   │   │   └── style.css          # Core design system stylesheet (Glassmorphism dark UI)
│   │   └── js/
│   │       └── script.js          # Client-side validation, UI navigation & AJAX flows
│   ├── templates/
│   │   ├── dashboard.html         # Logged-in user dashboard
│   │   └── index.html             # Multi-step login and registration homepage
│   ├── .env                       # Environment configurations (secret keys, etc.)
│   ├── .venv/                     # Project virtual environment (Python 3.13.0)
│   ├── app.py                     # Main Flask server & route controllers
│   ├── database.py                # Database connection & schema setup functions
│   ├── captcha_manager.py         # Logic for grid & animal CAPTCHA generation
│   ├── otp_manager.py             # Secure OTP generation logic
│   ├── password_checker.py        # Password strength analysis & policies
│   └── requirements.txt           # Project package dependencies
└── README.md                      # Project documentation (this file)
```

---

## 🔒 Security Principles Applied

1.  **Defense in Depth:** Validation is carried out on the client-side for dynamic feedback, and strictly re-validated on the server-side to prevent parameter tampering.
2.  **Cryptographically Secure Randomness:** OTPs are generated using Python's `secrets` module, which leverages OS-provided security randomness.
3.  **Strict Rate Limiting:**
    *   OTP Requests: Maximum of 5 requests per minute.
    *   OTP Entry: Blocked after 3 incorrect attempts.
    *   Login Attempts: Maximum of 10 requests per minute.
4.  **No Plaintext Passwords:** Passwords are never logged or stored in plaintext. They are salted and hashed immediately before entering the database.

---

## 🔌 API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/` | `GET` | Renders the primary landing page (Login/Register interface) |
| `/check-username` | `POST` | Validates username availability and checks password complexity |
| `/get-captcha` | `GET` | Fetches a new animal-grid CAPTCHA challenge |
| `/verify-captcha` | `POST` | Validates the user's selected CAPTCHA emojis on the server |
| `/send-otp` | `POST` | Generates a 6-digit OTP code (returns simulation code to client) |
| `/verify-otp` | `POST` | Verifies the OTP code submitted by the user |
| `/register` | `POST` | Registers the user, hashes password, saves to DB, and clears temp sessions |
| `/login` | `POST` | Authenticates existing user credentials |
| `/dashboard` | `GET` | Renders the secure user dashboard (session required) |
| `/logout` | `GET` | Clears sessions and logs out the user |
