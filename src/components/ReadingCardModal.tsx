import { useMemo, useRef, useState, useEffect } from "react";
import { Modal, View, Text, Image, Pressable, StyleSheet, Alert, FlatList, ScrollView, TextInput } from "react-native";
import { captureRef } from "react-native-view-shot";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import { useAuth } from "../context/AuthContext";
import { Book } from "../types/Book";
import { useTheme } from "../context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";

interface ReadingCardModalProps {
  visible: boolean;
  books: Book[];
  onClose: () => void;
}

const CARD_COLORS = [
  "#85cdf9", 
  "#de7498", 
  "#91ea7f", 
  "#bd9bdd", 
  "#fcc785", 
  "#1F2937",
];

export function ReadingCardModal({ visible, books, onClose }: ReadingCardModalProps) {
  const { appUser } = useAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const cardRef = useRef<View>(null);
  
  const [step, setStep] = useState<"config" | "preview">("config");
  const [sharing, setSharing] = useState<boolean>(false);
  const [cardColor, setCardColor] = useState<string>(CARD_COLORS[0]);
  const [customMessage, setCustomMessage] = useState<string>("");

  const availableYears = useMemo(() => {
    const readBooks = books.filter((b) => b.readStatus && b.readingDate?.year);
    const years = readBooks.map((b) => b.readingDate!.year);
    const uniqueYears = Array.from(new Set(years)).sort((a, b) => b - a);
    return uniqueYears.length > 0 ? ["Todos", ...uniqueYears] : ["Todos", new Date().getFullYear()];
  }, [books]);

  const [selectedYear, setSelectedYear] = useState<string | number>(availableYears[0]);
  const [selectedBooks, setSelectedBooks] = useState<string[]>([]);

  const booksOfYear = useMemo(() => {
    let filtered = books;
    if (selectedYear !== "Todos") {
      filtered = books.filter((b) => b.readStatus && b.readingDate?.year === selectedYear);
    }
    return filtered.sort((a, b) => b.pageCount - a.pageCount); // Ordena por páginas
  }, [books, selectedYear]);

  const totalPagesYear = useMemo(() => {
    return booksOfYear.reduce((sum, b) => sum + b.pageCount, 0);
  }, [booksOfYear]);

  useEffect(() => {
    if (visible) {
      setStep("config");
      setSelectedYear("Todos");
      setCustomMessage("");
      const top8 = books.slice(0, 8).map(b => b.id);
      setSelectedBooks(top8);
    }
  }, [visible, books]);

  useEffect(() => {
    if (visible && step === "config") {
      const top8 = booksOfYear.slice(0, 8).map(b => b.id);
      setSelectedBooks(top8);
    }
  }, [selectedYear]);

  const toggleBookSelection = (id: string) => {
    if (selectedBooks.includes(id)) {
      setSelectedBooks(prev => prev.filter(bookId => bookId !== id));
    } else {
      if (selectedBooks.length >= 8) {
        Alert.alert("Limite atingido", "Você pode escolher no máximo 8 livros para o cartão.");
        return;
      }
      setSelectedBooks(prev => [...prev, id]);
    }
  };

  const handleShare = async () => {
    if (!cardRef.current) return;
    setSharing(true);
    try {
      const uri = await captureRef(cardRef, { format: "png", quality: 1 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("Indisponível", "Compartilhamento não disponível neste dispositivo.");
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: "Compartilhar Cartão de Leitura",
      });
    } catch (err) {
      console.error(err);
      Alert.alert("Erro", "Não foi possível gerar o cartão.");
    } finally {
      setSharing(false);
    }
  };

  const renderConfig = () => (
    <View style={[styles.configContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Montar Cartão</Text>
        <Pressable onPress={onClose} hitSlop={10}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        
        <Text style={styles.sectionTitle}>Título ou Mensagem (Opcional)</Text>
        <TextInput
          style={styles.input}
          value={customMessage}
          onChangeText={setCustomMessage}
          placeholder="Ex: Meus favoritos da vida!"
          placeholderTextColor={colors.textSecondary}
          maxLength={40}
        />

        <Text style={styles.sectionTitle}>Ano da Retrospectiva</Text>
        <FlatList
          horizontal
          data={availableYears}
          keyExtractor={(item) => String(item)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, marginBottom: 24 }}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.chip, selectedYear === item && styles.chipActive]}
              onPress={() => setSelectedYear(item)}
            >
              <Text style={[styles.chipText, selectedYear === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          )}
        />

        <Text style={styles.sectionTitle}>Cor de Fundo</Text>
        <View style={styles.colorRow}>
          {CARD_COLORS.map(color => (
            <Pressable 
              key={color} 
              style={[styles.colorCircle, { backgroundColor: color }, cardColor === color && styles.colorCircleActive]}
              onPress={() => setCardColor(color)}
            >
              {cardColor === color && <Ionicons name="checkmark" size={20} color="#FFF" />}
            </Pressable>
          ))}
        </View>

        <View style={styles.selectionHeader}>
          <Text style={styles.sectionTitle}>Escolha as capas</Text>
          <Text style={styles.counterText}>{selectedBooks.length}/8</Text>
        </View>

        {booksOfYear.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum livro lido neste ano ainda.</Text>
        ) : (
          <View style={styles.grid}>
            {booksOfYear.map((book) => {
              const isSelected = selectedBooks.includes(book.id);
              return (
                <Pressable 
                  key={book.id} 
                  style={[styles.gridItem, isSelected && styles.gridItemActive]}
                  onPress={() => toggleBookSelection(book.id)}
                >
                  <Image 
                    source={book.coverUrl ? { uri: book.coverUrl } : require('../../assets/no-cover.png')} 
                    style={styles.gridCover} 
                  />
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Pressable 
        style={[styles.primaryButton, selectedBooks.length === 0 && { opacity: 0.5 }]} 
        onPress={() => setStep("preview")}
        disabled={selectedBooks.length === 0}
      >
        <Text style={styles.primaryButtonText}>Avançar para o Cartão</Text>
        <Ionicons name="arrow-forward" size={20} color="#FFF" />
      </Pressable>
    </View>
  );

  const renderPreview = () => {
    const coversToDisplay = booksOfYear.filter(b => selectedBooks.includes(b.id));

    return (
      <View style={[styles.previewContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        <View ref={cardRef} collapsable={false} style={[styles.card, { backgroundColor: cardColor }]}>
          <Image source={{ uri: appUser?.profilePictureUrl }} style={styles.avatar} />
          <Text style={styles.name}>{appUser?.name}</Text>
          
          <Text style={styles.year}>
            {customMessage.trim() !== "" ? customMessage : (selectedYear === "Todos" ? "Meus Livros" : `Minha leitura em ${selectedYear}`)}
          </Text>
          
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{booksOfYear.length}</Text>
              <Text style={styles.statLabel}>livros</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{totalPagesYear}</Text>
              <Text style={styles.statLabel}>páginas</Text>
            </View>
          </View>
          
          <View style={styles.mosaic}>
            {coversToDisplay.map((book) => (
              <Image
                key={book.id}
                source={book.coverUrl ? { uri: book.coverUrl } : require('../../assets/no-cover.png')}
                style={styles.mosaicCover}
              />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.primaryButton} onPress={handleShare} disabled={sharing}>
            <Text style={styles.primaryButtonText}>
              {sharing ? "Gerando Imagem..." : "Salvar / Compartilhar"}
            </Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => setStep("config")}>
            <Text style={styles.secondaryButtonText}>Voltar e Editar</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {step === "config" ? renderConfig() : renderPreview()}
    </Modal>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  configContainer: { flex: 1, backgroundColor: colors.background, paddingTop: 60, paddingHorizontal: 24 },
  previewContainer: { flex: 1, backgroundColor: colors.background, paddingTop: 60, paddingHorizontal: 24, justifyContent: 'center' },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  title: { fontSize: 24, fontWeight: "800", color: colors.textPrimary },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.textPrimary, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.backgroundAlt, borderRadius: 12, padding: 14, marginBottom: 24 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontWeight: "600" },
  chipTextActive: { color: "#FFFFFF" },
  colorRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  colorCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  colorCircleActive: { borderWidth: 2, borderColor: colors.textPrimary },
  selectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  counterText: { fontSize: 14, color: colors.textSecondary, fontWeight: "600" },
  emptyText: { color: colors.textSecondary, fontStyle: "italic", marginTop: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { width: '22%', aspectRatio: 2/3, borderRadius: 8, overflow: "hidden", borderWidth: 2, borderColor: 'transparent' },
  gridItemActive: { borderColor: colors.primary },
  gridCover: { width: '100%', height: '100%' },
  checkBadge: { position: "absolute", top: 4, right: 4, backgroundColor: colors.primary, borderRadius: 10, width: 20, height: 20, justifyContent: "center", alignItems: "center" },
  primaryButton: { backgroundColor: colors.primary, flexDirection: "row", justifyContent: "center", alignItems: "center", paddingVertical: 16, borderRadius: 16, gap: 8, marginTop: 16 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
  secondaryButton: { backgroundColor: "transparent", justifyContent: "center", alignItems: "center", paddingVertical: 16, marginTop: 8 },
  secondaryButtonText: { color: colors.textSecondary, fontWeight: "600", fontSize: 16 },
  card: { padding: 24, borderRadius: 24, alignItems: "center", alignSelf: "center", width: '100%', maxWidth: 360, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 10 },
  avatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: "rgba(255,255,255,0.5)", marginBottom: 12 },
  name: { fontSize: 16, fontWeight: "600", color: "#FFFFFF", opacity: 0.9, marginBottom: 4 },
  year: { fontSize: 28, fontWeight: "800", color: "#FFFFFF", marginBottom: 24, textAlign: 'center' },
  statsRow: { flexDirection: "row", gap: 16, marginBottom: 24, width: '100%', justifyContent: 'center' },
  statBox: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 16, paddingVertical: 12, paddingHorizontal: 20, alignItems: "center", minWidth: 100 },
  statNumber: { fontSize: 24, fontWeight: "800", color: "#FFFFFF" },
  statLabel: { fontSize: 12, color: "#FFFFFF", opacity: 0.8, marginTop: 4 },
  mosaic: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  mosaicCover: { width: 60, height: 90, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.2)" },
  actions: { marginTop: 32 },
});