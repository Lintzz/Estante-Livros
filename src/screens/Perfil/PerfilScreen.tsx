import { useEffect, useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Image, TextInput, ActivityIndicator, ScrollView, Modal } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { doc, updateDoc } from "firebase/firestore";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import { useGoogleAuth } from "../../hooks/useGoogleAuth";
import { subscribeToBooks } from "../../services/booksService";
import { exportLibraryToCsv } from "../../services/csvExportService";
import { uploadImageToCloudinary } from "../../../src/services/cloudinaryService";
import { ReadingCardModal } from "../../components/ReadingCardModal";
import { Book } from "../../types/Book";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

export function PerfilScreen() {
  const { appUser, firebaseUser } = useAuth();
  const { signOut } = useGoogleAuth();
  const { theme, colors, toggleTheme } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  const [books, setBooks] = useState<Book[]>([]);
  const [cardVisible, setCardVisible] = useState<boolean>(false);
  const [statsVisible, setStatsVisible] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState(false);
  
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToBooks(firebaseUser.uid, setBooks);
    return unsubscribe;
  }, [firebaseUser]);

  useEffect(() => {
    if (isEditing && appUser) {
      setEditName(appUser.name);
      setEditBio(appUser.bio || "");
      setEditAvatarUrl(appUser.profilePictureUrl);
    }
  }, [isEditing, appUser]);

  const handlePickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !firebaseUser) return;
    setUploadingAvatar(true);
    try {
      const secureUrl = await uploadImageToCloudinary(result.assets[0].uri, result.assets[0].mimeType || 'image/jpeg', firebaseUser.uid);
      setEditAvatarUrl(secureUrl);
    } catch (err) { alert("Falha no upload"); }
    finally { setUploadingAvatar(false); }
  };

  const handleSaveProfile = async () => {
    if (!firebaseUser) return;
    setSavingProfile(true);
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      await updateDoc(userRef, {
        name: editName.trim(),
        bio: editBio.trim(),
        profilePictureUrl: editAvatarUrl || "",
      });
      setIsEditing(false);
    } finally { setSavingProfile(false); }
  };

  const handleExport = async () => {
    setExporting(true);
    try { await exportLibraryToCsv(books); } 
    catch (err) { alert("Não foi possível exportar a biblioteca."); } 
    finally { setExporting(false); }
  };

  // --- Mapeia os anos reais que possuem leituras ---
  const availableYears = useMemo(() => {
    const years = books
      .map((book) => book.readingDate?.year)
      .filter((year): year is number => year !== undefined && year !== null && year !== 0);
    const uniqueYears = Array.from(new Set(years)).sort((a, b) => b - a);
    return uniqueYears.length > 0 ? uniqueYears : [new Date().getFullYear()];
  }, [books]);

  // Controla qual o ano selecionado no gráfico
  const [selectedStatsYearIndex, setSelectedStatsYearIndex] = useState(0);
  
  // Garante que o index selecionado não quebre se a lista mudar
  const statsYear = useMemo(() => {
    if (selectedStatsYearIndex >= availableYears.length) {
      return availableYears[0];
    }
    return availableYears[selectedStatsYearIndex];
  }, [availableYears, selectedStatsYearIndex]);

  // Controla navegação das setinhas com base nos anos que existem
  const handlePrevYear = () => {
    if (selectedStatsYearIndex < availableYears.length - 1) {
      setSelectedStatsYearIndex(prev => prev + 1);
    }
  };

  const handleNextYear = () => {
    if (selectedStatsYearIndex > 0) {
      setSelectedStatsYearIndex(prev => prev - 1);
    }
  };

  const monthlyStats = useMemo(() => {
    const data = Array(12).fill(0);
    books.forEach(b => {
      if (b.readStatus && b.readingDate?.year === statsYear && b.readingDate?.month) {
        data[b.readingDate.month - 1] += 1;
      }
    });
    return data;
  }, [books, statsYear]);

  const maxBooksInMonth = Math.max(...monthlyStats, 1);
  const monthsLabels = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const totalLidosAno = monthlyStats.reduce((a,b) => a + b, 0);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        
        {!isEditing && (
          <View style={styles.topRightControls}>
            <Pressable style={styles.themeToggle} onPress={toggleTheme}>
              <Ionicons name={theme === 'dark' ? "moon" : "sunny"} size={20} color={colors.textPrimary} />
              <View style={[styles.themeDot, theme === 'dark' ? styles.themeDotDark : styles.themeDotLight]} />
            </Pressable>
          </View>
        )}

        <View style={styles.profileSection}>
          <Pressable style={styles.avatarWrapper} onPress={isEditing ? handlePickAvatar : undefined}>
            {uploadingAvatar ? <ActivityIndicator color={colors.primary}/> :
              <Image source={{ uri: (isEditing ? editAvatarUrl : appUser?.profilePictureUrl) || 'https://via.placeholder.com/150' }} style={styles.avatar} />}
            {isEditing && <View style={styles.cameraBadge}><Ionicons name="camera" size={16} color="#FFF" /></View>}
          </Pressable>
          
          {isEditing ? (
            <>
              <TextInput style={styles.nameInput} value={editName} onChangeText={setEditName} placeholder="Seu nome" placeholderTextColor={colors.textSecondary} />
              <TextInput style={styles.bioInput} value={editBio} onChangeText={setEditBio} placeholder="Conte algo sobre você" multiline placeholderTextColor={colors.textSecondary} />
              <View style={styles.editActions}>
                <Pressable style={[styles.editButton, styles.saveButton]} onPress={handleSaveProfile} disabled={savingProfile}>
                  <Text style={styles.saveButtonText}>{savingProfile ? "Salvando..." : "Salvar"}</Text>
                </Pressable>
                <Pressable style={styles.editButton} onPress={() => setIsEditing(false)}><Text style={styles.cancelText}>Cancelar</Text></Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.name}>{appUser?.name}</Text>
              {appUser?.bio ? <Text style={styles.bio}>{appUser.bio}</Text> : null}
            </>
          )}
        </View>

        {!isEditing && (
          <View style={styles.gridContainer}>
            <Pressable style={styles.gridCard} onPress={() => setStatsVisible(true)}>
              <Ionicons name="bar-chart-outline" size={28} color={colors.textPrimary} style={{ marginBottom: 12 }} />
              <Text style={styles.gridCardTitle}>Estatísticas</Text>
            </Pressable>

            <Pressable style={styles.gridCard} onPress={() => setCardVisible(true)}>
              <Ionicons name="share-social-outline" size={28} color={colors.textPrimary} style={{ marginBottom: 12 }} />
              <Text style={styles.gridCardTitle}>Gerar Cartão</Text>
            </Pressable>

            <Pressable style={styles.gridCard} onPress={handleExport} disabled={exporting}>
              {exporting ? <ActivityIndicator color={colors.textPrimary} style={{ marginBottom: 12 }}/> : <Ionicons name="download-outline" size={28} color={colors.textPrimary} style={{ marginBottom: 12 }} />}
              <Text style={styles.gridCardTitle}>Exportar CSV</Text>
            </Pressable>

            <Pressable style={styles.gridCard} onPress={() => setIsEditing(true)}>
              <Ionicons name="settings-outline" size={28} color={colors.textPrimary} style={{ marginBottom: 12 }} />
              <Text style={styles.gridCardTitle}>Editar Perfil</Text>
            </Pressable>
            
            <Pressable style={[styles.gridCard, { width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }]} onPress={() => signOut()}>
              <Ionicons name="log-out-outline" size={24} color={colors.danger} />
              <Text style={[styles.gridCardTitle, { color: colors.danger }]}>Sair da conta</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* MODAL DE ESTATÍSTICAS */}
      <Modal visible={statsVisible} animationType="slide" transparent onRequestClose={() => setStatsVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.statsSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.dragHandle} />
            
            <View style={styles.statsHeader}>
              <Text style={styles.statsTitle}>Leituras por Mês</Text>
              <Pressable onPress={() => setStatsVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.yearSelector}>
              <Pressable 
                onPress={handlePrevYear} 
                hitSlop={10}
                style={{ opacity: selectedStatsYearIndex < availableYears.length - 1 ? 1 : 0.3 }}
                disabled={selectedStatsYearIndex >= availableYears.length - 1}
              >
                <Ionicons name="chevron-back" size={24} color={colors.primary} />
              </Pressable>
              <Text style={styles.yearText}>{statsYear}</Text>
              <Pressable 
                onPress={handleNextYear} 
                hitSlop={10}
                style={{ opacity: selectedStatsYearIndex > 0 ? 1 : 0.3 }}
                disabled={selectedStatsYearIndex === 0}
              >
                <Ionicons name="chevron-forward" size={24} color={colors.primary} />
              </Pressable>
            </View>

            <View style={styles.chartContainer}>
              {monthlyStats.map((count, index) => {
                const heightPercent = (count / maxBooksInMonth) * 100;
                return (
                  <View key={index} style={styles.barCol}>
                    <Text style={styles.barValue}>{count > 0 ? count : ''}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { height: `${heightPercent}%` }]} />
                    </View>
                    <Text style={styles.barLabel}>{monthsLabels[index]}</Text>
                  </View>
                );
              })}
            </View>
            
            <View style={styles.totalBlock}>
              <Text style={styles.totalNumber}>{totalLidosAno}</Text>
              <Text style={styles.totalText}>Livros lidos em {statsYear}</Text>
            </View>

          </View>
        </View>
      </Modal>

      <ReadingCardModal visible={cardVisible} books={books} onClose={() => setCardVisible(false)} />
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 60 },
  topRightControls: { position: 'absolute', top: 0, right: 24, zIndex: 10 },
  themeToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.backgroundAlt, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, gap: 8 },
  themeDot: { width: 14, height: 14, borderRadius: 7 },
  themeDotLight: { backgroundColor: colors.primary },
  themeDotDark: { backgroundColor: '#4B5563' },
  profileSection: { alignItems: "center", paddingHorizontal: 24, marginTop: 40, marginBottom: 32 },
  avatarWrapper: { marginBottom: 16, position: 'relative' },
  avatar: { width: 110, height: 110, borderRadius: 55 },
  cameraBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: colors.primary, width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: colors.background },
  name: { fontSize: 24, fontWeight: "700", color: colors.primary },
  nameInput: { fontSize: 24, fontWeight: "700", color: colors.primary, borderBottomWidth: 1, borderColor: colors.primary, width: '100%', textAlign: 'center', paddingVertical: 4 },
  bio: { fontSize: 14, color: colors.textSecondary, textAlign: "center", marginTop: 8, lineHeight: 20 },
  bioInput: { fontSize: 14, color: colors.textPrimary, borderBottomWidth: 1, borderColor: colors.border, marginTop: 12, padding: 8, width: '100%', minHeight: 60 },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 24, gap: 12, justifyContent: 'space-between' },
  gridCard: { width: '48%', backgroundColor: colors.backgroundAlt, borderRadius: 16, padding: 16, alignItems: 'flex-start', justifyContent: 'center' },
  gridCardTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  editActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  editButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  saveButton: { backgroundColor: colors.primary },
  saveButtonText: { color: '#FFF', fontWeight: '700' },
  cancelText: { color: colors.textSecondary, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  statsSheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 12 },
  dragHandle: { width: 40, height: 4, backgroundColor: colors.pillInactive, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  statsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  statsTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  yearSelector: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24, marginBottom: 32 },
  yearText: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  chartContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 180, marginBottom: 32 },
  barCol: { alignItems: 'center', flex: 1 },
  barValue: { fontSize: 12, color: colors.textSecondary, marginBottom: 4, height: 16, fontWeight: '600' },
  barTrack: { width: 14, height: 120, backgroundColor: colors.backgroundAlt, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: 8 },
  barLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 8, fontWeight: '600' },
  totalBlock: { alignItems: 'center', backgroundColor: colors.backgroundAlt, padding: 16, borderRadius: 16 },
  totalNumber: { fontSize: 32, fontWeight: '800', color: colors.primary },
  totalText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
});