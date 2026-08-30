/* AgriMart — Shared layout components (header + footer) injected into every page */

function renderHeader(activePage) {
    const user = getCurrentUser();
    const profileLabel = user ? user.name.split(" ")[0] : "Login";
    const profileHref = user
        ? (user.role === "admin" ? "admin-dashboard.html" : (user.role === "seller" ? "seller-dashboard.html" : "index.html"))
        : "auth.html";

    return `
    <div class="header-top">
        <div class="container">Free delivery on orders above ₹999 · Use code AGRI10 for 10% off · Trusted by 50,000+ farmers across India</div>
    </div>
    <header>
        <div class="header-inner">
            <a href="index.html" class="logo">
                <span class="logo-icon">🌾</span>
                AgriMart
            </a>
            <div class="search-bar">
                <span class="search-icon">🔍</span>
                <input type="text" id="search-input" placeholder="Search seeds, fertilizers, tools..." autocomplete="off" oninput="handleSearch(this.value)">
                <div class="search-suggestions" id="search-suggestions"></div>
            </div>
            <div class="header-actions">
                <a href="auth.html" class="header-action profile-link">
                    <span class="icon">👤</span>
                    <span class="label">${profileLabel}</span>
                </a>
                <a href="wishlist.html" class="header-action">
                    <span class="icon">❤️<span class="badge wishlist-badge" style="display:none;">0</span></span>
                    <span class="label">Wishlist</span>
                </a>
                <a href="cart.html" class="header-action">
                    <span class="icon">🛒<span class="badge cart-badge" style="display:none;">0</span></span>
                    <span class="label">Cart</span>
                </a>
            </div>
        </div>
        <nav class="main-nav">
            <ul>
                <li><a href="index.html" data-page="home" class="${activePage === 'home' ? 'active' : ''}">Home</a></li>
                <li><a href="products.html" data-page="shop" class="${activePage === 'shop' ? 'active' : ''}">Shop</a></li>
                <li><a href="products.html" data-page="categories" class="${activePage === 'categories' ? 'active' : ''}">Categories</a></li>
                <li><a href="products.html?filter=offers" data-page="offers" class="${activePage === 'offers' ? 'active' : ''}">Offers</a></li>
                <li><a href="contact.html" data-page="contact" class="${activePage === 'contact' ? 'active' : ''}">Contact</a></li>
            </ul>
        </nav>
    </header>
    <nav class="mobile-nav">
        <ul>
            <li><a href="index.html"><span class="icon">🏠</span>Home</a></li>
            <li><a href="products.html"><span class="icon">🛍️</span>Shop</a></li>
            <li><a href="products.html?filter=categories"><span class="icon">📂</span>Categories</a></li>
            <li><a href="cart.html"><span class="icon">🛒<span class="badge cart-badge" style="display:none;">0</span></span>Cart</a></li>
            <li><a href="auth.html"><span class="icon">👤</span>Account</a></li>
        </ul>
    </nav>`;
}

function renderFooter() {
    return `
    <footer>
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <a href="index.html" class="logo">
                        <span class="logo-icon">🌾</span>
                        AgriMart
                    </a>
                    <p>India's trusted agricultural marketplace. Connecting farmers, sellers, and agricultural suppliers for better farming and better yields.</p>
                    <div class="footer-social">
                        <a href="#" title="Facebook">📘</a>
                        <a href="#" title="Instagram">📸</a>
                        <a href="#" title="Twitter">🐦</a>
                        <a href="#" title="YouTube">▶️</a>
                        <a href="#" title="WhatsApp">💬</a>
                    </div>
                </div>
                <div class="footer-col">
                    <h4>Shop</h4>
                    <ul>
                        <li><a href="products.html?cat=seeds">Seeds</a></li>
                        <li><a href="products.html?cat=fertilizers">Fertilizers</a></li>
                        <li><a href="products.html?cat=crop-protection">Crop Protection</a></li>
                        <li><a href="products.html?cat=machinery">Machinery</a></li>
                        <li><a href="products.html?cat=organic">Organic Products</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>Company</h4>
                    <ul>
                        <li><a href="#">About Us</a></li>
                        <li><a href="#">Our Sellers</a></li>
                        <li><a href="#">Careers</a></li>
                        <li><a href="#">Blog</a></li>
                        <li><a href="contact.html">Contact Us</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>Support</h4>
                    <ul>
                        <li><a href="#">Help Center</a></li>
                        <li><a href="#">Track Order</a></li>
                        <li><a href="#">Returns & Refunds</a></li>
                        <li><a href="#">Shipping Policy</a></li>
                        <li><a href="#">FAQ</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>Legal</h4>
                    <ul>
                        <li><a href="#">Privacy Policy</a></li>
                        <li><a href="#">Terms & Conditions</a></li>
                        <li><a href="#">Return Policy</a></li>
                        <li><a href="#">Seller Policy</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 AgriMart — Agricultural Products Marketplace. Made for Indian farmers. 🌾</p>
                <div class="footer-payments">
                    <span>UPI</span><span>Visa</span><span>Mastercard</span><span>RuPay</span><span>Net Banking</span><span>Wallets</span>
                </div>
            </div>
        </div>
    </footer>`;
}

// Search handler
function handleSearch(query) {
    const suggestionsEl = document.getElementById("search-suggestions");
    if (!query || query.trim().length < 2) {
        suggestionsEl.classList.remove("show");
        return;
    }
    const results = searchProducts(query);
    if (results.length === 0) {
        suggestionsEl.innerHTML = '<a href="products.html">No results found. Browse all products →</a>';
    } else {
        suggestionsEl.innerHTML = results.slice(0, 6).map(p => `
            <a href="product-detail.html?id=${p.id}">
                <span style="font-size:1.3rem;">${p.emoji}</span>
                <span>${p.name}</span>
                <span style="color:var(--text-dim);font-size:0.8rem;margin-left:auto;">${formatPrice(p.price)}</span>
            </a>
        `).join("") + `<a href="products.html?q=${encodeURIComponent(query)}">See all results →</a>`;
    }
    suggestionsEl.classList.add("show");
}

document.addEventListener("click", function (e) {
    if (!e.target.closest(".search-bar")) {
        const s = document.getElementById("search-suggestions");
        if (s) s.classList.remove("show");
    }
});

// Inject header and footer into page
document.addEventListener("DOMContentLoaded", function () {
    const headerEl = document.getElementById("site-header");
    const footerEl = document.getElementById("site-footer");
    if (headerEl) headerEl.innerHTML = renderHeader(document.body.dataset.page || "");
    if (footerEl) footerEl.innerHTML = renderFooter();
    updateBadges();
});
