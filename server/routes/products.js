/* ===== AgriMart — Products & Categories Routes ===== */
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/init');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/products — list with filters & pagination
router.get('/', (req, res) => {
    const db = getDB();
    const { cat, brand, search, sort, min_price, max_price, rating, organic, in_stock, page, limit } = req.query;
    let where = ["p.status = 'active'"];
    const params = [];

    if (cat) { where.push("c.slug = ?"); params.push(cat); }
    if (brand) { where.push("p.brand = ?"); params.push(brand); }
    if (search) {
        where.push("(p.name LIKE ? OR p.brand LIKE ? OR p.crop_type LIKE ? OR p.description LIKE ?)");
        const q = `%${search}%`;
        params.push(q, q, q, q);
    }
    if (min_price) { where.push("p.price >= ?"); params.push(parseFloat(min_price)); }
    if (max_price) { where.push("p.price <= ?"); params.push(parseFloat(max_price)); }
    if (rating) { where.push("(SELECT AVG(rating) FROM reviews WHERE product_id = p.id) >= ?"); params.push(parseFloat(rating)); }
    if (organic === 'true') { where.push("p.is_organic = 1"); }
    if (in_stock === 'true') { where.push("p.stock_quantity > 0"); }

    let orderBy = "p.is_bestseller DESC, p.created_at DESC";
    if (sort === 'price-low') orderBy = "p.price ASC";
    else if (sort === 'price-high') orderBy = "p.price DESC";
    else if (sort === 'rating') orderBy = "(SELECT AVG(rating) FROM reviews WHERE product_id = p.id) DESC NULLS LAST";

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 12;
    const offset = (pageNum - 1) * limitNum;

    const countRow = db.prepare(`SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE ${where.join(' AND ')}`).get(...params);
    const products = db.prepare(`
        SELECT p.*, c.name as category_name, c.slug as category_slug, c.icon as category_icon,
               s.business_name as seller_name, s.verification_status as seller_verified,
               (SELECT AVG(rating) FROM reviews WHERE product_id = p.id) as avg_rating,
               (SELECT COUNT(*) FROM reviews WHERE product_id = p.id) as review_count
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN sellers s ON p.seller_id = s.id
        WHERE ${where.join(' AND ')}
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?
    `).all(...params, limitNum, offset);

    // Parse JSON fields
    products.forEach(p => {
        if (p.specifications) { try { p.specifications = JSON.parse(p.specifications); } catch(e){} }
        p.is_organic = !!p.is_organic;
        p.is_bestseller = !!p.is_bestseller;
        p.discount_percent = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
        p.avg_rating = p.avg_rating ? Math.round(p.avg_rating * 10) / 10 : 0;
    });

    res.json({
        products,
        pagination: { page: pageNum, limit: limitNum, total: countRow.total, pages: Math.ceil(countRow.total / limitNum) }
    });
});

// GET /api/products/brands — list all brands
router.get('/brands', (req, res) => {
    const db = getDB();
    const brands = db.prepare('SELECT DISTINCT brand FROM products WHERE status = "active" ORDER BY brand').all();
    res.json(brands.map(b => b.brand));
});

