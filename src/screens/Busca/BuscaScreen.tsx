import { useState, useRef } from "react";
import { View, Text, TextInput, FlatList, Pressable, Image, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { searchBooks, searchBookByISBN } from "../../services/bookSearchService";
import { BookSearchResult } from "../../types/bookSearch";
import { SaveBookModal } from "../../components/SaveBookModal";
import { ManualBookModal } from "../../components/ManualBookModal";
import { BarcodeScannerModal } from "../../components/BarcodeScannerModal";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

export function BuscaScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const [queryText, setQueryText] = useState<string>("");
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedBook, setSelectedBook] = useState<BookSearchResult | null>(null);
  
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [manualModalVisible, setManualModalVisible] = useState<boolean>(false);
  const [scannerVisible, setScannerVisible] = useState<boolean>(false);
  
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearch = (text: string) => {
    setQueryText(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (text.trim().length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const found = await searchBooks(text);
        setResults(found);
      } catch (err) {
        console.error("Erro ao buscar livros:", err);
      } finally {
        setLoading(false);
      }
    }, 800);
  };

  const handleBarcodeScanned = async (isbn: string) => {
    setScannerVisible(false); // Fecha a câmera
    setLoading(true);
    
    const book = await searchBookByISBN(isbn);
    setLoading(false);
    
    if (book) {
      setSelectedBook(book);
      setModalVisible(true); // Abre o modal pra salvar o livro encontrado
    } else {
      Alert.alert("Ops", "Não encontramos nenhum livro com esse código de barras na base de dados. Você pode adicioná-lu manualmente!");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Descobrir</Text>
      
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar livros, autores..."
          placeholderTextColor={colors.textSecondary}
          value={queryText}
          onChangeText={handleSearch}
        />
      </View>

      <View style={styles.actionsRow}>
        <Pressable style={styles.actionButton} onPress={() => setScannerVisible(true)}>
          <Ionicons name="barcode-outline" size={20} color={colors.primary} />
          <Text style={styles.actionButtonText}>Escanear Código</Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={() => setManualModalVisible(true)}>
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.actionButtonText}>Cadastrar Manual</Text>
        </Pressable>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} size="large" />}
      
      <FlatList
        data={results}
        keyExtractor={(item) => item.externalId}
        contentContainerStyle={{ paddingVertical: 16, gap: 12 }}
        renderItem={({ item }) => (
          <Pressable
            style={styles.resultRow}
            onPress={() => {
              setSelectedBook(item);
              setModalVisible(true);
            }}
          >
            <Image
              source={item.coverUrl ? { uri: item.coverUrl } : require('../../../assets/no-cover.png')}
              style={styles.resultCover}
            />
            <View style={styles.resultInfo}>
              <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.resultAuthor} numberOfLines={1}>{item.author}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.pillInactive} />
          </Pressable>
        )}
      />

      <SaveBookModal
        visible={modalVisible}
        book={selectedBook}
        onClose={() => setModalVisible(false)}
        onSaved={() => console.log("Livro salvo com sucesso")}
      />
      
      <ManualBookModal
        visible={manualModalVisible}
        onClose={() => setManualModalVisible(false)}
        onSaved={() => console.log("Livro manual salvo com sucesso")}
      />

      <BarcodeScannerModal 
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanned={handleBarcodeScanned}
      />
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 60 },
  pageTitle: { fontSize: 28, fontWeight: "800", color: colors.textPrimary, marginBottom: 20 },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 16,
    marginLeft: 12,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  actionButtonText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: 16,
  },
  resultCover: { width: 48, height: 72, borderRadius: 8, backgroundColor: colors.backgroundAlt },
  resultInfo: { flex: 1, marginLeft: 16, justifyContent: "center" },
  resultTitle: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
  resultAuthor: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
});