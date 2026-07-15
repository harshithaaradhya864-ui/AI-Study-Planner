import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { 
  getAuth, 
  GoogleAuthProvider, 
  setPersistence, 
  browserSessionPersistence 
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDzyWkW9yZSHsA-VLW4wS4GDs9PTDQ4Sjc",
  authDomain: "ai-study-planner-ab3e3.firebaseapp.com",
  projectId: "ai-study-planner-ab3e3",
  storageBucket: "ai-study-planner-ab3e3.firebasestorage.app",
  messagingSenderId: "412720930036",
  appId: "1:412720930036:web:c64c22420d0c9bacfe12a1",
  measurementId: "G-CC0Q6N8LD9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore
export const db = getFirestore(app);

// Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// 🔥 SESSION PERSISTENCE (logs out when tab/browser closes)
setPersistence(auth, browserSessionPersistence)
  .then(() => console.log("🔐 Login persistence set → Session Only"))
  .catch((err) => console.error("Persistence Error:", err));
