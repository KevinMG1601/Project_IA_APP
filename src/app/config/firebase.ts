import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
// import { getMessaging } from "firebase/messaging"; // actívalo cuando vayas a usar FCM

const firebaseConfig = {
  apiKey: "AIzaSyD3MN15ATDoZo_4cbbOK7CElR4GMg1Ml4Y",
  authDomain: "taksapp-68bfe.firebaseapp.com",
  projectId: "taksapp-68bfe",
  storageBucket: "taksapp-68bfe.firebasestorage.app",
  messagingSenderId: "159332500888",
  appId: "1:159332500888:web:4c5c460a8755d3354117ed",
  measurementId: "G-YNM7DTVCKT"
};

// Validación temprana
for (const [k, v] of Object.entries(firebaseConfig)) {
  if (!v) console.warn(`[firebase] Falta variable de entorno: ${k}`);
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);
// export const messaging = getMessaging(app); // requiere SW + VAPID key, lo vemos luego
