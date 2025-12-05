// firebase-config-example.js
// Add this line at the top
window.__FIREBASE_CONFIG__ = {
  apiKey: "AIzaSyDL_LoJr-hIoYvFzOjvqyVVqTTHmJBhVgs",
  authDomain: "data-storge-3d7b3.firebaseapp.com",
  projectId: "data-storge-3d7b3",
  storageBucket: "data-storge-3d7b3.appspot.com",
  messagingSenderId: "459632651160",
  appId: "1:459632651160:web:649f1dca90fa8204b499ed",
  measurementId: "G-K7PV88VY84"
};

// باقی کوڈ وہی رہے
firebase.initializeApp(window.__FIREBASE_CONFIG__);

const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();