const express = require('express');
const router = express.Router();
const db = require('./db');
const bcrypt = require('bcrypt'); // Add this at the top

// GET all students
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM students ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        console.error('GET error:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET single student - IMPROVED to handle both id and regno
router.get('/:identifier', async (req, res) => {
    try {
        const identifier = req.params.identifier;
        console.log('GET request for identifier:', identifier);
        
        let query;
        let value;
        
        // First, try to find if this identifier matches any regno
        const [checkRegno] = await db.query('SELECT id FROM students WHERE regno = ?', [identifier]);
        
        if (checkRegno.length > 0) {
            // It matches a regno, get by regno
            query = 'SELECT * FROM students WHERE regno = ?';
            value = identifier;
            console.log('Getting by regno:', value);
        } 
        // Check if it's a numeric ID
        else if (!isNaN(parseInt(identifier)) && parseInt(identifier).toString() === identifier) {
            // It's a pure number, try as ID
            query = 'SELECT * FROM students WHERE id = ?';
            value = parseInt(identifier);
            console.log('Getting by ID:', value);
        } 
        else {
            // Try as regno anyway
            query = 'SELECT * FROM students WHERE regno = ?';
            value = identifier;
            console.log('Getting by regno (fallback):', value);
        }
        
        const [rows] = await db.query(query, [value]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('GET error:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST new student (with auto password creation)
router.post('/', async (req, res) => {
    try {
        const { name, regno, department, year, semester, batch, phone, email, address, total, paid } = req.body;
        
        // Calculate balance and status
        const balance = total - paid;
        const status = balance <= 0 ? 'Paid' : 'Pending';
        
        console.log('Adding student:', { name, regno, department, year });
        
        const query = `
            INSERT INTO students 
            (name, regno, department, year, semester, batch, phone, email, address, total, paid, balance, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const values = [
            name, 
            regno, 
            department, 
            year, 
            semester || null, 
            batch || null, 
            phone || null, 
            email || null, 
            address || null, 
            total, 
            paid, 
            balance, 
            status
        ];
        
        const [result] = await db.query(query, values);
        
        // ✅ FIX: Hash the student's register number as password
        const hashedPassword = await bcrypt.hash(regno, 10);
        await db.query(
            'UPDATE students SET password = ? WHERE id = ?',
            [hashedPassword, result.insertId]
        );
        
        const [newStudent] = await db.query('SELECT * FROM students WHERE id = ?', [result.insertId]);
        
        res.status(201).json({ 
            message: 'Student added successfully. They can login with their register number.',
            student: newStudent[0] 
        });
        
    } catch (error) {
        console.error('POST error:', error);
        
        // Handle duplicate entry
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Register number already exists' });
        }
        
        res.status(500).json({ 
            error: 'Database error', 
            details: error.message,
            code: error.code 
        });
    }
});

// UPDATE student - IMPROVED to handle both id and regno
router.put('/:identifier', async (req, res) => {
    try {
        const { name, department, year, semester, batch, phone, email, address, total, paid, status } = req.body;
        const balance = total - paid;
        const identifier = req.params.identifier;
        
        console.log('PUT request for identifier:', identifier);
        
        let updateQuery;
        let selectQuery;
        let value;
        
        // First, try to find if this identifier matches any regno
        const [checkRegno] = await db.query('SELECT id FROM students WHERE regno = ?', [identifier]);
        
        if (checkRegno.length > 0) {
            // It matches a regno, update by regno
            updateQuery = `UPDATE students 
                         SET name=?, department=?, year=?, semester=?, batch=?, phone=?, email=?, address=?, total=?, paid=?, balance=?, status=? 
                         WHERE regno=?`;
            selectQuery = 'SELECT * FROM students WHERE regno = ?';
            value = identifier;
            console.log('Updating by regno:', value);
        } 
        // Check if it's a numeric ID
        else if (!isNaN(parseInt(identifier)) && parseInt(identifier).toString() === identifier) {
            // It's a pure number, update by ID
            updateQuery = `UPDATE students 
                         SET name=?, department=?, year=?, semester=?, batch=?, phone=?, email=?, address=?, total=?, paid=?, balance=?, status=? 
                         WHERE id=?`;
            selectQuery = 'SELECT * FROM students WHERE id = ?';
            value = parseInt(identifier);
            console.log('Updating by ID:', value);
        } 
        else {
            // Try as regno anyway
            updateQuery = `UPDATE students 
                         SET name=?, department=?, year=?, semester=?, batch=?, phone=?, email=?, address=?, total=?, paid=?, balance=?, status=? 
                         WHERE regno=?`;
            selectQuery = 'SELECT * FROM students WHERE regno = ?';
            value = identifier;
            console.log('Updating by regno (fallback):', value);
        }
        
        await db.query(updateQuery, [name, department, year, semester, batch, phone, email, address, total, paid, balance, status, value]);
        
        const [updated] = await db.query(selectQuery, [value]);
        res.json(updated[0]);
        
    } catch (error) {
        console.error('PUT error:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE student - IMPROVED to handle both id and regno (including special characters)
router.delete('/:identifier', async (req, res) => {
    try {
        const identifier = req.params.identifier;
        console.log('DELETE request for identifier:', identifier);
        
        let query;
        let value;
        
        // First, try to find if this identifier matches any regno exactly
        const [checkRegno] = await db.query('SELECT id FROM students WHERE regno = ?', [identifier]);
        
        if (checkRegno.length > 0) {
            // It matches a regno, delete by regno
            query = 'DELETE FROM students WHERE regno = ?';
            value = identifier;
            console.log('Deleting by regno:', value);
        } 
        // Check if it's a numeric ID
        else if (!isNaN(parseInt(identifier)) && parseInt(identifier).toString() === identifier) {
            // It's a pure number, try as ID
            query = 'DELETE FROM students WHERE id = ?';
            value = parseInt(identifier);
            console.log('Deleting by ID:', value);
        } 
        else {
            // Try as regno anyway
            query = 'DELETE FROM students WHERE regno = ?';
            value = identifier;
            console.log('Deleting by regno (fallback):', value);
        }
        
        const [result] = await db.query(query, [value]);
        console.log('Delete result:', result);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json({ message: 'Student deleted successfully' });
        
    } catch (error) {
        console.error('DELETE error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;