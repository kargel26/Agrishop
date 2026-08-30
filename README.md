# AgriMart — Full-Stack Agricultural Products E-Commerce Platform

A complete production-ready e-commerce platform for selling agricultural products online. Built with Node.js, Express, SQLite, JWT authentication, and Razorpay payment integration.

## Tech Stack

- **Backend:** Node.js + Express.js
- **Database:** SQLite (via better-sqlite3) — no external database server needed
- **Authentication:** JWT (JSON Web Tokens) with bcrypt password hashing
- **Payments:** Razorpay integration (UPI, Cards, Net Banking, Wallets)
- **Frontend:** HTML, CSS, Vanilla JavaScript (no build step required)
- **Security:** Role-based access control, password hashing, input validation

## Project Structure

```
agrimart-full/
├── package.json              # Dependencies & scripts
├── .env.example              # Environment variables template
├── .gitignore
├── README.md
├── server/
│   ├── server.js             # Express server entry point
│   ├── db/
│   │   ├── init.js           # Database schema & initialization
│   │   └── seed.js           # Demo data seeding
│   ├── middleware/
│   │   └── auth.js           # JWT auth & role-based access
│   └── routes/
│       ├── auth.js           # Register, Login, Profile
│       ├── products.js       # CRUD products, filters, pagination
│       ├── categories.js     # Category listing
│       ├── cart.js            # Cart management
│       ├── wishlist.js       # Wishlist management
│       ├── orders.js         # Orders, checkout, Razorpay, cancel
│       ├── reviews.js        # Product reviews
│       ├── coupons.js        # Coupon management
│       ├── admin.js          # Admin dashboard APIs
│       └── seller.js         # Seller dashboard APIs
└── client/                   # Frontend (served by Express)
    ├── index.html            # Homepage
    ├── products.html         # Product listing with filters
    ├── product-detail.html   # Product detail with tabs & reviews
    ├── cart.html             # Shopping cart
    ├── wishlist.html         # Wishlist
    ├── checkout.html         # Multi-step checkout
    ├── order-tracking.html   # Order tracking timeline
    ├── auth.html             # Login / Signup
    ├── admin-dashboard.html  # Admin panel (standalone)
    ├── seller-dashboard.html # Seller panel (standalone)
    ├── contact.html          # Contact & FAQ
    ├── css/
    │   └── style.css         # All styles
    └── js/
        ├── api.js            # API client (fetch calls)
        └── layout.js        # Shared header/footer
```

## Quick Start

### 1. Install Dependencies

```bash
cd agrimart-full
npm install
```

### 2. Set Up Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:
- `JWT_SECRET` — any random string (change from default!)
- `RAZORPAY_KEY_ID` — from https://dashboard.razorpay.com/app/keys
- `RAZORPAY_KEY_SECRET` — from Razorpay dashboard

### 3. Initialize Database & Seed Demo Data

```bash
npm run seed
```

This creates the SQLite database with all tables and inserts:
- 8 categories
- 12 demo products
- 4 demo users (admin, 2 sellers, 1 customer)
- 4 coupons
- 6 reviews

### 4. Start the Server

```bash
npm start
```

Or for development with auto-restart:
```bash
npm run dev
```

### 5. Open in Browser

```
http://localhost:5000
```

## Demo Accounts

| Role     | Email                   | Password      |
|----------|-------------------------|---------------|
| Admin    | admin@agrimart.in       | admin123      |
| Seller   | seller@agrimart.in      | seller123     |
| Seller 2 | earthgold@agrimart.in   | seller123     |
| Customer | customer@agrimart.in    | customer123   |

## API Endpoints

### Auth
- `POST /api/auth/register` — Create account (customer or seller)
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user (requires token)
- `POST /api/auth/forgot-password` — Request password reset

### Products
- `GET /api/products` — List products (filters: cat, brand, search, min_price, max_price, rating, organic, in_stock, sort, page, limit)
- `GET /api/products/:id` — Product detail with related products
- `POST /api/products` — Create product (seller/admin)
- `PUT /api/products/:id` — Update product (seller/admin)
- `DELETE /api/products/:id` — Delete product (seller/admin)
- `GET /api/products/brands` — List all brands

