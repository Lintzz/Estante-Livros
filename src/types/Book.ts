export interface ReadingDate {
  month: number;
  year: number;
}

export type BookStatus = 'lido' | 'nao_lido' | 'abandonado';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  pageCount: number;
  currentPage?: number;
  readStatus?: boolean;
  status?: BookStatus;
  shelfType: string;
  readingDate: ReadingDate | null;
  shelfOrder: number;
  isManual: boolean;
  notes?: string; // <-- Linha nova aqui!
}

export type NewBook = Omit<Book, "id">;