/* ===== AgriMart — Categories Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');

// GET /api/categories
router.get('/', (req, res) => {
    const db = getDB();
    const cats = db.prepare('SELECT * FROM categories WHERE active = 1 ORDER BY name').all();
    // Add product count per category
    cats.forEach(c => {
        const count = db.prepare('SELECT COUNT(*) as n FROM products WHERE category_id = ? AND status = "active"').get(c.id);
        c.product_count = count.n;
    });
    res.json(cats);
});

module.exports = router;
