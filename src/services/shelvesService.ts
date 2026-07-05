import {
  addDoc,
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import { Shelf } from "../types/Shelf";

export function subscribeToShelves(
  uid: string,
  onChange: (shelves: Shelf[]) => void
): Unsubscribe {
  const shelvesRef = collection(db, "users", uid, "shelves");
  return onSnapshot(shelvesRef, (snapshot) => {
    const shelves: Shelf[] = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      name: (docSnap.data() as { name: string }).name,
    }));
    onChange(shelves);
  });
}

export async function createShelf(uid: string, name: string): Promise<void> {
  const shelvesRef = collection(db, "users", uid, "shelves");
  await addDoc(shelvesRef, { name });
}

export async function updateShelf(uid: string, shelfId: string, newName: string): Promise<void> {
  const shelfRef = doc(db, "users", uid, "shelves", shelfId);
  await updateDoc(shelfRef, { name: newName });
}

export async function deleteShelf(uid: string, shelfId: string): Promise<void> {
  const shelfRef = doc(db, "users", uid, "shelves", shelfId);
  await deleteDoc(shelfRef);
}