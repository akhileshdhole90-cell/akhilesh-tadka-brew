// ---- SWITCH: Firebase is now turned ON ----
const isFirebaseConfigured = true;

// ---- YOUR REAL FIREBASE KEYS ----
const firebaseConfig = {
  apiKey: "AIzaSyDc6iyHc0WZn26HVl8Cg1HHNS5cupgBgjQ",
  authDomain: "akhilesh-tadka-brew.firebaseapp.com",
  projectId: "akhilesh-tadka-brew",
  storageBucket: "akhilesh-tadka-brew.firebasestorage.app",
  messagingSenderId: "13215303227",
  appId: "1:13215303227:web:933958a6f0ac4429a0fe1e",
  measurementId: "G-F3E5MN67G6"
};

let firebaseDb = null;

if (isFirebaseConfigured) {
  document.write('<script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js"><\/script>');
  document.write('<script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js"><\/script>');
  document.write('<script>firebase.initializeApp(firebaseConfig); window.firebaseDb = firebase.firestore();<\/script>');
}
