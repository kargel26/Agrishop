/* ===== AgriMart — Admin Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth, requireRole } = require('../middleware/auth');

// All routes require admin role
router.use(auth, requireRole('admin'));

// GET /api/admin/dashboard — stats
router.get('/dashboard', (req, res) => {
    const db = getDB();
    const totalUsers = db.prepare('SELECT COUNT(*) as n FROM profiles WHERE role = "customer"').get().n;
    const totalSellers = db.prepare('SELECT COUNT(*) as n FROM profiles WHERE role = "seller"').get().n;
    const totalProducts = db.prepare('SELECT COUNT(*) as n FROM products').get().n;
    const totalOrders = db.prepare('SELECT COUNT(*) as n FROM orders').get().n;
    const pendingSellers = db.prepare('SELECT COUNT(*) as n FROM sellers WHERE verification_status = "pending"').get().n;
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(total_amount), 0) as n FROM orders WHERE payment_status = "paid"').get().n;
    const pendingOrders = db.prepare('SELECT COUNT(*) as n FROM orders WHERE order_status IN ("pending","confirmed","processing")').get().n;
    const lowStock = db.prepare('SELECT COUNT(*) as n FROM products WHERE stock_quantity < 20 AND status = "active"').get().n;

    res.json({ totalUsers, totalSellers, totalProducts, totalOrders, pendingSellers, totalRevenue, pendingOrders, lowStock });
});

// GET /api/admin/users
router.get('/users', (req, res) => {
    const db = getDB();
    const users = db.prepare('SELECT id, full_name, email, phone, role, created_at FROM profiles ORDER BY created_at DESC').all();
    res.json(users);
});

// GET /api/admin/sellers
router.get('/sellers', (req, res) => {
    const db = getDB();
    const sellers = db.prepare(`
        SELECT s.*, p.full_name, p.email, p.phone FROM sellers s
        JOIN profiles p ON s.user_id = p.id ORDER BY s.created_at DESC
    `).all();
    res.json(sellers);
});

// PUT /api/admin/sellers/:id/approve
router.put('/sellers/:id/approve', (req, res) => {
    const db = getDB();
    db.prepare('UPDATE sellers SET verification_status = "verified" WHERE id = ?').run(req.params.id);
    res.json({ message: 'Seller approved' });
});

// PUT /api/admin/sellers/:id/reject
router.put('/sellers/:id/reject', (req, res) => {
    const db = getDB();
    db.prepare('UPDATE sellers SET verification_status = "rejected" WHERE id = ?').run(req.params.id);
    res.json({ message: 'Seller rejected' });
});

// GET /api/admin/orders
router.get('/orders', (req, res) => {
    const db = getDB();
    const orders = db.prepare(`
        SELECT o.*, p.full_name as customer_name FROM orders o
        JOIN profiles p ON o.user_id = p.id ORDER BY o.created_at DESC
    `).all();
    orders.forEach(o => {
        o.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
        o.shipping_address = o.shipping_address ? JSON.parse(o.shipping_address) : null;
    });
    res.json(orders);
});

// PUT /api/admin/orders/:id/status
router.put('/orders/:id/status', (req, res) => {
    const db = getDB();
    const { status } = req.body;
    db.prepare('UPDATE orders SET order_status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ message: 'Order status updated' });
});

// GET /api/admin/payments
router.get('/payments', (req, res) => {
    const db = getDB();
    const payments = db.prepare(`
        SELECT pay.*, o.order_number FROM payments pay
        JOIN orders o ON pay.order_id = o.id ORDER BY pay.created_at DESC
    `).all();
    const stats = {
        total: db.prepare('SELECT COALESCE(SUM(amount), 0) as n FROM payments WHERE payment_status = "captured"').get().n,
        successful: db.prepare('SELECT COUNT(*) as n FROM payments WHERE payment_status = "captured"').get().n,
        failed: db.prepare('SELECT COUNT(*) as n FROM payments WHERE payment_status = "failed"').get().n,
        pending: db.prepare('SELECT COUNT(*) as n FROM payments WHERE payment_status = "pending"').get().n,
    };
    res.json({ payments, stats });
});

// GET /api/admin/reviews
router.get('/reviews', (req, res) => {
    const db = getDB();
    const reviews = db.prepare(`
        SELECT r.*, p.full_name as user_name, pr.name as product_name FROM reviews r
        JOIN profiles p ON r.user_id = p.id
        JOIN products pr ON r.product_id = pr.id
        ORDER BY r.created_at DESC
    `).all();
    res.json(reviews);
});

// DELETE /api/admin/reviews/:id
router.delete('/reviews/:id', (req, res) => {
    const db = getDB();
    db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
    res.json({ message: 'Review deleted' });
});

module.exports = router;
