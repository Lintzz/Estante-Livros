import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View, Text, TextInput, Pressable, Image, FlatList, StyleSheet, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, {
  type SortableGridRenderItem,
  type SortableGridDragEndCallback,
} from "react-native-sortables";
import { useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { BottomTabParamList } from "../../types/navigation";

import { useAuth } from "../../context/AuthContext";
import { subscribeToBooks, reorderBooks } from "../../services/booksService";
import { Book, BookStatus } from "../../types/Book";
import { ChangeShelfModal } from "../../components/ChangeShelfModal";
import { EditBookModal } from "../../components/EditBookModal";
import { getBookStatus } from "../../utils/bookUtils";
import { useTheme } from "../../context/ThemeContext";
import { useWindowDimensions } from 'react-native';

type StatusFilter = "all" | "lido" | "nao_lido" | "abandonado";

const CONTAINER_PADDING = 16;
const GRID_GAP = 12;

export function EstanteScreen() {
  const { width } = useWindowDimensions();
  const numColumns = width > 600 ? 5 : width > 500 ? 4 : 3;
  const cardWidth = (width - CONTAINER_PADDING * 2 - GRID_GAP * (numColumns - 1)) / numColumns;
  
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation<BottomTabNavigationProp<BottomTabParamList>>();

  const [selectedShelf, setSelectedShelf] = useState<string>("Todas");
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedYear, setSelectedYear] = useState<string>("Todos");
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>("");
  
  const [shelfModalVisible, setShelfModalVisible] = useState<boolean>(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const scrollableRef = useAnimatedRef<Animated.ScrollView>();

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToBooks(firebaseUser.uid, setAllBooks);
    return unsubscribe;
  }, [firebaseUser]);

  // Sempre que mudar a estante, reseta o ano para "Todos"
  useEffect(() => {
    setSelectedYear("Todos");
  }, [selectedShelf]);

  // 1. Filtra primeiro os livros da estante selecionada
  const shelfBooks = useMemo(() => {
    if (selectedShelf === "Todas") return allBooks;
    return allBooks.filter((book) => book.shelfType === selectedShelf);
  }, [allBooks, selectedShelf]);

  // 2. Agora os anos disponíveis são baseados apenas na estante atual!
  const availableYears = useMemo(() => {
    const years = shelfBooks
      .map((book) => book.readingDate?.year)
      .filter((year): year is number => year !== undefined && year !== null);
    const uniqueYears = Array.from(new Set(years)).sort((a, b) => b - a);
    return ["Todos", ...uniqueYears.map(String)];
  }, [shelfBooks]);

  const totalPagesRead = useMemo(() => {
    return shelfBooks
      .filter((book) => getBookStatus(book) === "lido")
      .reduce((sum, book) => sum + book.pageCount, 0);
  }, [shelfBooks]);

  const filteredBooks = useMemo(() => {
    return shelfBooks.filter((book) => {
      const bStatus = getBookStatus(book);
      if (statusFilter !== "all" && bStatus !== statusFilter) return false;
      
      if (selectedYear !== "Todos") {
        const year = book.readingDate?.year?.toString();
        if (year !== selectedYear) return false;
      }
      
      if (searchText.trim().length > 0) {
        const matches = book.title
          .toLowerCase()
          .includes(searchText.trim().toLowerCase());
        if (!matches) return false;
      }
      
      return true;
    });
  }, [shelfBooks, statusFilter, selectedYear, searchText]);

  const canDrag =
    selectedShelf === "Todas" &&
    statusFilter === "all" &&
    selectedYear === "Todos" &&
    searchText.trim().length === 0;

  const handleDragEnd = useCallback<SortableGridDragEndCallback<Book>>(
    async ({ data }) => {
      if (!firebaseUser || !canDrag) return;
      try {
        await reorderBooks(firebaseUser.uid, data);
      } catch (error) {
        console.error("Erro ao reordenar livros:", error);
      }
    },
    [firebaseUser, canDrag]
  );

  const renderItem = useCallback<SortableGridRenderItem<Book>>(
    ({ item }) => <BookCard book={item} onPress={() => setEditingBook(item)} styles={styles} colors={colors} cardWidth={cardWidth} />,
    [styles, colors, cardWidth]
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.headerRow}>
        {searchOpen ? (
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar..."
              placeholderTextColor={colors.textSecondary}
              value={searchText}
              onChangeText={setSearchText}
              autoFocus
            />
            <Pressable
              onPress={() => {
                setSearchOpen(false);
                setSearchText("");
              }}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.mainHeaderCard}>
              <View style={styles.mainHeaderLeft}>
                <Text style={styles.shelfTitle}>{selectedShelf || "Sem Estante"}</Text>
                <Pressable
                  style={styles.changeShelfBtn}
                  onPress={() => setShelfModalVisible(true)}
                >
                  <Text style={styles.changeShelfText}>Mudar estante</Text>
                  <Ionicons name="sync-outline" size={12} color={colors.primary} />
                </Pressable>
              </View>
              <View style={styles.mainHeaderRight}>
                <Text style={styles.pageCounterLabel}>Paginômetro</Text>
                <Text style={styles.pageCounterNumber}>
                  {totalPagesRead.toLocaleString("pt-BR")}
                </Text>
              </View>
            </View>
            <Pressable style={styles.searchButtonCard} onPress={() => setSearchOpen(true)}>
              <Ionicons name="search" size={20} color={colors.textPrimary} />
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.statusRow}>
        <StatusFilterButton
          label="Todos"
          icon="apps"
          active={statusFilter === "all"}
          onPress={() => setStatusFilter("all")}
          iconColor={colors.textPrimary}
          activeColor={colors.primary}
          styles={styles}
        />
        <StatusFilterButton
          label="Lido"
          icon="bookmark"
          active={statusFilter === "lido"}
          onPress={() => setStatusFilter("lido")}
          iconColor={colors.readBadge}
          activeColor={colors.readBadge}
          styles={styles}
        />
        <StatusFilterButton
          label="Não Lido"
          icon="bookmark"
          active={statusFilter === "nao_lido"}
          onPress={() => setStatusFilter("nao_lido")}
          iconColor={colors.unreadBadge}
          activeColor={colors.unreadBadge}
          styles={styles}
        />
        <StatusFilterButton
          label="Abandonado"
          icon="bookmark"
          active={statusFilter === "abandonado"}
          onPress={() => setStatusFilter("abandonado")}
          iconColor={colors.abandonedBadge}
          activeColor={colors.abandonedBadge}
          styles={styles}
        />
      </View>

      <View style={styles.divider} />
      <Text style={styles.itemsCount}>{filteredBooks.length} itens encontrados</Text>
      
      <View>
        <FlatList
          horizontal
          data={availableYears}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yearPillsRow}
          renderItem={({ item }) => (
            <YearPill
              label={item}
              active={selectedYear === item}
              onPress={() => setSelectedYear(item)}
              styles={styles}
            />
          )}
        />
      </View>

      <Animated.ScrollView
        ref={scrollableRef}
        contentContainerStyle={filteredBooks.length === 0 ? styles.emptyScrollContent : styles.gridContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredBooks.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="book-outline" size={64} color={colors.textSecondary} style={{ opacity: 0.5 }} />
            <Text style={styles.emptyStateTitle}>Nenhum livro por aqui</Text>
            <Pressable 
              style={styles.emptyStateButton} 
              onPress={() => navigation.navigate("Busca")}
            >
              <Ionicons name="add" size={20} color={colors.textSecondary} />
              <Text style={styles.emptyStateButtonText}>Clique aqui para adicionar livros</Text>
            </Pressable>
          </View>
        ) : (
          <Sortable.Grid
            data={filteredBooks}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            columns={numColumns}
            rowGap={GRID_GAP + 8}
            columnGap={GRID_GAP}
            sortEnabled={canDrag}
            hapticsEnabled
            scrollableRef={scrollableRef}
            onDragEnd={handleDragEnd}
          />
        )}
      </Animated.ScrollView>

      <ChangeShelfModal
        visible={shelfModalVisible}
        currentShelf={selectedShelf}
        onClose={() => setShelfModalVisible(false)}
        onSelectShelf={setSelectedShelf}
      />
      
      <EditBookModal
        visible={editingBook !== null}
        book={editingBook}
        onClose={() => setEditingBook(null)}
      />
    </SafeAreaView>
  );
}

