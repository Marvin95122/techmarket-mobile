import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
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
  deleteCartItem,
  getCart,
  updateCartItem,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { CarritoItem } from "../../types";
import { formatCurrency } from "../../utils/format";

export default function CartScreen() {
  const {
    autenticado,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [items, setItems] = useState<CarritoItem[]>([]);
  const [total, setTotal] = useState<number | string>(0);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const handleAuthError = useCallback(
    async (requestError: unknown) => {
      if (requestError instanceof ApiError && requestError.status === 401) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Tu token expiró. Inicia sesión nuevamente.",
          [
            {
              text: "Ir al login",
              onPress: () => router.push("/(auth)/login"),
            },
          ],
        );

        return true;
      }

      return false;
    },
    [cerrarSesion],
  );

  const loadCart = useCallback(async () => {
    if (!token) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getCart(token);
      setItems(response.items);
      setTotal(response.total);
    } catch (requestError) {
      if (await handleAuthError(requestError)) return;

      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar el carrito.",
      );
    } finally {
      setLoading(false);
    }
  }, [handleAuthError, token]);

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [loadCart]),
  );

  async function changeQuantity(item: CarritoItem, quantity: number) {
    if (!token || quantity <= 0) return;

    setProcessingId(item.id);

    try {
      await updateCartItem(token, item.id, quantity);
      await loadCart();
    } catch (requestError) {
      if (await handleAuthError(requestError)) return;

      Alert.alert(
        "No se pudo actualizar",
        requestError instanceof ApiError
          ? requestError.message
          : "Ocurrió un error inesperado.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  function confirmDelete(item: CarritoItem) {
    Alert.alert(
      "Eliminar producto",
      `¿Deseas eliminar ${item.articulo.nombre} del carrito?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            if (!token) return;

            setProcessingId(item.id);

            try {
              await deleteCartItem(token, item.id);
              await loadCart();
            } catch (requestError) {
              if (await handleAuthError(requestError)) return;

              Alert.alert(
                "No se pudo eliminar",
                requestError instanceof ApiError
                  ? requestError.message
                  : "Ocurrió un error inesperado.",
              );
            } finally {
              setProcessingId(null);
            }
          },
        },
      ],
    );
  }

  function goToCheckout() {
    if (items.length === 0) return;

    router.push("/checkout");
  }

  if (cargandoSesion || (loading && autenticado)) {
    return <LoadingState message="Consultando tu carrito..." />;
  }

  if (!autenticado || !token) {
    return (
      <View style={styles.guest}>
        <View style={styles.guestIcon}>
          <Ionicons name="cart-outline" size={48} color={colors.primary} />
        </View>

        <Text style={styles.guestTitle}>Inicia sesión para usar el carrito</Text>

        <Text style={styles.guestText}>
          Como invitado puedes explorar el catálogo. Para agregar productos y
          comprar necesitas una cuenta de usuario.
        </Text>

        <Pressable
          style={styles.loginButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.loginButtonText}>Iniciar sesión</Text>
        </Pressable>
      </View>
    );
  }

  if (error && items.length === 0) {
    return <ErrorState message={error} onRetry={loadCart} />;
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Tu carrito</Text>
          <Text style={styles.subtitle}>
            {items.length} producto(s) diferente(s)
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="basket-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>El carrito está vacío</Text>
          <Text style={styles.emptyText}>
            Abre un producto del catálogo y agrégalo al carrito.
          </Text>

          <Pressable
            style={styles.catalogButton}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={styles.catalogButtonText}>Ir al catálogo</Text>
          </Pressable>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.articulo.nombre}</Text>

              {item.articulo.promocion ? (
                <Text style={styles.promotion}>
                  {item.articulo.promocion.nombre}
                </Text>
              ) : null}
            </View>

            <Pressable onPress={() => confirmDelete(item)}>
              <Ionicons name="trash-outline" size={22} color={colors.danger} />
            </Pressable>
          </View>

          <Text style={styles.unitPrice}>
            {formatCurrency(item.articulo.precio_unitario)} por unidad
          </Text>

          <View style={styles.controls}>
            <View style={styles.quantityBox}>
              <Pressable
                style={[
                  styles.quantityButton,
                  item.cantidad <= 1 && styles.disabledButton,
                ]}
                disabled={item.cantidad <= 1 || processingId === item.id}
                onPress={() => changeQuantity(item, item.cantidad - 1)}
              >
                <Ionicons name="remove" size={20} color={colors.primary} />
              </Pressable>

              <View style={styles.quantityValue}>
                {processingId === item.id ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.quantityText}>{item.cantidad}</Text>
                )}
              </View>

              <Pressable
                style={[
                  styles.quantityButton,
                  item.cantidad >= item.articulo.stock &&
                    styles.disabledButton,
                ]}
                disabled={
                  item.cantidad >= item.articulo.stock ||
                  processingId === item.id
                }
                onPress={() => changeQuantity(item, item.cantidad + 1)}
              >
                <Ionicons name="add" size={20} color={colors.primary} />
              </Pressable>
            </View>

            <Text style={styles.subtotal}>
              {formatCurrency(item.subtotal)}
            </Text>
          </View>
        </View>
      )}
      ListFooterComponent={
        items.length > 0 ? (
          <View style={styles.summary}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
            </View>

            <Pressable
              style={styles.buyButton}
              onPress={goToCheckout}
            >
              <Ionicons
                name="card-outline"
                size={21}
                color={colors.white}
              />

              <Text style={styles.buyButtonText}>
                Continuar al pago
              </Text>
            </Pressable>
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 16,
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
  itemCard: {
    marginBottom: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "900",
  },
  promotion: {
    marginTop: 5,
    color: colors.danger,
    fontSize: 12,
    fontWeight: "800",
  },
  unitPrice: {
    marginTop: 9,
    color: colors.textMuted,
    fontSize: 13,
  },
  controls: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    overflow: "hidden",
  },
  quantityButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  disabledButton: {
    opacity: 0.35,
  },
  quantityValue: {
    width: 46,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  quantityText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  subtotal: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  summary: {
    marginTop: 6,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.secondary,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    color: "#CBD5E1",
    fontSize: 15,
    fontWeight: "700",
  },
  totalValue: {
    color: colors.white,
    fontSize: 26,
    fontWeight: "900",
  },
  buyButton: {
    marginTop: 17,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  disabledBuy: {
    opacity: 0.65,
  },
  buyButtonText: {
    color: colors.white,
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
  catalogButton: {
    marginTop: 20,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  catalogButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
  guest: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 26,
  },
  guestIcon: {
    width: 90,
    height: 90,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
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
  loginButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
});
