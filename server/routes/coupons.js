/* ===== AgriMart — Coupons Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/coupons — list active coupons
router.get('/', (req, res) => {
    const db = getDB();
    const coupons = db.prepare('SELECT * FROM coupons WHERE active = 1 AND (expiry_date IS NULL OR expiry_date > date("now")) ORDER BY discount_value DESC').all();
    res.json(coupons);
});

// POST /api/coupons — create coupon (admin only)
router.post('/', auth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const { code, description, discount_type, discount_value, minimum_order, maximum_discount, expiry_date } = req.body;
    try {
        db.prepare(`INSERT INTO coupons (code, description, discount_type, discount_value, minimum_order, maximum_discount, expiry_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)`).run(code.toUpperCase(), description, discount_type, discount_value, minimum_order || 0, maximum_discount || 0, expiry_date);
        res.status(201).json({ message: 'Coupon created' });
    } catch (err) {
        if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Coupon code already exists' });
        res.status(500).json({ error: 'Failed to create coupon' });
    }
});

// DELETE /api/coupons/:id (admin only)
router.delete('/:id', auth, requireRole('admin'), (req, res) => {
    const db = getDB();
    db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
    res.json({ message: 'Coupon deleted' });
});

module.exports = router;
