import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { useAuth } from "../../context/AuthContext";
import {
  addCartItem,
  ApiError,
  getArticle,
  getReviews,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { Articulo, Resena } from "../../types";
import {
  finalPrice,
  formatCurrency,
  hasDiscount,
  relationName,
} from "../../utils/format";

function reviewerName(review: Resena): string {
  if (!review.usuario) return "Usuario";
  if (typeof review.usuario === "string") return review.usuario;
  return review.usuario.nombre || "Usuario";
}

export default function ArticleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    autenticado,
    token,
    cerrarSesion,
  } = useAuth();

  const [article, setArticle] = useState<Articulo | null>(null);
  const [reviews, setReviews] = useState<Resena[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDetail = useCallback(async (refresh = false) => {
    if (!id) {
      setError("No se recibió el identificador del artículo.");
      setLoading(false);
      return;
    }

    refresh ? setRefreshing(true) : setLoading(true);
    setError("");

    try {
      const [articleData, reviewData] = await Promise.all([
        getArticle(id),
        getReviews(id),
      ]);

      setArticle(articleData);
      setReviews(reviewData);
      setQuantity(1);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar el artículo.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleExpiredSession() {
    await cerrarSesion();

    Alert.alert(
      "Sesión expirada",
      "Inicia sesión nuevamente para continuar.",
      [
        {
          text: "Ir al login",
          onPress: () => router.push("/(auth)/login"),
        },
      ],
    );
  }

  async function handleAddToCart() {
    if (!article) return;

    if (!autenticado || !token) {
      Alert.alert(
        "Inicia sesión",
        "Necesitas una cuenta para agregar productos al carrito.",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Ir al login",
            onPress: () => router.push("/(auth)/login"),
          },
        ],
      );

      return;
    }

    setAdding(true);

    try {
      await addCartItem(token, article.id, quantity);

      Alert.alert(
        "Producto agregado",
        `${quantity} unidad(es) se agregaron al carrito.`,
        [
          { text: "Continuar", style: "cancel" },
          {
            text: "Ver carrito",
            onPress: () => router.push("/(tabs)/carrito"),
          },
        ],
      );
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await handleExpiredSession();
        return;
      }

      Alert.alert(
        "No se pudo agregar",
        requestError instanceof ApiError
          ? requestError.message
          : "Ocurrió un error inesperado.",
      );
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <LoadingState message="Cargando producto..." />;
  }

  if (error || !article) {
    return (
      <ErrorState
        message={error || "El artículo no existe."}
        onRetry={() => loadDetail()}
      />
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDetail(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.imageCard}>
        {article.imagen_url ? (
          <Image
            source={{ uri: article.imagen_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imageFallback}>
            <Ionicons
              name="hardware-chip-outline"
              size={64}
              color={colors.primary}
            />
          </View>
        )}
      </View>

      <View style={styles.mainCard}>
        <Text style={styles.category}>
          {relationName(article.categoria, "Producto")}
        </Text>

        <Text style={styles.name}>{article.nombre}</Text>

        <View style={styles.priceRow}>
          <Text style={styles.finalPrice}>
            {formatCurrency(finalPrice(article))}
          </Text>

          {hasDiscount(article) ? (
            <Text style={styles.oldPrice}>
              {formatCurrency(article.precio)}
            </Text>
          ) : null}
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>Marca</Text>
            <Text style={styles.metaValue}>
              {relationName(article.marca)}
            </Text>
          </View>

          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>Disponibilidad</Text>
            <Text style={styles.metaValue}>
              {article.stock > 0
                ? `${article.stock} unidad(es)`
                : "Agotado"}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Descripción</Text>

        <Text style={styles.description}>
          {article.descripcion || "Sin descripción disponible."}
        </Text>

        <View style={styles.cartSection}>
          <Text style={styles.cartTitle}>Cantidad</Text>

          <View style={styles.quantityBox}>
            <Pressable
              style={[
                styles.quantityButton,
                quantity <= 1 && styles.disabledButton,
              ]}
              disabled={quantity <= 1}
              onPress={() => setQuantity((current) => current - 1)}
            >
              <Ionicons
                name="remove"
                size={21}
                color={colors.primary}
              />
            </Pressable>

            <Text style={styles.quantityValue}>{quantity}</Text>

            <Pressable
              style={[
                styles.quantityButton,
                quantity >= article.stock && styles.disabledButton,
              ]}
              disabled={quantity >= article.stock}
              onPress={() => setQuantity((current) => current + 1)}
            >
              <Ionicons
                name="add"
                size={21}
                color={colors.primary}
              />
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.addButton,
              (article.stock <= 0 || adding) &&
                styles.disabledAddButton,
            ]}
            disabled={article.stock <= 0 || adding}
            onPress={handleAddToCart}
          >
            {adding ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Ionicons
                  name="cart-outline"
                  size={21}
                  color={colors.white}
                />

                <Text style={styles.addButtonText}>
                  {article.stock > 0
                    ? "Agregar al carrito"
                    : "Producto agotado"}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.reviewNotice}>
        <View style={styles.reviewNoticeIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={25}
            color={colors.primary}
          />
        </View>

        <View style={styles.reviewNoticeText}>
          <Text style={styles.reviewNoticeTitle}>
            Reseñas de compradores
          </Text>

          <Text style={styles.reviewNoticeDescription}>
            Para mantener opiniones verificadas, solo puedes reseñar productos
            que hayas comprado. El acceso se encuentra en el detalle de cada
            compra pagada.
          </Text>
        </View>
      </View>

      {autenticado ? (
        <Pressable
          style={styles.purchasesButton}
          onPress={() => router.push("/(tabs)/compras")}
        >
          <Ionicons
            name="receipt-outline"
            size={20}
            color={colors.primary}
          />

          <Text style={styles.purchasesButtonText}>
            Ir a mis compras
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.reviewsHeader}>
        <Text style={styles.sectionTitle}>
          Opiniones de clientes
        </Text>

        <Text style={styles.reviewTotal}>{reviews.length}</Text>
      </View>

      {reviews.length === 0 ? (
        <View style={styles.emptyReviews}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={34}
            color={colors.textMuted}
          />

          <Text style={styles.emptyReviewsTitle}>
            Aún no hay reseñas
          </Text>
        </View>
      ) : (
        reviews.map((review) => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewerAvatar}>
                <Text style={styles.reviewerInitial}>
                  {reviewerName(review).charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.reviewerInfo}>
                <Text style={styles.reviewerName}>
                  {reviewerName(review)}
                </Text>

                <View style={styles.reviewStars}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Ionicons
                      key={index}
                      name={
                        index < review.calificacion
                          ? "star"
                          : "star-outline"
                      }
                      size={15}
                      color="#F59E0B"
                    />
                  ))}
                </View>
              </View>
            </View>

            <Text style={styles.reviewComment}>
              {review.comentario}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 34,
  },
  imageCard: {
    height: 270,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: colors.surfaceMuted,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mainCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  category: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  name: {
    marginTop: 7,
    color: colors.text,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: "900",
  },
  priceRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },
  finalPrice: {
    color: colors.text,
    fontSize: 29,
    fontWeight: "900",
  },
  oldPrice: {
    color: colors.textMuted,
    fontSize: 16,
    textDecorationLine: "line-through",
  },
  metaGrid: {
    marginTop: 18,
    flexDirection: "row",
    gap: 12,
  },
  metaBox: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
  },
  metaLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  metaValue: {
    marginTop: 4,
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  description: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 23,
  },
  cartSection: {
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cartTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  quantityBox: {
    marginTop: 12,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    overflow: "hidden",
  },
  quantityButton: {
    width: 46,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  disabledButton: {
    opacity: 0.35,
  },
  quantityValue: {
    width: 55,
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
    textAlign: "center",
  },
  addButton: {
    marginTop: 16,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  disabledAddButton: {
    opacity: 0.55,
  },
  addButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
  reviewNotice: {
    marginTop: 16,
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    gap: 12,
  },
  reviewNoticeIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewNoticeText: {
    flex: 1,
  },
  reviewNoticeTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  reviewNoticeDescription: {
    marginTop: 5,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  purchasesButton: {
    marginTop: 11,
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  purchasesButtonText: {
    color: colors.primary,
    fontWeight: "900",
  },
  reviewsHeader: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  reviewTotal: {
    color: colors.primary,
    fontWeight: "900",
  },
  emptyReviews: {
    padding: 25,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
  },
  emptyReviewsTitle: {
    marginTop: 11,
    color: colors.textMuted,
    fontWeight: "800",
  },
  reviewCard: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  reviewerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewerInitial: {
    color: colors.primary,
    fontWeight: "900",
  },
  reviewerInfo: {
    flex: 1,
  },
  reviewerName: {
    color: colors.text,
    fontWeight: "900",
  },
  reviewStars: {
    marginTop: 4,
    flexDirection: "row",
    gap: 1,
  },
  reviewComment: {
    marginTop: 12,
    color: colors.textMuted,
    lineHeight: 21,
  },
});
