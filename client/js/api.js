/* ===== AgriMart — Frontend API Client ===== */
/* Connects the frontend HTML pages to the Node.js backend API */

const API_BASE = '/api';

// Token management
function getToken() { return localStorage.getItem('agrimart_token'); }
function setToken(t) { localStorage.setItem('agrimart_token', t); }
function clearToken() { localStorage.removeItem('agrimart_token'); }

async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);
    try {
        const res = await fetch(`${API_BASE}${endpoint}`, opts);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    } catch (err) {
        console.error('API error:', err);
        throw err;
    }
}

// ===== Auth API =====
const AuthAPI = {
    register: (data) => apiCall('/auth/register', 'POST', data),
    login: (email, password) => apiCall('/auth/login', 'POST', { email, password }),
    me: () => apiCall('/auth/me'),
    forgotPassword: (email) => apiCall('/auth/forgot-password', 'POST', { email }),
};

// ===== Products API =====
const ProductsAPI = {
    list: (params = '') => apiCall(`/products${params ? '?' + params : ''}`),
    get: (id) => apiCall(`/products/${id}`),
    create: (data) => apiCall('/products', 'POST', data),
    update: (id, data) => apiCall(`/products/${id}`, 'PUT', data),
    delete: (id) => apiCall(`/products/${id}`, 'DELETE'),
    brands: () => apiCall('/products/brands'),
};

// ===== Categories API =====
const CategoriesAPI = {
    list: () => apiCall('/categories'),
};

// ===== Cart API =====
const CartAPI = {
    get: () => apiCall('/cart'),
    add: (product_id, quantity = 1) => apiCall('/cart/add', 'POST', { product_id, quantity }),
    update: (product_id, quantity) => apiCall(`/cart/${product_id}`, 'PUT', { quantity }),
    remove: (product_id) => apiCall(`/cart/${product_id}`, 'DELETE'),
    clear: () => apiCall('/cart', 'DELETE'),
};

// ===== Wishlist API =====
const WishlistAPI = {
    list: () => apiCall('/wishlist'),
    toggle: (product_id) => apiCall(`/wishlist/${product_id}`, 'POST'),
    moveToCart: (product_id) => apiCall(`/wishlist/${product_id}/move-to-cart`, 'POST'),
};

// ===== Orders API =====
const OrdersAPI = {
    list: () => apiCall('/orders'),
    get: (id) => apiCall(`/orders/${id}`),
    validateCoupon: (code, subtotal) => apiCall('/orders/validate-coupon', 'POST', { code, subtotal }),
    create: (data) => apiCall('/orders/create', 'POST', data),
    verifyPayment: (data) => apiCall('/orders/verify-payment', 'POST', data),
    cancel: (id) => apiCall(`/orders/${id}/cancel`, 'POST'),
};

// ===== Reviews API =====
const ReviewsAPI = {
    get: (productId) => apiCall(`/reviews/${productId}`),
    add: (productId, rating, review) => apiCall(`/reviews/${productId}`, 'POST', { rating, review }),
};

// ===== Coupons API =====
const CouponsAPI = {
    list: () => apiCall('/coupons'),
    create: (data) => apiCall('/coupons', 'POST', data),
    delete: (id) => apiCall(`/coupons/${id}`, 'DELETE'),
};

// ===== Admin API =====
const AdminAPI = {
    dashboard: () => apiCall('/admin/dashboard'),
    users: () => apiCall('/admin/users'),
    sellers: () => apiCall('/admin/sellers'),
    approveSeller: (id) => apiCall(`/admin/sellers/${id}/approve`, 'PUT'),
    rejectSeller: (id) => apiCall(`/admin/sellers/${id}/reject`, 'PUT'),
    orders: () => apiCall('/admin/orders'),
    updateOrderStatus: (id, status) => apiCall(`/admin/orders/${id}/status`, 'PUT', { status }),
    payments: () => apiCall('/admin/payments'),
    reviews: () => apiCall('/admin/reviews'),
    deleteReview: (id) => apiCall(`/admin/reviews/${id}`, 'DELETE'),
};

// ===== Seller API =====
const SellerAPI = {
    dashboard: () => apiCall('/seller/dashboard'),
    products: () => apiCall('/seller/products'),
    orders: () => apiCall('/seller/orders'),
    analytics: () => apiCall('/seller/analytics'),
    earnings: () => apiCall('/seller/earnings'),
    reviews: () => apiCall('/seller/reviews'),
};

// ===== Helper functions =====
function formatPrice(amount) {
    return '₹' + amount.toLocaleString('en-IN');
}

function renderStars(rating) {
    const full = Math.floor(rating);
    let html = '';
    for (let i = 0; i < 5; i++) {
        html += i < full ? '★' : '☆';
    }
    return html;
}

function getDiscountPercent(price, mrp) {
    return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}

function isLoggedIn() { return !!getToken(); }

async function getCurrentUser() {
    if (!getToken()) return null;
    try {
        const data = await AuthAPI.me();
        return data.user;
    } catch {
        clearToken();
        return null;
    }
}

function logout() {
    clearToken();
    window.location.href = 'index.html';
}

// ===== Toast =====
function showToast(message, type = 'info') {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast ' + type + ' show';
    setTimeout(() => toast.className = toast.className.replace('show', ''), 2800);
}
