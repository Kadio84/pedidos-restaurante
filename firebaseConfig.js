// firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyABCD1234EFGHI5678JKL",
  authDomain: "restaurante-pedidos-6436c.firebaseapp.com",
  projectId: "restaurante-pedidos-6436c",
  storageBucket: "restaurante-pedidos-6436c.appspot.com",
  messagingSenderId: "140030027743",
  appId: "1:140030027743:web:abcd1234efgh5678",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
