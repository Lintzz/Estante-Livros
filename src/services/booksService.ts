import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import { Book, NewBook } from "../types/Book";

export function subscribeToBooks(
  uid: string,
  onChange: (books: Book[]) => void
): Unsubscribe {
  const booksRef = collection(db, "users", uid, "books");
  const q = query(booksRef, orderBy("shelfOrder", "asc"));

  return onSnapshot(q, (snapshot) => {
    const books: Book[] = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<Book, "id">),
    }));
    onChange(books);
  });
}

export async function addBook(uid: string, book: NewBook): Promise<void> {
  const booksRef = collection(db, "users", uid, "books");
  await addDoc(booksRef, book);
}

export async function updateBook(
  uid: string,
  bookId: string,
  data: Partial<Omit<Book, "id">>
): Promise<void> {
  const bookRef = doc(db, "users", uid, "books", bookId);
  await updateDoc(bookRef, data);
}

export async function deleteBook(uid: string, bookId: string): Promise<void> {
  const bookRef = doc(db, "users", uid, "books", bookId);
  await deleteDoc(bookRef);
}

export async function reorderBooks(
  uid: string,
  orderedBooks: Book[]
): Promise<void> {
  const batch = writeBatch(db);
  orderedBooks.forEach((book, index) => {
    const bookRef = doc(db, "users", uid, "books", book.id);
    batch.update(bookRef, { shelfOrder: index });
  });
  await batch.commit();
}