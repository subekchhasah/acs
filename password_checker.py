import re

def check_password_strength(password):
    score = 0
    feedback = []
    common_passwords = ["password", "123456", "qwerty", 
                        "abc123", "letmein", "welcome"]
    
    if len(password) >= 8: score += 1
    else: feedback.append("Minimum 8 characters required")
    
    if re.search(r'[A-Z]', password): score += 1
    else: feedback.append("Add an uppercase letter")
    
    if re.search(r'[a-z]', password): score += 1
    else: feedback.append("Add a lowercase letter")
    
    if re.search(r'\d', password): score += 1
    else: feedback.append("Add a number")
    
    if re.search(r'[!@#$%^&*(),.?":{}|<>]', password): score += 1
    else: feedback.append("Add a special character")
    
    if password.lower() in common_passwords:
        score = 1
        feedback.append("Password is too common")
    
    # To map scores to array index safely, as score can be 0 or max 5.
    # The requirement maps 1->Very Weak, 5->Very Strong. So array indices: 0 to 4.
    adjusted_score = max(1, min(score, 5))
    
    labels = ["Very Weak","Weak","Fair","Strong","Very Strong"]
    return {"score": adjusted_score, "label": labels[adjusted_score-1], "feedback": feedback, "valid": score == 5}
