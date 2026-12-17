/* =============================================================
   data.js — The starting information for the website.
   This file has TWO parts:
     1. MENU_ITEMS  — every dish on the menu.
     2. SAMPLE_ORDERS — two example orders so you can test the
        tracking page, the admin dashboard and the bill page.

   All of this information is copied into the database (localStorage
   or Firestore) the very first time the website runs, so you can
   edit it later from the Admin Dashboard without touching this file.
   ============================================================= */

// =============================================================
// EDIT MENU ITEMS & PRICES HERE
// =============================================================
// Each item needs:
//   id          — a short unique name (no spaces, stays the same)
//   name        — what customers see
//   category    — one of: "Indian Breakfast", "Main Course", "Rotis", "Desserts"
//   price       — price in rupees (a plain number, no ₹ symbol)
//   isVeg       — true for vegetarian, false for non-veg
//   available   — true = can be ordered, false = shows "Sold Out"
//   description — one friendly sentence shown on the menu card
//   image       — a photo link (a real fallback photo shows if it breaks)
// =============================================================

const MENU_ITEMS = [

  // ---------- INDIAN BREAKFAST ----------
  {
    id: "masala-dosa",
    name: "Masala Dosa",
    category: "Indian Breakfast",
    price: 120,
    isVeg: true,
    available: true,
    description: "Crispy rice crepe stuffed with spiced potato masala, served with sambar and chutney.",
    image: "https://images.pexels.com/photos/20422138/pexels-photo-20422138.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "aloo-paratha",
    name: "Aloo Paratha with Curd & Pickle",
    category: "Indian Breakfast",
    price: 110,
    isVeg: true,
    available: true,
    description: "Whole wheat flatbread stuffed with spiced potatoes, served with fresh curd and pickle.",
    image: "https://images.pexels.com/photos/35079296/pexels-photo-35079296.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "poha",
    name: "Poha",
    category: "Indian Breakfast",
    price: 60,
    isVeg: true,
    available: true,
    description: "Flattened rice tossed with onion, curry leaves and a squeeze of lemon.",
    image: "https://images.pexels.com/photos/13823417/pexels-photo-13823417.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "upma",
    name: "Upma",
    category: "Indian Breakfast",
    price: 60,
    isVeg: true,
    available: true,
    description: "Soft semolina upma with vegetables, curry leaves and mustard seeds.",
    image: "https://images.pexels.com/photos/4331490/pexels-photo-4331490.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "idli-sambar",
    name: "Idli Sambar",
    category: "Indian Breakfast",
    price: 80,
    isVeg: true,
    available: true,
    description: "Two steamed rice cakes dipped in hot sambar with coconut chutney.",
    image: "https://images.pexels.com/photos/20422128/pexels-photo-20422128.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "chole-bhature",
    name: "Chole Bhature",
    category: "Indian Breakfast",
    price: 150,
    isVeg: true,
    available: true,
    description: "Fluffy fried bhature with slow-cooked spicy chickpea curry.",
    image: "https://images.pexels.com/photos/40262799/pexels-photo-40262799.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "medu-vada",
    name: "Medu Vada",
    category: "Indian Breakfast",
    price: 90,
    isVeg: true,
    available: true,
    description: "Crispy urad dal vadas, soft inside, served with sambar and chutney.",
    image: "https://images.pexels.com/photos/20422123/pexels-photo-20422123.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },

  // ---------- MAIN COURSE ----------
  {
    id: "paneer-butter-masala",
    name: "Paneer Butter Masala",
    category: "Main Course",
    price: 280,
    isVeg: true,
    available: true,
    description: "Soft paneer cubes in a creamy tomato-butter gravy.",
    image: "https://images.pexels.com/photos/5127316/pexels-photo-5127316.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "dal-tadka",
    name: "Dal Tadka",
    category: "Main Course",
    price: 180,
    isVeg: true,
    available: true,
    description: "Yellow dal tempered with ghee, garlic and roasted cumin.",
    image: "https://images.pexels.com/photos/12737916/pexels-photo-12737916.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "dal-makhani",
    name: "Dal Makhani",
    category: "Main Course",
    price: 220,
    isVeg: true,
    available: true,
    description: "Black lentils simmered slowly with cream and butter.",
    image: "https://images.pexels.com/photos/37182514/pexels-photo-37182514.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "kadai-paneer",
    name: "Kadai Paneer",
    category: "Main Course",
    price: 290,
    isVeg: true,
    available: true,
    description: "Paneer and bell peppers tossed in a spicy kadai masala.",
    image: "https://images.pexels.com/photos/10345736/pexels-photo-10345736.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "chana-masala",
    name: "Chana Masala",
    category: "Main Course",
    price: 190,
    isVeg: true,
    available: true,
    description: "Chickpeas cooked in a bold onion-tomato masala.",
    image: "https://images.pexels.com/photos/10508207/pexels-photo-10508207.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "veg-kolhapuri",
    name: "Veg Kolhapuri",
    category: "Main Course",
    price: 210,
    isVeg: true,
    available: true,
    description: "Mixed vegetables in a fiery Kolhapuri-style gravy.",
    image: "https://images.pexels.com/photos/37420999/pexels-photo-37420999.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "chicken-butter-masala",
    name: "Chicken Butter Masala",
    category: "Main Course",
    price: 360,
    isVeg: false,
    available: true,
    description: "Tender chicken pieces in a rich, buttery tomato gravy.",
    image: "https://images.pexels.com/photos/37182517/pexels-photo-37182517.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },

  // ---------- ROTIS (only Roti & Butter Roti) ----------
  {
    id: "plain-tawa-roti",
    name: "Plain Tawa Roti",
    category: "Rotis",
    price: 15,
    isVeg: true,
    available: true,
    description: "Soft whole wheat roti, puffed fresh on the tawa.",
    image: "https://images.pexels.com/photos/5589943/pexels-photo-5589943.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "butter-tawa-roti",
    name: "Butter Tawa Roti",
    category: "Rotis",
    price: 20,
    isVeg: true,
    available: true,
    description: "Whole wheat roti brushed with a melting layer of butter.",
    image: "https://images.pexels.com/photos/7351635/pexels-photo-7351635.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },

  // ---------- DESSERTS ----------
  {
    id: "gulab-jamun",
    name: "Gulab Jamun (2 pcs)",
    category: "Desserts",
    price: 80,
    isVeg: true,
    available: true,
    description: "Warm milk dumplings soaked in rose sugar syrup.",
    image: "https://images.pexels.com/photos/11887844/pexels-photo-11887844.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "rasmalai",
    name: "Rasmalai (2 pcs)",
    category: "Desserts",
    price: 100,
    isVeg: true,
    available: true,
    description: "Soft chenna patties soaked in saffron cardamom milk.",
    image: "https://images.pexels.com/photos/40000018/pexels-photo-40000018.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "gajar-ka-halwa",
    name: "Gajar Ka Halwa",
    category: "Desserts",
    price: 110,
    isVeg: true,
    available: true,
    description: "Slow-cooked carrot halwa with ghee, milk and nuts.",
    image: "https://images.pexels.com/photos/35921862/pexels-photo-35921862.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "kesar-pista-kulfi",
    name: "Kesar Pista Kulfi",
    category: "Desserts",
    price: 90,
    isVeg: true,
    available: true,
    description: "Traditional saffron-pistachio frozen kulfi.",
    image: "https://images.pexels.com/photos/36576778/pexels-photo-36576778.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "moong-dal-halwa",
    name: "Moong Dal Halwa",
    category: "Desserts",
    price: 110,
    isVeg: true,
    available: true,
    description: "Rich roasted moong dal halwa with ghee and almonds.",
    image: "https://images.pexels.com/photos/37294501/pexels-photo-37294501.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  },
  {
    id: "brownie-ice-cream",
    name: "Classic Brownie with Ice Cream",
    category: "Desserts",
    price: 140,
    isVeg: true,
    available: true,
    description: "Warm chocolate brownie with a scoop of vanilla ice cream.",
    image: "https://images.pexels.com/photos/20446398/pexels-photo-20446398.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
  }
];

// =============================================================
// SAMPLE ORDERS (used only the very first time the site runs)
// =============================================================
// ATB-1001 — a normal ₹640 order, already "Preparing".
// ATB-1002 — a big ₹2,850 order, so you can test the Admin
//            Dashboard's "Grant ₹200 Discount" button on it.
// =============================================================

const SAMPLE_ORDERS = [

  {
    orderId: "ATB-1001",
    customerName: "Rohit Sharma",
    phone: "98765 43210",
    address: "12, Rose Villa, MG Road, Near City Mall",
    note: "Less spicy please.",
    distanceKm: 3,
    paymentMethod: "UPI",
    items: [
      { id: "masala-dosa", name: "Masala Dosa", price: 120, quantity: 2, isVeg: true },
      { id: "chole-bhature", name: "Chole Bhature", price: 150, quantity: 2, isVeg: true },
      { id: "rasmalai", name: "Rasmalai (2 pcs)", price: 100, quantity: 1, isVeg: true }
    ],
    subtotal: 640,
    deliveryFee: 0,          // only 3 km, so delivery is FREE
    discountApplied: false,
    discountAmount: 0,
    total: 640,
    status: "Preparing",
    createdAt: "2026-12-17T09:30:00.000Z"
  },

  {
    orderId: "ATB-1002",
    customerName: "Ananya Iyer",
    phone: "91234 56780",
    address: "Flat 402, Green Meadows Apartments, Baner Road",
    note: "Please send extra chutney.",
    distanceKm: 4.5,
    paymentMethod: "COD",
    items: [
      { id: "chicken-butter-masala", name: "Chicken Butter Masala", price: 360, quantity: 2, isVeg: false },
      { id: "kadai-paneer", name: "Kadai Paneer", price: 290, quantity: 2, isVeg: true },
      { id: "paneer-butter-masala", name: "Paneer Butter Masala", price: 280, quantity: 2, isVeg: true },
      { id: "dal-makhani", name: "Dal Makhani", price: 220, quantity: 1, isVeg: true },
      { id: "chole-bhature", name: "Chole Bhature", price: 150, quantity: 1, isVeg: true },
      { id: "masala-dosa", name: "Masala Dosa", price: 120, quantity: 1, isVeg: true }
    ],
    subtotal: 2850,
    deliveryFee: 0,          // only 4.5 km, so delivery is FREE
    discountApplied: false,  // admin can still grant the ₹200 discount
    discountAmount: 0,
    total: 2850,
    status: "Order Placed",
    createdAt: "2026-12-17T10:15:00.000Z"
  }
];
