import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  getBrands,
  getCategories,
  requestRecommendations,
} from "../../services/api";
import { colors } from "../../theme/colors";
import {
  Categoria,
  IaRecommendationResponse,
  Marca,
} from "../../types";
import { formatCurrency } from "../../utils/format";

export default function RecommendationsScreen() {
  const {
    autenticado,
    token,
    cerrarSesion,
  } = useAuth();

  const [budget, setBudget] = useState("");
  const [useDescription, setUseDescription] = useState("");
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [brands, setBrands] = useState<Marca[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [brandId, setBrandId] = useState<number | null>(null);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [sending, setSending] = useState(false);
  const [result, setResult] =
    useState<IaRecommendationResponse | null>(null);

  useEffect(() => {
    async function loadFilters() {
      try {
        const [categoryData, brandData] = await Promise.all([
          getCategories(),
          getBrands(),
        ]);

        setCategories(categoryData);
        setBrands(brandData);
      } catch {
        // Los filtros son opcionales; la pantalla continúa funcionando.
      } finally {
        setLoadingFilters(false);
      }
    }

    loadFilters();
  }, []);

  async function submit() {
    if (!autenticado || !token) {
      router.replace("/(auth)/login");
      return;
    }

    const numericBudget = Number(budget);
    const cleanUse = useDescription.trim();

    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      Alert.alert(
        "Presupuesto inválido",
        "Escribe una cantidad mayor que cero.",
      );
      return;
    }

    if (!cleanUse) {
      Alert.alert(
        "Uso requerido",
        "Describe para qué necesitas el producto.",
      );
      return;
    }

    setSending(true);
    setResult(null);

    try {
      const response = await requestRecommendations(token, {
        presupuesto: numericBudget,
        uso: cleanUse,
        categoria_id: categoryId,
        marca_id: brandId,
      });

      setResult(response);
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente.",
          [
            {
              text: "Ir al login",
              onPress: () => router.replace("/(auth)/login"),
            },
          ],
        );

        return;
      }

      Alert.alert(
        "No fue posible generar recomendaciones",
        requestError instanceof ApiError &&
        requestError.status === 502
          ? "Gemini está temporalmente saturado. Espera un momento e inténtalo nuevamente."
          : requestError instanceof ApiError
            ? requestError.message
            : "Ocurrió un error inesperado.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.intro}>
        <View style={styles.introIcon}>
          <Ionicons
            name="sparkles"
            size={27}
            color="#B45309"
          />
        </View>

        <View style={styles.introText}>
          <Text style={styles.title}>Encuentra tu mejor opción</Text>
          <Text style={styles.subtitle}>
            Recibe recomendaciones basadas en productos reales disponibles.
          </Text>
        </View>
      </View>

      <Text style={styles.label}>Presupuesto máximo</Text>

      <View style={styles.inputBox}>
        <Text style={styles.currency}>$</Text>

        <TextInput
          value={budget}
          onChangeText={setBudget}
          placeholder="Ejemplo: 15000"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          keyboardType="decimal-pad"
        />

        <Text style={styles.currencyCode}>MXN</Text>
      </View>

      <Text style={styles.label}>¿Para qué lo necesitas?</Text>

      <TextInput
        value={useDescription}
        onChangeText={setUseDescription}
        placeholder="Ejemplo: estudiar programación, videollamadas y edición básica"
        placeholderTextColor={colors.textMuted}
        style={styles.useInput}
        multiline
        maxLength={300}
        textAlignVertical="top"
      />

      <Text style={styles.counter}>
        {useDescription.length}/300
      </Text>

      <Text style={styles.optionalTitle}>Filtros opcionales</Text>

      {loadingFilters ? (
        <ActivityIndicator
          color={colors.primary}
          style={styles.filterLoading}
        />
      ) : (
        <>
          <Text style={styles.filterLabel}>Categoría</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Pressable
              style={[
                styles.chip,
                categoryId === null && styles.chipActive,
              ]}
              onPress={() => setCategoryId(null)}
            >
              <Text
                style={[
                  styles.chipText,
                  categoryId === null && styles.chipTextActive,
                ]}
              >
                Cualquiera
              </Text>
            </Pressable>

            {categories.map((category) => (
              <Pressable
                key={category.id}
                style={[
                  styles.chip,
                  categoryId === category.id && styles.chipActive,
                ]}
                onPress={() =>
                  setCategoryId((current) =>
                    current === category.id ? null : category.id,
                  )
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    categoryId === category.id && styles.chipTextActive,
                  ]}
                >
                  {category.nombre}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={styles.filterLabel}>Marca</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Pressable
              style={[
                styles.chip,
                brandId === null && styles.chipActive,
              ]}
              onPress={() => setBrandId(null)}
            >
              <Text
                style={[
                  styles.chipText,
                  brandId === null && styles.chipTextActive,
                ]}
              >
                Cualquiera
              </Text>
            </Pressable>

            {brands.map((brand) => (
              <Pressable
                key={brand.id}
                style={[
                  styles.chip,
                  brandId === brand.id && styles.chipActive,
                ]}
                onPress={() =>
                  setBrandId((current) =>
                    current === brand.id ? null : brand.id,
                  )
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    brandId === brand.id && styles.chipTextActive,
                  ]}
                >
                  {brand.nombre}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      <Pressable
        style={[
          styles.submitButton,
          sending && styles.submitButtonDisabled,
        ]}
        disabled={sending}
        onPress={submit}
      >
        {sending ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Ionicons
              name="sparkles-outline"
              size={21}
              color={colors.white}
            />

            <Text style={styles.submitText}>
              Generar recomendaciones
            </Text>
          </>
        )}
      </Pressable>

      {result ? (
        <View style={styles.resultSection}>
          <Text style={styles.resultTitle}>Recomendación del asistente</Text>

          <View style={styles.answerCard}>
            <Text style={styles.answerText}>{result.respuesta}</Text>
          </View>

          <Text style={styles.productsTitle}>Productos considerados</Text>

          {result.productos_recomendados.map((product) => (
            <Pressable
              key={product.id}
              style={styles.productCard}
              onPress={() =>
                router.push({
                  pathname: "/articulo/[id]",
                  params: { id: String(product.id) },
                })
              }
            >
              <View style={styles.productInfo}>
                <Text style={styles.productCategory}>
                  {product.categoria.nombre} · {product.marca.nombre}
                </Text>

                <Text style={styles.productName}>{product.nombre}</Text>

                <Text style={styles.productMeta}>
                  Stock: {product.stock} · Calificación:{" "}
                  {product.calificacion_promedio.toFixed(1)}
                </Text>
              </View>

              <View style={styles.productPriceArea}>
                <Text style={styles.productPrice}>
                  {formatCurrency(product.precio_final)}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.textMuted}
                />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 36,
  },
  intro: {
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    gap: 13,
  },
  introIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  introText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 5,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    marginTop: 20,
    marginBottom: 8,
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
  },
  inputBox: {
    minHeight: 54,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  currency: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  input: {
    flex: 1,
    paddingHorizontal: 9,
    color: colors.text,
    fontSize: 15,
  },
  currencyCode: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  useInput: {
    minHeight: 110,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 14,
  },
  counter: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 11,
    textAlign: "right",
  },
  optionalTitle: {
    marginTop: 22,
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  filterLoading: {
    marginVertical: 20,
  },
  filterLabel: {
    marginTop: 15,
    marginBottom: 8,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  chips: {
    gap: 8,
    paddingRight: 5,
  },
  chip: {
    minHeight: 39,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  chipTextActive: {
    color: colors.white,
  },
  submitButton: {
    marginTop: 24,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: colors.white,
    fontWeight: "900",
  },
  resultSection: {
    marginTop: 28,
  },
  resultTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  answerCard: {
    marginTop: 11,
    padding: 17,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#DDD6FE",
    backgroundColor: "#F5F3FF",
  },
  answerText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  productsTitle: {
    marginTop: 22,
    marginBottom: 11,
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  productCard: {
    marginBottom: 11,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  productInfo: {
    flex: 1,
  },
  productCategory: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  productName: {
    marginTop: 4,
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  productMeta: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 11,
  },
  productPriceArea: {
    alignItems: "flex-end",
    gap: 7,
  },
  productPrice: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
});
