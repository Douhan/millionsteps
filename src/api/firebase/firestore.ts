import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./FirebaseConfig";

export const FirestoreService = {
  collection: (name: string) => collection(db, name),
  getDocs,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  orderBy,
  query,
  limit
};
