export interface OpenLibraryDoc {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
}

export interface OpenLibrarySearchResponse {
  numFound: number;
  docs: OpenLibraryDoc[];
}

// Formato normalizado usado no resto do app
export interface BookSearchResult {
  externalId: string;
  title: string;
  author: string;
  coverUrl: string;
  pageCount: number;
}