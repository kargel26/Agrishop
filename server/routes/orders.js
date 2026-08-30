/* ===== AgriMart — Orders, Checkout & Razorpay Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth } = require('../middleware/auth');
const Razorpay = require('razorpay');

const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
    : null;

const FREE_DELIVERY_THRESHOLD = 999;
const DELIVERY_FEE = 49;
const TAX_RATE = 0.05;

// GET /api/orders — user's orders
router.get('/', auth, (req, res) => {
    const db = getDB();
    const orders = db.prepare(`
        SELECT o.* FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC
    `).all(req.user.id);
    orders.forEach(o => {
        o.items = db.prepare(`
            SELECT oi.*, p.emoji FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `).all(o.id);
        o.shipping_address = o.shipping_address ? JSON.parse(o.shipping_address) : null;
    });
    res.json(orders);
});

// GET /api/orders/:id — single order
router.get('/:id', auth, (req, res) => {
    const db = getDB();
    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    order.items = db.prepare('SELECT oi.*, p.emoji FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?').all(order.id);
    order.shipping_address = order.shipping_address ? JSON.parse(order.shipping_address) : null;
    res.json(order);
});

// POST /api/orders/validate-coupon
router.post('/validate-coupon', auth, (req, res) => {
    const db = getDB();
    const { code, subtotal } = req.body;
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1 AND (expiry_date IS NULL OR expiry_date > date("now"))').get(code.toUpperCase());
    if (!coupon) return res.status(404).json({ error: 'Invalid or expired coupon code' });
    if (subtotal < coupon.minimum_order) return res.status(400).json({ error: `Minimum order ₹${coupon.minimum_order} required` });

    let discount;
    if (coupon.discount_type === 'percent') {
        discount = Math.round((subtotal * coupon.discount_value) / 100);
        discount = Math.min(discount, coupon.maximum_discount);
    } else {
        discount = coupon.discount_value;
    }
    res.json({ coupon, discount, code: coupon.code });
});

// POST /api/orders/create — create order (with Razorpay)
router.post('/create', auth, (req, res) => {
    const db = getDB();
    const { address, payment_method, coupon_code } = req.body;

    // Get cart items
    const cartItems = db.prepare(`
        SELECT ci.product_id, ci.quantity, p.name, p.price, p.mrp, p.emoji, p.brand, p.stock_quantity, p.seller_id
        FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.user_id = ?
    `).all(req.user.id);
    if (cartItems.length === 0) return res.status(400).json({ error: 'Cart is empty' });

    // Validate stock
    for (const item of cartItems) {
        if (item.quantity > item.stock_quantity) {
            return res.status(400).json({ error: `Insufficient stock for ${item.name}` });
        }
    }

    const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

    // Apply coupon
    let discount = 0;
    let couponId = null;
    if (coupon_code) {
        const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(coupon_code.toUpperCase());
        if (coupon && subtotal >= coupon.minimum_order) {
            if (coupon.discount_type === 'percent') {
                discount = Math.min(Math.round((subtotal * coupon.discount_value) / 100), coupon.maximum_discount);
            } else {
                discount = coupon.discount_value;
            }
            couponId = coupon.id;
        }
    }

    const afterDiscount = subtotal - discount;
    const shippingFee = afterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const tax = Math.round(afterDiscount * TAX_RATE);
    const total = afterDiscount + shippingFee + tax;

    const orderNumber = 'AM' + Date.now().toString().slice(-8);
    const addrJson = JSON.stringify(address);

    // Create order
    const orderResult = db.prepare(`
        INSERT INTO orders (order_number, user_id, subtotal, discount, shipping_fee, tax, total_amount,
            payment_status, payment_method, order_status, shipping_address)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'pending', ?)
    `).run(orderNumber, req.user.id, subtotal, discount, shippingFee, tax, total, payment_method || 'upi', addrJson);

    const orderId = orderResult.lastInsertRowid;

    // Create order items & reduce stock
    const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, seller_id, product_name, product_emoji, quantity, price, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const reduceStock = db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?');

    for (const item of cartItems) {
        insertItem.run(orderId, item.product_id, item.seller_id, item.name, item.emoji, item.quantity, item.price, item.price * item.quantity);
        reduceStock.run(item.quantity, item.product_id);
    }

    // Increment coupon usage
    if (couponId) {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(couponId);
    }

    // Clear cart
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);

    // If Razorpay is configured, create a Razorpay order
    if (payment_method !== 'cod' && razorpay) {
        const rpOrder = razorpay.orders.create({
            amount: Math.round(total * 100), // paise
            currency: 'INR',
            receipt: orderNumber,
            notes: { order_id: orderId.toString(), user_id: req.user.id.toString() }
        });
        // In real async, this would be awaited. For demo, return order info.
        res.status(201).json({
            message: 'Order created',
            orderId, orderNumber, total,
            razorpay_key: process.env.RAZORPAY_KEY_ID,
            razorpay_order_id: 'rp_order_demo',
            amount_paise: Math.round(total * 100)
        });
    } else {
        // COD or no Razorpay — mark as confirmed
        db.prepare('UPDATE orders SET payment_status = ?, order_status = ? WHERE id = ?')
          .run(payment_method === 'cod' ? 'pending' : 'paid', 'confirmed', orderId);

        res.status(201).json({
            message: 'Order placed successfully',
            orderId, orderNumber, total,
            payment_method,
            order_status: 'confirmed'
        });
    }
});

// POST /api/orders/verify-payment — verify Razorpay payment signature
router.post('/verify-payment', auth, (req, res) => {
    const db = getDB();
    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const crypto = require('crypto');
    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
        .update(razorpay_order_id + '|' + razorpay_payment_id).digest('hex');

    if (expectedSignature === razorpay_signature) {
        // Payment verified — update order
        db.prepare(`
            UPDATE orders SET payment_status = 'paid', order_status = 'confirmed',
            razorpay_order_id = ?, razorpay_payment_id = ? WHERE id = ?
        `).run(razorpay_order_id, razorpay_payment_id, order_id);

        // Record payment
        const order = db.prepare('SELECT total_amount FROM orders WHERE id = ?').get(order_id);
        db.prepare('INSERT INTO payments (order_id, razorpay_order_id, razorpay_payment_id, payment_status, amount) VALUES (?, ?, ?, ?, ?)')
          .run(order_id, razorpay_order_id, razorpay_payment_id, 'captured', order.total_amount);

        res.json({ message: 'Payment verified successfully', status: 'paid' });
    } else {
        db.prepare('UPDATE orders SET payment_status = "failed" WHERE id = ?').run(order_id);
        res.status(400).json({ error: 'Payment verification failed' });
    }
});

// POST /api/orders/:id/cancel
router.post('/:id/cancel', auth, (req, res) => {
    const db = getDB();
    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (['delivered', 'shipped', 'out_for_delivery'].includes(order.order_status)) {
        return res.status(400).json({ error: 'Cannot cancel order at this stage' });
    }

    // Restore stock
    const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(order.id);
    items.forEach(i => db.prepare('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?').run(i.quantity, i.product_id));

    db.prepare('UPDATE orders SET order_status = "cancelled" WHERE id = ?').run(order.id);
    res.json({ message: 'Order cancelled successfully' });
});

module.exports = router;
