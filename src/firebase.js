// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD7cs1AqsQbVpNd78ueMiXykkBGzg0kB_A",
  authDomain: "snusbrothers-c1ee1.firebaseapp.com",
  projectId: "snusbrothers-c1ee1",
  storageBucket: "snusbrothers-c1ee1.appspot.com",
  messagingSenderId: "305541396899",
  appId: "1:305541396899:web:5f6f5e1bd6ac39c0594216"
};

// Init Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app)
