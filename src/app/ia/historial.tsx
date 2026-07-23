import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  deleteAiHistoryItem,
  getAiHistory,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { ConsultaIa } from "../../types";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AiHistoryScreen() {
  const {
    autenticado,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [items, setItems] = useState<ConsultaIa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    if (!token) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setItems(await getAiHistory(token));
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente.",
        );

        router.replace("/(auth)/login");
        return;
      }

      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar el historial.",
      );
    } finally {
      setLoading(false);
    }
  }, [cerrarSesion, token]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  function confirmDelete(item: ConsultaIa) {
    if (!token) return;

    Alert.alert(
      "Eliminar consulta",
      "Esta consulta se eliminará del historial.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAiHistoryItem(token, item.id);
              setItems((current) =>
                current.filter((currentItem) => currentItem.id !== item.id),
              );
            } catch (requestError) {
              Alert.alert(
                "No se pudo eliminar",
                requestError instanceof ApiError
                  ? requestError.message
                  : "Ocurrió un error inesperado.",
              );
            }
          },
        },
      ],
    );
  }

  if (cargandoSesion || loading) {
    return <LoadingState message="Consultando historial..." />;
  }

  if (!autenticado || !token) {
    return (
      <View style={styles.guest}>
        <Ionicons
          name="lock-closed-outline"
          size={48}
          color={colors.primary}
        />

        <Text style={styles.guestTitle}>Inicia sesión para ver el historial</Text>

        <Pressable
          style={styles.loginButton}
          onPress={() => router.replace("/(auth)/login")}
        >
          <Text style={styles.loginText}>Iniciar sesión</Text>
        </Pressable>
      </View>
    );
  }

  if (error && items.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={loadHistory}
      />
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Tus consultas</Text>

          <Text style={styles.subtitle}>
            {items.length} resultado(s) guardado(s)
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons
            name="time-outline"
            size={48}
            color={colors.textMuted}
          />

          <Text style={styles.emptyTitle}>Aún no hay consultas</Text>

          <Text style={styles.emptyText}>
            Utiliza el chat o las recomendaciones para crear tu historial.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.typeIcon,
                item.tipo === "recomendacion"
                  ? styles.recommendationIcon
                  : styles.chatIcon,
              ]}
            >
              <Ionicons
                name={
                  item.tipo === "recomendacion"
                    ? "sparkles-outline"
                    : "chatbubble-ellipses-outline"
                }
                size={21}
                color={
                  item.tipo === "recomendacion"
                    ? "#B45309"
                    : "#6D28D9"
                }
              />
            </View>

            <View style={styles.cardIdentity}>
              <Text style={styles.typeText}>
                {item.tipo === "recomendacion"
                  ? "Recomendación"
                  : "Chat de catálogo"}
              </Text>

              <Text style={styles.date}>
                {formatDate(item.created_at)}
              </Text>
            </View>

            <Pressable onPress={() => confirmDelete(item)}>
              <Ionicons
                name="trash-outline"
                size={20}
                color={colors.danger}
              />
            </Pressable>
          </View>

          <Text style={styles.questionLabel}>Consulta</Text>
          <Text style={styles.question}>{item.pregunta}</Text>

          <Text style={styles.responseLabel}>Respuesta</Text>
          <Text style={styles.response}>{item.respuesta}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 34,
  },
  header: {
    marginBottom: 17,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 4,
    color: colors.textMuted,
  },
  card: {
    marginBottom: 14,
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  typeIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  chatIcon: {
    backgroundColor: "#EDE9FE",
  },
  recommendationIcon: {
    backgroundColor: "#FEF3C7",
  },
  cardIdentity: {
    flex: 1,
  },
  typeText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  date: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 11,
  },
  questionLabel: {
    marginTop: 16,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  question: {
    marginTop: 4,
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
  },
  responseLabel: {
    marginTop: 14,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  response: {
    marginTop: 5,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  empty: {
    minHeight: 350,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 14,
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  emptyText: {
    marginTop: 7,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  guest: {
    flex: 1,
    padding: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  guestTitle: {
    marginTop: 17,
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
  },
  loginButton: {
    marginTop: 22,
    width: "100%",
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  loginText: {
    color: colors.white,
    fontWeight: "900",
  },
});
