/* =============================================================
   app.js — All the website's logic, written in plain JavaScript.
   This one file powers every page. It is loaded LAST on every
   page (after firebase-config.js and data.js) and it quietly
   checks which page it is on, then runs only what is needed.

   THE BIG PICTURE:
   1. The DB helper below saves and loads orders/menu either from
      Firebase (live, multi-device) or localStorage (this browser).
   2. The CART lives in localStorage so it survives page reloads.
   3. Each "setup...Page" function runs only if that page's
      elements exist — that is why there are zero errors anywhere.
   ============================================================= */

/* =============================================================
   PART 1: THE DB HELPER
   -------------------------------------------------------------
   One simple object that every page uses to read and save data.
   - If Firebase is configured -> uses Firestore with onSnapshot
     so all devices update in real time.
   - If NOT configured -> uses localStorage and fires a custom
     "localDataChanged" event, plus listens to the browser's
     "storage" event so other open tabs update instantly.
   ============================================================= */

// The single localStorage key where everything is stored.
const LOCAL_STORAGE_KEY = "akhileshTadkaBrewData";

// Simple names for the two data collections we keep.
const MENU_COLLECTION_NAME = "menu";
const ORDERS_COLLECTION_NAME = "orders";

// Reads the whole database object from localStorage.
// If nothing is saved yet, it copies the sample data from data.js.
function readLocalData() {
  const savedText = window.localStorage.getItem(LOCAL_STORAGE_KEY);
  if (savedText) {
    return JSON.parse(savedText);
  }
  // First ever visit: seed the database with the sample data.
  const firstRunData = {
    menu: MENU_ITEMS,
    orders: SAMPLE_ORDERS,
    todayDiscountDate: getTodayDateString(),
    todayDiscountsUsed: 0
  };
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(firstRunData));
  return firstRunData;
}

// Saves the whole database object back into localStorage,
// then tells every other open tab that data has changed.
function writeLocalData(updatedData) {
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedData));
  window.dispatchEvent(new Event("localDataChanged"));
}

// Returns today's date as a simple "YYYY-MM-DD" string.
// Used to reset the ₹200 discount counter every calendar day.
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Makes sure the daily discount counter resets at midnight.
// If the saved date is from yesterday (or older), reset it to 0.
function resetDiscountCounterIfNewDay(data) {
  const todayString = getTodayDateString();
  if (data.todayDiscountDate !== todayString) {
    data.todayDiscountDate = todayString;
    data.todayDiscountsUsed = 0;
  }
  return data;
}

// Generates the next order ID, like ATB-1003, ATB-1004...
// It looks at all saved orders and picks the next number.
function generateNewOrderId(allOrders) {
  let highestNumberSoFar = 1002; // sample orders end at ATB-1002
  for (let index = 0; index < allOrders.length; index = index + 1) {
    const order = allOrders[index];
    // Order IDs look like "ATB-1234", so we grab the number part.
    const numberPart = parseInt(order.orderId.replace("ATB-", ""), 10);
    if (numberPart > highestNumberSoFar) {
      highestNumberSoFar = numberPart;
    }
  }
  return "ATB-" + (highestNumberSoFar + 1);
}

// Formats a number as Indian rupees, like "₹1,240".
function formatRupees(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

// THE DB HELPER — the only place that talks to storage or Firebase.
const DB = {

  // Loads the menu. If Firebase is on, this fetches it once.
  // Otherwise it reads localStorage.
  loadMenu: function (callback) {
    if (isFirebaseConfigured && firebaseDb) {
      firebaseDb.collection(MENU_COLLECTION_NAME).get().then(function (snapshot) {
        const menuFromCloud = [];
        snapshot.forEach(function (doc) { menuFromCloud.push(doc.data()); });
        if (menuFromCloud.length === 0) {
          seedFirestoreFromSamples();
        }
        callback(menuFromCloud.length > 0 ? menuFromCloud : MENU_ITEMS);
      }).catch(function () { callback(readLocalData().menu); });
    } else {
      callback(readLocalData().menu);
    }
  },

  // Loads all orders once (used on pages that don't need live updates).
  loadOrders: function (callback) {
    if (isFirebaseConfigured && firebaseDb) {
      firebaseDb.collection(ORDERS_COLLECTION_NAME).get().then(function (snapshot) {
        const ordersFromCloud = [];
        snapshot.forEach(function (doc) { ordersFromCloud.push(doc.data()); });
        callback(ordersFromCloud);
      }).catch(function () { callback(readLocalData().orders); });
    } else {
      callback(readLocalData().orders);
    }
  },

  // Watches orders for changes and runs the callback every time
  // anything changes — this is what makes tracking "live".
  // In localStorage mode, tab switches and the browser's "storage"
  // event (other tabs) both trigger the callback too.
  watchOrders: function (callback) {
    if (isFirebaseConfigured && firebaseDb) {
      // Real-time mode: Firestore pushes updates automatically.
      firebaseDb.collection(ORDERS_COLLECTION_NAME).onSnapshot(function (snapshot) {
        const ordersFromCloud = [];
        snapshot.forEach(function (doc) { ordersFromCloud.push(doc.data()); });
        callback(ordersFromCloud);
      });
    } else {
      // Local mode: read now, then re-read whenever anything changes.
      const readAndSend = function () {
        const data = readLocalData();
        resetDiscountCounterIfNewDay(data);
        callback(data.orders);
      };
      readAndSend();
      window.addEventListener("localDataChanged", readAndSend);
      window.addEventListener("storage", readAndSend);
    }
  },

  // Saves one order (new or updated) to the active database.
  saveOrder: function (order) {
    if (isFirebaseConfigured && firebaseDb) {
      firebaseDb.collection(ORDERS_COLLECTION_NAME).doc(order.orderId).set(order);
    } else {
      const data = readLocalData();
      let foundExisting = false;
      for (let index = 0; index < data.orders.length; index = index + 1) {
        if (data.orders[index].orderId === order.orderId) {
          data.orders[index] = order; // update the existing order
          foundExisting = true;
        }
      }
      if (foundExisting === false) {
        data.orders.push(order); // it is a brand new order
      }
      writeLocalData(data);
    }
  },

  // Saves the full menu list (used by the Admin Menu Manager).
  saveMenu: function (updatedMenu) {
    if (isFirebaseConfigured && firebaseDb) {
      // Firestore: overwrite each item by its id.
      for (let index = 0; index < updatedMenu.length; index = index + 1) {
        const item = updatedMenu[index];
        firebaseDb.collection(MENU_COLLECTION_NAME).doc(item.id).set(item);
      }
    } else {
      const data = readLocalData();
      data.menu = updatedMenu;
      writeLocalData(data);
    }
  },

  // Reads the daily ₹200 discount counter.
  getDiscountCounter: function () {
    const data = readLocalData();
    resetDiscountCounterIfNewDay(data);
    if (isFirebaseConfigured && firebaseDb) {
      // In Firebase mode the counter is stored on each order, so we
      // count how many were used today by checking the saved date.
      return readLocalData().todayDiscountsUsed || 0;
    }
    writeLocalData(data); // persist the reset if it happened
    return data.todayDiscountsUsed || 0;
  },

  // Adds 1 to today's ₹200 discount counter.
  increaseDiscountCounter: function () {
    const data = readLocalData();
    resetDiscountCounterIfNewDay(data);
    data.todayDiscountsUsed = (data.todayDiscountsUsed || 0) + 1;
    writeLocalData(data);
  },

  // Copies the sample menu/orders into Firestore the first time
  // the site runs with Firebase switched on.
  seedIfEmpty: function () {
    if (isFirebaseConfigured && firebaseDb) {
      firebaseDb.collection(MENU_COLLECTION_NAME).limit(1).get().then(function (snapshot) {
        if (snapshot.empty) {
          seedFirestoreFromSamples();
        }
      }).catch(function () { /* Firebase not reachable yet; local mode still works */ });
    }
  }
};

// Helper used by DB.seedIfEmpty: pushes the sample data to Firestore.
function seedFirestoreFromSamples() {
  if (!firebaseDb) { return; }
  for (let index = 0; index < MENU_ITEMS.length; index = index + 1) {
    firebaseDb.collection(MENU_COLLECTION_NAME).doc(MENU_ITEMS[index].id).set(MENU_ITEMS[index]);
  }
  for (let index = 0; index < SAMPLE_ORDERS.length; index = index + 1) {
    firebaseDb.collection(ORDERS_COLLECTION_NAME).doc(SAMPLE_ORDERS[index].orderId).set(SAMPLE_ORDERS[index]);
  }
}

/* =============================================================
   PART 2: LOGIN HELPERS (saved in localStorage)
   -------------------------------------------------------------
   The login stores who is signed in, and the admin/delivery
   pages check this before showing anything.
   ============================================================= */

// Demo accounts. Customer login accepts any email + password
// (it is a demo cafe website, so no real accounts are needed).
const ADMIN_EMAIL = "admin@akhileshtadka.com";
const ADMIN_PASSWORD = "admin123";
const DELIVERY_EMAIL = "delivery@akhileshtadka.com";
const DELIVERY_PASSWORD = "delivery123";

// Saves the signed-in role ("customer", "admin" or "delivery").
function saveSignedInRole(role) {
  window.sessionStorage.setItem("atbSignedInRole", role);
}

// Reads who is signed in, or returns null if nobody is.
function getSignedInRole() {
  return window.sessionStorage.getItem("atbSignedInRole");
}

function saveSignedInEmail(email) {
  window.sessionStorage.setItem("atbSignedInEmail", email.toLowerCase());
}

function getSignedInEmail() {
  return window.sessionStorage.getItem("atbSignedInEmail") || "";
}

// Clears the sign-in (used by the Log Out buttons).
function logOut() {
  window.sessionStorage.removeItem("atbSignedInRole");
  window.sessionStorage.removeItem("atbSignedInEmail");
  window.location.href = "login.html";
}


/* =============================================================
   PART 3: CART HELPERS (saved in localStorage)
   ============================================================= */

const CART_STORAGE_KEY = "atbCartItems";
const CART_DISTANCE_KEY = "atbCartDistanceKm";

// Reads the cart from localStorage. Returns an empty list if empty.
function readCartItems() {
  const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
  if (savedCart) {
    return JSON.parse(savedCart);
  }
  return [];
}

// Saves the cart and tells the page to refresh the cart display.
function writeCartItems(updatedCart) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updatedCart));
  refreshAllCartDisplays();
}

