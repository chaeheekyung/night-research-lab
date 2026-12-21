
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBd4_rv9tO6xiiIh_B0XQkUvRh4RwyKWMs",
  authDomain: "night-research-lab.firebaseapp.com",
  projectId: "night-research-lab",
  storageBucket: "night-research-lab.firebasestorage.app",
  messagingSenderId: "342608578143",
  appId: "1:342608578143:web:e190d158ef4476049ffdea"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
