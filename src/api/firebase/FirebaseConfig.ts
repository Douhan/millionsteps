// Import the functions you need from the SDKs you need
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBRvwrs8dtQt3eNO_aMRs0SNjugaqY5fH8",
  authDomain: "millionstep.firebaseapp.com",
  projectId: "millionstep",
  storageBucket: "millionstep.firebasestorage.app",
  messagingSenderId: "608911103081",
  appId: "1:608911103081:web:1116c088cd38c2984bfef8",
  measurementId: "G-991SY6WXBV"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
export const db = getFirestore(app);
export const storage = getStorage(app); // Storage ekleniyor