// Componentes Auxiliares
function StatusFilterButton({ label, icon, active, onPress, iconColor, activeColor, activeTextColor = "#FFFFFF", styles }: any) {
  if (active) {
    return (
      <Pressable style={[styles.statusBtn, { backgroundColor: activeColor }]} onPress={onPress}>
        <Ionicons name={icon} size={16} color={activeTextColor} />
        <Text style={[styles.statusBtnTextActive, { color: activeTextColor }]}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable style={styles.statusBtnInactive} onPress={onPress}>
      <Ionicons name={icon} size={20} color={iconColor} />
    </Pressable>
  );
}

function YearPill({ label, active, onPress, styles }: any) {
  return (
    <Pressable onPress={onPress} style={[styles.yearPill, active && styles.yearPillActive]}>
      <Text style={[styles.yearPillText, active && styles.yearPillTextActive]}>{label}</Text>
    </Pressable>
  );
}

function BookCard({ book, onPress, styles, colors, cardWidth }: any) {
  const bStatus = getBookStatus(book);
  let badgeColor = colors.unreadBadge;
  
  if (bStatus === "lido") badgeColor = colors.readBadge;
  if (bStatus === "abandonado") badgeColor = colors.abandonedBadge;

  let percentage = 0;
  if (bStatus === "lido") {
    percentage = 100;
  } else if (book.pageCount > 0) {
    percentage = Math.floor(((book.currentPage || 0) / book.pageCount) * 100);
    if (percentage > 100) percentage = 100;
  }

  return (
    <View style={[styles.cardContainer, { width: cardWidth }]}>
      <Pressable style={styles.bookCoverWrapper} onPress={onPress}>
        {book.coverUrl ? (
          <Image source={{ uri: book.coverUrl }} style={styles.bookCover} />
        ) : (
          <Image source={require("../../../assets/no-cover.png")} style={styles.bookCover} />
        )}
        <Ionicons name="bookmark" size={36} color={badgeColor} style={styles.bookmarkRibbon} />
      </Pressable>
      <View style={styles.cardFooter}>
        <Text style={styles.percentText}>{percentage}%</Text>
        <Pressable onPress={onPress} hitSlop={8}>
          <Ionicons name="ellipsis-horizontal" size={16} color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

// Estilos Dinâmicos
const getStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: {
    flexDirection: "row",
    paddingHorizontal: CONTAINER_PADDING,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  mainHeaderCard: {
    flex: 1,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  mainHeaderLeft: { justifyContent: "center" },
  shelfTitle: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
  changeShelfBtn: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 4 },
  changeShelfText: { color: colors.primary, fontSize: 13 },
  mainHeaderRight: { alignItems: "flex-end", justifyContent: "center" },
  pageCounterLabel: { fontSize: 12, color: colors.textPrimary, marginBottom: 2 },
  pageCounterNumber: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
  searchButtonCard: {
    width: 60,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 60,
  },
  searchInput: { flex: 1, paddingHorizontal: 12, fontSize: 16, color: colors.textPrimary },
  statusRow: {
    flexDirection: "row",
    paddingHorizontal: CONTAINER_PADDING,
    gap: 10,
    alignItems: "center",
  },
  statusBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 24,
    gap: 6,
  },
  statusBtnTextActive: { color: "#FFFFFF", fontWeight: "600", fontSize: 14 },
  statusBtnInactive: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.backgroundAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: colors.backgroundAlt,
    marginHorizontal: CONTAINER_PADDING,
    marginTop: 20,
    marginBottom: 20,
  },
  itemsCount: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    paddingHorizontal: CONTAINER_PADDING,
    marginBottom: 16,
  },
  yearPillsRow: { paddingHorizontal: CONTAINER_PADDING, gap: 10, paddingBottom: 8 },
  yearPill: {
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
  },
  yearPillActive: { backgroundColor: colors.primary },
  yearPillText: { color: colors.textPrimary, fontSize: 14, fontWeight: "600" },
  yearPillTextActive: { color: "#FFFFFF" },
  gridContent: {
    paddingHorizontal: CONTAINER_PADDING,
    paddingTop: 16,
    paddingBottom: 32,
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 32,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  emptyStateTitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 24,
    fontWeight: '500',
  },
  emptyStateButton: {
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyStateButtonText: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 15,
  },
  bookCoverWrapper: {
    width: "100%",
    aspectRatio: 2 / 3,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: colors.backgroundAlt,
  },
  bookCover: { width: "100%", height: "100%" },
  bookmarkRibbon: {
    position: "absolute",
    top: -6,
    left: 4,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 4,
  },
  percentText: { fontSize: 12, fontWeight: "600", color: colors.textPrimary },
});