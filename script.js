// Global variable for students data
let studentsData = [];
const API = 'http://localhost:3001/api';
let statusChart, deptChart, monthlyChart;

// ========== AUTHENTICATION VARIABLES ==========
let userRole = null;
let userData = null;

// ========== SOUND EFFECTS SYSTEM ==========
class SoundEffects {
    constructor() {
        this.audioContext = null;
        this.soundsEnabled = localStorage.getItem('soundsEnabled') !== 'false';
        this.volume = 0.3;
    }

    initAudioContext() {
        if (this.audioContext) return;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    playClick() {
        if (!this.soundsEnabled || !this.audioContext) return;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = 800;
        gainNode.gain.value = this.volume * 0.3;
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + 0.1);
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.05);
    }

    playSuccess() {
        if (!this.soundsEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            oscillator.type = 'sine';
            oscillator.frequency.value = freq;
            gainNode.gain.value = 0;
            gainNode.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.3 + i * 0.05);
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            oscillator.start(now + i * 0.05);
            oscillator.stop(now + 0.4 + i * 0.05);
        });
    }

    playError() {
        if (!this.soundsEnabled || !this.audioContext) return;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = 200;
        oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.2);
        gainNode.gain.value = this.volume * 0.2;
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + 0.2);
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }

    playCelebration() {
        if (!this.soundsEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            oscillator.type = 'triangle';
            oscillator.frequency.value = freq;
            gainNode.gain.value = 0;
            gainNode.gain.linearRampToValueAtTime(this.volume * 0.15, now + i * 0.05 + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.2);
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            oscillator.start(now + i * 0.1);
            oscillator.stop(now + i * 0.1 + 0.2);
        });
    }

    playDelete() {
        if (!this.soundsEnabled || !this.audioContext) return;
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = 300;
        oscillator.frequency.exponentialRampToValueAtTime(150, this.audioContext.currentTime + 0.15);
        gainNode.gain.value = this.volume * 0.25;
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + 0.2);
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }

    toggleSounds() {
        this.soundsEnabled = !this.soundsEnabled;
        localStorage.setItem('soundsEnabled', this.soundsEnabled);
        return this.soundsEnabled;
    }

    initOnInteraction() {
        const init = () => {
            this.initAudioContext();
            document.removeEventListener('click', init);
            document.removeEventListener('keydown', init);
        };
        document.addEventListener('click', init);
        document.addEventListener('keydown', init);
    }
}

const sounds = new SoundEffects();
sounds.initOnInteraction();

// ========== AUTHENTICATION FUNCTIONS ==========

async function checkAuth() {
    try {
        const response = await fetch(`${API}/auth/me`, { 
            credentials: 'include',
            headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
            showLoginPage();
            return false;
        }
        
        const data = await response.json();
        
        if (data.authenticated) {
            userRole = data.role;
            userData = data.user;
            console.log('Logged in as:', userRole, userData);
            return true;
        } else {
            showLoginPage();
            return false;
        }
    } catch (error) {
        console.error('Auth check error:', error);
        showLoginPage();
        return false;
    }
}

function showLoginPage() {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const loginPage = document.getElementById('login');
    if (loginPage) loginPage.classList.add('active');
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    hideAllNavItems();
}

function hideAllNavItems() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.style.display = 'none';
    });
}

function setUserType(type) {
    document.querySelectorAll('.user-type-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('userType').value = type;
}

function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;
    const icon = button.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// Handle login
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;
    const userType = document.getElementById('userType').value;
    
    if (!password) {
        showToast('Error', 'Password is required!', 'error');
        return;
    }
    
    const submitBtn = e.target.querySelector('.login-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password, remember, userType })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            sounds.playSuccess();
            showToast('Welcome!', data.role === 'student' ? `Welcome ${data.user.name}!` : 'Hello Admin!', 'success');
            
            await updateNavigation();
            
            window.location.hash = 'dashboard';
            showPage('dashboard');
            
            if (data.role === 'student') {
                await loadStudentDashboard();
            } else {
                await loadDashboard();
                await loadCharts();
            }
        } else {
            sounds.playError();
            showToast('Login Failed', data.error || 'Invalid credentials', 'error');
        }
    } catch (error) {
        sounds.playError();
        showToast('Error', 'Connection failed', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Logout function - FIXED
async function logout() {
    if (!confirm('Are you sure you want to logout?')) return;
    
    try {
        const response = await fetch(`${API}/auth/logout`, { 
            method: 'POST', 
            credentials: 'include' 
        });
        
        if (response.ok) {
            sounds.playClick();
            showToast('Logged Out', 'See you again!', 'info');
            
            // Clear user data
            userRole = null;
            userData = null;
            
            // Show login page
            showLoginPage();
        } else {
            showToast('Error', 'Logout failed', 'error');
        }
    } catch (error) {
        console.error('Logout error:', error);
        showToast('Error', 'Logout failed', 'error');
    }
}

// Add logout button to navigation - FIXED
function addLogoutButton() {
    const navMenu = document.querySelector('.nav-menu');
    if (!navMenu) return;
    
    // Remove any existing logout button first
    const existingLogout = document.getElementById('logoutBtn');
    if (existingLogout) {
        existingLogout.parentElement.remove();
    }
    
    // Create new logout button
    const logoutLi = document.createElement('li');
    logoutLi.innerHTML = `<a href="#" id="logoutBtn" class="nav-link" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Logout</a>`;
    navMenu.appendChild(logoutLi);
}

// Update navigation based on role - FIXED
async function updateNavigation() {
    try {
        const response = await fetch(`${API}/auth/me`, { credentials: 'include' });
        const data = await response.json();
        
        if (data.authenticated) {
            userRole = data.role;
            userData = data.user;
            
            // First hide all nav items
            document.querySelectorAll('.nav-link').forEach(link => {
                link.style.display = 'none';
            });
            
            if (data.role === 'student') {
                // Student can see: Home, Dashboard, Receipts, My Profile
                document.querySelectorAll('.nav-link').forEach(link => {
                    const href = link.getAttribute('href');
                    if (href === '#home' || href === '#dashboard' || href === '#receipts' || href === '#student-profile-view') {
                        link.style.display = 'flex';
                    }
                });
                
                // Update link texts
                const profileLink = document.querySelector('a[href="#student-profile-view"]');
                if (profileLink) profileLink.innerHTML = '<i class="fas fa-user-circle"></i> My Profile';
                
                const dashboardLink = document.querySelector('a[href="#dashboard"]');
                if (dashboardLink) dashboardLink.innerHTML = '<i class="fas fa-chart-line"></i> My Dashboard';
                
                const receiptsLink = document.querySelector('a[href="#receipts"]');
                if (receiptsLink) receiptsLink.innerHTML = '<i class="fas fa-receipt"></i> My Receipt';
            } else {
                // Admin sees all pages
                document.querySelectorAll('.nav-link').forEach(link => {
                    link.style.display = 'flex';
                });
            }
            
            // Add logout button for everyone
            addLogoutButton();
        }
    } catch (error) {
        console.error('Navigation update error:', error);
    }
}

// ========== SOUND TOGGLE FUNCTION ==========
function toggleSound() {
    const isEnabled = sounds.toggleSounds();
    const soundToggle = document.getElementById('soundToggle');
    if (soundToggle) {
        if (isEnabled) {
            soundToggle.innerHTML = '<i class="fas fa-volume-up"></i>';
            showToast('Sound Effects', 'Sound effects enabled', 'info');
            setTimeout(() => sounds.playSuccess(), 100);
        } else {
            soundToggle.innerHTML = '<i class="fas fa-volume-mute"></i>';
            showToast('Sound Effects', 'Sound effects disabled', 'info');
        }
    }
}

function initSoundToggle() {
    const soundToggle = document.getElementById('soundToggle');
    if (soundToggle) {
        const isEnabled = localStorage.getItem('soundsEnabled') !== 'false';
        soundToggle.innerHTML = isEnabled ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
    }
}

// ========== DARK MODE FUNCTIONS ==========
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateThemeIcon(true);
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        updateThemeIcon(false);
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
        updateThemeIcon(false);
        showToast('Theme Changed', 'Light mode activated', 'info');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        updateThemeIcon(true);
        showToast('Theme Changed', 'Dark mode activated', 'info');
    }
}

