/* ===== AgriMart — Auth Routes (Register / Login / Profile) ===== */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth, JWT_SECRET } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { full_name, email, phone, password, role } = req.body;
        if (!full_name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }
        const db = getDB();
        const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email);
        if (existing) return res.status(409).json({ error: 'Email already registered' });

        const hash = await bcrypt.hash(password, 10);
        const result = db.prepare(
            'INSERT INTO profiles (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
        ).run(full_name, email, phone || null, hash, role === 'seller' ? 'seller' : 'customer');

        const user = db.prepare('SELECT id, full_name, email, phone, role FROM profiles WHERE id = ?').get(result.lastInsertRowid);

        // If registering as seller, create seller record
        if (role === 'seller') {
            db.prepare('INSERT INTO sellers (user_id, business_name, description, phone, verification_status) VALUES (?, ?, ?, ?, ?)')
              .run(user.id, full_name, 'New seller account', phone || '', 'pending');
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ message: 'Account created successfully', user, token });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

        const db = getDB();
        const user = db.prepare('SELECT * FROM profiles WHERE email = ?').get(email);
        if (!user) return res.status(401).json({ error: 'Invalid email or password' });

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            message: 'Login successful',
            user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
            token
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
    const db = getDB();
    const user = db.prepare('SELECT id, full_name, email, phone, role, avatar_url FROM profiles WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
});

// POST /api/auth/forgot-password (demo — just returns success)
router.post('/forgot-password', (req, res) => {
    res.json({ message: 'Password reset link sent to your email (demo)' });
});

module.exports = router;