// Adds one menu item to the cart (or adds 1 more if already there).
function addItemToCart(menuItem) {
  const cartItems = readCartItems();
  let itemAlreadyInCart = false;
  for (let index = 0; index < cartItems.length; index = index + 1) {
    if (cartItems[index].id === menuItem.id) {
      cartItems[index].quantity = cartItems[index].quantity + 1;
      itemAlreadyInCart = true;
    }
  }
  if (itemAlreadyInCart === false) {
    cartItems.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      isVeg: menuItem.isVeg,
      quantity: 1
    });
  }
  writeCartItems(cartItems);
  showToastMessage(menuItem.name + " added to cart");
}

// Removes an item completely from the cart (the little × button).
function removeItemFromCart(itemId) {
  const cartItems = readCartItems();
  const updatedCart = [];
  for (let index = 0; index < cartItems.length; index = index + 1) {
    if (cartItems[index].id !== itemId) {
      updatedCart.push(cartItems[index]);
    }
  }
  writeCartItems(updatedCart);
}

// Changes how many of one item are in the cart.
function changeItemQuantity(itemId, newQuantity) {
  if (newQuantity <= 0) {
    removeItemFromCart(itemId);
    return;
  }
  const cartItems = readCartItems();
  for (let index = 0; index < cartItems.length; index = index + 1) {
    if (cartItems[index].id === itemId) {
      cartItems[index].quantity = newQuantity;
    }
  }
  writeCartItems(cartItems);
}

// Clears the cart completely (used after checkout succeeds).
function clearCart() {
  window.localStorage.removeItem(CART_STORAGE_KEY);
  refreshAllCartDisplays();
}

// Counts the total number of pieces in the cart (for the navbar bubble).
function countTotalPiecesInCart() {
  const cartItems = readCartItems();
  let totalPieces = 0;
  for (let index = 0; index < cartItems.length; index = index + 1) {
    totalPieces = totalPieces + cartItems[index].quantity;
  }
  return totalPieces;
}

// Adds up the item prices (before delivery fee and discounts).
function calculateCartSubtotal() {
  const cartItems = readCartItems();
  let subtotal = 0;
  for (let index = 0; index < cartItems.length; index = index + 1) {
    const line = cartItems[index];
    subtotal = subtotal + (line.price * line.quantity);
  }
  return subtotal;
}

/* =============================================================
   PART 4: DELIVERY FEE MATH (the most important business rule)
   -------------------------------------------------------------
   - 5 km or less  -> delivery is FREE (₹0).
   - More than 5 km -> ₹3 for every extra km beyond 5 km.
     Example: 8 km = (8 - 5) * 3 = ₹9.
     Example: 15 km = (15 - 5) * 3 = ₹30.
   ============================================================= */

function calculateDeliveryFee(distanceKm) {
  if (distanceKm <= 5) {
    return 0; // FREE delivery zone
  }
  const extraKilometres = distanceKm - 5;
  return extraKilometres * 3; // ₹3 per extra km
}

// Reads the delivery distance the customer picked (default 3 km).
function readSelectedDistance() {
  const savedDistance = window.localStorage.getItem(CART_DISTANCE_KEY);
  if (savedDistance) {
    return parseFloat(savedDistance);
  }
  return 3;
}

// Saves the picked distance.
function writeSelectedDistance(distanceKm) {
  window.localStorage.setItem(CART_DISTANCE_KEY, String(distanceKm));
}

/* =============================================================
   PART 5: SMALL SHARED UI HELPERS
   ============================================================= */

// Shows a small dark popup at the bottom of the screen for 2 seconds.
function showToastMessage(messageText) {
  // Remove any popup that is already showing.
  const existingToast = document.getElementById("toastPopup");
  if (existingToast) {
    existingToast.remove();
  }
  const toastElement = document.createElement("div");
  toastElement.id = "toastPopup";
  toastElement.className = "toast-popup";
  toastElement.textContent = messageText;
  document.body.appendChild(toastElement);
  window.setTimeout(function () {
    toastElement.remove();
  }, 2000);
}

// The standard broken-photo fallback used by every <img> onerror.
// Shows a warm brown box with a cup emoji instead of a broken icon.
function handleBrokenImage(brokenImageElement) {
  brokenImageElement.onerror = null; // stop endless retry loops
  brokenImageElement.style.backgroundColor = "#EADFD3";
  brokenImageElement.style.objectFit = "contain";
  brokenImageElement.src =
    "data:image/svg+xml;utf8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">' +
      '<rect width="400" height="300" fill="#EADFD3"/>' +
      '<text x="50%" y="50%" font-size="60" text-anchor="middle" dominant-baseline="middle">🍛</text>' +
      "</svg>"
    );
}

// Builds the HTML for one menu card. Returns it as a text string.
function buildMenuCardHtml(menuItem) {
  let vegDotClass = "veg-dot";
  if (menuItem.isVeg === false) {
    vegDotClass = "veg-dot non-veg";
  }

  // The footer is either an Add button or a "Sold Out" label.
  let footerHtml = "";
  if (menuItem.available === true) {
    footerHtml =
      '<button class="btn btn-primary btn-small" onclick="handleAddToCartClick(\'' + menuItem.id + '\')">' +
      "+ Add to Cart</button>";
  } else {
    footerHtml = '<span class="sold-out-label">Not Available</span>';
  }

  const cardHtml =
    '<div class="menu-card">' +
    '<img class="menu-card-image" src="' + menuItem.image + '" alt="' + menuItem.name + '" ' +
    'onerror="handleBrokenImage(this)">' +
    '<div class="menu-card-body">' +
    '<div class="menu-card-top-row">' +
    '<span class="menu-card-name">' + menuItem.name + "</span>" +
    '<span class="' + vegDotClass + '"><span class="veg-dot-inner"></span></span>' +
    "</div>" +
    '<div class="menu-card-description">' + menuItem.description + "</div>" +
    '<div class="menu-card-footer">' +
    '<span class="price">' + formatRupees(menuItem.price) + "</span>" +
    footerHtml +
    "</div>" +
    "</div>" +
    "</div>";
  return cardHtml;
}