function updateThemeIcon(isDark) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        if (isDark) {
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        }
    }
}

// ========== STUDENT DASHBOARD - FIXED ==========
async function loadStudentDashboard() {
    const statsGrid = document.getElementById('statsGrid');
    if (!statsGrid) return;
    
    statsGrid.innerHTML = '<div class="loading-spinner" style="margin: 50px auto;"></div>';
    
    try {
        const response = await fetch(`${API}/auth/student/profile`, { 
            credentials: 'include',
            headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
            if (response.status === 401) {
                showLoginPage();
                return;
            }
            throw new Error('Failed to load data');
        }
        
        const student = await response.json();
        
        statsGrid.innerHTML = `
            <div class="stat-card-modern">
                <div class="stat-icon total"><i class="fas fa-user"></i></div>
                <div class="stat-content"><h3>${student.name}</h3><p>Student Name</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon paid"><i class="fas fa-id-card"></i></div>
                <div class="stat-content"><h3>${student.regno}</h3><p>Register Number</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon partial"><i class="fas fa-building"></i></div>
                <div class="stat-content"><h3>${student.department}</h3><p>Department</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon defaulters"><i class="fas fa-calendar-alt"></i></div>
                <div class="stat-content"><h3>${student.year}</h3><p>Year</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon collected"><i class="fas fa-rupee-sign"></i></div>
                <div class="stat-content"><h3>₹${student.total.toLocaleString()}</h3><p>Total Fee</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon pending"><i class="fas fa-credit-card"></i></div>
                <div class="stat-content"><h3>₹${student.paid.toLocaleString()}</h3><p>Paid Amount</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon pending"><i class="fas fa-balance-scale"></i></div>
                <div class="stat-content"><h3>₹${student.balance.toLocaleString()}</h3><p>Balance Due</p></div>
            </div>
            <div class="stat-card-modern">
                <div class="stat-icon ${student.status === 'Paid' ? 'paid' : 'pending'}">
                    <i class="fas ${student.status === 'Paid' ? 'fa-check-circle' : 'fa-clock'}"></i>
                </div>
                <div class="stat-content"><h3>${student.status}</h3><p>Payment Status</p></div>
            </div>
        `;

        // Hide charts for students
        const chartsGrid = document.querySelector('.charts-grid-modern');
        if (chartsGrid) chartsGrid.style.display = 'none';
        
        // Show recent activity with student's data
        const recentActivity = document.getElementById('recentActivity');
        if (recentActivity) {
            recentActivity.innerHTML = `
                <table>
                    <thead>
                        <tr><th>Description</th><th>Amount</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                        <tr><td><strong>Total Fee</strong></td><td>₹${student.total.toLocaleString()}</td><td>${new Date(student.created_at).toLocaleDateString()}</td></tr>
                        <tr><td><strong>Payment Made</strong></td><td>₹${student.paid.toLocaleString()}</td><td>${new Date(student.created_at).toLocaleDateString()}</td></tr>
                        ${student.balance > 0 ? 
                            `<tr style="color: #e74c3c;"><td><strong>Pending Balance</strong></td><td>₹${student.balance.toLocaleString()}</td><td>Due</td></tr>` : 
                            `<tr style="color: #27ae60;"><td><strong>Status</strong></td><td colspan="2">FULLY PAID - No Dues</td></tr>`
                        }
                    </tbody>
                </table>
            `;
        }
        
        showSuccess('Welcome to your dashboard');
        
    } catch (error) {
        console.error('Student dashboard error:', error);
        statsGrid.innerHTML = `
            <div class="no-data" style="grid-column: 1/-1;">
                <i class="fas fa-exclamation-triangle" style="color: #e74c3c;"></i>
                <h3>Failed to load dashboard</h3>
                <p>${error.message}</p>
                <button class="btn-primary" onclick="loadStudentDashboard()">Try Again</button>
            </div>
        `;
    }
}

// ========== LOAD STUDENT'S OWN RECEIPT ==========
async function loadStudentReceipt() {
    console.log('Loading student receipt page...');
    
    try {
        const response = await fetch(`${API}/auth/student/receipts`, { credentials: 'include' });
        
        if (!response.ok) throw new Error('Failed to load receipt');
        
        const student = await response.json();
        
        const grid = document.getElementById('receiptsGrid');
        if (!grid) return;
        
        grid.innerHTML = `
            <div class="receipt-card">
                <div class="receipt-header">
                    <h3>${escapeHtml(student.name)}</h3>
                    <span class="receipt-badge">${escapeHtml(student.regno)}</span>
                </div>
                
                <div class="receipt-details">
                    <div class="receipt-row">
                        <span class="receipt-label">Department</span>
                        <span class="receipt-value">${escapeHtml(student.department)} - ${escapeHtml(student.year)}</span>
                    </div>
                    <div class="receipt-row">
                        <span class="receipt-label">Total Fee</span>
                        <span class="receipt-value amount">₹${Number(student.total).toLocaleString()}</span>
                    </div>
                    <div class="receipt-row">
                        <span class="receipt-label">Paid Amount</span>
                        <span class="receipt-value amount">₹${Number(student.paid).toLocaleString()}</span>
                    </div>
                    <div class="receipt-row">
                        <span class="receipt-label">Balance</span>
                        <span class="receipt-value ${student.balance > 0 ? 'balance' : 'amount'}">
                            ₹${Number(student.balance).toLocaleString()}
                        </span>
                    </div>
                    <div class="receipt-row">
                        <span class="receipt-label">Status</span>
                        <span class="status-badge ${student.status === 'Paid' ? 'status-paid' : 'status-pending'}">
                            ${student.status}
                        </span>
                    </div>
                    <div class="receipt-row">
                        <span class="receipt-label">Date</span>
                        <span class="receipt-value">${new Date(student.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                
                <div class="receipt-actions">
                    <div style="display: flex; gap: 5px; width: 100%;">
                        <button class="btn-receipt print" onclick="printReceipt('${student.regno}')" style="flex: 1;">
                            <i class="fas fa-print"></i> Print Receipt
                        </button>
                        <button class="btn-receipt word" onclick="downloadWordReceipt('${student.regno}')" style="flex: 1;">
                            <i class="fas fa-download"></i> Download
                        </button>
                    </div>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Load student receipt error:', error);
        showError('Failed to load receipt');
        
        const grid = document.getElementById('receiptsGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-receipt"></i>
                    <h3>No receipt found</h3>
                    <p>Could not load your receipt information</p>
                </div>
            `;
        }
    }
}

