# AgriMart — Live Deployment Guide (Render.com)

Is guide ko follow karein step-by-step. 15-20 minute mein aapki website live ho jayegi.

---

## Step 1: GitHub par code push karein

### 1.1 Naya GitHub repo banayein

1. GitHub.com par login karein
2. **New repository** button click karein
3. Repository naam rakhein: `agrimart`
4. **Private** ya **Public** — jo bhi aap chahein
5. **Create repository** click karein

### 1.2 Code ko GitHub par push karein

Apne computer par terminal kholiye aur ye commands chalayein:

```bash
# 1. AgriMart zip file ko extract karein
unzip AgriMart-FullStack-Production.zip
cd agrimart-full

# 2. Git initialize karein
git init
git add .
git commit -m "AgriMart - Full Stack E-Commerce Website"

# 3. GitHub se connect karein (apna GitHub username daalein)
git remote add origin https://github.com/YOUR_USERNAME/agrimart.git
git branch -M main
git push -u origin main
```

**Note:** Jab `git push` chale, to GitHub username aur password/token maang sakta hai.
- Username: aapka GitHub username
- Password: GitHub Personal Access Token (Settings → Developer settings → Personal access tokens → Generate new token)

---

## Step 2: Render.com par account banayein

1. https://render.com par jayein
2. **Get Started** ya **Sign Up** click karein
3. **GitHub se login karein** (ye sabse aasaan hai)
4. Render aapse GitHub access maangega — **Authorize** karein

---

## Step 3: Website deploy karein (2 tareeke)

### Tareeqa A: Blueprint se (sabse aasaan — ek click)

1. Render dashboard mein jayein
2. **New +** button → **Blueprint** select karein
3. Apna `agrimart` GitHub repo select karein
4. Render `render.yaml` file detect karega aur sab kuch automatically setup kar dega
5. **Apply** button click karein
6. Render ab automatically:
   - Dependencies install karega (`npm install`)
   - Database seed karega (`npm run seed`)
   - Server start karega (`node server/server.js`)
7. 3-5 minute wait karein — deploy complete hone mein
8. Aapko ek URL milega: `https://agrimart-xxxx.onrender.com`
9. Website live! 🎉

### Tareeqa B: Manual setup (zyada control chahiye to)

#### 3.1 Web Service banayein

1. Render dashboard → **New +** → **Web Service**
2. GitHub repo select karein: `agrimart`
3. Settings fill karein:
   - **Name:** `agrimart`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run seed`
   - **Start Command:** `node server/server.js`
   - **Plan:** `Free`

#### 3.2 Disk add karein (data persist karne ke liye)

1. Service banne ke baad, **Disks** section mein jayein
2. **Add Disk** click karein:
   - **Name:** `agrimart-data`
   - **Mount Path:** `/opt/render/project/src/data`
   - **Size:** `1 GB` (free plan mein 1GB milta hai)

#### 3.3 Environment Variables set karein

1. **Environment** tab mein jayein
2. Ye variables add karein:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | (koi bhi random lambi string — e.g., `my_super_secret_2026_xyz`) |
| `PORT` | `10000` |
| `DB_PATH` | `/opt/render/project/src/data/agrimart.db` |
| `CLIENT_URL` | `https://agrimart.onrender.com` (apna Render URL) |
| `RAZORPAY_KEY_ID` | (Razorpay se lein — neeche dekhein) |
| `RAZORPAY_KEY_SECRET` | (Razorpay se lein) |

3. **Save Changes** click karein

#### 3.4 Deploy!

1. **Manual Deploy** → **Deploy latest commit** click karein
2. 3-5 minute wait karein
3. Logs mein dekhein: "Server running on..." aur "Database seeded!"
4. URL par click karein — website live! 🎉

---

## Step 4: Razorpay Payment Setup (optional — baad mein bhi kar sakte hain)

### 4.1 Razorpay account banayein

1. https://razorpay.com par jayein
2. **Sign Up** karein (business account)
3. Business details bharo (individual/proprietorship chal jayega)
4. KYC complete karein (PAN, bank account)

### 4.2 API Keys lein

1. Razorpay Dashboard → **Settings** → **API Keys**
2. **Generate Key** click karein
3. **Key ID** aur **Key Secret** copy karein

### 4.3 Render par add karein

1. Render → Environment Variables
2. Add karein:
   - `RAZORPAY_KEY_ID` = rzp_test_xxxxx
   - `RAZORPAY_KEY_SECRET` = yoursecret
3. **Save Changes** → auto-redeploy ho jayega

### 4.4 Webhook setup (production ke liye zaroori)

1. Razorpay Dashboard → **Settings** → **Webhooks**
2. **Add New Webhook**:
   - URL: `https://agrimart.onrender.com/api/orders/razorpay-webhook`
   - Events: All payment events select karein
3. **Webhook Secret** copy karein
4. Render par add karein:
   - `RAZORPAY_WEBHOOK_SECRET` = webhook secret

---

## Step 5: Custom Domain (optional)

1. Render → Settings → **Custom Domains**
2. Apna domain add karein (e.g., `agrimart.com`)
3. DNS records update karein (Render batayega kya add karna hai)
4. SSL automatically configure ho jayega

---

## Troubleshooting

### Build fail ho raha hai?
- Check karein ki `package.json` mein sab dependencies sahi hain
- Render logs mein dekhein — error message wahan dikhega

### Database reset ho raha hai har deploy par?
- Disk mount properly configured hai ya nahi check karein
- `DB_PATH` env var sahi set hai ya nahi: `/opt/render/project/src/data/agrimart.db`

### Free plan limitations:
- 15 minutes inactivity ke baad server "sleep" ho jata hai
- Next request par 30-50 second lagega "wake up" mein
- 750 hours/month free (ek service chalane ke liye kaafi hai)
- 1 GB disk space

### Server wake up jaldi chahiye?
- UptimeRobot.com par free account banayein
- Apna Render URL add karein — ye har 5 minute mein ping karega
- Server sleep nahi hoga

---

## Demo Accounts (after deploy)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@agrimart.in | admin123 |
| Seller | seller@agrimart.in | seller123 |
| Customer | customer@agrimart.in | customer123 |

Admin panel: `https://your-url.onrender.com/admin-dashboard.html`
Seller panel: `https://your-url.onrender.com/seller-dashboard.html`

---

## Quick Summary (TL;DR)

1. Code ko GitHub par push karein
2. Render.com par GitHub se login karein
3. New Blueprint → repo select karein → Apply
4. 5 minute wait karein
5. Website live! 🌾🚀
