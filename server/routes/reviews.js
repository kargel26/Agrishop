/* ===== AgriMart — Reviews & Coupons Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth } = require('../middleware/auth');

// ===== REVIEWS =====
// GET /api/reviews/:productId
router.get('/:productId', (req, res) => {
    const db = getDB();
    const reviews = db.prepare(`
        SELECT r.*, p.full_name as user_name FROM reviews r
        JOIN profiles p ON r.user_id = p.id
        WHERE r.product_id = ? ORDER BY r.created_at DESC
    `).all(req.params.productId);

    const stats = db.prepare(`
        SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE product_id = ?
    `).get(req.params.productId);

    res.json({ reviews, stats: { avg_rating: stats.avg_rating ? Math.round(stats.avg_rating * 10) / 10 : 0, count: stats.count } });
});

// POST /api/reviews/:productId
router.post('/:productId', auth, (req, res) => {
    const db = getDB();
    const { rating, review } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });

    const existing = db.prepare('SELECT id FROM reviews WHERE user_id = ? AND product_id = ?').get(req.user.id, req.params.productId);
    if (existing) {
        db.prepare('UPDATE reviews SET rating = ?, review = ? WHERE id = ?').run(rating, review || '', existing.id);
        res.json({ message: 'Review updated' });
    } else {
        db.prepare('INSERT INTO reviews (user_id, product_id, rating, review) VALUES (?, ?, ?, ?)').run(req.user.id, req.params.productId, rating, review || '');
        res.status(201).json({ message: 'Review added' });
    }
});

module.exports = router;
