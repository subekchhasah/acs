document.addEventListener("DOMContentLoaded", () => {
    // Inject fake placeholders to make CSS floating labels work
    document.querySelectorAll('.input-group input').forEach(input => {
        input.setAttribute('placeholder', ' ');
    });
});

let currentStep = 1;

function goToStep(step) {
    document.querySelectorAll('.panel').forEach(p => {
        p.classList.remove('active', 'past');
        if (parseInt(p.id.split('-')[1]) < step) {
            p.classList.add('past');
        }
    });
    document.getElementById(`step-${step}`).classList.add('active');
    
    // Update Progress
    const fillPercent = ((step - 1) / 3) * 100;
    document.getElementById('progress-fill').style.width = `${fillPercent}%`;
    
    document.querySelectorAll('.node').forEach(n => {
        const nStep = parseInt(n.id.split('-')[1]);
        n.classList.remove('active', 'completed');
        if (nStep < step) n.classList.add('completed');
        if (nStep === step) n.classList.add('active');
    });
    
    currentStep = step;
}

// ------ STEP 1 LOGIC ------
function togglePassword(id) {
    const el = document.getElementById(id);
    const icon = el.nextElementSibling.nextElementSibling;
    if(icon && icon.classList.contains('fa-eye') !== undefined) {
      if (el.type === "password") {
          el.type = "text";
          icon.classList.replace('fa-eye', 'fa-eye-slash');
      } else {
          el.type = "password";
          icon.classList.replace('fa-eye-slash', 'fa-eye');
      }
    }
}

const pwdInput = document.getElementById('password');
const userInp = document.getElementById('username');
const emailInp = document.getElementById('email');
const confPwdInp = document.getElementById('confirm-password');

let isPwdValid = false;
let pwdsMatch = false;

const commonPasswords = ["password", "123456", "qwerty", "abc123", "letmein", "welcome"];

pwdInput.addEventListener('input', () => {
    const p = pwdInput.value;
    let score = 0;
    
    const rL = p.length >= 8;
    const rU = /[A-Z]/.test(p);
    const rLo = /[a-z]/.test(p);
    const rN = /\d/.test(p);
    const rS = /[!@#$%^&*(),.?":{}|<>]/.test(p);
    const rC = !commonPasswords.includes(p.toLowerCase()) && p.length > 0;
    
    updateRule('rule-length', rL);
    updateRule('rule-upper', rU);
    updateRule('rule-lower', rLo);
    updateRule('rule-num', rN);
    updateRule('rule-special', rS);
    updateRule('rule-common', rC);
    
    if (rL) score++;
    if (rU && rLo) score++;
    if (rN) score++;
    if (rS) score++;
    if (!rC && p.length>0) score = 0; 
    
    if(score === 4 && rL && rU && rLo && rN && rS && rC) score = 5;

    const segments = [
        document.getElementById('seg-1'),
        document.getElementById('seg-2'),
        document.getElementById('seg-3'),
        document.getElementById('seg-4'),
        document.getElementById('seg-5')
    ];
    
    const colors = ['#ff4757', '#ffa502', '#eccc68', '#7bed9f', '#2ed573'];
    const labels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];
    
    segments.forEach(seg => seg.style.background = 'rgba(255,255,255,0.1)');
    document.getElementById('strength-label').innerText = p.length > 0 ? labels[Math.max(0, score-1)] : "Very Weak";
    
    for(let i=0; i<score; i++) {
        segments[i].style.background = colors[i];
    }
    
    isPwdValid = (score === 5);
    checkStep1Btn();
    checkMatch();
});

confPwdInp.addEventListener('input', checkMatch);

function checkMatch() {
    const mi = document.getElementById('match-indicator');
    if (confPwdInp.value.length === 0) {
        mi.innerText = "";
        pwdsMatch = false;
    } else if (confPwdInp.value === pwdInput.value) {
        mi.innerText = "✅";
        pwdsMatch = true;
    } else {
        mi.innerText = "❌";
        pwdsMatch = false;
    }
    checkStep1Btn();
}

function updateRule(id, isValid) {
    const el = document.getElementById(id);
    if(isValid) {
        el.classList.add('pass');
    } else {
        el.classList.remove('pass');
    }
}

userInp.addEventListener('input', checkStep1Btn);
emailInp.addEventListener('input', checkStep1Btn);

function checkStep1Btn() {
    const btn = document.getElementById('btn-next-1');
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInp.value);
    if(userInp.value.trim() !== "" && isPwdValid && pwdsMatch && isEmailValid) {
        btn.disabled = false;
    } else {
        btn.disabled = true;
    }
}

