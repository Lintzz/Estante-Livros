import { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, TextInput, FlatList, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { uploadImageToCloudinary } from "../services/cloudinaryService";
import { useAuth } from "../context/AuthContext";
import { subscribeToShelves } from "../services/shelvesService";
import { addBook } from "../services/booksService";
import { Shelf } from "../types/Shelf";
import { BookSearchResult } from "../types/bookSearch";
import { BookStatus } from "../types/Book";
import { useTheme } from "../context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";

interface SaveBookModalProps {
  visible: boolean;
  book: BookSearchResult | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SaveBookModal({ visible, book, onClose, onSaved }: SaveBookModalProps) {
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [selectedShelf, setSelectedShelf] = useState<string>("");
  const [status, setStatus] = useState<BookStatus>("nao_lido");
  const [pageCount, setPageCount] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<string>("");
  const [month, setMonth] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [notes, setNotes] = useState<string>(""); // <-- Estado de Anotação
  const [saving, setSaving] = useState<boolean>(false);
  
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToShelves(firebaseUser.uid, setShelves);
    return unsubscribe;
  }, [firebaseUser]);

  useEffect(() => {
    if (visible && book) {
      setPageCount(book.pageCount > 0 ? String(book.pageCount) : "");
      setCurrentPage("");
      setSelectedShelf("");
      setStatus("nao_lido");
      setMonth("");
      setYear("");
      setNotes("");
      setCustomCoverUrl(book.coverUrl || null);
    }
  }, [visible, book]);

  const canSave = book?.title.trim() !== "";

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled || !firebaseUser) return;
    setUploading(true);
    try {
      const secureUrl = await uploadImageToCloudinary(result.assets[0].uri, result.assets[0].mimeType || 'image/jpeg', firebaseUser.uid);
      setCustomCoverUrl(secureUrl);
    } catch (err) { Alert.alert("Erro", "Falha no upload"); } 
    finally { setUploading(false); }
  };

  const handleStatusChange = (newStatus: BookStatus) => {
    setStatus(newStatus);
    if (newStatus === "lido" && pageCount) {
      setCurrentPage(pageCount);
    } else {
      setCurrentPage("");
    }
  };

  const handleSave = async () => {
    if (!firebaseUser || !book || !canSave) return;
    setSaving(true);
    try {
      await addBook(firebaseUser.uid, {
        title: book.title,
        author: book.author,
        coverUrl: customCoverUrl || "",
        pageCount: Number(pageCount) || 0,
        currentPage: Number(currentPage) || 0,
        status,
        readStatus: status === "lido",
        shelfType: selectedShelf,
        readingDate: year ? { month: month ? Number(month) : 0, year: Number(year) } : null,
        shelfOrder: Date.now(),
        isManual: false,
        notes: notes.trim() // <-- Salvando anotação
      });
      onSaved();
      onClose();
    } finally { setSaving(false); }
  };

  if (!book) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.dragHandle} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 24 }}>
            
            <View style={styles.bookPreview}>
              <Pressable onPress={handlePickImage} style={styles.previewCoverContainer}>
                {uploading ? (
                  <ActivityIndicator color={colors.primary} />
                ) : customCoverUrl ? (
                  <Image source={{ uri: customCoverUrl }} style={styles.previewCover} />
                ) : (
                  <Image source={require('../../assets/no-cover.png')} style={styles.previewCover} />
                )}
                <View style={styles.editBadge}><Ionicons name="pencil" size={12} color="#FFF" /></View>
              </Pressable>
              
              <View style={{ flex: 1, justifyContent: "center" }}>
                <Text style={styles.previewTitle} numberOfLines={2}>{book.title}</Text>
                <Text style={styles.previewAuthor}>{book.author}</Text>
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Página Atual (Opcional)</Text>
                <TextInput style={styles.input} placeholder="Ex: 45" keyboardType="number-pad" value={currentPage} onChangeText={setCurrentPage} placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Total de Págs (Opcional)</Text>
                <TextInput style={styles.input} placeholder="Ex: 320" keyboardType="number-pad" value={pageCount} onChangeText={setPageCount} placeholderTextColor={colors.textSecondary} />
              </View>
            </View>

            {shelves.length > 0 && (
              <>
                <Text style={styles.label}>Salvar na Estante (Opcional)</Text>
                <FlatList
                  horizontal
                  data={shelves}
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, marginBottom: 16 }}
                  renderItem={({ item }) => (
                    <Pressable
                      style={[styles.shelfChip, selectedShelf === item.name && styles.shelfChipActive]}
                      onPress={() => setSelectedShelf(prev => prev === item.name ? "" : item.name)}
                    >
                      <Text style={[styles.shelfChipText, selectedShelf === item.name && styles.shelfChipTextActive]}>{item.name}</Text>
                    </Pressable>
                  )}
                />
              </>
            )}

            <Text style={styles.label}>Status de Leitura</Text>
            <View style={styles.statusRow}>
              <Pressable style={[styles.statusOption, status === "lido" && { backgroundColor: colors.readBadge, borderColor: colors.readBadge }]} onPress={() => handleStatusChange("lido")}><Text style={status === "lido" ? styles.statusTextActive : styles.statusText}>Lido</Text></Pressable>
              <Pressable style={[styles.statusOption, status === "nao_lido" && { backgroundColor: colors.unreadBadge, borderColor: colors.unreadBadge }]} onPress={() => handleStatusChange("nao_lido")}><Text style={status === "nao_lido" ? styles.statusTextActive : styles.statusText}>Não Lido</Text></Pressable>
              <Pressable style={[styles.statusOption, status === "abandonado" && { backgroundColor: colors.abandonedBadge, borderColor: colors.abandonedBadge }]} onPress={() => handleStatusChange("abandonado")}><Text style={status === "abandonado" ? styles.statusTextActive : styles.statusText}>Abandonado</Text></Pressable>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Mês (Opcional)</Text>
                <TextInput style={styles.input} placeholder="Ex: 05" keyboardType="number-pad" value={month} onChangeText={setMonth} maxLength={2} placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Ano (Opcional)</Text>
                <TextInput style={styles.input} placeholder="Ex: 2024" keyboardType="number-pad" value={year} onChangeText={setYear} maxLength={4} placeholderTextColor={colors.textSecondary} />
              </View>
            </View>

            <Text style={styles.label}>Anotações (Resenha, citações, etc.)</Text>
            <TextInput 
              style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]} 
              placeholder="O que achou do livro?" 
              multiline
              value={notes} 
              onChangeText={setNotes} 
              placeholderTextColor={colors.textSecondary} 
            />

            <Pressable style={[styles.saveButton, !canSave && { opacity: 0.5 }]} onPress={handleSave} disabled={!canSave || saving}>
              <Text style={styles.saveButtonText}>{saving ? "Salvando..." : "Salvar"}</Text>
            </Pressable>

          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 12, maxHeight: '90%' },
  dragHandle: { width: 40, height: 4, backgroundColor: colors.pillInactive, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  bookPreview: { flexDirection: "row", gap: 16, marginBottom: 20 },
  previewCoverContainer: { width: 60, height: 90, borderRadius: 6, backgroundColor: colors.backgroundAlt, justifyContent: 'center', alignItems: 'center' },
  previewCover: { width: '100%', height: '100%', borderRadius: 6 },
  editBadge: { position: 'absolute', bottom: -6, right: -6, backgroundColor: colors.primary, borderRadius: 12, width: 24, height: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.background },
  previewTitle: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
  previewAuthor: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  label: { fontSize: 13, fontWeight: "600", color: colors.textPrimary, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.backgroundAlt, borderRadius: 12, padding: 14, marginBottom: 16 },
  row: { flexDirection: "row", gap: 12 },
  shelfChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border },
  shelfChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  shelfChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: "500" },
  shelfChipTextActive: { color: "#FFFFFF", fontWeight: "600" },
  statusRow: { flexDirection: "row", gap: 8, marginBottom: 24 },
  statusOption: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  statusText: { color: colors.textSecondary, fontSize: 13, fontWeight: "500" },
  statusTextActive: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  saveButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: "center" },
  saveButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
});