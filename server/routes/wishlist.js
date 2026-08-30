/* ===== AgriMart — Wishlist Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth } = require('../middleware/auth');

// GET /api/wishlist
router.get('/', auth, (req, res) => {
    const db = getDB();
    const items = db.prepare(`
        SELECT p.id, p.name, p.brand, p.price, p.mrp, p.emoji, p.unit, p.is_organic, p.stock_quantity,
               (SELECT AVG(rating) FROM reviews WHERE product_id = p.id) as avg_rating,
               (SELECT COUNT(*) FROM reviews WHERE product_id = p.id) as review_count
        FROM wishlists w
        JOIN products p ON w.product_id = p.id
        WHERE w.user_id = ? AND p.status = 'active'
    `).all(req.user.id);
    items.forEach(p => { p.avg_rating = p.avg_rating ? Math.round(p.avg_rating * 10) / 10 : 0; p.is_organic = !!p.is_organic; });
    res.json(items);
});

// POST /api/wishlist/:productId — toggle
router.post('/:productId', auth, (req, res) => {
    const db = getDB();
    const existing = db.prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?').get(req.user.id, req.params.productId);
    if (existing) {
        db.prepare('DELETE FROM wishlists WHERE id = ?').run(existing.id);
        res.json({ message: 'Removed from wishlist', inWishlist: false });
    } else {
        db.prepare('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)').run(req.user.id, req.params.productId);
        res.json({ message: 'Added to wishlist', inWishlist: true });
    }
});

// POST /api/wishlist/:productId/move-to-cart
router.post('/:productId/move-to-cart', auth, (req, res) => {
    const db = getDB();
    // Remove from wishlist
    db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
    // Add to cart
    const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, req.params.productId);
    if (existing) {
        db.prepare('UPDATE cart_items SET quantity = quantity + 1 WHERE id = ?').run(existing.id);
    } else {
        db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, 1)').run(req.user.id, req.params.productId);
    }
    res.json({ message: 'Moved to cart' });
});

module.exports = router;
