/* =============================================================
   firebase-config.js — This file connects the website to Firebase
   (a free online database) so orders can sync live across devices.

   HOW IT WORKS (read this before editing):
   - Right now `isFirebaseConfigured` is FALSE, so the website uses
     your browser's localStorage instead. Everything works offline
     with ZERO console errors.
   - When you create your own Firebase project and paste your keys
     below, switch the flag to TRUE and every order will sync live
     across all phones and computers using Firestore.

   STEPS TO GO LIVE WITH FIREBASE (optional):
     1. Go to https://console.firebase.google.com and create a project.
     2. Add a Web App, then copy the firebaseConfig values it shows you.
     3. Paste them into the placeholder fields below.
     4. In Firebase Console, create a Firestore database (start mode).
     5. Change `isFirebaseConfigured` from false to true.
   ============================================================= */

// ---- SWITCH: set this to true ONLY after pasting your real keys ----
const isFirebaseConfigured = false;

// ---- PASTE YOUR FIREBASE KEYS HERE (replace the PASTE_... text) ----
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "PASTE_YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "PASTE_YOUR_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID"
};

// ---- This will hold the Firestore connection once it is ready ----
// (app.js checks this variable before talking to the cloud database)
let firebaseDb = null;

// ---- Load the Firebase library files from Google's CDN ----
// These only load when isFirebaseConfigured is true. The special
// "<\/script>" spelling just stops the browser from ending this
// file's script tag too early.
if (isFirebaseConfigured) {
  document.write('<script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js"><\/script>');
  document.write('<script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js"><\/script>');
  document.write('<script>firebase.initializeApp(firebaseConfig); window.firebaseDb = firebase.firestore();<\/script>');
}
