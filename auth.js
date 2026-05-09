
const express = require('express');
const router = express.Router();
const db = require('./db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'feeflow-secret-key-2026';

// Hash passwords on startup
async function hashInitialPasswords() {
    try {
        // Hash admin password
        const [admins] = await db.query('SELECT * FROM admins WHERE username = "Admin"');
        if (admins.length > 0 && !admins[0].password.startsWith('$2b$')) {
            const hashedPassword = await bcrypt.hash(admins[0].password, 10);
            await db.query('UPDATE admins SET password = ? WHERE username = "Admin"', [hashedPassword]);
            console.log('✅ Admin password hashed');
        }
        
        // Hash any student passwords that are still plain text
        const [students] = await db.query('SELECT * FROM students WHERE password IS NULL');
        for (const student of students) {
            const hashedPassword = await bcrypt.hash(student.regno, 10);
            await db.query('UPDATE students SET password = ? WHERE regno = ?', [hashedPassword, student.regno]);
        }
        console.log('✅ Student passwords checked');
        
    } catch (error) {
        console.error('Error hashing passwords:', error);
    }
}
hashInitialPasswords();

// ========== LOGIN ==========
router.post('/login', async (req, res) => {
    try {
        const { username, password, remember, userType } = req.body;
        
        console.log('Login attempt - Type:', userType);
        
        // ADMIN LOGIN
        if (userType === 'admin') {
            const [admins] = await db.query('SELECT * FROM admins WHERE username = ?', [username]);
            
            if (admins.length === 0) {
                return res.status(401).json({ error: 'Invalid admin credentials' });
            }
            
            const admin = admins[0];
            const passwordMatch = await bcrypt.compare(password, admin.password);
            
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Invalid admin credentials' });
            }
            
            await db.query('UPDATE admins SET last_login = NOW() WHERE id = ?', [admin.id]);
            
            const token = jwt.sign(
                { id: admin.id, username: admin.username, role: 'admin' },
                JWT_SECRET,
                { expiresIn: remember ? '30d' : '1d' }
            );
            
            res.cookie('token', token, {
                httpOnly: true,
                maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
                sameSite: 'strict'
            });
            
            return res.json({
                message: 'Admin login successful',
                role: 'admin',
                user: { id: admin.id, username: admin.username, full_name: admin.full_name }
            });
        }
        
        // STUDENT LOGIN - Password is register number
        else if (userType === 'student') {
            const [students] = await db.query('SELECT * FROM students WHERE regno = ?', [password]);
            
            if (students.length === 0) {
                return res.status(401).json({ error: 'Invalid register number' });
            }
            
            const student = students[0];
            
            // Password is the register number
            const passwordMatch = await bcrypt.compare(password, student.password || student.regno);
            
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Invalid register number' });
            }
            
            await db.query('UPDATE students SET last_login = NOW() WHERE regno = ?', [student.regno]);
            
            const token = jwt.sign(
                { regno: student.regno, name: student.name, role: 'student' },
                JWT_SECRET,
                { expiresIn: remember ? '30d' : '1d' }
            );
            
            res.cookie('token', token, {
                httpOnly: true,
                maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
                sameSite: 'strict'
            });
            
            return res.json({
                message: 'Student login successful',
                role: 'student',
                user: { regno: student.regno, name: student.name }
            });
        }
        
        return res.status(401).json({ error: 'Invalid login type' });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ========== LOGOUT ==========
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logout successful' });
});

// ========== CHECK AUTH STATUS ==========
router.get('/me', async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ authenticated: false });
        
        const decoded = jwt.verify(token, JWT_SECRET);
        
        if (decoded.role === 'admin') {
            const [admins] = await db.query('SELECT id, username, full_name FROM admins WHERE id = ?', [decoded.id]);
            if (admins.length === 0) return res.status(401).json({ authenticated: false });
            return res.json({ authenticated: true, role: 'admin', user: admins[0] });
            
        } else if (decoded.role === 'student') {
            const [students] = await db.query(
                'SELECT regno, name, department, year, semester, batch, phone, email, address, total, paid, balance, status, created_at, last_login FROM students WHERE regno = ?',
                [decoded.regno]
            );
            if (students.length === 0) return res.status(401).json({ authenticated: false });
            return res.json({ authenticated: true, role: 'student', user: students[0] });
        }
        
        return res.status(401).json({ authenticated: false });
        
    } catch (error) {
        console.error('Auth check error:', error);
        res.status(401).json({ authenticated: false });
    }
});

// ========== STUDENT UPDATE PROFILE (Phone & Address only) ==========
router.put('/student/update-profile', async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ error: 'Not authenticated' });
        
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role !== 'student') return res.status(403).json({ error: 'Access denied' });
        
        const { phone, address } = req.body;
        
        await db.query(
            'UPDATE students SET phone = ?, address = ? WHERE regno = ?',
            [phone || null, address || null, decoded.regno]
        );
        
        res.json({ message: 'Profile updated successfully' });
        
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ========== GET STUDENT'S OWN RECEIPTS ==========
router.get('/student/receipts', async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ error: 'Not authenticated' });
        
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role !== 'student') return res.status(403).json({ error: 'Access denied' });
        
        const [students] = await db.query(
            'SELECT regno, name, department, year, total, paid, balance, status, created_at FROM students WHERE regno = ?',
            [decoded.regno]
        );
        
        if (students.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json(students[0]);
        
    } catch (error) {
        console.error('Get student receipt error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ========== GET STUDENT'S OWN PROFILE ==========
router.get('/student/profile', async (req, res) => {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ error: 'Not authenticated' });
        
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role !== 'student') return res.status(403).json({ error: 'Access denied' });
        
        const [students] = await db.query('SELECT * FROM students WHERE regno = ?', [decoded.regno]);
        if (students.length === 0) return res.status(404).json({ error: 'Student not found' });
        
        res.json(students[0]);
        
    } catch (error) {
        console.error('Get student profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;