// Runs when any "+ Add to Cart" button is clicked.
// It finds the item by id and puts it in the cart.
function handleAddToCartClick(itemId) {
  DB.loadMenu(function (menuItems) {
    for (let index = 0; index < menuItems.length; index = index + 1) {
      if (menuItems[index].id === itemId) {
        addItemToCart(menuItems[index]);
      }
    }
  });
}

// Sorts a menu list into a fixed category order for display.
const MENU_CATEGORY_ORDER = ["Indian Breakfast", "Main Course", "Rotis", "Desserts"];

function sortMenuByCategory(menuItems) {
  const sortedMenu = [];
  for (let categoryIndex = 0; categoryIndex < MENU_CATEGORY_ORDER.length; categoryIndex = categoryIndex + 1) {
    const currentCategory = MENU_CATEGORY_ORDER[categoryIndex];
    for (let index = 0; index < menuItems.length; index = index + 1) {
      if (menuItems[index].category === currentCategory) {
        sortedMenu.push(menuItems[index]);
      }
    }
  }
  return sortedMenu;
}

// Gets one order from a list by its ID (like "ATB-1002").
function findOrderById(allOrders, wantedOrderId) {
  for (let index = 0; index < allOrders.length; index = index + 1) {
    if (allOrders[index].orderId === wantedOrderId) {
      return allOrders[index];
    }
  }
  return null;
}

// Returns the CSS class for a status pill (controls the pill color).
function getStatusPillClass(status) {
  if (status === "Order Placed") { return "status-pill status-order-placed"; }
  if (status === "Preparing") { return "status-pill status-preparing"; }
  if (status === "Out for Delivery") { return "status-pill status-out-for-delivery"; }
  return "status-pill status-delivered";
}

// The 4 tracking steps, in order. Shared by the track page logic.
const TRACKING_STEP_NAMES = ["Order Placed", "Preparing", "Out for Delivery", "Delivered"];

/* =============================================================
   PART 6: NAVBAR + CART DRAWER (shared by most pages)
   ============================================================= */

// Refreshes every cart-related thing on screen: the navbar bubble
// and (if this page has one) the drawer contents and totals.
function refreshAllCartDisplays() {
  updateNavbarCartCount();
  renderCartDrawerContents();
}

// Updates the little number bubble on the navbar cart button.
function updateNavbarCartCount() {
  const cartCountElement = document.getElementById("navbarCartCount");
  if (cartCountElement) {
    cartCountElement.textContent = String(countTotalPiecesInCart());
  }
}

// Opens the cart drawer (slides in from the right).
function openCartDrawer() {
  const drawerElement = document.getElementById("cartDrawer");
  const backdropElement = document.getElementById("cartDrawerBackdrop");
  if (drawerElement && backdropElement) {
    drawerElement.classList.remove("is-hidden");
    backdropElement.classList.remove("is-hidden");
    refreshAllCartDisplays();
  }
}

// Closes the cart drawer.
function closeCartDrawer() {
  const drawerElement = document.getElementById("cartDrawer");
  const backdropElement = document.getElementById("cartDrawerBackdrop");
  if (drawerElement && backdropElement) {
    drawerElement.classList.add("is-hidden");
    backdropElement.classList.add("is-hidden");
  }
}

// Draws the inside of the cart drawer: item lines, totals, and
// either the "Checkout" button or the full checkout form.
function renderCartDrawerContents() {
  const linesContainer = document.getElementById("cartLinesContainer");
  if (linesContainer === null) {
    return; // this page has no cart drawer, nothing to do
  }

  const cartItems = readCartItems();
  const checkoutButton = document.getElementById("checkoutStartButton");
  const emptyMessage = document.getElementById("cartEmptyMessage");
  const totalsBlock = document.getElementById("cartTotalsBlock");

  if (cartItems.length === 0) {
    // Cart is empty: show the friendly empty message.
    linesContainer.innerHTML = "";
    if (emptyMessage) { emptyMessage.classList.remove("is-hidden"); }
    if (totalsBlock) { totalsBlock.classList.add("is-hidden"); }
    if (checkoutButton) { checkoutButton.classList.add("is-hidden"); }
    return;
  }

  if (emptyMessage) { emptyMessage.classList.add("is-hidden"); }
  if (totalsBlock) { totalsBlock.classList.remove("is-hidden"); }

  // Build one row per cart item with + / − quantity buttons.
  let allLinesHtml = "";
  for (let index = 0; index < cartItems.length; index = index + 1) {
    const line = cartItems[index];
    const lineTotal = line.price * line.quantity;
    allLinesHtml = allLinesHtml +
      '<div class="cart-line">' +
      '<div>' +
      '<div class="cart-line-name">' + line.name + "</div>" +
      '<div class="cart-line-price">' + formatRupees(line.price) + " each</div>" +
      "</div>" +
      '<div class="quantity-buttons">' +
      '<button class="quantity-btn" onclick="changeItemQuantity(\'' + line.id + "', " + (line.quantity - 1) + ')">−</button>' +
      "<span>" + line.quantity + "</span>" +
      '<button class="quantity-btn" onclick="changeItemQuantity(\'' + line.id + "', " + (line.quantity + 1) + ')">+</button>' +
      "</div>" +
      '<div class="price">' + formatRupees(lineTotal) + "</div>" +
      "</div>";
  }
  linesContainer.innerHTML = allLinesHtml;

  // Show the money totals, including the delivery fee math.
  const subtotal = calculateCartSubtotal();
  const distanceKm = readSelectedDistance();
  const deliveryFee = calculateDeliveryFee(distanceKm);
  const grandTotal = subtotal + deliveryFee;

  const subtotalValueElement = document.getElementById("cartSubtotalValue");
  const deliveryValueElement = document.getElementById("cartDeliveryValue");
  const grandValueElement = document.getElementById("cartGrandValue");
  const distanceSelectElement = document.getElementById("cartDistanceSelect");
  const feeNoteElement = document.getElementById("cartFeeNote");

  if (subtotalValueElement) { subtotalValueElement.textContent = formatRupees(subtotal); }
  if (deliveryValueElement) {
    if (deliveryFee === 0) {
      deliveryValueElement.textContent = "FREE";
    } else {
      deliveryValueElement.textContent = formatRupees(deliveryFee);
    }
  }
  if (grandValueElement) { grandValueElement.textContent = formatRupees(grandTotal); }
  if (distanceSelectElement) { distanceSelectElement.value = String(distanceKm); }

  // Green badge when free, soft note otherwise.
  if (feeNoteElement) {
    if (deliveryFee === 0) {
      feeNoteElement.textContent = "FREE Delivery Unlocked!";
      feeNoteElement.className = "free-delivery-badge";
    } else {
      feeNoteElement.textContent = "₹3 per extra km beyond 5 km";
      feeNoteElement.className = "delivery-fee-note";
    }
  }

  if (checkoutButton) { checkoutButton.classList.remove("is-hidden"); }
}

// Called when the distance dropdown changes.
function handleDistanceChange(distanceSelectElement) {
  writeSelectedDistance(parseFloat(distanceSelectElement.value));
  refreshAllCartDisplays();
}

// Shows the checkout form (hides the checkout button).
function showCheckoutForm() {
  const checkoutForm = document.getElementById("checkoutForm");
  const checkoutButton = document.getElementById("checkoutStartButton");
  if (checkoutForm) {
    checkoutForm.classList.remove("is-hidden");
  }
  if (checkoutButton) {
    checkoutButton.classList.add("is-hidden");
  }
}

