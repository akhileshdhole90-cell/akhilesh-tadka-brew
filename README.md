# 🍛 Akhilesh Tadka & Brew — Indian Cafe & Kitchen

> *Fresh Breakfast. Warm Rotis. Delivered Hot.*

A responsive, multi-page cafe ordering and management website built with **plain Vanilla HTML, CSS, and JavaScript**—zero frameworks, zero build steps, and beginner-friendly commented code.

🔗 **Live Website:** [https://akhileshdhole90-cell.github.io/akhilesh-tadka-brew/](https://akhileshdhole90-cell.github.io/akhilesh-tadka-brew/)

---

## ✨ Features

- **Customer Ordering (`index.html` & `menu.html`)**
  - Browse 22 dishes across 4 categories: *Indian Breakfast*, *Main Course*, *Rotis* (*Plain Tawa Roti* & *Butter Tawa Roti*), and *Desserts*.
  - Category tabs, live search bar, and **Veg Only** filter.
  - Sliding Cart Drawer with quantity controls, distance selector (`1 km` – `15 km`), and checkout form (UPI, Cash on Delivery, Card).
- **City-Wide Delivery Fee Math**
  - **5 km or less:** **FREE** delivery (`₹0`) with a green *"FREE Delivery Unlocked!"* badge.
  - **Above 5 km:** `₹3` per extra km beyond 5 km.
- **Live Order Tracking (`track.html`)**
  - Real-time 4-step progress tracker: *Order Placed* → *Preparing* → *Out for Delivery* → *Delivered*.
  - Looks up orders by ID (e.g. `ATB-1001`, `ATB-1002`) via search box or URL parameter (`?id=ATB-1002`).
- **Role-Based Login (`login.html`)**
  - Separate login tabs for **Customer**, **Admin**, and **Delivery Boy** with demo pre-fill buttons.
  - Auth guards automatically protect `admin.html` and `delivery.html`.
- **Admin Dashboard (`admin.html`)**
  - Live orders table with step-by-step status update buttons.
  - **Daily Limited Discount:** Grant a **₹200 discount** on orders above **₹2,500** (strictly capped at **2 customers per calendar day**, resetting automatically at midnight).
  - **Export to Excel:** One-click **`Export All Orders (CSV)`** download.
  - **Menu Manager:** Add, edit, delete dishes, and toggle **Available / Not Available** (instantly updates `menu.html`).
- **Delivery Boy View (`delivery.html`)**
  - Shows active orders (*Preparing* / *Out for Delivery*) with customer address, phone number, kitchen notes, COD amount to collect, and a **Mark Delivered** button.
- **Designer Online Bill (`bill.html`)**
  - Unique printable receipt reading `?id=` from the URL, featuring serrated zigzag edges, `PAID` / `COD TO COLLECT` stamp, highlighted **-₹200** admin discount row, CSS barcode, **Print / Save PDF**, and **Copy Link** buttons.
- **Dual Database Mode (`firebase-config.js`)**
  - Works immediately offline/locally using **`localStorage`** with cross-tab sync.
  - Optional one-flag switch (`isFirebaseConfigured = true`) for real-time **Firebase Firestore** sync across multiple devices.

---

## 🛠️ Tech Stack

- **HTML5** — Semantic multi-page structure
- **CSS3** (`style.css`) — Responsive layouts, warm cream & terracotta palette, serrated receipt & `@media print` styling
- **Vanilla JavaScript** (`app.js`, `data.js`, `firebase-config.js`) — No React, Vite, npm, or build tools required
- **Database:** `localStorage` (default fallback) + optional **Firebase v10 Firestore** (compat CDN)

---

## 📂 Project Structure

| File | Purpose |
| :--- | :--- |
| `index.html` | Home page with hero, free 5 km delivery banner, bestsellers, and how live tracking works |
| `menu.html` | Full menu with category tabs, live search, Veg filter, and Add to Cart |
| `track.html` | Live order tracking page with 4-step progress bar |
| `login.html` | Role-based login for Customer, Admin, and Delivery Boy |
| `admin.html` | Protected Admin Dashboard (live orders, ₹200 discount, CSV export, Menu Manager) |
| `delivery.html` | Protected Delivery Boy view for active runs and COD collection |
| `bill.html` | Unique printable designer online receipt |
| `style.css` | Shared stylesheet for all pages |
| `data.js` | Pre-seeded menu items (`MENU_ITEMS`) and sample orders (`ATB-1001`, `ATB-1002`) |
| `firebase-config.js` | Firebase setup and `isFirebaseConfigured` switch |
| `app.js` | All application logic (DB helper, cart, delivery math, auth, tracking, admin, bill) |
| `package.json` | Static project metadata |

---

## 🔐 Demo Credentials

Use these on **`login.html`** (or click **Fill Demo Credentials**):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@akhileshtadka.com` | `admin123` |
| **Delivery Boy** | `delivery@akhileshtadka.com` | `delivery123` |
| **Customer** | Any valid email | Any password (6+ characters) |

---

## 🧪 Pre-Seeded Sample Orders

- **`ATB-1001`** — Rohit Sharma · ₹640 · 3 km (FREE) · UPI · Status: *Preparing*
- **`ATB-1002`** — Ananya Iyer · ₹2,850 · 4.5 km (FREE) · COD · Status: *Order Placed* *(ready to test the Admin ₹200 Discount!)*

---

## 🚀 How to Run Locally

1. Clone or download this repository.
2. Open **`index.html`** directly in any modern web browser (no server or `npm install` needed).

### Optional: Enable Live Multi-Device Sync with Firebase
1. Create a project at [Firebase Console](https://console.firebase.google.com) and add a Web App.
2. Create a **Firestore Database**.
3. Open `firebase-config.js`, paste your `firebaseConfig` keys, and change:
   ```js
   const isFirebaseConfigured = true;
