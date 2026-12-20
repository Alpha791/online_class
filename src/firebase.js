import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase web configuration is public client configuration, not a server secret.
// Restrict this API key in Google Cloud Console to this project's authorized
// websites and the APIs used by this application.
const firebaseConfig = {
  apiKey: "AIzaSyDauJKRblpE3xx3P7jhzlB6G1EIJsUgz5Q",
  authDomain: "online-class-5b981.firebaseapp.com",
  projectId: "online-class-5b981",
  storageBucket: "online-class-5b981.firebasestorage.app",
  messagingSenderId: "846051827594",
  appId: "1:846051827594:web:90a74e92850dab22c27273",
  measurementId: "G-KWF6C62E9H",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