// Runs when the customer submits the checkout form.
function handleCheckoutSubmit(checkoutFormElement) {
  // Stop the browser from reloading the page.
  checkoutFormElement.preventDefault();

  // 1. Read everything the customer typed.
  const customerName = document.getElementById("checkoutName").value.trim();
  const customerPhone = document.getElementById("checkoutPhone").value.trim();
  const customerAddress = document.getElementById("checkoutAddress").value.trim();
  const customerNote = document.getElementById("checkoutNote").value.trim();
  const paymentMethod = document.getElementById("checkoutPayment").value;

  // 2. Simple validation with friendly messages.
  const errorBoxElement = document.getElementById("checkoutErrorBox");
  if (customerName === "" || customerPhone === "" || customerAddress === "") {
    if (errorBoxElement) {
      errorBoxElement.textContent = "Please fill in your name, phone number and address.";
      errorBoxElement.classList.remove("is-hidden");
    }
    return;
  }
  if (customerPhone.length < 10) {
    if (errorBoxElement) {
      errorBoxElement.textContent = "Please enter a valid 10-digit phone number.";
      errorBoxElement.classList.remove("is-hidden");
    }
    return;
  }
  if (errorBoxElement) {
    errorBoxElement.classList.add("is-hidden");
  }

  // 3. Build the order object with all the money math.
  const distanceKm = readSelectedDistance();
  const deliveryFee = calculateDeliveryFee(distanceKm);
  const subtotal = calculateCartSubtotal();
  const cartItems = readCartItems();
  const grandTotal = subtotal + deliveryFee;

  // 4. Create a unique order ID by reading the existing orders.
  const newOrderId = "ATB-" + Date.now().toString().slice(-5);


  const newOrder = {
    orderId: newOrderId,
    customerName: customerName,
    customerEmail: getSignedInEmail(),
    phone: customerPhone,
    address: customerAddress,
    note: customerNote,
    distanceKm: distanceKm,
    paymentMethod: paymentMethod,
    items: cartItems,
    subtotal: subtotal,
    deliveryFee: deliveryFee,
    discountApplied: false,   // admin can grant the ₹200 discount later
    discountAmount: 0,
    total: grandTotal,
    status: "Order Placed",
    createdAt: new Date().toISOString()
  };

  // 5. Save the order, clear the cart, and send them to tracking.
  firebaseDb.collection(ORDERS_COLLECTION_NAME).doc(newOrderId).set(newOrder)
  .then(function () {
    clearCart();
    closeCartDrawer();
    window.location.href = "track.html?id=" + newOrderId;
  })
  .catch(function (error) {
    alert("Could not save order to Firebase: " + error.message);
  });

}

/* =============================================================
   PART 7: PAGE SETUPS
   -------------------------------------------------------------
   Each function below checks "does this page have the elements
   for it?" before running. That is why shared app.js never
   throws errors on pages that don't need it.
   ============================================================= */

// ---------- NAVBAR (every page that has one) ----------
function setupNavbar() {
  updateNavbarCartCount();
  const cartOpenButton = document.getElementById("navbarCartButton");
  if (cartOpenButton) {
    cartOpenButton.addEventListener("click", openCartDrawer);
  }
  const closeButtons = document.querySelectorAll("[data-close-cart]");
  for (let index = 0; index < closeButtons.length; index = index + 1) {
    closeButtons[index].addEventListener("click", closeCartDrawer);
  }
  const distanceSelectElement = document.getElementById("cartDistanceSelect");
  if (distanceSelectElement) {
    distanceSelectElement.addEventListener("change", function () {
      handleDistanceChange(distanceSelectElement);
    });
  }
  const checkoutStartButton = document.getElementById("checkoutStartButton");
  if (checkoutStartButton) {
    checkoutStartButton.addEventListener("click", showCheckoutForm);
  }
  const checkoutFormElement = document.getElementById("checkoutFormElement");
  if (checkoutFormElement) {
    checkoutFormElement.addEventListener("submit", handleCheckoutSubmit);
  }

  // Show Log In / Log Out depending on whether someone is signed in.
  const loginLink = document.getElementById("navbarLoginLink");
  const logoutLink = document.getElementById("navbarLogoutLink");
  const signedInRole = getSignedInRole();
  if (loginLink && logoutLink) {
    if (signedInRole === null) {
      loginLink.classList.remove("is-hidden");
      logoutLink.classList.add("is-hidden");
    } else {
      loginLink.classList.add("is-hidden");
      logoutLink.classList.remove("is-hidden");
    }
    logoutLink.addEventListener("click", function (clickEvent) {
      clickEvent.preventDefault();
      logOut();
    });
  }
}

// ---------- HOME PAGE (index.html) ----------
// Shows 4 bestseller cards picked from the menu by id.
const BESTSELLER_ITEM_IDS = ["masala-dosa", "paneer-butter-masala", "chole-bhature", "gulab-jamun"];

function setupHomePage() {
  const bestsellerGrid = document.getElementById("bestsellerGrid");
  if (bestsellerGrid === null) {
    return;
  }
  DB.loadMenu(function (menuItems) {
    let bestsellerHtml = "";
    for (let index = 0; index < BESTSELLER_ITEM_IDS.length; index = index + 1) {
      const wantedId = BESTSELLER_ITEM_IDS[index];
      for (let menuIndex = 0; menuIndex < menuItems.length; menuIndex = menuIndex + 1) {
        if (menuItems[menuIndex].id === wantedId) {
          bestsellerHtml = bestsellerHtml + buildMenuCardHtml(menuItems[menuIndex]);
        }
      }
    }
    bestsellerGrid.innerHTML = bestsellerHtml;
  });
}

// ---------- MENU PAGE (menu.html) ----------
// Category tabs + live search + veg-only filter + add to cart.
let currentPageCategory = "All";   // which tab is active right now
let currentSearchText = "";        // what the user typed in the search box
let showOnlyVeg = false;           // is the veg filter switched on?

function setupMenuPage() {
  const menuGrid = document.getElementById("menuGrid");
  if (menuGrid === null) {
    return;
  }

  // Fill the tab row with buttons (All + the 4 categories).
  const tabRow = document.getElementById("categoryTabRow");
  const tabNames = ["All"].concat(MENU_CATEGORY_ORDER);
  let tabHtml = "";
  for (let index = 0; index < tabNames.length; index = index + 1) {
    const tabName = tabNames[index];
    let activeClass = "";
    if (tabName === currentPageCategory) {
      activeClass = " active";
    }
    tabHtml = tabHtml +
      '<button class="category-tab' + activeClass + '" ' +
      'onclick="handleCategoryTabClick(\'' + tabName + '\')">' +
      tabName + "</button>";
  }
  tabRow.innerHTML = tabHtml;

  // Connect the search box and the veg checkbox.
  const searchBox = document.getElementById("menuSearchInput");
  if (searchBox) {
    searchBox.addEventListener("input", function () {
      currentSearchText = searchBox.value.toLowerCase();
      renderMenuGrid();
    });
  }
  const vegCheckbox = document.getElementById("vegOnlyCheckbox");
  if (vegCheckbox) {
    vegCheckbox.addEventListener("change", function () {
      showOnlyVeg = vegCheckbox.checked;
      renderMenuGrid();
    });
  }

  renderMenuGrid();
}

// Runs when a category tab is clicked.
function handleCategoryTabClick(clickedCategory) {
  currentPageCategory = clickedCategory;
  setupMenuPage(); // redraws the tabs (to move the highlight) and the grid
}

// Draws the menu grid using the current tab, search and veg filter.
function renderMenuGrid() {
  const menuGrid = document.getElementById("menuGrid");
  if (menuGrid === null) { return; }

  DB.loadMenu(function (menuItems) {
    const sortedMenu = sortMenuByCategory(menuItems);
    let visibleCount = 0;
    let gridHtml = "";

    for (let index = 0; index < sortedMenu.length; index = index + 1) {
      const item = sortedMenu[index];

      // Rule 1: skip items from a different category tab.
      if (currentPageCategory !== "All" && item.category !== currentPageCategory) {
        continue;
      }
      // Rule 2: skip items that do not match the search text.
      if (currentSearchText !== "" && item.name.toLowerCase().indexOf(currentSearchText) === -1) {
        continue;
      }
      // Rule 3: skip non-veg items when the veg filter is on.
      if (showOnlyVeg === true && item.isVeg === false) {
        continue;
      }

      gridHtml = gridHtml + buildMenuCardHtml(item);
      visibleCount = visibleCount + 1;
    }

    if (visibleCount === 0) {
      menuGrid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
        "No dishes match your search. Try a different word or category.</div>";
    } else {
      menuGrid.innerHTML = gridHtml;
    }
  });
}

