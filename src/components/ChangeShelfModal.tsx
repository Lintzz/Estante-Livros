import { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, TextInput, FlatList, StyleSheet, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { subscribeToShelves, createShelf, updateShelf, deleteShelf } from "../services/shelvesService";
import { Shelf } from "../types/Shelf";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

interface ChangeShelfModalProps {
  visible: boolean;
  currentShelf: string;
  onClose: () => void;
  onSelectShelf: (shelfName: string) => void;
}

export function ChangeShelfModal({ visible, currentShelf, onClose, onSelectShelf }: ChangeShelfModalProps) {
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [creating, setCreating] = useState(false);
  const [newShelfName, setNewShelfName] = useState("");
  const [editingShelfId, setEditingShelfId] = useState<string | null>(null);
  const [editShelfName, setEditShelfName] = useState("");

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToShelves(firebaseUser.uid, setShelves);
    return unsubscribe;
  }, [firebaseUser]);

  const handleCreateShelf = async () => {
    const trimmed = newShelfName.trim();
    if (!trimmed || !firebaseUser) return;
    await createShelf(firebaseUser.uid, trimmed);
    setNewShelfName("");
    setCreating(false);
    onSelectShelf(trimmed);
    onClose();
  };

  const handleUpdateShelf = async (id: string) => {
    const trimmed = editShelfName.trim();
    if (!trimmed || !firebaseUser) return;
    await updateShelf(firebaseUser.uid, id, trimmed);
    setEditingShelfId(null);
    setEditShelfName("");
  };

  const handleDeleteShelf = (id: string, name: string) => {
    Alert.alert("Excluir", `Tem certeza que quer apagar a estante "${name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Apagar",
        style: "destructive",
        onPress: async () => {
          if (!firebaseUser) return;
          await deleteShelf(firebaseUser.uid, id);
          if (currentShelf === name) onSelectShelf("Todas");
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 32) }]}>
        <View style={styles.dragHandle} />
        <Text style={styles.title}>Suas estantes</Text>
        
        <FlatList
          data={[{ id: "todas", name: "Todas" }, ...shelves]}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 16 }}
          renderItem={({ item }) => {
            if (editingShelfId === item.id) {
              return (
                <View style={styles.editRow}>
                  <TextInput
                    style={styles.editInput}
                    value={editShelfName}
                    onChangeText={setEditShelfName}
                    autoFocus
                  />
                  <Pressable onPress={() => handleUpdateShelf(item.id)}>
                    <Ionicons name="checkmark-circle" size={28} color={colors.readBadge} />
                  </Pressable>
                  <Pressable onPress={() => setEditingShelfId(null)}>
                    <Ionicons name="close-circle" size={28} color={colors.danger} />
                  </Pressable>
                </View>
              );
            }
            return (
              <View style={styles.shelfRowContainer}>
                <Pressable
                  style={styles.shelfRow}
                  onPress={() => {
                    onSelectShelf(item.name);
                    onClose();
                  }}
                >
                  <Text style={[styles.shelfRowText, item.name === currentShelf && styles.shelfRowTextActive]}>
                    {item.name}
                  </Text>
                </Pressable>
                
                {item.id !== "todas" && (
                  <View style={styles.shelfActions}>
                    <Pressable
                      onPress={() => {
                        setEditingShelfId(item.id);
                        setEditShelfName(item.name);
                      }}
                      hitSlop={10}
                    >
                      <Ionicons name="pencil" size={20} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={() => handleDeleteShelf(item.id, item.name)} hitSlop={10} style={{ marginLeft: 16 }}>
                      <Ionicons name="trash" size={20} color={colors.danger} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
        />
        {creating ? (
          <View style={styles.createRow}>
            <TextInput
              style={styles.createInput}
              placeholder="Nome da nova estante"
              placeholderTextColor={colors.textSecondary}
              value={newShelfName}
              onChangeText={setNewShelfName}
              autoFocus
            />
            <Pressable style={styles.createConfirmButton} onPress={handleCreateShelf}>
              <Text style={styles.createConfirmText}>Salvar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.createButton} onPress={() => setCreating(true)}>
            <Ionicons name="add" size={20} color={colors.primary} />
            <Text style={styles.createButtonText}>Criar Nova Estante</Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    maxHeight: "80%",
  },
  dragHandle: { width: 40, height: 4, backgroundColor: colors.pillInactive, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 16, color: colors.textPrimary },
  shelfRowContainer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: colors.border },
  shelfRow: { flex: 1, paddingVertical: 16 },
  shelfRowText: { fontSize: 16, color: colors.textPrimary },
  shelfRowTextActive: { color: colors.primary, fontWeight: "700" },
  shelfActions: { flexDirection: "row", alignItems: "center" },
  editRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  editInput: { flex: 1, borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  createButton: { flexDirection: "row", marginTop: 16, alignItems: "center", justifyContent: "center", paddingVertical: 16, backgroundColor: colors.backgroundAlt, borderRadius: 12, gap: 8 },
  createButtonText: { color: colors.primary, fontWeight: "700", fontSize: 16 },
  createRow: { flexDirection: "row", gap: 12, marginTop: 16, alignItems: "center" },
  createInput: { flex: 1, borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.backgroundAlt, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  createConfirmButton: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 12 },
  createConfirmText: { color: "#FFFFFF", fontWeight: "700" },
});