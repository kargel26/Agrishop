/* ===== AgriMart — Seller Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth, requireRole } = require('../middleware/auth');

// All routes require seller or admin role
router.use(auth, requireRole('seller', 'admin'));

// GET /api/seller/dashboard — stats
router.get('/dashboard', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const totalProducts = db.prepare('SELECT COUNT(*) as n FROM products WHERE seller_id = ?').get(sellerId).n;
    const orders = db.prepare(`
        SELECT COUNT(*) as n FROM order_items WHERE seller_id = ?
    `).get(sellerId).n;
    const totalSales = db.prepare(`
        SELECT COALESCE(SUM(total), 0) as n FROM order_items WHERE seller_id = ?
    `).get(sellerId).n;
    const earnings = Math.round(totalSales * 0.88); // 12% platform fee
    const pendingOrders = db.prepare(`
        SELECT COUNT(DISTINCT oi.order_id) as n FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE oi.seller_id = ? AND o.order_status IN ('pending','confirmed','processing')
    `).get(sellerId).n;
    const lowStock = db.prepare('SELECT COUNT(*) as n FROM products WHERE seller_id = ? AND stock_quantity < 20').get(sellerId).n;

    res.json({ totalProducts, orders, totalSales, earnings, pendingOrders, lowStock });
});

// GET /api/seller/products — seller's products
router.get('/products', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const products = db.prepare(`
        SELECT p.*, c.name as category_name FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.seller_id = ? ORDER BY p.created_at DESC
    `).all(sellerId);
    products.forEach(p => {
        if (p.specifications) { try { p.specifications = JSON.parse(p.specifications); } catch(e){} }
        p.is_organic = !!p.is_organic;
    });
    res.json(products);
});

// GET /api/seller/orders — orders containing this seller's products
router.get('/orders', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const orders = db.prepare(`
        SELECT DISTINCT o.*, p.full_name as customer_name FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN profiles p ON o.user_id = p.id
        WHERE oi.seller_id = ?
        ORDER BY o.created_at DESC
    `).all(sellerId);

    orders.forEach(o => {
        o.items = db.prepare(`
            SELECT oi.* FROM order_items oi WHERE oi.seller_id = ? AND oi.order_id = ?
        `).all(sellerId, o.id);
    });

    res.json(orders);
});

// GET /api/seller/analytics
router.get('/analytics', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const topProducts = db.prepare(`
        SELECT p.id, p.name, p.emoji,
               SUM(oi.quantity) as units_sold, SUM(oi.total) as revenue,
               (SELECT AVG(rating) FROM reviews WHERE product_id = p.id) as avg_rating
        FROM order_items oi JOIN products p ON oi.product_id = p.id
        WHERE oi.seller_id = ? GROUP BY p.id ORDER BY revenue DESC LIMIT 5
    `).all(sellerId);

    const totalSales = db.prepare('SELECT COALESCE(SUM(total), 0) as n FROM order_items WHERE seller_id = ?').get(sellerId).n;
    const unitsSold = db.prepare('SELECT COALESCE(SUM(quantity), 0) as n FROM order_items WHERE seller_id = ?').get(sellerId).n;

    res.json({ topProducts, totalSales, unitsSold });
});

// GET /api/seller/earnings
router.get('/earnings', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const totalSales = db.prepare('SELECT COALESCE(SUM(total), 0) as n FROM order_items WHERE seller_id = ?').get(sellerId).n;
    const platformFee = Math.round(totalSales * 0.12);
    const earnings = totalSales - platformFee;

    res.json({
        totalEarnings: earnings,
        totalSales,
        platformFee,
        pendingPayout: Math.round(earnings * 0.05),
    });
});

// GET /api/seller/reviews
router.get('/reviews', (req, res) => {
    const db = getDB();
    let sellerId;
    if (req.user.role === 'admin' && req.query.seller_id) {
        sellerId = parseInt(req.query.seller_id);
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const reviews = db.prepare(`
        SELECT r.*, p.full_name as user_name, pr.name as product_name, pr.emoji as product_emoji
        FROM reviews r
        JOIN profiles p ON r.user_id = p.id
        JOIN products pr ON r.product_id = pr.id
        WHERE pr.seller_id = ?
        ORDER BY r.created_at DESC
    `).all(sellerId);
    res.json(reviews);
});

module.exports = router;
