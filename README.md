# ☕ Akhilesh Tadka & Brew

A responsive cafe ordering and management web application built with **HTML, CSS, JavaScript**, and **Firebase Firestore**, deployed on **GitHub Pages**.

- **Live Website:** https://akhileshdhole90-cell.github.io/akhilesh-tadka-brew/
- **Staff Login Portal:** https://akhileshdhole90-cell.github.io/akhilesh-tadka-brew/adminlogin/

---

## ✨ Features

### Customer Side
- **Interactive Menu:** Browse Indian cafe classics, desi specials, and cold beverages.
- **Cart & Ordering:** Add items, review cart totals, and place orders stored in real time via Firebase Firestore.
- **Order Tracking & History (`track.html`, `my-orders.html`):** View past orders and live order statuses.
- **Dynamic Online Bill (`bill.html`):** Generates itemized receipts using URL query parameters (`?id=` or `?orderId=`) fetched from Firestore, with print-friendly styling and payment status stamps (`PAID` / `COD To Collect`).

### Staff Side (`/adminlogin`)
- **Admin Dashboard (`admin.html`):** View incoming orders and manage order workflows.
- **Delivery Dashboard (`delivery.html`):** Access assigned orders and mark them as delivered.
- **Role-Based Redirects:** Automatically routes staff to the appropriate dashboard after login.

---

## 📁 Project Structure

```text
akhilesh-tadka-brew/
├── index.html          # Home page
├── menu.html           # Cafe menu & cart
├── track.html          # Live order tracking
├── my-orders.html      # Customer past order history
├── bill.html           # Dynamic itemized online receipt
├── admin.html          # Admin dashboard
├── delivery.html       # Delivery staff dashboard
├── adminlogin/         # Dedicated staff login portal
├── app.js              # Core application logic & DOM handlers
├── firebase-config.js  # Firebase Firestore configuration
├── style.css           # Global styling & print styles
└── README.md           # Project documentation
