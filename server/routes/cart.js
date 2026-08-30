/* ===== AgriMart — Cart Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth } = require('../middleware/auth');

// GET /api/cart — user's cart
router.get('/', auth, (req, res) => {
    const db = getDB();
    const items = db.prepare(`
        SELECT ci.id, ci.product_id, ci.quantity,
               p.name, p.brand, p.price, p.mrp, p.emoji, p.unit, p.stock_quantity,
               p.is_organic, s.business_name as seller_name
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        LEFT JOIN sellers s ON p.seller_id = s.id
        WHERE ci.user_id = ?
    `).all(req.user.id);

    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const savings = items.reduce((s, i) => s + (i.mrp - i.price) * i.quantity, 0);
    res.json({ items, subtotal, savings, count: items.reduce((s, i) => s + i.quantity, 0) });
});

// POST /api/cart/add
router.post('/add', auth, (req, res) => {
    const db = getDB();
    const { product_id, quantity } = req.body;
    const product = db.prepare('SELECT stock_quantity FROM products WHERE id = ? AND status = "active"').get(product_id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);
    const newQty = (existing?.quantity || 0) + (quantity || 1);

    if (newQty > product.stock_quantity) {
        return res.status(400).json({ error: `Only ${product.stock_quantity} units available` });
    }

    if (existing) {
        db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(newQty, existing.id);
    } else {
        db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, product_id, quantity || 1);
    }

    res.json({ message: 'Added to cart' });
});

// PUT /api/cart/:productId — update quantity
router.put('/:productId', auth, (req, res) => {
    const db = getDB();
    const { quantity } = req.body;
    if (quantity <= 0) {
        db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
        return res.json({ message: 'Item removed from cart' });
    }
    const product = db.prepare('SELECT stock_quantity FROM products WHERE id = ?').get(req.params.productId);
    if (product && quantity > product.stock_quantity) {
        return res.status(400).json({ error: 'Cannot exceed available stock' });
    }
    db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(quantity, req.user.id, req.params.productId);
    res.json({ message: 'Cart updated' });
});

// DELETE /api/cart/:productId
router.delete('/:productId', auth, (req, res) => {
    const db = getDB();
    db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
    res.json({ message: 'Item removed' });
});

// DELETE /api/cart — clear cart
router.delete('/', auth, (req, res) => {
    const db = getDB();
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    res.json({ message: 'Cart cleared' });
});

module.exports = router;
