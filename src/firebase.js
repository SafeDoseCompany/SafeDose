import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBBuM28m8SA2XbRAozvulf0gdeywQJBbMY",
  authDomain: "safedose-3a652.firebaseapp.com",
  projectId: "safedose-3a652",
  storageBucket: "safedose-3a652.firebasestorage.app",
  messagingSenderId: "466263127323",
  appId: "1:466263127323:web:f7fb18d06e8d391a950fbe",
  measurementId: "G-4Y4PXMV8PY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Initialize Cloud Firestore
export const db = getFirestore(app);

export default app;
