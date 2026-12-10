import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, setDoc, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCBhCdHUw6sYrS1huHq2sVZrMjJEQOQt00',
  authDomain: 'cafeteria-cemaz.firebaseapp.com',
  projectId: 'cafeteria-cemaz',
  storageBucket: 'cafeteria-cemaz.firebasestorage.app',
  messagingSenderId: '37714199338',
  appId: '1:37714199338:web:a7f399386ff59f0bb71453',
  measurementId: 'G-HBH6B9HB6P'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, onAuthStateChanged, query, runTransaction, serverTimestamp, setDoc, signInWithEmailAndPassword, signOut, where };
