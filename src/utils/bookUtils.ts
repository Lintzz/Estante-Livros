import { Book, BookStatus } from "../types/Book";

export const getBookStatus = (book: Book): BookStatus => {
  if (book.status) return book.status;
  return book.readStatus ? "lido" : "nao_lido";
};