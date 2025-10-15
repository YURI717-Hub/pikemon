import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyAn9cXqx72Yf7tmha_UiOypf7vWIqZ7gHc",
  authDomain: "jogodepikemon.firebaseapp.com",
  databaseURL: "https://jogodepikemon-default-rtdb.firebaseio.com",
  projectId: "jogodepikemon",
  storageBucket: "jogodepikemon.firebasestorage.app",
  messagingSenderId: "857470189893",
  appId: "1:857470189893:web:5ef011fedc0f23f313be2c"
};


const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);