### Categories
- `GET /api/categories` — List all categories

### Cart
- `GET /api/cart` — Get cart (auth required)
- `POST /api/cart/add` — Add to cart
- `PUT /api/cart/:productId` — Update quantity
- `DELETE /api/cart/:productId` — Remove from cart
- `DELETE /api/cart` — Clear cart

### Wishlist
- `GET /api/wishlist` — Get wishlist
- `POST /api/wishlist/:productId` — Toggle wishlist
- `POST /api/wishlist/:productId/move-to-cart` — Move to cart

### Orders
- `GET /api/orders` — User's orders
- `GET /api/orders/:id` — Single order
- `POST /api/orders/validate-coupon` — Validate coupon code
- `POST /api/orders/create` — Create order with checkout
- `POST /api/orders/verify-payment` — Verify Razorpay payment
- `POST /api/orders/:id/cancel` — Cancel order

### Reviews
- `GET /api/reviews/:productId` — Product reviews
- `POST /api/reviews/:productId` — Add review (auth)

### Coupons
- `GET /api/coupons` — List active coupons
- `POST /api/coupons` — Create coupon (admin)
- `DELETE /api/coupons/:id` — Delete coupon (admin)

### Admin (admin role only)
- `GET /api/admin/dashboard` — Dashboard stats
- `GET /api/admin/users` — All users
- `GET /api/admin/sellers` — All sellers
- `PUT /api/admin/sellers/:id/approve` — Approve seller
- `PUT /api/admin/sellers/:id/reject` — Reject seller
- `GET /api/admin/orders` — All orders
- `PUT /api/admin/orders/:id/status` — Update order status
- `GET /api/admin/payments` — Payment transactions
- `GET /api/admin/reviews` — All reviews
- `DELETE /api/admin/reviews/:id` — Delete review

### Seller (seller/admin role)
- `GET /api/seller/dashboard` — Seller stats
- `GET /api/seller/products` — Seller's products
- `GET /api/seller/orders` — Seller's orders
- `GET /api/seller/analytics` — Sales analytics
- `GET /api/seller/earnings` — Earnings & payouts
- `GET /api/seller/reviews` — Reviews on seller's products

## Database Schema

Tables: profiles, addresses, categories, sellers, products, product_images, cart_items, wishlists, orders, order_items, payments, reviews, coupons

All tables use foreign keys with CASCADE deletes for data integrity.

## Security Features

- Passwords hashed with bcrypt (10 rounds)
- JWT tokens expire in 7 days
- Role-based access control (customer, seller, admin)
- Stock validation before checkout
- Stock reduction on order creation
- Stock restoration on order cancellation
- Coupon usage tracking
- Server-side payment verification (Razorpay signature)

## Razorpay Setup

1. Create account at https://razorpay.com
2. Get API keys from https://dashboard.razorpay.com/app/keys
3. Add to `.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_yourkey
   RAZORPAY_KEY_SECRET=yoursecret
   ```
4. For webhooks: https://dashboard.razorpay.com/app/webhooks
5. Set webhook secret in `.env`

**Never expose RAZORPAY_KEY_SECRET in frontend code.**

## Production Deployment

### Using PM2 (recommended)

```bash
npm install -g pm2
pm2 start server/server.js --name agrimart
pm2 startup
pm2 save
```

### Using Docker

```dockerfile
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
RUN npm run seed
EXPOSE 5000
CMD ["node", "server/server.js"]
```

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Features

- User authentication (register, login, JWT)
- Product browsing with filters (category, brand, price, rating, organic, stock)
- Product search
- Product detail with specifications, usage, benefits, reviews
- Shopping cart with stock validation
- Wishlist with move-to-cart
- Multi-step checkout (address, delivery, summary, payment)
- Razorpay payment integration
- Order tracking with status timeline
- Order cancellation with stock restoration
- Coupon system
- Reviews and ratings
- Admin dashboard (users, sellers, products, orders, payments, coupons, reviews)
- Seller dashboard (products, orders, analytics, earnings, reviews)
- Responsive design (mobile, tablet, desktop)
- Standalone admin & seller panels with separate login