// GET /api/products/:id — single product detail
router.get('/:id', (req, res) => {
    const db = getDB();
    const product = db.prepare(`
        SELECT p.*, c.name as category_name, c.slug as category_slug, c.icon as category_icon,
               s.business_name as seller_name, s.id as seller_id, s.verification_status as seller_verified,
               (SELECT AVG(rating) FROM reviews WHERE product_id = p.id) as avg_rating,
               (SELECT COUNT(*) FROM reviews WHERE product_id = p.id) as review_count
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN sellers s ON p.seller_id = s.id
        WHERE p.id = ? AND p.status = 'active'
    `).get(req.params.id);

    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (product.specifications) { try { product.specifications = JSON.parse(product.specifications); } catch(e){} }
    product.is_organic = !!product.is_organic;
    product.is_bestseller = !!product.is_bestseller;
    product.discount_percent = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
    product.avg_rating = product.avg_rating ? Math.round(product.avg_rating * 10) / 10 : 0;

    // Get related products
    const related = db.prepare(`
        SELECT p.id, p.name, p.brand, p.price, p.mrp, p.emoji, p.is_organic, p.stock_quantity, p.unit,
               (SELECT AVG(rating) FROM reviews WHERE product_id = p.id) as avg_rating,
               (SELECT COUNT(*) FROM reviews WHERE product_id = p.id) as review_count
        FROM products p WHERE p.category_id = ? AND p.id != ? AND p.status = 'active'
        LIMIT 4
    `).all(product.category_id, product.id);
    related.forEach(p => { p.avg_rating = p.avg_rating ? Math.round(p.avg_rating * 10) / 10 : 0; });

    res.json({ product, related });
});

// POST /api/products — seller/admin create product
router.post('/', auth, requireRole('seller', 'admin'), (req, res) => {
    const db = getDB();
    const p = req.body;

    // Get seller_id for this user
    let sellerId;
    if (req.user.role === 'admin' && p.seller_id) {
        sellerId = p.seller_id;
    } else {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (!seller) return res.status(403).json({ error: 'Seller profile not found' });
        sellerId = seller.id;
    }

    const result = db.prepare(`
        INSERT INTO products (seller_id, category_id, name, slug, description, brand, price, mrp, stock_quantity,
            unit, pack_size, crop_type, suitable_crops, application_method, dosage, composition,
            certification, manufacturer, is_organic, is_bestseller, emoji, specifications, usage_instructions, benefits)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
        sellerId, p.category_id, p.name, (p.slug || p.name.toLowerCase().replace(/\s+/g,'-')),
        p.description, p.brand, p.price, p.mrp, p.stock_quantity || 0,
        p.unit, p.pack_size, p.crop_type, p.suitable_crops, p.application_method, p.dosage,
        p.composition, p.certification, p.manufacturer, p.is_organic ? 1 : 0, p.is_bestseller ? 1 : 0,
        p.emoji || '📦', JSON.stringify(p.specifications || {}), p.usage_instructions, p.benefits
    );

    res.status(201).json({ message: 'Product created', productId: result.lastInsertRowid });
});

// PUT /api/products/:id — update product
router.put('/:id', auth, requireRole('seller', 'admin'), (req, res) => {
    const db = getDB();
    const p = req.body;
    const existing = db.prepare('SELECT seller_id FROM products WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    // Sellers can only update their own products
    if (req.user.role === 'seller') {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (existing.seller_id !== seller.id) return res.status(403).json({ error: 'Not authorized to update this product' });
    }

    db.prepare(`
        UPDATE products SET name=?, description=?, brand=?, price=?, mrp=?, stock_quantity=?, unit=?,
        crop_type=?, suitable_crops=?, composition=?, certification=?, is_organic=?, emoji=?,
        specifications=?, usage_instructions=?, benefits=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).run(
        p.name, p.description, p.brand, p.price, p.mrp, p.stock_quantity, p.unit,
        p.crop_type, p.suitable_crops, p.composition, p.certification, p.is_organic ? 1 : 0, p.emoji,
        JSON.stringify(p.specifications || {}), p.usage_instructions, p.benefits, req.params.id
    );

    res.json({ message: 'Product updated' });
});

// DELETE /api/products/:id — delete product
router.delete('/:id', auth, requireRole('seller', 'admin'), (req, res) => {
    const db = getDB();
    const existing = db.prepare('SELECT seller_id FROM products WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    if (req.user.role === 'seller') {
        const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(req.user.id);
        if (existing.seller_id !== seller.id) return res.status(403).json({ error: 'Not authorized' });
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ message: 'Product deleted' });
});

module.exports = router;
