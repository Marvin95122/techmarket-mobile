import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ErrorState } from "../components/ErrorState";
import { KeyboardAwareScrollView } from "../components/KeyboardAwareScrollView";
import { LoadingState } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import {
  ApiError,
  createPurchase,
  getCart,
} from "../services/api";
import { colors } from "../theme/colors";
import {
  CarritoItem,
  MetodoPago,
} from "../types";
import { formatCurrency } from "../utils/format";

function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutScreen() {
  const {
    autenticado,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [items, setItems] = useState<CarritoItem[]>([]);
  const [total, setTotal] = useState<number | string>(0);
  const [method, setMethod] = useState<MetodoPago>("tarjeta");
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.cantidad, 0),
    [items],
  );

  const handleAuthError = useCallback(
    async (requestError: unknown) => {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente para continuar con el pago.",
          [
            {
              text: "Ir al login",
              onPress: () => router.replace("/(auth)/login"),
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
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getCart(token);
      setItems(response.items);
      setTotal(response.total);

      if (response.items.length === 0) {
        setError("El carrito está vacío.");
      }
    } catch (requestError) {
      if (await handleAuthError(requestError)) return;

      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible preparar el pago.",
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

  function fillTestCard() {
    setCardholder("CLIENTE TECHMARKET");
    setCardNumber("4242 4242 4242 4242");
    setExpiry("12/30");
    setCvv("123");
  }

  async function submitPayment() {
    if (!token || processing) return;

    if (items.length === 0) {
      Alert.alert("Carrito vacío", "Agrega productos antes de pagar.");
      return;
    }

    if (method === "tarjeta") {
      if (!cardholder.trim()) {
        Alert.alert("Titular requerido", "Escribe el nombre del titular.");
        return;
      }

      if (cardNumber.replace(/\D/g, "").length < 13) {
        Alert.alert("Tarjeta inválida", "Revisa el número de la tarjeta.");
        return;
      }

      if (!/^\d{2}\/\d{2}$/.test(expiry)) {
        Alert.alert("Vencimiento inválido", "Utiliza el formato MM/AA.");
        return;
      }

      if (!/^\d{3,4}$/.test(cvv)) {
        Alert.alert("CVV inválido", "El CVV debe contener 3 o 4 números.");
        return;
      }
    }

    setProcessing(true);

    try {
      const purchase = await createPurchase(token, {
        metodo_pago: method,
        datos_tarjeta:
          method === "tarjeta"
            ? {
                titular: cardholder.trim(),
                numero: cardNumber.replace(/\D/g, ""),
                vencimiento: expiry,
                cvv,
              }
            : undefined,
      });

      if (method === "tarjeta") {
        Alert.alert(
          "Pago aprobado",
          `La compra #${purchase.id} fue pagada con tarjeta.`,
          [
            {
              text: "Ver compra",
              onPress: () =>
                router.replace({
                  pathname: "/compra/[id]",
                  params: { id: String(purchase.id) },
                }),
            },
          ],
        );
      } else {
        Alert.alert(
          "Referencia generada",
          "La compra quedó pendiente. En el detalle encontrarás el código de barras y podrás confirmar el pago en OXXO.",
          [
            {
              text: "Ver referencia",
              onPress: () =>
                router.replace({
                  pathname: "/compra/[id]",
                  params: { id: String(purchase.id) },
                }),
            },
          ],
        );
      }
    } catch (requestError) {
      if (await handleAuthError(requestError)) return;

      Alert.alert(
        "No se pudo procesar el pago",
        requestError instanceof ApiError
          ? requestError.message
          : "Ocurrió un error inesperado.",
      );
    } finally {
      setProcessing(false);
    }
  }

  if (cargandoSesion || loading) {
    return <LoadingState message="Preparando métodos de pago..." />;
  }

  if (!autenticado || !token) {
    return (
      <ErrorState
        message="Debes iniciar sesión para pagar."
        onRetry={() => router.replace("/(auth)/login")}
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => router.replace("/(tabs)/carrito")}
      />
    );
  }

  return (
    <KeyboardAwareScrollView contentContainerStyle={styles.content}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons
            name="bag-check-outline"
            size={27}
            color={colors.primary}
          />
        </View>

        <View style={styles.summaryText}>
          <Text style={styles.summaryTitle}>Resumen de compra</Text>
          <Text style={styles.summarySubtitle}>
            {itemCount} unidad(es) en {items.length} producto(s)
          </Text>
        </View>

        <Text style={styles.summaryTotal}>
          {formatCurrency(total)}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Selecciona cómo pagar</Text>

      <Pressable
        style={[
          styles.methodCard,
          method === "tarjeta" && styles.methodCardActive,
        ]}
        onPress={() => setMethod("tarjeta")}
      >
        <View
          style={[
            styles.methodIcon,
            method === "tarjeta" && styles.methodIconActive,
          ]}
        >
          <Ionicons
            name="card-outline"
            size={25}
            color={method === "tarjeta" ? colors.white : colors.primary}
          />
        </View>

        <View style={styles.methodText}>
          <Text style={styles.methodTitle}>Tarjeta</Text>
          <Text style={styles.methodDescription}>
            El pago se aprueba inmediatamente y cambia a Pagado.
          </Text>
        </View>

        <Ionicons
          name={
            method === "tarjeta"
              ? "radio-button-on"
              : "radio-button-off"
          }
          size={23}
          color={colors.primary}
        />
      </Pressable>

      <Pressable
        style={[
          styles.methodCard,
          method === "oxxo" && styles.methodCardActive,
        ]}
        onPress={() => setMethod("oxxo")}
      >
        <View
          style={[
            styles.methodIcon,
            styles.oxxoMethodIcon,
            method === "oxxo" && styles.oxxoMethodIconActive,
          ]}
        >
          <Ionicons
            name="storefront-outline"
            size={25}
            color={method === "oxxo" ? colors.white : "#B45309"}
          />
        </View>

        <View style={styles.methodText}>
          <Text style={styles.methodTitle}>Efectivo en OXXO</Text>
          <Text style={styles.methodDescription}>
            Genera una referencia y mantiene el pago como Pendiente.
          </Text>
        </View>

        <Ionicons
          name={
            method === "oxxo"
              ? "radio-button-on"
              : "radio-button-off"
          }
          size={23}
          color={colors.primary}
        />
      </Pressable>

      {method === "tarjeta" ? (
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <View>
              <Text style={styles.formTitle}>Datos de la tarjeta</Text>
              <Text style={styles.formSubtitle}>
                Completa los datos de la tarjeta para procesar el pago.
              </Text>
            </View>

            <Pressable style={styles.testButton} onPress={fillTestCard}>
              <Text style={styles.testButtonText}>Autocompletar</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Titular</Text>
          <TextInput
            value={cardholder}
            onChangeText={setCardholder}
            placeholder="NOMBRE DEL TITULAR"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            style={styles.input}
          />

          <Text style={styles.label}>Número de tarjeta</Text>
          <TextInput
            value={cardNumber}
            onChangeText={(value) => setCardNumber(formatCardNumber(value))}
            placeholder="4242 4242 4242 4242"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            maxLength={23}
            style={styles.input}
          />

          <View style={styles.doubleField}>
            <View style={styles.fieldColumn}>
              <Text style={styles.label}>Vencimiento</Text>
              <TextInput
                value={expiry}
                onChangeText={(value) => setExpiry(formatExpiry(value))}
                placeholder="MM/AA"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={5}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldColumn}>
              <Text style={styles.label}>CVV</Text>
              <TextInput
                value={cvv}
                onChangeText={(value) =>
                  setCvv(value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="123"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.securityNote}>
            <Ionicons
              name="shield-checkmark-outline"
              size={19}
              color={colors.success}
            />
            <Text style={styles.securityText}>
              El backend no guarda el número completo ni el CVV; solo conserva
              la marca, los últimos cuatro dígitos y la autorización del pago.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.oxxoCard}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color="#B45309"
          />

          <View style={styles.oxxoTextArea}>
            <Text style={styles.oxxoTitle}>¿Cómo funcionará?</Text>
            <Text style={styles.oxxoText}>
              Al confirmar se generarán una referencia y un código de barras.
              La compra quedará Pendiente hasta que confirmes el pago desde el
              detalle del pedido.
            </Text>
          </View>
        </View>
      )}

      <View style={styles.totalCard}>
        <View>
          <Text style={styles.totalLabel}>Total a pagar</Text>
          <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
        </View>

        <Ionicons
          name={method === "tarjeta" ? "card" : "cash-outline"}
          size={28}
          color={colors.primary}
        />
      </View>

      <Pressable
        style={[
          styles.payButton,
          processing && styles.payButtonDisabled,
        ]}
        disabled={processing}
        onPress={submitPayment}
      >
        {processing ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Ionicons
              name={method === "tarjeta" ? "lock-closed" : "barcode-outline"}
              size={20}
              color={colors.white}
            />

            <Text style={styles.payButtonText}>
              {method === "tarjeta"
                ? "Pagar con tarjeta"
                : "Generar referencia OXXO"}
            </Text>
          </>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 38,
  },
  summaryCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  summaryIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryText: {
    flex: 1,
  },
  summaryTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  summarySubtitle: {
    marginTop: 4,
    color: colors.textMuted,
    fontSize: 12,
  },
  summaryTotal: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 11,
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  methodCard: {
    minHeight: 88,
    marginBottom: 11,
    padding: 14,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  methodCardActive: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: "#F8FBFF",
  },
  methodIcon: {
    width: 49,
    height: 49,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  methodIconActive: {
    backgroundColor: colors.primary,
  },
  oxxoMethodIcon: {
    backgroundColor: "#FEF3C7",
  },
  oxxoMethodIconActive: {
    backgroundColor: "#D97706",
  },
  methodText: {
    flex: 1,
  },
  methodTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  methodDescription: {
    marginTop: 4,
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  formCard: {
    marginTop: 8,
    padding: 18,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  formHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  formTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  formSubtitle: {
    maxWidth: 230,
    marginTop: 4,
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  testButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
  },
  testButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "900",
  },
  label: {
    marginTop: 16,
    marginBottom: 7,
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
  },
  input: {
    minHeight: 51,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 14,
  },
  doubleField: {
    flexDirection: "row",
    gap: 11,
  },
  fieldColumn: {
    flex: 1,
  },
  securityNote: {
    marginTop: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.successSoft,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
  securityText: {
    flex: 1,
    color: colors.success,
    fontSize: 11,
    lineHeight: 17,
  },
  oxxoCard: {
    marginTop: 8,
    padding: 17,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#FDE68A",
    backgroundColor: "#FFFBEB",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  oxxoTextArea: {
    flex: 1,
  },
  oxxoTitle: {
    color: "#92400E",
    fontSize: 14,
    fontWeight: "900",
  },
  oxxoText: {
    marginTop: 5,
    color: "#92400E",
    fontSize: 12,
    lineHeight: 19,
  },
  totalCard: {
    marginTop: 18,
    padding: 17,
    borderRadius: 19,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  totalValue: {
    marginTop: 3,
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
  },
  payButton: {
    marginTop: 16,
    minHeight: 55,
    borderRadius: 17,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  payButtonDisabled: {
    opacity: 0.55,
  },
  payButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
});