document.getElementById('btn-next-1').addEventListener('click', async () => {
    const username = userInp.value.trim();
    const email = emailInp.value.trim();
    const password = pwdInput.value;
    
    const res = await fetch('/check-username', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, email, password})
    });
    const data = await res.json();
    
    if(data.valid) {
        document.getElementById('username-error').innerText = "";
        document.getElementById('email-error').innerText = "";
        
        // Setup mock email for step 3 early
        const parts = email.split('@');
        let maskedEmail = email;
        if(parts.length === 2 && parts[0].length > 1) {
            maskedEmail = parts[0][0] + "***" + parts[0][parts[0].length-1] + "@" + parts[1];
        }
        document.getElementById('mock-email-to').innerText = maskedEmail;
        loadCaptcha();
        goToStep(2);
    } else {
        if(data.error.toLowerCase().includes('email')) {
            document.getElementById('email-error').innerText = data.error;
            emailInp.parentElement.classList.add('shake');
            setTimeout(() => emailInp.parentElement.classList.remove('shake'), 400);
        } else {
            document.getElementById('username-error').innerText = data.error;
            userInp.parentElement.classList.add('shake');
            setTimeout(() => userInp.parentElement.classList.remove('shake'), 400);
        }
    }
});


// ------ STEP 2 LOGIC ------
let selectedCaptcha = new Set();

async function loadCaptcha() {
    selectedCaptcha.clear();
    const res = await fetch('/get-captcha');
    const data = await res.json();
    
    document.getElementById('captcha-subtitle').innerHTML = `Select all images containing <strong>${data.target}</strong>`;
    const grid = document.getElementById('captcha-grid');
    grid.innerHTML = "";
    
    data.grid.forEach((emoji, idx) => {
        const div = document.createElement('div');
        div.className = 'captcha-item';
        div.innerText = emoji;
        div.onclick = () => {
            if(selectedCaptcha.has(idx)) {
                selectedCaptcha.delete(idx);
                div.classList.remove('selected');
            } else {
                selectedCaptcha.add(idx);
                div.classList.add('selected');
            }
        };
        grid.appendChild(div);
    });
}

document.getElementById('btn-next-2').addEventListener('click', async () => {
    const selections = Array.from(selectedCaptcha);
    const res = await fetch('/verify-captcha', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({selections})
    });
    const data = await res.json();
    
    if(data.valid) {
        document.getElementById('captcha-error').innerText = "";
        triggerOTP();
        goToStep(3);
    } else {
        document.getElementById('captcha-error').innerText = data.error;
        const grid = document.getElementById('captcha-grid');
        grid.classList.add('shake');
        setTimeout(() => grid.classList.remove('shake'), 400);
        document.querySelectorAll('.captcha-item.selected').forEach(el => {
            el.style.borderColor = '#ff4757';
            setTimeout(() => el.style.borderColor = '', 400);
        });
    }
});

// ------ STEP 3 LOGIC ------
const otpBoxes = document.querySelectorAll('.otp-box');
let countdownInterval;

otpBoxes.forEach((box, i) => {
    box.addEventListener('input', (e) => {
        if(e.target.value.length === 1 && i < otpBoxes.length - 1) {
            otpBoxes[i+1].focus();
        }
    });
    box.addEventListener('keydown', (e) => {
        if(e.key === 'Backspace' && e.target.value === '' && i > 0) {
            otpBoxes[i-1].focus();
        }
    });
    box.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasteData = e.clipboardData.getData('text').slice(0, 6);
        pasteData.split('').forEach((char, idx) => {
            if(idx < 6) {
                otpBoxes[idx].value = char;
                if(idx < 5) otpBoxes[idx+1].focus();
            }
        });
    });
});

async function triggerOTP() {
    otpBoxes.forEach(b => b.value = "");
    const res = await fetch('/send-otp', {method:'POST'});
    const data = await res.json();
    
    if(data.valid) {
        document.getElementById('mock-otp-display').innerText = data.mock_otp;
        startTimer();
    }
}

function startTimer() {
    let timeLeft = 60;
    const path = document.getElementById('timer-path');
    const text = document.getElementById('timer-text');
    const resendBtn = document.getElementById('btn-resend');
    
    resendBtn.disabled = true;
    clearInterval(countdownInterval);
    
    countdownInterval = setInterval(() => {
        timeLeft--;
        text.innerText = timeLeft;
        const offset = 176 - (176 * (timeLeft / 60));
        path.style.strokeDashoffset = offset;
        
        if(timeLeft <= 20) path.style.stroke = '#ffa502';
        if(timeLeft <= 10) path.style.stroke = '#ff4757';
        if(timeLeft > 20) path.style.stroke = '#45b649';
        
        if(timeLeft <= 0) {
            clearInterval(countdownInterval);
            resendBtn.disabled = false;
        }
    }, 1000);
}

