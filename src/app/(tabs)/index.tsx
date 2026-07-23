import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { ProductCard } from "../../components/ProductCard";
import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  getArticles,
  getCategories,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { Articulo, Categoria } from "../../types";
import { relationName } from "../../utils/format";

export default function HomeScreen() {
  const { usuario, autenticado } = useAuth();

  const [articles, setArticles] = useState<Articulo[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadContent = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");

    try {
      const [articleData, categoryData] = await Promise.all([
        getArticles(),
        getCategories(),
      ]);

      setArticles(articleData);
      setCategories(categoryData);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar el catálogo.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const filteredArticles = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");

    return articles.filter((article) => {
      const articleCategoryId =
        typeof article.categoria === "object" && article.categoria
          ? article.categoria.id
          : article.categoria_id;

      const matchesCategory =
        selectedCategory === null ||
        articleCategoryId === selectedCategory;

      const searchable = [
        article.nombre,
        article.descripcion,
        relationName(article.categoria, ""),
        relationName(article.marca, ""),
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("es");

      const matchesSearch = !term || searchable.includes(term);

      return matchesCategory && matchesSearch;
    });
  }, [articles, search, selectedCategory]);

  if (loading) {
    return <LoadingState message="Preparando el catálogo..." />;
  }

  if (error && articles.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={() => loadContent()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={filteredArticles}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ProductCard article={item} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadContent(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            <View style={styles.topBar}>
              <View style={styles.brandArea}>
                <View style={styles.logo}>
                  <Ionicons
                    name="hardware-chip"
                    size={25}
                    color={colors.white}
                  />
                </View>

                <View style={styles.brandText}>
                  <Text style={styles.brandName}>TechMarket Oaxaca</Text>
                  <Text style={styles.greeting}>
                    {autenticado && usuario
                      ? `Hola, ${usuario.nombre.split(" ")[0]}`
                      : "Tecnología a tu alcance"}
                  </Text>
                </View>
              </View>

              <Pressable
                style={styles.accountButton}
                onPress={() => router.push("/(tabs)/perfil")}
              >
                <Ionicons
                  name={autenticado ? "person" : "person-outline"}
                  size={21}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <View style={styles.intro}>
              <Text style={styles.introTitle}>
                Encuentra el equipo ideal para ti
              </Text>

              <Text style={styles.introText}>
                Explora productos disponibles, compara precios y aprovecha las promociones.
              </Text>
            </View>

            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={21}
                color={colors.textMuted}
              />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar productos, marcas o categorías"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                returnKeyType="search"
              />

              {search ? (
                <Pressable onPress={() => setSearch("")}>
                  <Ionicons
                    name="close-circle"
                    size={21}
                    color={colors.textMuted}
                  />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.quickActions}>
              <Pressable
                style={styles.quickAction}
                onPress={() => router.push("/ia/chat")}
              >
                <View style={[styles.quickIcon, styles.chatIcon]}>
                  <Ionicons
                    name="chatbubbles-outline"
                    size={23}
                    color="#6D28D9"
                  />
                </View>

                <View style={styles.quickText}>
                  <Text style={styles.quickTitle}>Asistente IA</Text>
                  <Text style={styles.quickSubtitle}>Pregunta por productos</Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>

              <Pressable
                style={styles.quickAction}
                onPress={() => router.push("/ia/recomendaciones")}
              >
                <View style={[styles.quickIcon, styles.recommendIcon]}>
                  <Ionicons
                    name="sparkles-outline"
                    size={23}
                    color="#B45309"
                  />
                </View>

                <View style={styles.quickText}>
                  <Text style={styles.quickTitle}>Recomendaciones</Text>
                  <Text style={styles.quickSubtitle}>Según tu presupuesto</Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Categorías</Text>
              <Pressable onPress={() => router.push("/(tabs)/categorias")}>
                <Text style={styles.seeAll}>Ver todas</Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              <Pressable
                style={[
                  styles.categoryChip,
                  selectedCategory === null && styles.categoryChipActive,
                ]}
                onPress={() => setSelectedCategory(null)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    selectedCategory === null && styles.categoryChipTextActive,
                  ]}
                >
                  Todos
                </Text>
              </Pressable>

              {categories.map((category) => (
                <Pressable
                  key={category.id}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category.id &&
                      styles.categoryChipActive,
                  ]}
                  onPress={() =>
                    setSelectedCategory((current) =>
                      current === category.id ? null : category.id,
                    )
                  }
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === category.id &&
                        styles.categoryChipTextActive,
                    ]}
                  >
                    {category.nombre}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.productsHeader}>
              <View>
                <Text style={styles.sectionTitle}>Productos</Text>
                <Text style={styles.results}>
                  {filteredArticles.length} resultado(s)
                </Text>
              </View>

              <View style={styles.productsIcon}>
                <Ionicons
                  name="cube-outline"
                  size={21}
                  color={colors.primary}
                />
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          <EmptyState
            title="No encontramos productos"
            message="Prueba con otro texto o selecciona una categoría diferente."
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  topBar: {
    paddingTop: 8,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    flex: 1,
  },
  brandName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  greeting: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 12,
  },
  accountButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  intro: {
    marginBottom: 17,
  },
  introTitle: {
    maxWidth: 310,
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "900",
  },
  introText: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  searchBox: {
    minHeight: 54,
    paddingHorizontal: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  quickActions: {
    marginTop: 17,
    gap: 11,
  },
  quickAction: {
    minHeight: 72,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  chatIcon: {
    backgroundColor: "#EDE9FE",
  },
  recommendIcon: {
    backgroundColor: "#FEF3C7",
  },
  quickText: {
    flex: 1,
  },
  quickTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  quickSubtitle: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
  },
  sectionHeader: {
    marginTop: 25,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  seeAll: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  categoryList: {
    gap: 9,
    paddingRight: 4,
  },
  categoryChip: {
    minHeight: 39,
    paddingHorizontal: 15,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  categoryChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  categoryChipTextActive: {
    color: colors.white,
  },
  productsHeader: {
    marginTop: 25,
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  results: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
  },
  productsIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