// ---------- TRACK PAGE (track.html) ----------
// Looks up an order by ID and shows a live 4-step progress bar.
function setupTrackPage() {
  const lookupForm = document.getElementById("trackLookupForm");
  if (lookupForm === null) {
    return;
  }

  // If the URL already has ?id=ATB-XXXX, show it in the box.
  const urlParameters = new URLSearchParams(window.location.search);
  const orderIdFromUrl = urlParameters.get("id");
  const trackInput = document.getElementById("trackOrderIdInput");
  if (orderIdFromUrl && trackInput) {
    trackInput.value = orderIdFromUrl;
  }

  // Live updates: redraw the tracking card whenever orders change.
  DB.watchOrders(function (allOrders) {
    const idToLookUp = trackInput ? trackInput.value.trim().toUpperCase() : orderIdFromUrl;
    renderTrackCard(allOrders, idToLookUp);
  });

  lookupForm.addEventListener("submit", function (submitEvent) {
    submitEvent.preventDefault();
    const typedId = trackInput.value.trim().toUpperCase();
    DB.loadOrders(function (allOrders) {
      renderTrackCard(allOrders, typedId);
    });
  });
}

// Draws the tracking card for one order (or a "not found" message).
function renderTrackCard(allOrders, wantedOrderId) {
  const cardContainer = document.getElementById("trackResultContainer");
  if (cardContainer === null || wantedOrderId === "" || wantedOrderId === null) {
    if (cardContainer) { cardContainer.innerHTML = ""; }
    return;
  }

  const foundOrder = findOrderById(allOrders, wantedOrderId);
  if (foundOrder === null) {
    cardContainer.innerHTML =
      '<div class="empty-state">No order found with ID <strong>' + wantedOrderId +
      "</strong>. Please check the ID and try again.</div>";
    return;
  }

  // Build the 4 steps, marking the finished ones in green.
  const currentStepIndex = TRACKING_STEP_NAMES.indexOf(foundOrder.status);
  let stepsHtml = '<div class="tracking-steps">';
  for (let index = 0; index < TRACKING_STEP_NAMES.length; index = index + 1) {
    const stepName = TRACKING_STEP_NAMES[index];
    let doneClass = "";
    if (index <= currentStepIndex) {
      doneClass = " done";
    }
    const circleContent = index < currentStepIndex ? "✓" : String(index + 1);
    stepsHtml = stepsHtml +
      '<div class="tracking-step' + doneClass + '">' +
      '<div class="step-circle">' + circleContent + "</div>" +
      stepName +
      "</div>";
  }
  stepsHtml = stepsHtml + "</div>";

  // List the ordered items.
  let itemsHtml = "";
  for (let index = 0; index < foundOrder.items.length; index = index + 1) {
    const item = foundOrder.items[index];
    itemsHtml = itemsHtml +
      '<div class="bill-item-row">' +
      '<span class="bill-item-name">' + item.quantity + " × " + item.name + "</span>" +
      '<span>' + formatRupees(item.price * item.quantity) + "</span>" +
      "</div>";
  }

  // The green discount row, only when the admin granted it.
  let discountHtml = "";
  if (foundOrder.discountApplied === true) {
    discountHtml =
      '<div class="discount-row"><span>Special Admin Discount</span><span>-₹200</span></div>';
  }

  const cardHtml =
    '<div class="track-card">' +
    '<div class="track-order-title">' +
    "<div>" +
    '<h2 class="section-title">Order ' + foundOrder.orderId + "</h2>" +
    '<p class="section-subtitle">Hi ' + foundOrder.customerName + ", here is your live status.</p>" +
    "</div>" +
    '<span class="' + getStatusPillClass(foundOrder.status) + '">' + foundOrder.status + "</span>" +
    "</div>" +
    stepsHtml +
    "<hr class=\"receipt-divider\">" +
    itemsHtml +
    '<div class="bill-item-row"><span>Subtotal</span><span>' + formatRupees(foundOrder.subtotal) + "</span></div>" +
    '<div class="bill-item-row"><span>Delivery (' + foundOrder.distanceKm + ' km)</span><span>' +
    (foundOrder.deliveryFee === 0 ? "FREE" : formatRupees(foundOrder.deliveryFee)) + "</span></div>" +
    discountHtml +
    '<div class="bill-total-row"><span>Total</span><span>' + formatRupees(foundOrder.total) + "</span></div>" +
    '<div class="bill-actions">' +
    '<a class="btn btn-outline" href="bill.html?id=' + foundOrder.orderId + '">View Online Bill</a>' +
    "</div>" +
    "</div>";

  cardContainer.innerHTML = cardHtml;
}

// ---------- LOGIN PAGE (login.html) ----------
function setupLoginPage() {
  const loginCard = document.getElementById("loginCard");
  if (loginCard === null) {
    return;
  }

  // The 3 tabs switch which form is visible.
  const tabButtons = document.querySelectorAll(".login-tab");
  for (let index = 0; index < tabButtons.length; index = index + 1) {
    tabButtons[index].addEventListener("click", function () {
      const clickedRole = tabButtons[index].getAttribute("data-role");

      // Move the highlighted tab.
      for (let other = 0; other < tabButtons.length; other = other + 1) {
        tabButtons[other].classList.remove("active");
      }
      tabButtons[index].classList.add("active");

      // Show the matching form and hide the other two.
      const allForms = document.querySelectorAll(".login-form-panel");
      for (let formIndex = 0; formIndex < allForms.length; formIndex = formIndex + 1) {
        if (allForms[formIndex].getAttribute("data-role") === clickedRole) {
          allForms[formIndex].classList.remove("is-hidden");
        } else {
          allForms[formIndex].classList.add("is-hidden");
        }
      }
    });
  }

  // Demo pre-fill buttons.
  connectDemoPrefill("prefillAdminButton", "adminEmailInput", "adminPasswordInput", ADMIN_EMAIL, ADMIN_PASSWORD);
  connectDemoPrefill("prefillDeliveryButton", "deliveryEmailInput", "deliveryPasswordInput", DELIVERY_EMAIL, DELIVERY_PASSWORD);

  // Connect all 3 login forms.
  connectLoginForm("customerLoginForm", validateCustomerLogin);
  connectLoginForm("adminLoginForm", validateAdminLogin);
  connectLoginForm("deliveryLoginForm", validateDeliveryLogin);
}

// Helper: wires a "Use demo credentials" button to pre-fill a form.
function connectDemoPrefill(buttonId, emailInputId, passwordInputId, email, password) {
  const button = document.getElementById(buttonId);
  if (button) {
    button.addEventListener("click", function () {
      const emailInput = document.getElementById(emailInputId);
      const passwordInput = document.getElementById(passwordInputId);
      if (emailInput) { emailInput.value = email; }
      if (passwordInput) { passwordInput.value = password; }
    });
  }
}

// Helper: connects one login form to its validation function.
function connectLoginForm(formId, validationFunction) {
  const formElement = document.getElementById(formId);
  if (formElement) {
    formElement.addEventListener("submit", function (submitEvent) {
      submitEvent.preventDefault();
      validationFunction();
    });
  }
}

// Reads email+password from inputs and shows an error if wrong.
function showLoginError(errorBoxId, messageText) {
  const errorBox = document.getElementById(errorBoxId);
  if (errorBox) {
    errorBox.textContent = messageText;
    errorBox.classList.remove("is-hidden");
  }
}

// Customer login: any email and any password of 6+ characters works.
function validateCustomerLogin() {
  const emailInput = document.getElementById("customerEmailInput");
  const passwordInput = document.getElementById("customerPasswordInput");
  const email = emailInput ? emailInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (email === "" || password.length < 6) {
    showLoginError("customerErrorBox", "Please enter an email and a password of at least 6 characters.");
    return;
  }
  saveSignedInRole("customer");
   saveSignedInEmail(email);
  window.location.href = "index.html";
}

// Admin login: checks against the fixed demo admin account.
function validateAdminLogin() {
  const emailInput = document.getElementById("adminEmailInput");
  const passwordInput = document.getElementById("adminPasswordInput");
  const email = emailInput ? emailInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    showLoginError("adminErrorBox", "Wrong admin email or password. Try the demo credentials below.");
    return;
  }
  saveSignedInRole("admin");
  window.location.href = "/akhilesh-tadka-brew/admin.html";

}

