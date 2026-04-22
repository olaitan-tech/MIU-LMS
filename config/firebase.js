import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAY_7DL3rfPPvS8RKr52RJeQ443cm12zPs",
  authDomain: "miu-lms.firebaseapp.com",
  projectId: "miu-lms",
  storageBucket: "miu-lms.firebasestorage.app",
  messagingSenderId: "272166866124",
  appId: "1:272166866124:web:1cd7ee419684c4289a0669"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
