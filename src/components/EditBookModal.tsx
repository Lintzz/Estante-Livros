import { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, TextInput, FlatList, StyleSheet, Alert, KeyboardAvoidingView, Platform, Image, ActivityIndicator, ScrollView } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { subscribeToShelves } from "../services/shelvesService";
import { updateBook, deleteBook } from "../services/booksService";
import { uploadImageToCloudinary } from "../services/cloudinaryService";
import { Shelf } from "../types/Shelf";
import { Book, BookStatus } from "../types/Book";
import { Ionicons } from "@expo/vector-icons";
import { getBookStatus } from "../utils/bookUtils";
import { useTheme } from "../context/ThemeContext";

interface EditBookModalProps {
  visible: boolean;
  book: Book | null;
  onClose: () => void;
}

export function EditBookModal({ visible, book, onClose }: EditBookModalProps) {
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [title, setTitle] = useState<string>("");
  const [author, setAuthor] = useState<string>("");
  const [pageCount, setPageCount] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<string>("");
  const [selectedShelf, setSelectedShelf] = useState<string>("");
  const [status, setStatus] = useState<BookStatus>("nao_lido");
  const [month, setMonth] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [notes, setNotes] = useState<string>(""); // <-- Anotação
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToShelves(firebaseUser.uid, setShelves);
    return unsubscribe;
  }, [firebaseUser]);

  useEffect(() => {
    if (visible && book) {
      setTitle(book.title);
      setAuthor(book.author);
      setPageCount(String(book.pageCount));
      setCurrentPage(book.currentPage ? String(book.currentPage) : "0");
      setSelectedShelf(book.shelfType);
      setStatus(getBookStatus(book));
      setCoverUrl(book.coverUrl);
      setMonth(book.readingDate?.month ? String(book.readingDate.month).padStart(2, '0') : "");
      setYear(book.readingDate?.year ? String(book.readingDate.year) : "");
      setNotes(book.notes || ""); // <-- Carregando anotação
    }
  }, [visible, book]);

  if (!book) return null;

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled || !firebaseUser) return;
    setUploading(true);
    try {
      const secureUrl = await uploadImageToCloudinary(result.assets[0].uri, result.assets[0].mimeType || 'image/jpeg', firebaseUser.uid);
      setCoverUrl(secureUrl);
    } catch (err) { Alert.alert("Erro", "Falha no upload"); }
    finally { setUploading(false); }
  };

  const handleStatusChange = (newStatus: BookStatus) => {
    setStatus(newStatus);
    if (newStatus === "lido" && pageCount) setCurrentPage(pageCount);
    else setCurrentPage("");
  };

  const handleSave = async () => {
    if (!firebaseUser) return;
    setSaving(true);
    try {
      await updateBook(firebaseUser.uid, book.id, {
        title: title.trim(),
        author: author.trim(),
        pageCount: Number(pageCount) || 0,
        currentPage: Number(currentPage) || 0,
        shelfType: selectedShelf,
        status,
        readStatus: status === "lido",
        coverUrl: coverUrl || "",
        readingDate: year ? { month: month ? Number(month) : 0, year: Number(year) } : null,
        notes: notes.trim(), // <-- Salvando anotação
      });
      onClose();
    } finally { setSaving(false); }
  };

  const handleDelete = () => {
    Alert.alert("Excluir", `Deseja excluir "${book.title}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: async () => {
          if (!firebaseUser) return;
          await deleteBook(firebaseUser.uid, book.id);
          onClose();
      }},
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.dragHandle} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 24 }}>
            <Pressable style={styles.coverPicker} onPress={handlePickImage}>
              {uploading ? <ActivityIndicator color={colors.primary}/> :
                coverUrl ? <Image source={{ uri: coverUrl }} style={styles.coverPreview}/> :
                <Image source={require('../../assets/no-cover.png')} style={styles.coverPreview} />}
            </Pressable>
            
            <Text style={styles.label}>Título</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholderTextColor={colors.textSecondary} />
            
            <Text style={styles.label}>Autor</Text>
            <TextInput style={styles.input} value={author} onChangeText={setAuthor} placeholderTextColor={colors.textSecondary} />
            
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Página Atual</Text>
                <TextInput style={styles.input} value={currentPage} onChangeText={setCurrentPage} keyboardType="number-pad" placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Total de Págs</Text>
                <TextInput style={styles.input} value={pageCount} onChangeText={setPageCount} keyboardType="number-pad" placeholderTextColor={colors.textSecondary} />
              </View>
            </View>
            
            {shelves.length > 0 && (
              <>
                <Text style={styles.label}>Estante (Toque para desmarcar)</Text>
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
                <Text style={styles.label}>Mês</Text>
                <TextInput style={styles.input} placeholder="Ex: 05" keyboardType="number-pad" value={month} onChangeText={setMonth} maxLength={2} placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Ano</Text>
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
            
            <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveButtonText}>{saving ? "Salvando..." : "Salvar alterações"}</Text>
            </Pressable>
            <Pressable style={styles.deleteButton} onPress={handleDelete}>
              <Text style={styles.deleteButtonText}>Excluir livro</Text>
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
  dragHandle: { width: 40, height: 4, backgroundColor: colors.pillInactive, borderRadius: 2, alignSelf: "center", marginBottom: 16 },
  coverPicker: { height: 160, borderRadius: 12, backgroundColor: colors.backgroundAlt, justifyContent: 'center', alignItems: 'center', marginBottom: 16, overflow: 'hidden' },
  coverPreview: { width: '100%', height: '100%', resizeMode: 'contain' },
  label: { fontSize: 13, fontWeight: "600", color: colors.textPrimary, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.backgroundAlt, borderRadius: 12, padding: 14, marginBottom: 16 },
  row: { flexDirection: "row", gap: 12 },
  shelfChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border },
  shelfChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  shelfChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: "500" },
  shelfChipTextActive: { color: "#FFFFFF", fontWeight: "600" },
  statusRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  statusOption: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  statusText: { color: colors.textSecondary, fontSize: 13, fontWeight: "500" },
  statusTextActive: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  saveButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  saveButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
  deleteButton: { paddingVertical: 16, alignItems: "center", marginTop: 4 },
  deleteButtonText: { color: colors.danger, fontWeight: "600", fontSize: 15 },
});