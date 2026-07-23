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
import { ApiError, getPurchases } from "../../services/api";
import { colors } from "../../theme/colors";
import { Compra } from "../../types";
import { formatCurrency } from "../../utils/format";
import {
  paymentMethodLabel,
  paymentStatusLabel,
  shippingStatusLabel,
} from "../../utils/orderStatus";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusStyles(status: string, type: "payment" | "shipping") {
  if (status === "cancelada" || status === "cancelado") {
    return {
      container: styles.dangerStatus,
      text: styles.dangerStatusText,
    };
  }

  if (
    status === "pagada" ||
    status === "entregado"
  ) {
    return {
      container: styles.successStatus,
      text: styles.successStatusText,
    };
  }

  if (type === "shipping" && status === "en_transito") {
    return {
      container: styles.infoStatus,
      text: styles.infoStatusText,
    };
  }

  return {
    container: styles.warningStatus,
    text: styles.warningStatusText,
  };
}

export default function PurchasesScreen() {
  const {
    autenticado,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [purchases, setPurchases] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPurchases = useCallback(async () => {
    if (!token) {
      setPurchases([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setPurchases(await getPurchases(token));
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente para consultar tus compras.",
        );

        return;
      }

      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar las compras.",
      );
    } finally {
      setLoading(false);
    }
  }, [cerrarSesion, token]);

  useFocusEffect(
    useCallback(() => {
      loadPurchases();
    }, [loadPurchases]),
  );

  if (cargandoSesion || (loading && autenticado)) {
    return <LoadingState message="Consultando tus compras..." />;
  }

  if (!autenticado || !token) {
    return (
      <View style={styles.guest}>
        <Ionicons
          name="receipt-outline"
          size={52}
          color={colors.primary}
        />

        <Text style={styles.guestTitle}>
          Tus compras aparecerán aquí
        </Text>

        <Text style={styles.guestText}>
          Inicia sesión para consultar pagos, envíos y detalles de tus
          pedidos.
        </Text>

        <Pressable
          style={styles.loginButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.loginText}>Iniciar sesión</Text>
        </Pressable>
      </View>
    );
  }

  if (error && purchases.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={loadPurchases}
      />
    );
  }

  return (
    <FlatList
      data={purchases}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Historial de compras</Text>

          <Text style={styles.subtitle}>
            {purchases.length} compra(s) registrada(s)
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons
            name="bag-handle-outline"
            size={48}
            color={colors.textMuted}
          />

          <Text style={styles.emptyTitle}>
            Todavía no tienes compras
          </Text>

          <Text style={styles.emptyText}>
            Agrega productos al carrito y confirma tu primera compra.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const paymentStyle = statusStyles(item.estado, "payment");
        const shippingStyle = statusStyles(
          item.estado_envio,
          "shipping",
        );

        return (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: "/compra/[id]",
                params: {
                  id: String(item.id),
                },
              })
            }
          >
            <View style={styles.topRow}>
              <View style={styles.identity}>
                <Text style={styles.purchaseId}>
                  Compra #{item.id}
                </Text>

                <Text style={styles.date}>
                  {formatDate(item.fecha)}
                </Text>

                <Text style={styles.method}>
                  {paymentMethodLabel(item.metodo_pago)}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.textMuted}
              />
            </View>

            <View style={styles.statusGrid}>
              <View style={styles.statusColumn}>
                <Text style={styles.statusLabel}>Pago</Text>

                <View
                  style={[
                    styles.status,
                    paymentStyle.container,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      paymentStyle.text,
                    ]}
                  >
                    {paymentStatusLabel(item.estado)}
                  </Text>
                </View>
              </View>

              <View style={styles.statusColumn}>
                <Text style={styles.statusLabel}>Envío</Text>

                <View
                  style={[
                    styles.status,
                    shippingStyle.container,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      shippingStyle.text,
                    ]}
                  >
                    {shippingStatusLabel(item.estado_envio)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.bottomRow}>
              <Text style={styles.itemsCount}>
                {item.items.length} producto(s)
              </Text>

              <Text style={styles.total}>
                {formatCurrency(item.total)}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 30,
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
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  identity: {
    flex: 1,
  },
  purchaseId: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  date: {
    marginTop: 5,
    color: colors.textMuted,
    fontSize: 12,
  },
  method: {
    marginTop: 4,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  statusGrid: {
    marginTop: 15,
    flexDirection: "row",
    gap: 10,
  },
  statusColumn: {
    flex: 1,
  },
  statusLabel: {
    marginBottom: 6,
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  status: {
    minHeight: 34,
    paddingHorizontal: 9,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
    textTransform: "uppercase",
  },
  successStatus: {
    backgroundColor: colors.successSoft,
  },
  successStatusText: {
    color: colors.success,
  },
  dangerStatus: {
    backgroundColor: colors.dangerSoft,
  },
  dangerStatusText: {
    color: colors.danger,
  },
  warningStatus: {
    backgroundColor: colors.warningSoft,
  },
  warningStatusText: {
    color: colors.warning,
  },
  infoStatus: {
    backgroundColor: "#E0F2FE",
  },
  infoStatusText: {
    color: "#0369A1",
  },
  bottomRow: {
    marginTop: 17,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemsCount: {
    color: colors.textMuted,
    fontSize: 13,
  },
  total: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  empty: {
    minHeight: 360,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  emptyTitle: {
    marginTop: 15,
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  emptyText: {
    marginTop: 7,
    color: colors.textMuted,
    lineHeight: 21,
    textAlign: "center",
  },
  guest: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 26,
  },
  guestTitle: {
    marginTop: 20,
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
    textAlign: "center",
  },
  guestText: {
    marginTop: 9,
    color: colors.textMuted,
    lineHeight: 22,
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
