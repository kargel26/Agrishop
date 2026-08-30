/* ===== AgriMart — Express Server ===== */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { initDB } = require('./db/init');

// Initialize database on startup
initDB();

const app = express();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve static frontend files from /client
app.use(express.static(path.join(__dirname, '..', 'client')));

// ===== API Routes =====
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/seller', require('./routes/seller'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'AgriMart API is running', timestamp: new Date().toISOString() });
});

// SPA fallback — serve index.html for non-API, non-file routes
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    const filePath = path.join(__dirname, '..', 'client', req.path);
    // Try to send the exact file first
    res.sendFile(filePath, (err) => {
        if (err) {
            // Fallback to index.html for SPA routing
            res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
        }
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`\n🌾 AgriMart server running on http://localhost:${PORT}`);
    console.log(`   API: http://localhost:${PORT}/api/health\n`);
});
