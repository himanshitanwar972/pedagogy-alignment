let selectedRole = 'student';
let hintMode = false;

// --- 1. THEME MANAGEMENT ---
function initTheme() {
    const theme = localStorage.getItem('theme') || 'dark';
    if (theme === 'light') {
        document.body.classList.add('light-mode');
        updateThemeIcon('light');
    }
}

function toggleTheme() {
    document.body.classList.toggle('light-mode');
    const theme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
    localStorage.setItem('theme', theme);
    updateThemeIcon(theme);
}

function updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    if (btn) {
        btn.innerHTML = theme === 'light' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }
}

document.addEventListener('DOMContentLoaded', initTheme);

// --- 2. LOGIN & SESSION MANAGEMENT ---

function setRole(role, btn) {
    selectedRole = role;
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
}

function validateLogin() {
    const userField = document.getElementById("username");
    const passField = document.getElementById("password");
    const msg = document.getElementById("message");

    if (!userField || !passField) return;

    const user = userField.value.trim();
    const pass = passField.value;
    const requiredPass = user + "1234";

    if (pass === requiredPass) {
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("currentUser", user);
        localStorage.setItem("userRole", selectedRole);
        
        // Streak Tracking
        const lastLogin = localStorage.getItem(user + '_lastLogin');
        const today = new Date().toISOString().split('T')[0];
        let streak = parseInt(localStorage.getItem(user + '_streak')) || 0;

        if (lastLogin) {
            const lastDate = new Date(lastLogin);
            const currentDate = new Date(today);
            const diffDays = Math.floor((currentDate - lastDate) / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
                streak++;
            } else if (diffDays > 1) {
                streak = 1;
            }
        } else {
            streak = 1;
        }

        localStorage.setItem(user + '_streak', streak);
        localStorage.setItem(user + '_lastLogin', today);

        // Redirect based on role
        if (selectedRole === 'parent') {
            window.location.href = "parent_dashboard.html";
        } else {
            window.location.href = "student_dashboard.html";
        }
    } else {
        msg.innerText = "Invalid credentials. Try again.";
        msg.style.color = "#ff7675";
    }
}

// --- 3. XP & GAMIFICATION SYSTEM ---

function awardXP(points) {
    const user = localStorage.getItem('currentUser') || 'Student';
    let currentXP = parseInt(localStorage.getItem(`${user}_xp`)) || 0;
    const oldLevel = Math.floor(currentXP / 100);
    
    currentXP += points;
    localStorage.setItem(`${user}_xp`, currentXP);
    
    const newLevel = Math.floor(currentXP / 100);
    
    if (newLevel > oldLevel) {
        showLevelUpToast(newLevel + 1);
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
    } else {
        showXPToast(points);
    }
    
    updateBloom('applying');
    if (typeof updateDashboardUI === 'function') updateDashboardUI();
}

function showXPToast(points) {
    const toast = document.createElement("div");
    toast.className = "xp-toast";
    toast.innerHTML = `🌟 +${points} XP Gained!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showLevelUpToast(level) {
    const toast = document.createElement("div");
    toast.className = "xp-toast";
    toast.style.background = "var(--primary)";
    toast.style.color = "white";
    toast.innerHTML = `🎉 Level Up! reached Level ${level}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

// --- 4. AI TUTOR WITH HINT MODE & BLOOM'S TRACKING ---

const AI_KNOWLEDGE_BASE = {
    "cell": "The basic structural and functional unit of life.",
    "atom": "The smallest unit of ordinary matter that forms a chemical element.",
    "python": "A high-level programming language known for readability.",
    "photosynthesis": "Process where plants use sunlight to make food from CO2 and water."
};

const AI_HINTS = {
    "cell": "Think about the 'bricks' that build a house. What builds a human?",
    "atom": "It's the tiny building block of everything you see. It starts with 'A'.",
    "python": "It shares a name with a large snake!",
    "photosynthesis": "Plants 'cook' their food using light. What is that process called?"
};

function toggleHintMode() {
    hintMode = !hintMode;
    const btn = document.querySelector('.hint-btn');
    if(btn) {
        btn.innerHTML = hintMode ? '<i class="fas fa-lightbulb"></i> Hints: ON' : '<i class="far fa-lightbulb"></i> Hints: OFF';
        btn.classList.toggle('active', hintMode);
    }
}

function sendChat() {
    let input = document.getElementById("chatInput");
    let display = document.getElementById("chat-display");
    if(!input.value.trim()) return;

    let userQuery = input.value.trim().toLowerCase();
    display.innerHTML += `<div class="msg user-msg"><b>You:</b> ${input.value}</div>`;
    
    let response = "Great question! I don't have a specific answer yet, but try rephrasing or asking your teacher. You still earn 2 XP for curiosity!";
    let points = 2;

    for (let key in AI_KNOWLEDGE_BASE) {
        if (userQuery.includes(key)) {
            if (hintMode) {
                response = AI_HINTS[key] || "I have a hint: try looking at your textbook for this chapter!";
                updateBloom('understanding');
            } else {
                response = AI_KNOWLEDGE_BASE[key];
                updateBloom('remembering');
            }
            points = 5;
            break;
        }
    }
    
    awardXP(points);

    setTimeout(() => {
        display.innerHTML += `<div class="msg ai-msg"><b>AI:</b> ${response}</div>`;
        display.scrollTop = display.scrollHeight;
    }, 400);
    input.value = "";
}

// --- 5. ANALYTICS & PARENT NUDGES ---

function updateBloom(level) {
    const user = localStorage.getItem('currentUser') || 'Student';
    let blooms = JSON.parse(localStorage.getItem(`${user}_blooms`)) || {
        remembering: 0, understanding: 0, applying: 0, analyzing: 0
    };

    if (blooms.hasOwnProperty(level)) {
        blooms[level]++;
        localStorage.setItem(`${user}_blooms`, JSON.stringify(blooms));
    }
}

function sendNudge() {
    const user = localStorage.getItem('currentUser') || 'Student';
    const m = document.getElementById('msg').value;
    if(m) {
        localStorage.setItem(user + '_nudge', m);
        alert("Nudge Sent to Student Dashboard!");
        document.getElementById('msg').value = "";
    }
}

// --- 6. LOGOUT ---

function logout() {
    localStorage.clear();
    window.location.href = "login.html";
}