// ========== STUDENT PROFILE (Editable) ==========
async function loadStudentProfile() {
    try {
        const response = await fetch(`${API}/auth/student/profile`, { credentials: 'include' });
        if (!response.ok) throw new Error('Failed to load profile');
        
        const student = await response.json();
        
        document.getElementById('studentProfileContent').innerHTML = `
            <div class="profile-card">
                <div class="profile-sidebar">
                    <div class="profile-avatar"><i class="fas fa-user-graduate"></i></div>
                    <h2 class="profile-name">${escapeHtml(student.name)}</h2>
                    <span class="profile-regno">${escapeHtml(student.regno)}</span>
                    <span class="profile-status-badge ${student.status === 'Paid' ? 'paid' : 'pending'}">${student.status}</span>
                    <div class="profile-quick-info">
                        <div class="profile-quick-info-item"><span class="profile-quick-info-label">Total Fee</span><span class="profile-quick-info-value">₹${Number(student.total).toLocaleString()}</span></div>
                        <div class="profile-quick-info-item"><span class="profile-quick-info-label">Paid Amount</span><span class="profile-quick-info-value positive">₹${Number(student.paid).toLocaleString()}</span></div>
                        <div class="profile-quick-info-item"><span class="profile-quick-info-label">Balance</span><span class="profile-quick-info-value ${student.balance > 0 ? 'negative' : 'positive'}">₹${Number(student.balance).toLocaleString()}</span></div>
                    </div>
                </div>
                <div class="profile-main">
                    <div class="profile-section">
                        <h3><i class="fas fa-graduation-cap"></i> Academic Information</h3>
                        <div class="profile-info-grid">
                            <div class="profile-info-item"><span class="profile-info-label">Department</span><span class="profile-info-value">${escapeHtml(student.department)}</span></div>
                            <div class="profile-info-item"><span class="profile-info-label">Year</span><span class="profile-info-value">${escapeHtml(student.year)}</span></div>
                            <div class="profile-info-item"><span class="profile-info-label">Semester</span><span class="profile-info-value">${student.semester || 'Not specified'}</span></div>
                            <div class="profile-info-item"><span class="profile-info-label">Batch</span><span class="profile-info-value">${student.batch || 'Not specified'}</span></div>
                        </div>
                    </div>
                    <div class="profile-section">
                        <h3><i class="fas fa-address-card"></i> Contact Information</h3>
                        <div class="profile-info-grid">
                            <div class="profile-info-item">
                                <span class="profile-info-label">Phone</span>
                                <input type="tel" id="studentPhone" class="editable-input" value="${student.phone || ''}" placeholder="Enter phone number">
                            </div>
                            <div class="profile-info-item">
                                <span class="profile-info-label">Email</span>
                                <span class="profile-info-value">${student.email || 'Not provided'}</span>
                            </div>
                            <div class="profile-info-item">
                                <span class="profile-info-label">Address</span>
                                <textarea id="studentAddress" class="editable-textarea" placeholder="Enter address">${student.address || ''}</textarea>
                            </div>
                        </div>
                        <div class="profile-actions" style="margin-top: 1rem;">
                            <button class="btn-profile edit" onclick="updateStudentProfile()"><i class="fas fa-save"></i> Save Changes</button>
                        </div>
                    </div>
                    <div class="profile-section">
                        <h3><i class="fas fa-history"></i> Payment Summary</h3>
                        <div class="payment-history">
                            <table>
                                <tr><th>Total Fee</th><td>₹${Number(student.total).toLocaleString()}</td></tr>
                                <tr><th>Paid Amount</th><td class="amount">₹${Number(student.paid).toLocaleString()}</td></tr>
                                <tr><th>Balance</th><td class="${student.balance > 0 ? 'negative' : 'positive'}">₹${Number(student.balance).toLocaleString()}</td></tr>
                                <tr><th>Last Login</th><td>${student.last_login ? new Date(student.last_login).toLocaleString() : 'First login'}</td></tr>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Load student profile error:', error);
        showToast('Error', 'Failed to load profile', 'error');
    }
}

// Update student profile (phone and address only)
async function updateStudentProfile() {
    const phone = document.getElementById('studentPhone')?.value;
    const address = document.getElementById('studentAddress')?.value;
    
    try {
        const response = await fetch(`${API}/auth/student/update-profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ phone, address })
        });
        
        if (response.ok) {
            sounds.playSuccess();
            showToast('Success', 'Profile updated successfully', 'success');
            loadStudentProfile();
        } else {
            const data = await response.json();
            throw new Error(data.error || 'Update failed');
        }
    } catch (error) {
        sounds.playError();
        showToast('Error', error.message, 'error');
    }
}

// ========== TOAST NOTIFICATION SYSTEM ==========
function showToast(title, message, type = 'success', duration = 5000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="fas ${icons[type] || 'fa-bell'}"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <i class="fas fa-times toast-close" onclick="this.parentElement.remove()"></i>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, duration);
    
    return toast;
}

function showSuccess(message) { showToast('Success', message, 'success'); }
function showError(message) { showToast('Error', message, 'error'); }
function showWarning(message) { showToast('Warning', message, 'warning'); }
function showInfo(message) { showToast('Info', message, 'info'); }

// ========== NAVIGATION ==========
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', async (e) => {
        e.preventDefault();
        
        const pageId = link.getAttribute('href').substring(1);
        
        // Special handling for student profile
        if (pageId === 'student-profile-view') {
            sounds.playClick();
            showPage('student-profile-view');
            loadStudentProfile();
            return;
        }
        
        // Special handling for student receipts
        if (pageId === 'receipts' && userRole === 'student') {
            sounds.playClick();
            showPage('receipts');
            loadStudentReceipt();
            return;
        }
        
        // For other pages, check if authenticated
        const isAuth = await checkAuth();
        if (!isAuth) return;
        
        sounds.playClick();
        
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(pageId).classList.add('active');
        
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        
        if (pageId === 'dashboard') {
            if (userRole === 'student') {
                await loadStudentDashboard();
            } else {
                loadDashboard();
                loadCharts();
            }
        }
        if (pageId === 'add') {
            loadStudents();
            updateBalancePreview();
            loadRecentStudents();
            updateQuickStats();
        }
        if (pageId === 'receipts' && userRole !== 'student') {
            loadReceipts();
        }
        if (pageId === 'reports') {
            loadReports();
        }
        if (pageId === 'profile') {
            const profileContent = document.getElementById('profileContent');
            if (profileContent) {
                profileContent.innerHTML = `
                    <div class="profile-loading">
                        <i class="fas fa-user-circle" style="font-size: 4rem; color: #9b59b6; margin-bottom: 1rem;"></i>
                        <h3>Select a Student</h3>
                        <p>Go to Add Student page and click the purple profile icon to view details</p>
                        <button class="btn-primary" onclick="showPage('add')" style="margin-top: 1rem;">
                            <i class="fas fa-arrow-left"></i> Go to Students
                        </button>
                    </div>
                `;
            }
        }
    });
});

// ========== DASHBOARD FUNCTIONS ==========
async function loadDashboard() {
    const statsGrid = document.getElementById('statsGrid');
    statsGrid.innerHTML = '<div class="loading-spinner" style="margin: 50px auto;"></div>';
    
    try {
        const res = await fetch(`${API}/students`);
        const students = await res.json();
        
        const total = students.length;
        const paid = students.filter(s => s.status === 'Paid').length;
        const pending = students.filter(s => s.status === 'Pending').length;
        const collected = students.reduce((sum, s) => sum + (s.paid || 0), 0);
        const totalFees = students.reduce((sum, s) => sum + (s.total || 0), 0);
        
        const partial = students.filter(s => s.status === 'Pending' && (s.paid || 0) > 0).length;
        const defaulters = students.filter(s => (s.balance || 0) === (s.total || 0)).length;
        
        statsGrid.innerHTML = `
            <div class="stat-card-modern"><div class="stat-icon total"><i class="fas fa-users"></i></div><div class="stat-content"><h3>${total}</h3><p>Total Students</p></div></div>
            <div class="stat-card-modern"><div class="stat-icon paid"><i class="fas fa-check-circle"></i></div><div class="stat-content"><h3>${paid}</h3><p>Fully Paid</p></div></div>
            <div class="stat-card-modern"><div class="stat-icon partial"><i class="fas fa-clock"></i></div><div class="stat-content"><h3>${partial}</h3><p>Partial Payment</p></div></div>
            <div class="stat-card-modern"><div class="stat-icon defaulters"><i class="fas fa-exclamation-triangle"></i></div><div class="stat-content"><h3>${defaulters}</h3><p>Defaulters</p></div></div>
            <div class="stat-card-modern"><div class="stat-icon collected"><i class="fas fa-rupee-sign"></i></div><div class="stat-content"><h3>₹${collected.toLocaleString()}</h3><p>Total Collected</p></div></div>
            <div class="stat-card-modern"><div class="stat-icon pending"><i class="fas fa-credit-card"></i></div><div class="stat-content"><h3>₹${(totalFees - collected).toLocaleString()}</h3><p>Pending Amount</p></div></div>
        `;

        loadRecentActivity(students);
        showSuccess('Dashboard updated successfully');
        
    } catch (error) {
        sounds.playError();
        console.error('Dashboard error:', error);
        showError('Failed to load dashboard data');
    }
}

