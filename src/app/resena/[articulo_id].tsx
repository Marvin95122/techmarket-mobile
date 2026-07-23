import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ErrorState } from "../../components/ErrorState";
import { KeyboardAwareScrollView } from "../../components/KeyboardAwareScrollView";
import { LoadingState } from "../../components/LoadingState";
import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  createReview,
  deleteReview,
  getArticle,
  getReviews,
  updateReview,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { Articulo, Resena } from "../../types";
import {
  finalPrice,
  formatCurrency,
  relationName,
} from "../../utils/format";

function reviewerId(review: Resena): number | undefined {
  if (review.usuario_id) return review.usuario_id;

  if (
    review.usuario &&
    typeof review.usuario === "object"
  ) {
    return review.usuario.id;
  }

  return undefined;
}

export default function ReviewProductScreen() {
  const {
    articulo_id,
  } = useLocalSearchParams<{ articulo_id: string }>();

  const {
    autenticado,
    usuario,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [article, setArticle] = useState<Articulo | null>(null);
  const [reviews, setReviews] = useState<Resena[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const ownReview = useMemo(
    () =>
      usuario
        ? reviews.find(
            (review) => reviewerId(review) === usuario.id,
          )
        : undefined,
    [reviews, usuario],
  );

  const loadData = useCallback(async () => {
    if (!articulo_id) {
      setError("No se recibió el identificador del producto.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [articleData, reviewData] = await Promise.all([
        getArticle(articulo_id),
        getReviews(articulo_id),
      ]);

      setArticle(articleData);
      setReviews(reviewData);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar el producto.",
      );
    } finally {
      setLoading(false);
    }
  }, [articulo_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (ownReview) {
      setRating(ownReview.calificacion);
      setComment(ownReview.comentario);
    } else {
      setRating(5);
      setComment("");
    }
  }, [ownReview]);

  async function handleExpiredSession() {
    await cerrarSesion();

    Alert.alert(
      "Sesión expirada",
      "Inicia sesión nuevamente para continuar.",
      [
        {
          text: "Ir al login",
          onPress: () => router.replace("/(auth)/login"),
        },
      ],
    );
  }

  async function saveReview() {
    if (!article || !token) return;

    const cleanComment = comment.trim();

    if (!cleanComment) {
      Alert.alert(
        "Comentario requerido",
        "Escribe tu experiencia con el producto.",
      );
      return;
    }

    setSaving(true);

    try {
      if (ownReview) {
        await updateReview(
          token,
          ownReview.id,
          rating,
          cleanComment,
        );
      } else {
        await createReview(
          token,
          article.id,
          rating,
          cleanComment,
        );
      }

      await loadData();

      Alert.alert(
        "Reseña guardada",
        ownReview
          ? "Tu reseña fue actualizada correctamente."
          : "Tu opinión fue publicada como compra verificada.",
        [
          {
            text: "Aceptar",
            onPress: () => router.back(),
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
        "No se pudo guardar",
        requestError instanceof ApiError
          ? requestError.message
          : "Ocurrió un error inesperado.",
      );
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!ownReview || !token) return;

    Alert.alert(
      "Eliminar reseña",
      "Esta acción no se puede deshacer.",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            setSaving(true);

            try {
              await deleteReview(token, ownReview.id);

              Alert.alert(
                "Reseña eliminada",
                "Tu reseña fue eliminada correctamente.",
                [
                  {
                    text: "Aceptar",
                    onPress: () => router.back(),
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
                "No se pudo eliminar",
                requestError instanceof ApiError
                  ? requestError.message
                  : "Ocurrió un error inesperado.",
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  if (cargandoSesion || loading) {
    return <LoadingState message="Preparando tu reseña..." />;
  }

  if (!autenticado || !token || !usuario) {
    return (
      <ErrorState
        message="Debes iniciar sesión para escribir una reseña."
        onRetry={() => router.replace("/(auth)/login")}
      />
    );
  }

  if (error || !article) {
    return (
      <ErrorState
        message={error || "El producto no existe."}
        onRetry={loadData}
      />
    );
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.content}
    >
      <View style={styles.verifiedHeader}>
        <View style={styles.verifiedIcon}>
          <Ionicons
            name="shield-checkmark"
            size={27}
            color={colors.success}
          />
        </View>

        <View style={styles.verifiedTextArea}>
          <Text style={styles.verifiedTitle}>
            Compra verificada
          </Text>

          <Text style={styles.verifiedDescription}>
            Tu reseña estará vinculada a una compra pagada de este producto.
          </Text>
        </View>
      </View>

      <View style={styles.productCard}>
        <Text style={styles.productCategory}>
          {relationName(article.categoria, "Producto")}
        </Text>

        <Text style={styles.productName}>{article.nombre}</Text>

        <View style={styles.productMeta}>
          <Text style={styles.productBrand}>
            {relationName(article.marca, "Sin marca")}
          </Text>

          <Text style={styles.productPrice}>
            {formatCurrency(finalPrice(article))}
          </Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>
          {ownReview
            ? "Editar mi reseña"
            : "Comparte tu experiencia"}
        </Text>

        <Text style={styles.formDescription}>
          Tu opinión ayuda a otros compradores a tomar una mejor decisión.
        </Text>

        <Text style={styles.label}>Calificación</Text>

        <View style={styles.stars}>
          {Array.from({ length: 5 }).map((_, index) => {
            const value = index + 1;

            return (
              <Pressable
                key={value}
                style={styles.starButton}
                onPress={() => setRating(value)}
              >
                <Ionicons
                  name={
                    value <= rating
                      ? "star"
                      : "star-outline"
                  }
                  size={36}
                  color="#F59E0B"
                />
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.ratingText}>
          {rating === 1
            ? "Muy malo"
            : rating === 2
              ? "Malo"
              : rating === 3
                ? "Regular"
                : rating === 4
                  ? "Bueno"
                  : "Excelente"}
        </Text>

        <Text style={styles.label}>Comentario</Text>

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="Describe el rendimiento, calidad y experiencia de uso"
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={800}
          textAlignVertical="top"
          style={styles.commentInput}
        />

        <Text style={styles.counter}>
          {comment.length}/800
        </Text>

        <Pressable
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          disabled={saving}
          onPress={saveReview}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons
                name={ownReview ? "save-outline" : "send-outline"}
                size={20}
                color={colors.white}
              />

              <Text style={styles.saveButtonText}>
                {ownReview
                  ? "Actualizar reseña"
                  : "Publicar reseña"}
              </Text>
            </>
          )}
        </Pressable>

        {ownReview ? (
          <Pressable
            style={[
              styles.deleteButton,
              saving && styles.disabledButton,
            ]}
            disabled={saving}
            onPress={confirmDelete}
          >
            <Ionicons
              name="trash-outline"
              size={19}
              color={colors.danger}
            />

            <Text style={styles.deleteButtonText}>
              Eliminar mi reseña
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.policy}>
        Las reseñas solo pueden publicarse para productos incluidos en compras
        pagadas. Una compra cancelada no habilita esta función.
      </Text>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 36,
  },
  verifiedHeader: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    backgroundColor: colors.successSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  verifiedIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedTextArea: {
    flex: 1,
  },
  verifiedTitle: {
    color: colors.success,
    fontSize: 16,
    fontWeight: "900",
  },
  verifiedDescription: {
    marginTop: 4,
    color: colors.success,
    fontSize: 12,
    lineHeight: 18,
  },
  productCard: {
    marginTop: 15,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  productCategory: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  productName: {
    marginTop: 6,
    color: colors.text,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "900",
  },
  productMeta: {
    marginTop: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  productBrand: {
    color: colors.textMuted,
    fontSize: 13,
  },
  productPrice: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  formCard: {
    marginTop: 15,
    padding: 19,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  formTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900",
  },
  formDescription: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  label: {
    marginTop: 20,
    marginBottom: 9,
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
  },
  stars: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  starButton: {
    padding: 2,
  },
  ratingText: {
    marginTop: 7,
    color: "#B45309",
    fontSize: 12,
    fontWeight: "900",
    textAlign: "center",
  },
  commentInput: {
    minHeight: 135,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  counter: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 11,
    textAlign: "right",
  },
  saveButton: {
    marginTop: 16,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
  deleteButton: {
    marginTop: 11,
    minHeight: 49,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  deleteButtonText: {
    color: colors.danger,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.55,
  },
  policy: {
    marginTop: 15,
    paddingHorizontal: 8,
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
  },
});
