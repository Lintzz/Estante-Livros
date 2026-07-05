import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Book } from "../types/Book";

function escapeCsvValue(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function exportLibraryToCsv(books: Book[]): Promise<void> {
  const header = ["Título", "Autor", "Páginas", "Status", "Mês", "Ano", "Estante"];

  const rows = books.map((book) => [
    escapeCsvValue(book.title),
    escapeCsvValue(book.author),
    String(book.pageCount),
    book.readStatus ? "Lido" : "Não Lido",
    book.readingDate?.month ? String(book.readingDate.month) : "",
    book.readingDate?.year ? String(book.readingDate.year) : "",
    escapeCsvValue(book.shelfType),
  ]);

  const csvContent = [header, ...rows].map((row) => row.join(",")).join("\n");
  const fileUri = `${FileSystem.documentDirectory}biblioteca.csv`;

  await FileSystem.writeAsStringAsync(fileUri, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error("Compartilhamento não disponível neste dispositivo.");
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: "text/csv",
    dialogTitle: "Exportar biblioteca",
    UTI: "public.comma-separated-values-text",
  });
}