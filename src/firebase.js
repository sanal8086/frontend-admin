import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBTtBwclw-Lg_jdcpbArmaAZ2y_DP79n0A",
  authDomain: "hospital-68341.firebaseapp.com",
  projectId: "hospital-68341",
  databaseURL: "https://hospital-68341-default-rtdb.firebaseio.com",
  storageBucket: "hospital-68341.firebasestorage.app",
  messagingSenderId: "319560279456",
  appId: "1:319560279456:web:0932ae61d23f014768f0c5",
  measurementId: "G-Z3F4F0QFRB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getDatabase(app);

export default app;
