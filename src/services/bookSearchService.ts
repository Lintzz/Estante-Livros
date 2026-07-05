import { BookSearchResult } from "../types/bookSearch";

const searchCache: Record<string, BookSearchResult[]> = {};

export async function searchBooks(queryText: string): Promise<BookSearchResult[]> {
  const trimmed = queryText.trim().toLowerCase();
  if (trimmed.length === 0) return [];
  
  if (searchCache[trimmed]) return searchCache[trimmed];

  let results: BookSearchResult[] = [];
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const keyParam = apiKey ? `&key=${apiKey}` : '';

  try {
    const googleUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(trimmed)}&maxResults=10${keyParam}`;
    const googleRes = await fetch(googleUrl);
    
    if (googleRes.ok) {
      const googleData = await googleRes.json();
      if (googleData.items && googleData.items.length > 0) {
        results = googleData.items.map((item: any) => {
          const vol = item.volumeInfo;
          return {
            externalId: `gb_${item.id}`,
            title: vol.title || "Título Desconhecido",
            author: vol.authors ? vol.authors.join(", ") : "Autor desconhecido",
            coverUrl: vol.imageLinks?.thumbnail?.replace("http:", "https:") || "",
            pageCount: vol.pageCount || 0,
          };
        });
      }
    }

    if (results.length === 0) {
      const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(trimmed)}&limit=10`;
      const olRes = await fetch(olUrl, { headers: { "User-Agent": "EstanteLivrosApp/1.0" } });
      
      if (olRes.ok) {
        const olData = await olRes.json();
        results = (olData.docs || [])
          .filter((doc: any) => doc.title)
          .map((doc: any) => ({
            externalId: `ol_${doc.key.replace(/\W/g, '')}`, 
            title: doc.title,
            author: doc.author_name?.join(", ") ?? "Autor desconhecido",
            coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "",
            pageCount: doc.number_of_pages_median ?? 0,
          }));
      }
    }

    if (results.length > 0) {
      searchCache[trimmed] = results;
    }

    return results;
  } catch (error) {
    return [];
  }
}

export async function searchBookByISBN(isbn: string): Promise<BookSearchResult | null> {
  try {
    const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    const keyParam = apiKey ? `&key=${apiKey}` : '';
    const url = `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}${keyParam}`;

    const googleRes = await fetch(url);
    
    if (googleRes.ok) {
      const googleData = await googleRes.json();
      if (googleData.items && googleData.items.length > 0) {
        const vol = googleData.items[0].volumeInfo;
        return {
          externalId: `gb_isbn_${isbn}`,
          title: vol.title || "Título Desconhecido",
          author: vol.authors ? vol.authors.join(", ") : "Autor desconhecido",
          coverUrl: vol.imageLinks?.thumbnail?.replace("http:", "https:") || "",
          pageCount: vol.pageCount || 0,
        };
      }
    }

    const olRes = await fetch(`https://openlibrary.org/search.json?q=isbn:${isbn}`);
    
    if (olRes.ok) {
      const olData = await olRes.json();
      if (olData.docs && olData.docs.length > 0) {
        const doc = olData.docs[0];
        return {
          externalId: `ol_isbn_${isbn}`,
          title: doc.title || "Título Desconhecido",
          author: doc.author_name?.join(", ") ?? "Autor desconhecido",
          coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "",
          pageCount: doc.number_of_pages_median ?? 0,
        };
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}