// Delivery login: checks against the fixed demo delivery account.
function validateDeliveryLogin() {
  const emailInput = document.getElementById("deliveryEmailInput");
  const passwordInput = document.getElementById("deliveryPasswordInput");
  const email = emailInput ? emailInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (email !== DELIVERY_EMAIL || password !== DELIVERY_PASSWORD) {
    showLoginError("deliveryErrorBox", "Wrong delivery email or password. Try the demo credentials below.");
    return;
  }
  saveSignedInRole("delivery");
  window.location.href = "/akhilesh-tadka-brew/delivery.html";

}

// ---------- AUTH GUARDS (admin.html and delivery.html) ----------
// If the wrong person (or nobody) opens these pages, they are
// instantly sent to the login page.
function guardAdminPage() {
  if (getSignedInRole() !== "admin") {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

function guardDeliveryPage() {
  if (getSignedInRole() !== "delivery") {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

// ---------- ADMIN DASHBOARD (admin.html) ----------
function setupAdminPage() {
  const adminRoot = document.getElementById("adminRoot");
  if (adminRoot === null) {
    return;
  }
  if (guardAdminPage() === false) {
    return; // page is redirecting to login, stop here
  }

  // Live updates: this callback re-runs every time orders change,
  // on this tab or any other device.
  DB.watchOrders(function (allOrders) {
    renderAdminOrdersTable(allOrders);
    renderAdminDiscountBanner();
    renderMenuManagerTable();
  });
}

// Draws the "Today's ₹200 Discounts Used: X / 2" banner.
const MAX_DISCOUNTS_PER_DAY = 2;

function renderAdminDiscountBanner() {
  const bannerElement = document.getElementById("adminDiscountBanner");
  if (bannerElement === null) {
    return;
  }
  const usedToday = DB.getDiscountCounter();
  bannerElement.textContent =
    "Today's ₹200 Discounts Used: " + usedToday + " / " + MAX_DISCOUNTS_PER_DAY;
}

// Draws the live orders table with all admin action buttons.
function renderAdminOrdersTable(allOrders) {
  const tableBody = document.getElementById("adminOrdersTableBody");
  if (tableBody === null) {
    return;
  }

  // Newest orders first.
  const sortedOrders = allOrders.slice().reverse();

  if (sortedOrders.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="7" class="muted">No orders yet. Orders placed from the menu will appear here instantly.</td></tr>';
    return;
  }

  const usedToday = DB.getDiscountCounter();
  let tableRowsHtml = "";

  for (let index = 0; index < sortedOrders.length; index = index + 1) {
    const order = sortedOrders[index];

    // Decide which action buttons this order should show.
    let actionButtonsHtml = "";

    // The ₹200 discount button: only if subtotal > ₹2,500, the
    // discount was not used yet, and fewer than 2 used today.
    const canGrantDiscount =
      order.subtotal > 2500 &&
      order.discountApplied === false &&
      usedToday < MAX_DISCOUNTS_PER_DAY;
    if (canGrantDiscount) {
      actionButtonsHtml = actionButtonsHtml +
        '<button class="btn btn-success btn-small" onclick="grantDiscountToOrder(\'' + order.orderId + '\')">Grant ₹200 Discount</button> ';
    }

    // Status buttons follow the fixed chain:
    // Order Placed -> Preparing -> Out for Delivery -> Delivered.
    if (order.status === "Order Placed") {
      actionButtonsHtml = actionButtonsHtml +
        '<button class="btn btn-primary btn-small" onclick="updateOrderStatus(\'' + order.orderId + '\', \'Preparing\')">Start Preparing</button>';
    } else if (order.status === "Preparing") {
      actionButtonsHtml = actionButtonsHtml +
        '<button class="btn btn-primary btn-small" onclick="updateOrderStatus(\'' + order.orderId + '\', \'Out for Delivery\')">Mark Out for Delivery</button>';
    } else if (order.status === "Out for Delivery") {
      actionButtonsHtml = actionButtonsHtml +
        '<button class="btn btn-success btn-small" onclick="updateOrderStatus(\'' + order.orderId + '\', \'Delivered\')">Mark Delivered</button>';
    } else {
      actionButtonsHtml = actionButtonsHtml + '<span class="muted">Completed ✓</span>';
    }

    tableRowsHtml = tableRowsHtml +
      "<tr>" +
      "<td><strong>" + order.orderId + "</strong><br><span class=\"muted\">" + order.customerName + "</span></td>" +
      "<td>" + order.items.length + " items<br><span class=\"muted\">" + formatRupees(order.subtotal) + " subtotal</span></td>" +
      "<td>" + formatRupees(order.total) + (order.discountApplied ? '<br><span class="muted">includes -₹200</span>' : "") + "</td>" +
      "<td>" + order.distanceKm + " km</td>" +
      "<td>" + order.paymentMethod + "</td>" +
      "<td><span class=\"" + getStatusPillClass(order.status) + '">' + order.status + "</span></td>" +
      '<td><div class="table-actions">' + actionButtonsHtml +
      '<a class="btn btn-outline btn-small" href="bill.html?id=' + order.orderId + '">Bill</a>' +
      "</div></td>" +
      "</tr>";
  }

  tableBody.innerHTML = tableRowsHtml;
}

// Gives the ₹200 admin discount to one order and saves it.
function grantDiscountToOrder(orderId) {
  DB.loadOrders(function (allOrders) {
    const order = findOrderById(allOrders, orderId);
    if (order === null) { return; }

    // Safety checks (the same rules as the button visibility).
    if (order.subtotal <= 2500 || order.discountApplied === true) { return; }
    if (DB.getDiscountCounter() >= MAX_DISCOUNTS_PER_DAY) { return; }

    order.discountApplied = true;
    order.discountAmount = 200;
    order.total = order.subtotal + order.deliveryFee - 200;
    DB.saveOrder(order);
    DB.increaseDiscountCounter();
    showToastMessage("₹200 discount applied to " + orderId);
    // The live watchers redraw everything automatically.
  });
}

// Moves an order to the next status (used by the status buttons).
function updateOrderStatus(orderId, newStatus) {
  DB.loadOrders(function (allOrders) {
    const order = findOrderById(allOrders, orderId);
    if (order === null) { return; }
    order.status = newStatus;
    DB.saveOrder(order);
    showToastMessage(orderId + " is now: " + newStatus);
  });
}

// Downloads every order as a CSV spreadsheet file.
function exportOrdersToCsv() {
  DB.loadOrders(function (allOrders) {
    // The first line of a CSV names the columns.
    const csvLines = ["Order ID,Customer,Phone,Address,Items,Subtotal,Delivery Fee,Discount,Total,Distance (km),Payment,Status,Date"];

    for (let index = 0; index < allOrders.length; index = index + 1) {
      const order = allOrders[index];

      // Put all item names in one cell like "2x Dosa; 1x Roti".
      let itemsText = "";
      for (let itemIndex = 0; itemIndex < order.items.length; itemIndex = itemIndex + 1) {
        const item = order.items[itemIndex];
        if (itemIndex > 0) { itemsText = itemsText + "; "; }
        itemsText = itemsText + item.quantity + "x " + item.name;
      }

      // Wrap text fields in quotes so commas inside them are safe.
      const line = [
        order.orderId,
        '"' + order.customerName + '"',
        '"' + order.phone + '"',
        '"' + order.address + '"',
        '"' + itemsText + '"',
        order.subtotal,
        order.deliveryFee,
        order.discountAmount,
        order.total,
        order.distanceKm,
        order.paymentMethod,
        order.status,
        order.createdAt.slice(0, 10)
      ].join(",");
      csvLines.push(line);
    }

    // Turn the lines into a file and let the browser download it.
    const csvText = csvLines.join("\n");
    const blob = new Blob([csvText], { type: "text/csv" });
    const downloadLink = document.createElement("a");
    downloadLink.href = URL.createObjectURL(blob);
    downloadLink.download = "akhilesh-tadka-orders.csv";
    downloadLink.click();
    showToastMessage("CSV file downloaded");
  });
}

// ---------- MENU MANAGER (inside admin.html) ----------
// Lets the admin add, edit, delete and toggle availability.
let editingMenuItemId = null; // which item is being edited right now

function renderMenuManagerTable() {
  const menuTableBody = document.getElementById("menuManagerTableBody");
  if (menuTableBody === null) {
    return;
  }

  DB.loadMenu(function (menuItems) {
    if (menuItems.length === 0) {
      menuTableBody.innerHTML =
        '<tr><td colspan="5" class="muted">No menu items. Add your first dish using the form above.</td></tr>';
      return;
    }

    const sortedMenu = sortMenuByCategory(menuItems);
    let rowsHtml = "";
    for (let index = 0; index < sortedMenu.length; index = index + 1) {
      const item = sortedMenu[index];

      // The green/grey availability toggle button.
      let availabilityButtonHtml = "";
      if (item.available === true) {
        availabilityButtonHtml =
          '<button class="btn btn-outline btn-small" onclick="toggleMenuItemAvailability(\'' + item.id + '\')">Available ✓</button>';
      } else {
        availabilityButtonHtml =
          '<button class="btn btn-danger btn-small" onclick="toggleMenuItemAvailability(\'' + item.id + '\')">Not Available</button>';
      }

      rowsHtml = rowsHtml +
        "<tr>" +
        '<td><img class="menu-thumb" src="' + item.image + '" alt="' + item.name + '" onerror="handleBrokenImage(this)"></td>' +
        "<td><strong>" + item.name + "</strong><br><span class=\"muted\">" + item.description + "</span></td>" +
        "<td>" + item.category + "</td>" +
        "<td>" + formatRupees(item.price) + "</td>" +
        '<td><div class="table-actions">' +
        availabilityButtonHtml +
        '<button class="btn btn-outline btn-small" onclick="startEditingMenuItem(\'' + item.id + '\')">Edit</button>' +
        '<button class="btn btn-danger btn-small" onclick="deleteMenuItem(\'' + item.id + '\')">Delete</button>' +
        "</div></td>" +
        "</tr>";
    }
    menuTableBody.innerHTML = rowsHtml;
  });
}

// Flips an item between Available and Not Available.
function toggleMenuItemAvailability(itemId) {
  DB.loadMenu(function (menuItems) {
    for (let index = 0; index < menuItems.length; index = index + 1) {
      if (menuItems[index].id === itemId) {
        menuItems[index].available = !menuItems[index].available;
      }
    }
    DB.saveMenu(menuItems);
    showToastMessage("Availability updated");
  });
}

// Fills the form with an item's details so it can be edited.
function startEditingMenuItem(itemId) {
  DB.loadMenu(function (menuItems) {
    for (let index = 0; index < menuItems.length; index = index + 1) {
      if (menuItems[index].id === itemId) {
        editingMenuItemId = itemId;
        document.getElementById("menuFormName").value = menuItems[index].name;
        document.getElementById("menuFormPrice").value = menuItems[index].price;
        document.getElementById("menuFormCategory").value = menuItems[index].category;
        document.getElementById("menuFormDescription").value = menuItems[index].description;
        document.getElementById("menuFormSubmitButton").textContent = "Save Changes";
        showToastMessage("Editing: " + menuItems[index].name);
      }
    }
  });
}

// Deletes an item after asking the admin to confirm.
function deleteMenuItem(itemId) {
  const isConfirmed = window.confirm("Delete this menu item permanently?");
  if (isConfirmed === false) { return; }

  DB.loadMenu(function (menuItems) {
    const remainingItems = [];
    for (let index = 0; index < menuItems.length; index = index + 1) {
      if (menuItems[index].id !== itemId) {
        remainingItems.push(menuItems[index]);
      }
    }
    DB.saveMenu(remainingItems);
    showToastMessage("Item deleted");
  });
}

// Adds a new item or saves edits to an existing one.
function handleMenuFormSubmit(submitEvent) {
  submitEvent.preventDefault();

  const itemName = document.getElementById("menuFormName").value.trim();
  const itemPrice = parseFloat(document.getElementById("menuFormPrice").value);
  const itemCategory = document.getElementById("menuFormCategory").value;
  const itemDescription = document.getElementById("menuFormDescription").value.trim();
  const itemImage = document.getElementById("menuFormImage").value.trim();

  if (itemName === "" || isNaN(itemPrice) || itemPrice <= 0) {
    showToastMessage("Please enter a name and a valid price");
    return;
  }

  DB.loadMenu(function (menuItems) {
    if (editingMenuItemId !== null) {
      // UPDATE: find the item and change its fields.
      for (let index = 0; index < menuItems.length; index = index + 1) {
        if (menuItems[index].id === editingMenuItemId) {
          menuItems[index].name = itemName;
          menuItems[index].price = itemPrice;
          menuItems[index].category = itemCategory;
          menuItems[index].description = itemDescription;
          if (itemImage !== "") {
            menuItems[index].image = itemImage;
          }
        }
      }
      editingMenuItemId = null;
      showToastMessage("Menu item updated");
    } else {
      // CREATE: build a brand new item with a safe unique id.
      const newId = itemName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
      const fallbackImage = "https://images.pexels.com/photos/10508207/pexels-photo-10508207.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
      menuItems.push({
        id: newId,
        name: itemName,
        category: itemCategory,
        price: itemPrice,
        isVeg: true,
        available: true,
        description: itemDescription === "" ? "Freshly made at Akhilesh Tadka & Brew." : itemDescription,
        image: itemImage === "" ? fallbackImage : itemImage
      });
      showToastMessage("New item added to the menu");
    }

    DB.saveMenu(menuItems);

    // Reset the form for the next entry.
    document.getElementById("menuManagerForm").reset();
    document.getElementById("menuFormSubmitButton").textContent = "Add Menu Item";
  });
}

// ---------- DELIVERY BOY PAGE (delivery.html) ----------
function setupDeliveryPage() {
  const deliveryRoot = document.getElementById("deliveryRoot");
  if (deliveryRoot === null) {
    return;
  }
  if (guardDeliveryPage() === false) {
    return; // redirecting to login
  }

  // Live updates: new orders appear here without refreshing.
  DB.watchOrders(function (allOrders) {
    renderDeliveryOrders(allOrders);
  });
}

// Draws the delivery boy's cards: one per out-for-delivery order.
function renderDeliveryOrders(allOrders) {
  const listContainer = document.getElementById("deliveryOrdersList");
  const emptyMessage = document.getElementById("deliveryEmptyMessage");
  if (listContainer === null) {
    return;
  }

  // The delivery boy sees orders that are out for delivery,
  // plus preparing ones (so he knows what is coming next).
  const activeOrders = [];
  for (let index = 0; index < allOrders.length; index = index + 1) {
    const order = allOrders[index];
    if (order.status === "Out for Delivery" || order.status === "Preparing") {
      activeOrders.push(order);
    }
  }

  if (activeOrders.length === 0) {
    listContainer.innerHTML = "";
    if (emptyMessage) { emptyMessage.classList.remove("is-hidden"); }
    return;
  }
  if (emptyMessage) { emptyMessage.classList.add("is-hidden"); }

  let cardsHtml = "";
  for (let index = 0; index < activeOrders.length; index = index + 1) {
    const order = activeOrders[index];

    // The COD amount is only shown for Cash on Delivery orders.
    let codBlockHtml = "";
    if (order.paymentMethod === "COD") {
      codBlockHtml =
        '<div style="margin-top: 8px;"><span class="muted">Collect from customer:</span><br>' +
        '<span class="cod-amount">' + formatRupees(order.total) + "</span></div>";
    } else {
      codBlockHtml =
        '<div style="margin-top: 8px;"><span class="muted">Payment: ' + order.paymentMethod + " (Already Paid ✓)</span></div>";
    }

    // "Mark Delivered" only makes sense when it is already out.
    let deliveredButtonHtml = "";
    if (order.status === "Out for Delivery") {
      deliveredButtonHtml =
        '<button class="btn btn-success" onclick="updateOrderStatus(\'' + order.orderId + '\', \'Delivered\')">Mark Delivered</button>';
    } else {
      deliveredButtonHtml = '<span class="muted">Kitchen is still preparing this order.</span>';
    }

    cardsHtml = cardsHtml +
      '<div class="delivery-order-card">' +
      "<div>" +
      '<h3>' + order.orderId + " — " + order.customerName + '</h3>' +
      '<span class="' + getStatusPillClass(order.status) + '">' + order.status + "</span>" +
      '<p style="margin-top: 12px;"><strong>Address:</strong> ' + order.address + "</p>" +
      '<p><strong>Phone:</strong> ' + order.phone + "</p>" +
      '<p><strong>Distance:</strong> ' + order.distanceKm + " km</p>" +
      (order.note === "" ? "" : '<p><strong>Note:</strong> ' + order.note + "</p>") +
      codBlockHtml +
      "</div>" +
      '<div style="display: flex; flex-direction: column; gap: 10px; justify-content: center;">' +
      '<a class="btn btn-outline" href="bill.html?id=' + order.orderId + '">View Online Bill</a>' +
      deliveredButtonHtml +
      "</div>" +
      "</div>";
  }

  listContainer.innerHTML = cardsHtml;
}

// ---------- BILL PAGE (bill.html) ----------
// Reads ?id= from the address bar and draws the designer receipt.
function setupBillPage() {
  const receiptPaper = document.getElementById("receiptPaper");
  if (receiptPaper === null) {
    return;
  }

  const urlParameters = new URLSearchParams(window.location.search);
  const orderIdFromUrl = urlParameters.get("id") || urlParameters.get("orderId");


  if (orderIdFromUrl === null || orderIdFromUrl === "") {
    receiptPaper.innerHTML =
      '<p style="text-align: center;">No order selected. Open a bill from the tracking page.</p>' +
      '<div class="bill-actions"><a class="btn btn-primary" href="track.html">Go to Tracking</a></div>';
    return;
  }

  DB.loadOrders(function (allOrders) {
    renderBill(allOrders, orderIdFromUrl);
  });
}

// Draws the full receipt for one order.
function renderBill(allOrders, wantedOrderId) {
  const receiptPaper = document.getElementById("receiptPaper");
  if (receiptPaper === null) { return; }

  const foundOrder = findOrderById(allOrders, wantedOrderId);
  if (foundOrder === null) {
    receiptPaper.innerHTML =
      '<p style="text-align: center;">Bill not found for <strong>' + wantedOrderId + "</strong>.</p>" +
      '<div class="bill-actions"><a class="btn btn-primary" href="track.html">Go to Tracking</a></div>';
    return;
  }

  // --- The PAID or COD TO COLLECT stamp ---
  let stampHtml = "";
  if (foundOrder.paymentMethod === "COD") {
    stampHtml = '<div class="bill-stamp cod">COD To Collect</div>';
  } else {
    stampHtml = '<div class="bill-stamp">Paid</div>';
  }

  // --- The list of items with dotted leaders ---
  let itemsHtml = "";
  for (let index = 0; index < foundOrder.items.length; index = index + 1) {
    const item = foundOrder.items[index];
    itemsHtml = itemsHtml +
      '<div class="bill-item-row">' +
      '<span><span class="bill-item-name">' + item.name + '</span><br>' +
      '<span class="bill-item-qty">' + item.quantity + " × " + formatRupees(item.price) + "</span></span>" +
      "<span>" + formatRupees(item.price * item.quantity) + "</span>" +
      "</div>";
  }

  // --- The green ₹200 discount row (only when applied) ---
  let discountRowHtml = "";
  if (foundOrder.discountApplied === true) {
    discountRowHtml =
      '<div class="discount-row"><span>Special Admin Discount</span><span>-₹200</span></div>';
  }

  // The barcode number is just the order ID without the dash.
  const barcodeNumber = foundOrder.orderId.replace("-", "");

  receiptPaper.innerHTML =
    '<div class="bill-cafe-name">Akhilesh Tadka <em>&amp;</em> Brew</div>' +
    '<div class="bill-cafe-sub">Indian Cafe &amp; Kitchen — Fresh Breakfast. Warm Rotis. Delivered Hot.</div>' +
    '<hr class="receipt-divider">' +
    '<div class="receipt-meta-row"><span>Bill No:</span><strong>' + foundOrder.orderId + "</strong></div>" +
    '<div class="receipt-meta-row"><span>Date:</span><span>' + foundOrder.createdAt.slice(0, 10) + "</span></div>" +
    '<div class="receipt-meta-row"><span>Customer:</span><span>' + foundOrder.customerName + "</span></div>" +
    '<div class="receipt-meta-row"><span>Payment:</span><span>' + foundOrder.paymentMethod + "</span></div>" +
    '<hr class="receipt-divider">' +
    itemsHtml +
    '<hr class="receipt-divider">' +
    '<div class="receipt-meta-row"><span>Subtotal</span><span>' + formatRupees(foundOrder.subtotal) + "</span></div>" +
    '<div class="receipt-meta-row"><span>Delivery (' + foundOrder.distanceKm + ' km)</span><span>' +
    (foundOrder.deliveryFee === 0 ? "FREE" : formatRupees(foundOrder.deliveryFee)) + "</span></div>" +
    discountRowHtml +
    '<div class="bill-total-row"><span>Total</span><span>' + formatRupees(foundOrder.total) + "</span></div>" +
    stampHtml +
    '<div class="bill-barcode"></div>' +
    '<div class="barcode-number">' + barcodeNumber + "</div>" +
    '<div class="bill-thankyou">Thank you for ordering! Visit again soon. 🍛</div>';
}

// Prints the bill (the browser's print window can also "Save as PDF").
function printBill() {
  window.print();
}

// Copies the bill's web address so it can be shared on WhatsApp etc.
function copyBillLink() {
  navigator.clipboard.writeText(window.location.href).then(function () {
    showToastMessage("Bill link copied!");
  }).catch(function () {
    showToastMessage("Could not copy the link");
  });
}

/* =============================================================
   PART 8: STARTUP — decides which page we are on and runs
   only the setups that page needs.
   ============================================================= */
document.addEventListener("DOMContentLoaded", function () {

  // Every page with a navbar needs this.
  setupNavbar();

  // Home page.
  setupHomePage();

  // Menu page.
  setupMenuPage();

  // Tracking page.
  setupTrackPage();

  // Login page.
  setupLoginPage();

  // Admin dashboard.
  setupAdminPage();

  // Delivery boy page.
  setupDeliveryPage();

  // Bill page.
  setupBillPage();

  // If Firebase is switched on, copy the sample data across once.
  DB.seedIfEmpty();
});

function setupMyOrdersPage() {
  const list = document.getElementById("myOrdersList");
  if (!list) return;

  const email = getSignedInEmail();
  if (!email) {
    list.innerHTML = `<p>Please <a href="login.html">log in</a> to view your past orders.</p>`;
    return;
  }

  if (typeof firebase === "undefined" || !firebase.firestore) {
    list.innerHTML = `<p>Could not connect to database.</p>`;
    return;
  }

  firebase
    .firestore()
    .collection("orders")
    .where("customerEmail", "==", email)
    .get()
    .then((snapshot) => {
      if (snapshot.empty) {
        list.innerHTML = `<p>No orders found for <strong>${email}</strong>.</p>`;
        return;
      }

      const orders = [];
      snapshot.forEach((doc) => orders.push(doc.data()));
      orders.sort((a, b) => (b.orderId || "").localeCompare(a.orderId || ""));

      list.innerHTML = orders
        .map(
          (o) => `
          <div style="background:#fff; border:1px solid #e5d8c8; border-radius:12px; padding:16px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>Order #${o.orderId}</strong>
              <span>${o.status || "Order Placed"}</span>
            </div>
            <p style="margin:8px 0;">Total: <strong>₹${o.total}</strong> • Payment: ${o.paymentMethod}</p>
            <div style="display:flex; gap:12px; margin-top:8px;">
              <a href="track.html?orderId=${encodeURIComponent(o.orderId)}">Track Order</a>
              <a href="bill.html?orderId=${encodeURIComponent(o.orderId)}">View Bill</a>
            </div>
          </div>`
        )
        .join("");
    })
    .catch((err) => {
      console.error("My Orders error:", err);
      list.innerHTML = `<p>Error loading orders: ${err.message}</p>`;
    });
}

document.addEventListener("DOMContentLoaded", setupMyOrdersPage);