document.getElementById('btn-resend').addEventListener('click', triggerOTP);

document.getElementById('btn-next-3').addEventListener('click', async () => {
    const otp = Array.from(otpBoxes).map(b => b.value).join('');
    if(otp.length < 6) return;
    
    const res = await fetch('/verify-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({otp})
    });
    const data = await res.json();
    
    if(data.valid) {
        // Register Call
        const regRes = await fetch('/register', {method: 'POST'});
        const regData = await regRes.json();
        
        if(regData.valid) {
            otpBoxes.forEach(b => b.classList.add('success'));
            setTimeout(() => {
                document.getElementById('sum-username').innerText = userInp.value;
                document.getElementById('sum-email').innerText = emailInp.value;
                document.getElementById('sum-strength').innerText = document.getElementById('strength-label').innerText;
                document.getElementById('sum-date').innerText = new Date().toLocaleString();
                goToStep(4);
                triggerConfetti();
            }, 500);
        }
    } else {
        document.getElementById('otp-error').innerText = data.error;
        const cont = document.getElementById('otp-inputs');
        otpBoxes.forEach(b => b.classList.add('error'));
        cont.classList.add('shake');
        
        setTimeout(() => {
            cont.classList.remove('shake');
            otpBoxes.forEach(b => b.classList.remove('error'));
        }, 500);
        
        if(data.lockout || data.restart) {
            setTimeout(() => location.reload(), 2000);
        }
    }
});

// ------ SUCCESS CONFETTI ------
function triggerConfetti() {
    const colors = ['#ff4757', '#ffa502', '#eccc68', '#7bed9f', '#2ed573', '#1e90ff', '#ff69b4'];
    for(let i=0; i<100; i++) {
        const conf = document.createElement('div');
        conf.className = 'confetti';
        conf.style.background = colors[Math.floor(Math.random() * colors.length)];
        conf.style.left = Math.random() * 100 + 'vw';
        conf.style.top = -10 + 'px';
        
        const size = Math.random() * 8 + 4;
        conf.style.width = size + 'px';
        conf.style.height = size + 'px';
        
        document.body.appendChild(conf);
        
        const duration = Math.random() * 3 + 2;
        const drift = (Math.random() - 0.5) * 200;
        
        conf.animate([
            { transform: 'translate3d(0,0,0) rotate(0)', opacity: 1 },
            { transform: `translate3d(${drift}px, 100vh, 0) rotate(${Math.random()*360}deg)`, opacity: 0 }
        ], {
            duration: duration * 1000,
            easing: 'cubic-bezier(.37,0,.63,1)',
            fill: 'forwards'
        });
        
        setTimeout(() => conf.remove(), duration * 1000);
    }
}

// ------ 3D PARALLAX EFFECT ------
document.addEventListener('mousemove', (e) => {
    const minWidthForParallax = 768; // Don't run parallax on very small mobile screens
    if (window.innerWidth > minWidthForParallax) {
        const panel = document.getElementById('main-panel');
        // calculate center
        const xAxis = (window.innerWidth / 2 - e.pageX) / 40;
        const yAxis = (window.innerHeight / 2 - e.pageY) / 40;
        panel.style.transform = `rotateY(${-xAxis}deg) rotateX(${yAxis}deg)`;
    }
});

// Reset on leave
document.addEventListener('mouseleave', () => {
    const panel = document.getElementById('main-panel');
    panel.style.transform = `rotateY(0deg) rotateX(0deg)`;
});

// ------ LOGIN FLOW ------
function toggleFlow(flow) {
    if(flow === 'login') {
        document.getElementById('register-flow').classList.remove('active-flow');
        document.getElementById('login-flow').classList.add('active-flow');
        setTimeout(()=>document.getElementById('login-identifier').focus(), 100);
    } else {
        document.getElementById('login-flow').classList.remove('active-flow');
        document.getElementById('register-flow').classList.add('active-flow');
    }
}

document.getElementById('btn-login').addEventListener('click', async () => {
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;
    
    if(!identifier || !password) return;
    
    const res = await fetch('/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({identifier, password})
    });
    const data = await res.json();
    
    if(data.valid) {
        window.location.href = '/dashboard';
    } else {
        const errEl = document.getElementById('login-error');
        errEl.innerText = data.error;
        document.getElementById('login-password').parentElement.classList.add('shake');
        setTimeout(() => document.getElementById('login-password').parentElement.classList.remove('shake'), 400);
    }
});