function loadRecentActivity(students) {
    const recent = students.slice(0, 5);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>Student</th>
                    <th>Register No</th>
                    <th>Department</th>
                    <th>Amount</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    recent.forEach(s => {
        const statusClass = s.status === 'Paid' ? 'status-paid' : 'status-pending';
        
        html += `
            <tr>
                <td><strong>${s.name}</strong></td>
                <td>${s.regno}</td>
                <td>${s.department}</td>
                <td>₹${s.paid.toLocaleString()}</td>
                <td><span class="status-badge ${statusClass}">${s.status}</span></td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    document.getElementById('recentActivity').innerHTML = html;
}

// ========== CHART FUNCTIONS ==========
// ========== FIXED CHART FUNCTIONS ==========
// ========== FIXED CHART FUNCTIONS ==========
async function loadCharts() {
    console.log('Loading charts...');
    
    try {
        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            console.error('Chart.js not loaded!');
            showError('Chart library not loaded');
            return;
        }
        
        // Fetch students data
        const res = await fetch(`${API}/students`);
        if (!res.ok) throw new Error('Failed to fetch student data');
        const students = await res.json();
        
        // Get canvas elements
        const statusCanvas = document.getElementById('statusChart');
        const deptCanvas = document.getElementById('deptChart');
        const monthlyCanvas = document.getElementById('monthlyChart');
        
        // Check if canvases exist
        if (!statusCanvas || !deptCanvas || !monthlyCanvas) {
            console.error('Chart canvases not found');
            return;
        }
        
        // Get canvas contexts
        const statusCtx = statusCanvas.getContext('2d');
        const deptCtx = deptCanvas.getContext('2d');
        const monthlyCtx = monthlyCanvas.getContext('2d');
        
        // Destroy existing charts if they exist
        if (statusChart && typeof statusChart.destroy === 'function') {
            statusChart.destroy();
            statusChart = null;
        }
        if (deptChart && typeof deptChart.destroy === 'function') {
            deptChart.destroy();
            deptChart = null;
        }
        if (monthlyChart && typeof monthlyChart.destroy === 'function') {
            monthlyChart.destroy();
            monthlyChart = null;
        }
        
        // Wait a bit for charts to be destroyed
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Set canvas dimensions with proper width/height
        const containerWidth = statusCanvas.parentElement?.clientWidth || 400;
        statusCanvas.width = containerWidth - 40; // Account for padding
        statusCanvas.height = 300;
        deptCanvas.width = containerWidth - 40;
        deptCanvas.height = 300;
        monthlyCanvas.width = containerWidth - 40;
        monthlyCanvas.height = 300;
        
        // Clear canvases using clearRect
        statusCtx.clearRect(0, 0, statusCanvas.width, statusCanvas.height);
        deptCtx.clearRect(0, 0, deptCanvas.width, deptCanvas.height);
        monthlyCtx.clearRect(0, 0, monthlyCanvas.width, monthlyCanvas.height);
        
        // ===== STATUS CHART (Pie Chart) =====
        const paid = students.filter(s => s.status === 'Paid').length;
        const pending = students.filter(s => s.status === 'Pending').length;
        
        if (paid + pending > 0) {
            statusChart = new Chart(statusCtx, {
                type: 'pie',
                data: {
                    labels: ['Paid', 'Pending'],
                    datasets: [{
                        data: [paid, pending],
                        backgroundColor: ['#27ae60', '#f39c12'],
                        borderWidth: 1,
                        borderColor: '#ffffff'
                    }]
                },
                options: { 
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { 
                        legend: { 
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                font: {
                                    size: 12
                                },
                                usePointStyle: true,
                                pointStyle: 'circle'
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.raw || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
            console.log('Status chart created');
        } else {
            statusCtx.font = '14px Arial';
            statusCtx.fillStyle = '#999';
            statusCtx.textAlign = 'center';
            statusCtx.fillText('No data available', statusCanvas.width/2, statusCanvas.height/2);
        }
        
        // ===== DEPARTMENT CHART (Bar Chart) =====
        const deptMap = {};
        students.forEach(s => {
            if (s.department) {
                deptMap[s.department] = (deptMap[s.department] || 0) + (s.paid || 0);
            }
        });
        
        const depts = Object.keys(deptMap);
        const deptAmounts = Object.values(deptMap);
        
        if (depts.length > 0) {
            deptChart = new Chart(deptCtx, {
                type: 'bar',
                data: {
                    labels: depts.map(d => d.length > 12 ? d.substring(0, 10) + '...' : d),
                    datasets: [{
                        label: 'Collection (₹)',
                        data: deptAmounts,
                        backgroundColor: '#667eea',
                        borderRadius: 5,
                        barPercentage: 0.7
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '₹' + value.toLocaleString();
                                }
                            },
                            grid: {
                                color: 'rgba(0,0,0,0.05)'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return '₹' + context.raw.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
            console.log('Department chart created');
        } else {
            deptCtx.font = '14px Arial';
            deptCtx.fillStyle = '#999';
            deptCtx.textAlign = 'center';
            deptCtx.fillText('No department data', deptCanvas.width/2, deptCanvas.height/2);
        }
        
        // ===== MONTHLY CHART (Line Chart) =====
        const monthMap = {};
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        // Initialize all months with 0
        monthNames.forEach(month => {
            monthMap[month] = 0;
        });
        
        // Aggregate payments by month
        students.forEach(s => {
            if (s.created_at && s.paid > 0) {
                try {
                    const date = new Date(s.created_at);
                    if (!isNaN(date.getTime())) {
                        const monthKey = monthNames[date.getMonth()];
                        monthMap[monthKey] = (monthMap[monthKey] || 0) + (s.paid || 0);
                    }
                } catch (e) {
                    console.warn('Invalid date:', s.created_at);
                }
            }
        });
        
        // Get months with data
        const months = monthNames.filter(month => monthMap[month] > 0);
        const monthAmounts = months.map(month => monthMap[month]);
        
        if (months.length > 0) {
            monthlyChart = new Chart(monthlyCtx, {
                type: 'line',
                data: {
                    labels: months,
                    datasets: [{
                        label: 'Monthly Collection',
                        data: monthAmounts,
                        borderColor: '#e74c3c',
                        backgroundColor: 'rgba(231, 76, 60, 0.1)',
                        borderWidth: 3,
                        pointBackgroundColor: '#e74c3c',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        fill: true,
                        tension: 0.3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '₹' + value.toLocaleString();
                                }
                            },
                            grid: {
                                color: 'rgba(0,0,0,0.05)'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return 'Collection: ₹' + context.raw.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
            console.log('Monthly chart created');
        } else {
            monthlyCtx.font = '14px Arial';
            monthlyCtx.fillStyle = '#999';
            monthlyCtx.textAlign = 'center';
            monthlyCtx.fillText('No monthly data', monthlyCanvas.width/2, monthlyCanvas.height/2);
        }
        
        showSuccess('Charts updated successfully');
        
    } catch (error) {
        console.error('Charts error:', error);
        showError('Failed to load charts: ' + error.message);
    }
}

// Add this helper function to ensure charts are visible when switching pages
function refreshCharts() {
    if (document.getElementById('dashboard').classList.contains('active') && userRole !== 'student') {
        // Small delay to ensure DOM is ready
        setTimeout(() => {
            loadCharts();
        }, 100);
    }
}

// Update the navigation click handler for dashboard
const originalNavHandler = document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', async (e) => {
        e.preventDefault();
        
        const pageId = link.getAttribute('href').substring(1);
        
        // Special handling for student profile
        if (pageId === 'student-profile-view') {
            sounds.playClick();
            showPage('student-profile-view');
            loadStudentProfile();
            return;
        }
        
        // Special handling for student receipts
        if (pageId === 'receipts' && userRole === 'student') {
            sounds.playClick();
            showPage('receipts');
            loadStudentReceipt();
            return;
        }
        
        // For other pages, check if authenticated
        const isAuth = await checkAuth();
        if (!isAuth) return;
        
        sounds.playClick();
        
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(pageId).classList.add('active');
        
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        
        if (pageId === 'dashboard') {
            if (userRole === 'student') {
                await loadStudentDashboard();
            } else {
                loadDashboard();
                // Add small delay before loading charts
                setTimeout(() => {
                    loadCharts();
                }, 200);
            }
        }
        if (pageId === 'add') {
            loadStudents();
            updateBalancePreview();
            loadRecentStudents();
            updateQuickStats();
        }
        if (pageId === 'receipts' && userRole !== 'student') {
            loadReceipts();
        }
        if (pageId === 'reports') {
            loadReports();
        }
        if (pageId === 'profile') {
            const profileContent = document.getElementById('profileContent');
            if (profileContent) {
                profileContent.innerHTML = `
                    <div class="profile-loading">
                        <i class="fas fa-user-circle" style="font-size: 4rem; color: #9b59b6; margin-bottom: 1rem;"></i>
                        <h3>Select a Student</h3>
                        <p>Go to Add Student page and click the purple profile icon to view details</p>
                        <button class="btn-primary" onclick="showPage('add')" style="margin-top: 1rem;">
                            <i class="fas fa-arrow-left"></i> Go to Students
                        </button>
                    </div>
                `;
            }
        }
    });
});

// Update the window load event
window.addEventListener('load', async () => {
    // Always check auth first
    const isAuth = await checkAuth();
    
    if (isAuth) {
        const hash = window.location.hash.substring(1) || 'dashboard';
        
        if (hash === 'dashboard') {
            if (userRole === 'student') {
                await loadStudentDashboard();
            } else {
                loadDashboard();
                // Add small delay before loading charts
                setTimeout(() => {
                    loadCharts();
                }, 200);
            }
        } else if (hash === 'receipts') {
            if (userRole === 'student') {
                await loadStudentReceipt();
            } else {
                loadReceipts();
            }
        } else if (hash === 'reports') {
            loadReports();
        } else if (hash === 'add') {
            loadStudents();
            updateBalancePreview();
            loadRecentStudents();
            updateQuickStats();
        } else if (hash === 'student-profile-view') {
            loadStudentProfile();
        } else if (hash === 'home') {
            // Home page - no data loading needed
        }
    }
});

// ========== ADD STUDENT FUNCTIONS ==========
document.getElementById('total')?.addEventListener('input', updateBalancePreview);
document.getElementById('paid')?.addEventListener('input', updateBalancePreview);

function updateBalancePreview() {
    const total = parseFloat(document.getElementById('total')?.value) || 0;
    const paid = parseFloat(document.getElementById('paid')?.value) || 0;
    const balance = total - paid;
    
    const displayTotal = document.getElementById('displayTotal');
    const displayPaid = document.getElementById('displayPaid');
    const displayBalance = document.getElementById('displayBalance');
    const displayStatus = document.getElementById('displayStatus');
    
    if (displayTotal) displayTotal.textContent = `₹${total.toLocaleString()}`;
    if (displayPaid) displayPaid.textContent = `₹${paid.toLocaleString()}`;
    if (displayBalance) displayBalance.textContent = `₹${balance.toLocaleString()}`;
    
    if (displayStatus) {
        const status = balance <= 0 ? 'Paid' : 'Pending';
        displayStatus.textContent = status;
        displayStatus.className = `status-badge ${status === 'Paid' ? 'status-paid' : 'status-pending'}`;
    }
}

function resetForm() {
    if (confirm('Reset form?')) {
        document.getElementById('studentForm').reset();
        updateBalancePreview();
        showToast('Form reset', 'All fields cleared', 'info');
    }
}

async function loadRecentStudents() {
    try {
        const res = await fetch(`${API}/students`);
        const students = await res.json();
        const recent = students.slice(0, 10);
        
        const tbody = document.getElementById('recentStudentsBody');
        if (!tbody) return;
        
        tbody.innerHTML = recent.map(s => `
            <tr>
                <td><strong>${s.name}</strong></td>
                <td>${s.regno}</td>
                <td>${s.department}</td>
                <td>${s.year}</td>
                <td>₹${s.total.toLocaleString()}</td>
                <td>₹${s.paid.toLocaleString()}</td>
                <td style="color: ${s.balance > 0 ? '#e74c3c' : '#27ae60'};">₹${s.balance.toLocaleString()}</td>
                <td><span class="status-badge ${s.status === 'Paid' ? 'status-paid' : 'status-pending'}">${s.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon profile" onclick="viewStudentProfile('${s.regno}')" title="View Profile" style="background: #9b59b6;"><i class="fas fa-user-circle"></i></button>
                        <button class="btn-icon edit" onclick="editStudent('${s.regno}')" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon view" onclick="viewStudentDetails('${s.regno}')" title="View"><i class="fas fa-eye"></i></button>
                        <button class="btn-icon delete" onclick="deleteStudent('${s.regno}')" title="Delete"><i class="fas fa-trash"></i></button>
                        <button class="btn-icon print" onclick="printReceipt('${s.regno}')" title="Print"><i class="fas fa-print"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Load recent students error:', error);
    }
}

async function updateQuickStats() {
    try {
        const res = await fetch(`${API}/students`);
        const students = await res.json();
        
        const total = students.length;
        const paid = students.filter(s => s.status === 'Paid').length;
        
        const today = new Date().toDateString();
        const todayAdded = students.filter(s => new Date(s.created_at).toDateString() === today).length;
        
        const quickTotal = document.getElementById('quickTotal');
        const quickPaid = document.getElementById('quickPaid');
        const quickToday = document.getElementById('quickToday');
        
        if (quickTotal) quickTotal.textContent = total;
        if (quickPaid) quickPaid.textContent = paid;
        if (quickToday) quickToday.textContent = todayAdded;
        
    } catch (error) {
        console.error('Update quick stats error:', error);
    }
}

function viewStudentDetails(regno) {
    const student = studentsData?.find(s => s.regno === regno);
    if (!student) return;
    showToast('Student Details', `${student.name}\nReg: ${student.regno}\nBalance: ₹${student.balance}`, 'info');
}

async function loadStudents() {
    try {
        const res = await fetch(`${API}/students`);
        const students = await res.json();
        
        let html = '<h3>Recent Students</h3>';
        if (students.length === 0) {
            html += '<p>No students yet</p>';
        } else {
            html += '<ul style="list-style: none; padding: 0;">';
            students.slice(0, 5).forEach(s => {
                const statusColor = s.status === 'Paid' ? '#27ae60' : '#f39c12';
                html += `<li style="padding: 10px; margin: 5px 0; background: #f5f5f5; border-radius: 5px;">
                    <strong>${s.name}</strong> (${s.regno}) - ${s.department} - Balance: ₹${s.balance}
                </li>`;
            });
            html += '</ul>';
        }
        
        const studentList = document.getElementById('studentList');
        if (studentList) studentList.innerHTML = html;
    } catch (error) {
        console.error('Load students error:', error);
    }
}

// ========== ADMIN RECEIPTS FUNCTIONS ==========
async function loadReceipts() {
    console.log('Loading receipts page...');
    
    try {
        const search = document.getElementById('receiptSearch')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('receiptStatus')?.value || '';
        
        const res = await fetch(`${API}/students`);
        
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        
        const students = await res.json();
        
        window.studentsData = students;
        studentsData = students;
        
        const filteredStudents = students.filter(s => {
            const matchesSearch = !search || s.name.toLowerCase().includes(search) || s.regno.toLowerCase().includes(search);
            const matchesStatus = !statusFilter || s.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
        
        const grid = document.getElementById('receiptsGrid');
        if (!grid) return;
        
        if (filteredStudents.length === 0) {
            grid.innerHTML = '<div class="no-data"><i class="fas fa-receipt"></i><h3>No students found</h3></div>';
            return;
        }
        
        grid.innerHTML = filteredStudents.map(student => `
            <div class="receipt-card">
                <div class="receipt-header"><h3>${escapeHtml(student.name)}</h3><span class="receipt-badge">${escapeHtml(student.regno)}</span></div>
                <div class="receipt-details">
                    <div class="receipt-row"><span>Department:</span><span>${escapeHtml(student.department)} - ${escapeHtml(student.year)}</span></div>
                    <div class="receipt-row"><span>Total:</span><span>₹${student.total.toLocaleString()}</span></div>
                    <div class="receipt-row"><span>Paid:</span><span>₹${student.paid.toLocaleString()}</span></div>
                    <div class="receipt-row"><span>Balance:</span><span style="color:${student.balance>0?'#e74c3c':'#27ae60'};">₹${student.balance.toLocaleString()}</span></div>
                    <div class="receipt-row"><span>Status:</span><span class="status-badge ${student.status==='Paid'?'status-paid':'status-pending'}">${student.status}</span></div>
                </div>
                <div class="receipt-actions">
                    <div style="display: flex; gap: 5px; margin-bottom: 5px;">
                        <button class="btn-receipt print" onclick="printReceipt('${student.regno}')"><i class="fas fa-print"></i> Print</button>
                        <button class="btn-receipt word" onclick="downloadWordReceipt('${student.regno}')"><i class="fas fa-download"></i> Word</button>
                        ${student.status === 'Paid' ? `<button class="btn-receipt certificate" onclick="downloadWordCertificate('${student.regno}')"><i class="fas fa-certificate"></i> Cert</button>` : ''}
                    </div>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-receipt edit" onclick="editStudent('${student.regno}')" style="background: #3498db;"><i class="fas fa-edit"></i> Edit</button>
                        <button class="btn-receipt delete" onclick="deleteStudent('${student.regno}')" style="background: #e74c3c;"><i class="fas fa-trash"></i> Delete</button>
                    </div>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        sounds.playError();
        console.error('Load receipts error:', error);
        showError('Failed to load receipts');
    }
}

// Helper function
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// Print receipt
function printReceipt(regno) {
    const student = window.studentsData?.find(s => s.regno === regno) || studentsData?.find(s => s.regno === regno);
    if (!student) return;
    
    const w = window.open('', '_blank');
    const date = new Date().toLocaleDateString('en-IN');
    
    w.document.write(`
        <html><head><title>Receipt - ${student.regno}</title>
        <style>body{font-family:Arial;padding:40px}.receipt{max-width:700px;margin:0 auto;border:2px solid #667eea;padding:30px}</style></head>
        <body><div class="receipt"><h2 style="color:#667eea">CSI Ewart College</h2>
        <p><strong>Receipt No:</strong> ${student.regno} | <strong>Date:</strong> ${date}</p>
        <p><strong>Name:</strong> ${student.name}</p>
        <p><strong>Department:</strong> ${student.department} - ${student.year}</p>
        <p><strong>Total Fee:</strong> ₹${student.total}</p>
        <p><strong>Paid:</strong> ₹${student.paid}</p>
        <p><strong>Balance:</strong> ₹${student.balance}</p>
        <p><strong>Status:</strong> ${student.status}</p>
        </div><script>window.onload=function(){window.print()}<\/script></body></html>
    `);
    w.document.close();
}

function downloadWordReceipt(regno) {
    const student = window.studentsData?.find(s => s.regno === regno) || studentsData?.find(s => s.regno === regno);
    if (!student) return;
    
    const date = new Date().toLocaleDateString('en-IN');
    const html = `<html><body><h1>CSI Ewart College</h1><p>Receipt: ${student.regno}</p><p>Name: ${student.name}</p><p>Amount: ₹${student.paid}</p><p>Date: ${date}</p></body></html>`;
    
    const blob = new Blob([html], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Receipt_${student.regno}.doc`;
    link.click();
    showSuccess('Receipt downloaded');
}

function downloadWordCertificate(regno) {
    const student = window.studentsData?.find(s => s.regno === regno) || studentsData?.find(s => s.regno === regno);
    if (!student || student.status !== 'Paid') return;
    
    const date = new Date().toLocaleDateString('en-IN');
    const html = `<html><body><h1>CSI Ewart College</h1><h2 style="color:#27ae60">PAYMENT CERTIFICATE</h2><p>This certifies that ${student.name} has cleared all fees.</p><p>Date: ${date}</p></body></html>`;
    
    const blob = new Blob([html], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Certificate_${student.regno}.doc`;
    link.click();
    showSuccess('Certificate downloaded');
}

// ============ REPORTS & FILTERS ============
let allStudents = [];
let filteredStudents = [];
let currentPage = 1;
const rowsPerPage = 10;

async function loadReports() {
    try {
        const res = await fetch(`${API}/students`);
        allStudents = await res.json();
        filteredStudents = [...allStudents];
        
        populateDepartmentFilter();
        applyFilters();
        
    } catch (error) {
        sounds.playError();
        console.error('Load reports error:', error);
    }
}

function populateDepartmentFilter() {
    const deptFilter = document.getElementById('filterDepartment');
    if (!deptFilter) return;
    
    const departments = [...new Set(allStudents.map(s => s.department))].sort();
    deptFilter.innerHTML = '<option value="all">All Departments</option>';
    departments.forEach(dept => deptFilter.innerHTML += `<option value="${dept}">${dept}</option>`);
}

function applyFilters() {
    const searchTerm = document.getElementById('globalSearch')?.value.toLowerCase() || '';
    const department = document.getElementById('filterDepartment')?.value || 'all';
    const year = document.getElementById('filterYear')?.value || 'all';
    const status = document.getElementById('filterStatus')?.value || 'all';
    const minAmount = parseFloat(document.getElementById('minAmount')?.value) || 0;
    const maxAmount = parseFloat(document.getElementById('maxAmount')?.value) || Infinity;
    const sortBy = document.getElementById('sortBy')?.value || 'name';
    
    filteredStudents = allStudents.filter(s => {
        const matchesSearch = !searchTerm || s.name.toLowerCase().includes(searchTerm) || s.regno.toLowerCase().includes(searchTerm) || s.department.toLowerCase().includes(searchTerm);
        const matchesDept = department === 'all' || s.department === department;
        const matchesYear = year === 'all' || s.year === year;
        const matchesStatus = status === 'all' || s.status === status;
        const matchesAmount = s.paid >= minAmount && (maxAmount === Infinity || s.paid <= maxAmount);
        return matchesSearch && matchesDept && matchesYear && matchesStatus && matchesAmount;
    });
    
    sortStudents(sortBy);
    updateActiveFilters();
    currentPage = 1;
    displayResults();
}

function sortStudents(sortBy) {
    filteredStudents.sort((a, b) => {
        switch(sortBy) {
            case 'name': return a.name.localeCompare(b.name);
            case 'nameDesc': return b.name.localeCompare(a.name);
            case 'date': return new Date(b.created_at) - new Date(a.created_at);
            case 'dateDesc': return new Date(a.created_at) - new Date(b.created_at);
            case 'amount': return a.paid - b.paid;
            case 'amountDesc': return b.paid - a.paid;
            default: return 0;
        }
    });
}

function updateActiveFilters() {
    const container = document.getElementById('activeFilters');
    if (!container) return;
    
    const filters = [];
    const searchTerm = document.getElementById('globalSearch')?.value;
    if (searchTerm) filters.push(`Search: "${searchTerm}"`);
    const department = document.getElementById('filterDepartment')?.value;
    if (department && department !== 'all') filters.push(`Department: ${department}`);
    const year = document.getElementById('filterYear')?.value;
    if (year && year !== 'all') filters.push(`Year: ${year}`);
    const status = document.getElementById('filterStatus')?.value;
    if (status && status !== 'all') filters.push(`Status: ${status}`);
    const minAmount = document.getElementById('minAmount')?.value;
    if (minAmount) filters.push(`Min: ₹${minAmount}`);
    const maxAmount = document.getElementById('maxAmount')?.value;
    if (maxAmount) filters.push(`Max: ₹${maxAmount}`);
    
    if (filters.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = filters.map(f => `<span class="filter-tag">${f} <i class="fas fa-times" onclick="removeFilter('${f.split(':')[0].trim()}')"></i></span>`).join('');
}

function removeFilter(filterType) {
    switch(filterType) {
        case 'Search': document.getElementById('globalSearch').value = ''; break;
        case 'Department': document.getElementById('filterDepartment').value = 'all'; break;
        case 'Year': document.getElementById('filterYear').value = 'all'; break;
        case 'Status': document.getElementById('filterStatus').value = 'all'; break;
        case 'Min': document.getElementById('minAmount').value = ''; break;
        case 'Max': document.getElementById('maxAmount').value = ''; break;
    }
    applyFilters();
}

function clearAllFilters() {
    document.getElementById('globalSearch').value = '';
    document.getElementById('filterDepartment').value = 'all';
    document.getElementById('filterYear').value = 'all';
    document.getElementById('filterStatus').value = 'all';
    document.getElementById('minAmount').value = '';
    document.getElementById('maxAmount').value = '';
    document.getElementById('sortBy').value = 'name';
    applyFilters();
}

function displayResults() {
    const tbody = document.getElementById('reportsTableBody');
    const summary = document.getElementById('resultsSummary');
    if (!tbody) return;
    
    const totalResults = filteredStudents.length;
    const start = (currentPage - 1) * rowsPerPage;
    const end = Math.min(start + rowsPerPage, totalResults);
    const paginatedStudents = filteredStudents.slice(start, end);
    
    if (summary) {
        summary.innerHTML = `<div class="results-count">Showing <strong>${start+1}-${end}</strong> of <strong>${totalResults}</strong> students</div>
        <div class="export-buttons">
            <button class="btn-export csv" onclick="exportToCSV()"><i class="fas fa-file-csv"></i> CSV</button>
            <button class="btn-export pdf" onclick="exportToPDF()"><i class="fas fa-file-pdf"></i> PDF</button>
        </div>`;
    }
    
    if (paginatedStudents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-results">No students found</td></tr>';
        return;
    }
    
    tbody.innerHTML = paginatedStudents.map(s => `
        <tr>
            <td>${s.name}</td><td>${s.regno}</td><td>${s.department}</td><td>${s.year}</td>
            <td>₹${s.total}</td><td>₹${s.paid}</td>
            <td style="color:${s.balance>0?'#e74c3c':'#27ae60'};">₹${s.balance}</td>
            <td><span class="status-badge ${s.status==='Paid'?'status-paid':'status-pending'}">${s.status}</span></td>
            <td><button class="btn-action" onclick="printReceipt('${s.regno}')"><i class="fas fa-print"></i></button></td>
        </tr>
    `).join('');
    
    updatePagination(totalResults);
}

function updatePagination(totalResults) {
    const container = document.getElementById('pagination');
    if (!container) return;
    const totalPages = Math.ceil(totalResults / rowsPerPage);
    if (totalPages <= 1) { container.innerHTML = ''; return; }
    
    let html = `<button class="page-btn ${currentPage === 1 ? 'disabled' : ''}" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += `<span class="page-btn disabled">...</span>`;
        }
    }
    
    html += `<button class="page-btn ${currentPage === totalPages ? 'disabled' : ''}" onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
}

function changePage(page) {
    const totalPages = Math.ceil(filteredStudents.length / rowsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    displayResults();
}

function viewStudent(regno) {
    const student = allStudents.find(s => s.regno === regno);
    if (!student) return;
    showToast('Student Details', `Name: ${student.name}\nReg: ${student.regno}\nBalance: ₹${student.balance}`, 'info');
}

function exportToCSV() {
    if (filteredStudents.length === 0) { alert('No data to export!'); return; }
    const headers = ['Name', 'Reg No', 'Department', 'Year', 'Total', 'Paid', 'Balance', 'Status'];
    const csvData = filteredStudents.map(s => [s.name, s.regno, s.department, s.year, s.total, s.paid, s.balance, s.status]);
    const csv = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `students_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    showSuccess(`Exported ${filteredStudents.length} students`);
}

function exportToPDF() { window.print(); }

function sortTable(column) {
    const sortMap = { 'name': 'name', 'regno': 'name', 'department': 'department', 'year': 'year', 'total': 'total', 'paid': 'amount', 'balance': 'balance', 'status': 'status' };
    const sortBy = sortMap[column] || 'name';
    document.getElementById('sortBy').value = sortBy;
    applyFilters();
}

// ========== EVENT LISTENERS ==========
document.addEventListener('DOMContentLoaded', () => {
    const filterInputs = ['globalSearch', 'filterDepartment', 'filterYear', 'filterStatus', 'minAmount', 'maxAmount', 'sortBy'];
    filterInputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', applyFilters);
            element.addEventListener('change', applyFilters);
        }
    });
});

document.getElementById('receiptSearch')?.addEventListener('input', loadReceipts);
document.getElementById('receiptStatus')?.addEventListener('change', loadReceipts);

fetch(`${API}/students`)
    .then(() => console.log('✅ Connected to server'))
    .catch(() => console.log('❌ Server not running'));

// Load initial data - FIXED
window.addEventListener('load', async () => {
    // Always check auth first
    const isAuth = await checkAuth();
    
    if (isAuth) {
        const hash = window.location.hash.substring(1) || 'dashboard';
        
        if (hash === 'dashboard') {
            if (userRole === 'student') {
                await loadStudentDashboard();
            } else {
                loadDashboard();
                loadCharts();
            }
        } else if (hash === 'receipts') {
            if (userRole === 'student') {
                await loadStudentReceipt();
            } else {
                loadReceipts();
            }
        } else if (hash === 'reports') {
            loadReports();
        } else if (hash === 'add') {
            loadStudents();
            updateBalancePreview();
            loadRecentStudents();
            updateQuickStats();
        } else if (hash === 'student-profile-view') {
            loadStudentProfile();
        } else if (hash === 'home') {
            // Home page - no data loading needed
        }
    }
});

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const selectedPage = document.getElementById(pageId);
    if (selectedPage) selectedPage.classList.add('active');
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelector(`[href="#${pageId}"]`)?.classList.add('active');
    window.location.hash = pageId;
}

// ========== EDIT & DELETE FUNCTIONS (Admin only) ==========
async function editStudent(regno) {
    if (userRole !== 'admin') {
        showToast('Error', 'Only admins can edit students', 'error');
        return;
    }
    
    try {
        let student = studentsData?.find(s => s.regno === regno) || window.studentsData?.find(s => s.regno === regno);
        
        if (!student) {
            const res = await fetch(`${API}/students/${regno}`);
            if (res.ok) student = await res.json();
        }
        
        if (!student) {
            showToast('Error', 'Student not found', 'error');
            return;
        }

        showPage('add');
        
        setTimeout(() => {
            document.getElementById('name').value = student.name || '';
            document.getElementById('regno').value = student.regno || '';
            document.getElementById('department').value = student.department || '';
            document.getElementById('year').value = student.year || '';
            document.getElementById('semester').value = student.semester || '';
            document.getElementById('batch').value = student.batch || '';
            document.getElementById('phone').value = student.phone || '';
            document.getElementById('email').value = student.email || '';
            document.getElementById('address').value = student.address || '';
            document.getElementById('total').value = student.total || 0;
            document.getElementById('paid').value = student.paid || 0;
            
            updateBalancePreview();
            
            const submitBtn = document.querySelector('.btn-submit');
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Student';
            submitBtn.setAttribute('data-mode', 'edit');
            submitBtn.setAttribute('data-regno', regno);
            
            if (!document.getElementById('cancelEdit')) {
                const cancelBtn = document.createElement('button');
                cancelBtn.type = 'button';
                cancelBtn.id = 'cancelEdit';
                cancelBtn.className = 'btn-cancel';
                cancelBtn.innerHTML = '<i class="fas fa-times"></i> Cancel';
                cancelBtn.onclick = cancelEdit;
                
                const formActions = document.querySelector('.form-actions');
                formActions.insertBefore(cancelBtn, submitBtn);
            }
            
            showToast('Info', `Editing ${student.name}`, 'info');
        }, 100);
        
    } catch (error) {
        sounds.playError();
        console.error('Edit error:', error);
        showToast('Error', 'Failed to load student data', 'error');
    }
}

function cancelEdit() {
    document.getElementById('studentForm').reset();
    updateBalancePreview();
    const submitBtn = document.querySelector('.btn-submit');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Student';
    submitBtn.removeAttribute('data-mode');
    submitBtn.removeAttribute('data-regno');
    const cancelBtn = document.getElementById('cancelEdit');
    if (cancelBtn) cancelBtn.remove();
    showToast('Info', 'Edit cancelled', 'info');
}

async function deleteStudent(regno) {
    if (userRole !== 'admin') {
        showToast('Error', 'Only admins can delete students', 'error');
        return;
    }
    
    try {
        let student = studentsData?.find(s => s.regno === regno) || window.studentsData?.find(s => s.regno === regno);
        
        if (!student) {
            const res = await fetch(`${API}/students/${regno}`);
            if (res.ok) student = await res.json();
        }
        
        if (!student) {
            showToast('Error', 'Student not found', 'error');
            return;
        }

        if (!confirm(`Delete ${student.name}?`)) return;

        showToast('Deleting', `Removing ${student.name}...`, 'info');

        const response = await fetch(`${API}/students/${regno}`, { method: 'DELETE', credentials: 'include' });

        if (response.ok) {
            sounds.playDelete();
            showToast('✅ Deleted', `Student ${student.name} removed`, 'success');
            
            if (studentsData) studentsData = studentsData.filter(s => s.regno !== regno);
            if (window.studentsData) window.studentsData = window.studentsData.filter(s => s.regno !== regno);
            
            loadRecentStudents();
            updateQuickStats();
            loadStudents();
            loadReceipts();
            
        } else {
            const err = await response.json();
            showToast('Error', err.error || 'Failed to delete', 'error');
        }
    } catch (error) {
        sounds.playError();
        console.error('Delete error:', error);
        showToast('Error', 'Failed to delete', 'error');
    }
}

document.getElementById('studentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = e.target.querySelector('.btn-submit');
    const isEditMode = submitBtn.getAttribute('data-mode') === 'edit';
    const regno = submitBtn.getAttribute('data-regno');
    
    const student = {
        name: document.getElementById('name').value.trim(),
        regno: document.getElementById('regno').value.trim(),
        department: document.getElementById('department').value,
        year: document.getElementById('year').value,
        semester: document.getElementById('semester')?.value || null,
        batch: document.getElementById('batch')?.value || null,
        phone: document.getElementById('phone')?.value.trim() || null,
        email: document.getElementById('email')?.value.trim() || null,
        address: document.getElementById('address')?.value.trim() || null,
        total: Number(document.getElementById('total').value),
        paid: Number(document.getElementById('paid').value)
    };
    
    if (!student.name || !student.regno || !student.department || !student.year) {
        showToast('Error', 'Fill required fields', 'error');
        return;
    }
    
    if (student.phone && !/^\d{10}$/.test(student.phone)) {
        showToast('Error', 'Phone must be 10 digits', 'error');
        return;
    }
    
    if (student.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
        showToast('Error', 'Invalid email', 'error');
        return;
    }
    
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    try {
        let url = `${API}/students`;
        let method = 'POST';
        
        if (isEditMode && regno) {
            url = `${API}/students/${regno}`;
            method = 'PUT';
        }
        
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(student)
        });
        
        if (res.ok) {
            if (student.paid >= student.total) {
                sounds.playCelebration();
                showToast('🎉 CONGRATULATIONS!', `${student.name} has cleared all dues!`, 'success');
            } else {
                sounds.playSuccess();
                showToast('Success!', isEditMode ? 'Student updated' : 'Student added', 'success');
            }
            
            document.getElementById('studentForm').reset();
            updateBalancePreview();
            
            if (isEditMode) {
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Student';
                submitBtn.removeAttribute('data-mode');
                submitBtn.removeAttribute('data-regno');
                const cancelBtn = document.getElementById('cancelEdit');
                if (cancelBtn) cancelBtn.remove();
            }
            
            loadRecentStudents();
            updateQuickStats();
            loadStudents();
            loadReceipts();
            
        } else {
            const err = await res.json();
            showToast('Error', err.error || 'Failed', 'error');
        }
    } catch (error) {
        sounds.playError();
        showToast('Error', 'Server connection failed', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// ========== MOBILE MENU TOGGLE ==========
document.addEventListener('DOMContentLoaded', function() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger) {
        hamburger.addEventListener('click', function() {
            sounds.playClick();
            this.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (hamburger) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    });

    initTheme();
    initSoundToggle();
});

// ========== ADMIN PROFILE VIEW ==========
async function viewStudentProfile(regno) {
    try {
        showPage('profile');
        
        const profileContent = document.getElementById('profileContent');
        if (!profileContent) return;
        
        profileContent.innerHTML = `<div class="profile-loading"><div class="loading-spinner"></div><p>Loading...</p></div>`;

        let student = studentsData?.find(s => s.regno === regno) || window.studentsData?.find(s => s.regno === regno);
        
        if (!student) {
            const res = await fetch(`${API}/students/${regno}`);
            if (res.ok) student = await res.json();
            else throw new Error('Student not found');
        }

        const paymentHistory = generatePaymentHistory(student);
        profileContent.innerHTML = generateProfileHTML(student, paymentHistory);

    } catch (error) {
        sounds.playError();
        console.error('Profile error:', error);
        showToast('Error', 'Failed to load profile', 'error');
    }
}

function generatePaymentHistory(student) {
    const history = [];
    history.push({
        date: new Date(student.created_at),
        description: 'Initial Fee Payment',
        amount: student.paid,
        status: 'Paid',
        receipt: student.regno
    });
    
    if (student.balance === 0 && student.paid > 0) {
        const completionDate = new Date(student.created_at);
        completionDate.setDate(completionDate.getDate() + 7);
        history.push({
            date: completionDate,
            description: 'Final Payment',
            amount: student.balance,
            status: 'Paid',
            receipt: student.regno + '-FINAL'
        });
    }
    
    return history.sort((a, b) => b.date - a.date);
}

function generateProfileHTML(student, paymentHistory) {
    const statusClass = student.status === 'Paid' ? 'paid' : 'pending';
    const joinDate = new Date(student.created_at).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric'
    });
    
    return `
        <div class="profile-card">
            <div class="profile-sidebar">
                <div class="profile-avatar"><i class="fas fa-user-graduate"></i></div>
                <h2 class="profile-name">${escapeHtml(student.name)}</h2>
                <span class="profile-regno">${escapeHtml(student.regno)}</span>
                <span class="profile-status-badge ${statusClass}">${student.status}</span>
                <div class="profile-quick-info">
                    <div class="profile-quick-info-item"><span class="profile-quick-info-label">Total Fee</span><span class="profile-quick-info-value">₹${Number(student.total).toLocaleString()}</span></div>
                    <div class="profile-quick-info-item"><span class="profile-quick-info-label">Paid Amount</span><span class="profile-quick-info-value positive">₹${Number(student.paid).toLocaleString()}</span></div>
                    <div class="profile-quick-info-item"><span class="profile-quick-info-label">Balance</span><span class="profile-quick-info-value ${student.balance > 0 ? 'negative' : 'positive'}">₹${Number(student.balance).toLocaleString()}</span></div>
                    <div class="profile-quick-info-item"><span class="profile-quick-info-label">Joined</span><span class="profile-quick-info-value">${joinDate}</span></div>
                </div>
            </div>
            <div class="profile-main">
                <div class="profile-section">
                    <h3><i class="fas fa-graduation-cap"></i> Academic Info</h3>
                    <div class="profile-info-grid">
                        <div class="profile-info-item"><span class="profile-info-label">Department</span><span class="profile-info-value">${escapeHtml(student.department)}</span></div>
                        <div class="profile-info-item"><span class="profile-info-label">Year</span><span class="profile-info-value">${escapeHtml(student.year)}</span></div>
                        <div class="profile-info-item"><span class="profile-info-label">Semester</span><span class="profile-info-value">${student.semester || 'N/A'}</span></div>
                    </div>
                </div>
                <div class="profile-section">
                    <h3><i class="fas fa-address-card"></i> Contact</h3>
                    <div class="profile-info-grid">
                        <div class="profile-info-item"><span class="profile-info-label">Phone</span><span class="profile-info-value">${student.phone || 'N/A'}</span></div>
                        <div class="profile-info-item"><span class="profile-info-label">Email</span><span class="profile-info-value">${student.email || 'N/A'}</span></div>
                        <div class="profile-info-item"><span class="profile-info-label">Address</span><span class="profile-info-value">${student.address || 'N/A'}</span></div>
                    </div>
                </div>
                <div class="profile-actions">
                    <button class="btn-profile edit" onclick="editStudent('${student.regno}')"><i class="fas fa-edit"></i> Edit</button>
                    <button class="btn-profile print" onclick="printReceipt('${student.regno}')"><i class="fas fa-print"></i> Print</button>
                    <button class="btn-profile delete" onclick="deleteStudent('${student.regno}')"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        </div>
    `;
}