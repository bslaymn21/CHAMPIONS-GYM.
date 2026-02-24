import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
   apiKey: "AIzaSyD5QOtkf5sjzawRoLJfQoBnuRmTWuI8Yv4",
  authDomain: "champions-5387.firebaseapp.com",
  projectId: "champions-5387",
  storageBucket: "champions-5387.firebasestorage.app",
  messagingSenderId: "370512831837",
  appId: "1:370512831837:web:f8c3339b63644ab125f4b4",
  measurementId: "G-3Z065YEMWZ"

};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

if (typeof window !== "undefined") {
  window.firebaseApp = app;
  window.db = db;
  window.auth = auth;
}

console.log("✅ Firebase initialized successfully");