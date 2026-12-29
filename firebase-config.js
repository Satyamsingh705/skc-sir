import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAWP29bjhI250R1mCjUIRiHBnW_3iwMnyc",
  authDomain: "skc-sir-website.firebaseapp.com",
  databaseURL: "https://skc-sir-website-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "skc-sir-website",
  storageBucket: "skc-sir-website.firebasestorage.app",
  messagingSenderId: "1032362362913",
  appId: "1:1032362362913:web:298c40569a8af805c83b60",
  measurementId: "G-SMJYHGQZHH"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
