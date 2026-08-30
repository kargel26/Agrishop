/* ===== AgriMart — Auth Middleware (JWT + Role-based access) ===== */
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_change_me';

function auth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required. Please login.' });
    }
    const token = header.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // { id, email, role }
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token. Please login again.' });
    }
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
        }
        next();
    };
}

const adminOnly = [auth, requireRole('admin')];
const sellerOnly = [auth, requireRole('seller', 'admin')];
const customerOnly = [auth, requireRole('customer', 'admin')];

module.exports = { auth, requireRole, adminOnly, sellerOnly, customerOnly, JWT_SECRET };
