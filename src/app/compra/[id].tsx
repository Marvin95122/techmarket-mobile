import { Ionicons } from "@expo/vector-icons";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { SimulatedBarcode } from "../../components/SimulatedBarcode";
import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  cancelPurchase,
  getPurchase,
  simulateOxxoPayment,
} from "../../services/api";
import { colors } from "../../theme/colors";
import { Compra } from "../../types";
import { formatCurrency } from "../../utils/format";
import {
  paymentMethodLabel,
  paymentStatusLabel,
  shippingStatusLabel,
} from "../../utils/orderStatus";

function formatDate(value?: string | null) {
  if (!value) return "No disponible";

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

function actorLabel(actor?: string | null) {
  if (actor === "cliente") return "Cliente";
  if (actor === "administrador") return "Administrador";
  return "No especificado";
}

export default function PurchaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    autenticado,
    token,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  const [purchase, setPurchase] = useState<Compra | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [payingOxxo, setPayingOxxo] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const loadPurchase = useCallback(async () => {
    if (!token || !id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setPurchase(await getPurchase(token, id));
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente para consultar la compra.",
        );

        router.replace("/(auth)/login");
        return;
      }

      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar la compra.",
      );
    } finally {
      setLoading(false);
    }
  }, [cerrarSesion, id, token]);

  useFocusEffect(
    useCallback(() => {
      loadPurchase();
    }, [loadPurchase]),
  );

  async function submitCancellation() {
    if (!token || !purchase) return;

    const cleanReason = reason.trim();

    if (!cleanReason) {
      Alert.alert(
        "Motivo requerido",
        "Escribe el motivo de la cancelación.",
      );
      return;
    }

    setCancelling(true);

    try {
      const updated = await cancelPurchase(
        token,
        purchase.id,
        cleanReason,
      );

      setPurchase(updated);
      setCancelModal(false);
      setReason("");

      Alert.alert(
        "Compra cancelada",
        "La compra seguirá disponible en tu historial y el stock fue restaurado.",
      );
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();
        router.replace("/(auth)/login");
        return;
      }

      Alert.alert(
        "No se pudo cancelar",
        requestError instanceof ApiError
          ? requestError.message
          : "Ocurrió un error inesperado.",
      );
    } finally {
      setCancelling(false);
    }
  }

  async function confirmSimulatedOxxoPayment() {
    if (!token || !purchase || payingOxxo) return;

    Alert.alert(
      "Confirmar pago en OXXO",
      "Confirma que la referencia fue pagada en efectivo en una tienda OXXO.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar pago",
          onPress: async () => {
            setPayingOxxo(true);

            try {
              const updated = await simulateOxxoPayment(
                token,
                purchase.id,
              );

              setPurchase(updated);

              Alert.alert(
                "Pago confirmado",
                "La compra ahora aparece como Pagado y ya puede iniciar el proceso de envío.",
              );
            } catch (requestError) {
              if (
                requestError instanceof ApiError &&
                requestError.status === 401
              ) {
                await cerrarSesion();
                router.replace("/(auth)/login");
                return;
              }

              Alert.alert(
                "No se pudo confirmar el pago",
                requestError instanceof ApiError
                  ? requestError.message
                  : "Ocurrió un error inesperado.",
              );
            } finally {
              setPayingOxxo(false);
            }
          },
        },
      ],
    );
  }


  if (cargandoSesion || loading) {
    return <LoadingState message="Cargando detalle de compra..." />;
  }

  if (!autenticado || !token) {
    return (
      <ErrorState
        message="Debes iniciar sesión para consultar esta compra."
        onRetry={() => router.replace("/(auth)/login")}
      />
    );
  }

  if (error || !purchase) {
    return (
      <ErrorState
        message={error || "La compra no existe."}
        onRetry={loadPurchase}
      />
    );
  }

  const shipmentCancelled = purchase.estado_envio === "cancelado";
  const inTransitReached = ["en_transito", "entregado"].includes(
    purchase.estado_envio,
  );
  const deliveredReached = purchase.estado_envio === "entregado";

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summary}>
          <View style={styles.iconBox}>
            <Ionicons
              name="receipt-outline"
              size={32}
              color={colors.primary}
            />
          </View>

          <Text style={styles.purchaseId}>
            Compra #{purchase.id}
          </Text>

          <Text style={styles.date}>
            {formatDate(purchase.fecha)}
          </Text>

          <Text style={styles.totalLabel}>Total</Text>

          <Text style={styles.totalValue}>
            {formatCurrency(purchase.total)}
          </Text>
        </View>

        <View style={styles.statusGrid}>
          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Estado del pago</Text>
            <Text
              style={[
                styles.statusValue,
                purchase.estado === "cancelada"
                  ? styles.dangerText
                  : purchase.estado === "pagada"
                    ? styles.successText
                    : styles.warningText,
              ]}
            >
              {paymentStatusLabel(purchase.estado)}
            </Text>
          </View>

          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Estado del envío</Text>
            <Text
              style={[
                styles.statusValue,
                shipmentCancelled
                  ? styles.dangerText
                  : deliveredReached
                    ? styles.successText
                    : purchase.estado_envio === "en_transito"
                      ? styles.infoText
                      : styles.warningText,
              ]}
            >
              {shippingStatusLabel(purchase.estado_envio)}
            </Text>
          </View>
        </View>

        <View style={styles.paymentCard}>
          <View style={styles.paymentHeader}>
            <View
              style={[
                styles.paymentIcon,
                purchase.metodo_pago === "oxxo"
                  ? styles.oxxoPaymentIcon
                  : styles.cardPaymentIcon,
              ]}
            >
              <Ionicons
                name={
                  purchase.metodo_pago === "oxxo"
                    ? "storefront-outline"
                    : "card-outline"
                }
                size={25}
                color={
                  purchase.metodo_pago === "oxxo"
                    ? "#B45309"
                    : colors.primary
                }
              />
            </View>

            <View style={styles.paymentHeaderText}>
              <Text style={styles.paymentTitle}>Información del pago</Text>
              <Text style={styles.paymentMethod}>
                {paymentMethodLabel(purchase.metodo_pago)}
              </Text>
            </View>
          </View>

          {purchase.metodo_pago === "tarjeta" ? (
            <View style={styles.cardPaymentDetails}>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Tarjeta</Text>
                <Text style={styles.paymentValue}>
                  {purchase.tarjeta_marca || "Tarjeta"} ••••{" "}
                  {purchase.tarjeta_ultimos4 || "0000"}
                </Text>
              </View>

              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Autorización</Text>
                <Text style={styles.paymentValue}>
                  {purchase.autorizacion_pago || "No disponible"}
                </Text>
              </View>

              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Confirmado</Text>
                <Text style={styles.paymentValue}>
                  {formatDate(purchase.pago_confirmado_en)}
                </Text>
              </View>

              <Text style={styles.simulationNote}>
                El pago con tarjeta fue confirmado correctamente.
              </Text>
            </View>
          ) : (
            <View style={styles.oxxoPaymentDetails}>
              {purchase.codigo_barras ? (
                <SimulatedBarcode value={purchase.codigo_barras} />
              ) : null}

              <View style={styles.referenceBox}>
                <Text style={styles.referenceLabel}>Referencia de pago</Text>
                <Text style={styles.referenceValue}>
                  {purchase.referencia_pago || "No disponible"}
                </Text>
              </View>

              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Importe</Text>
                <Text style={styles.paymentValue}>
                  {formatCurrency(purchase.total)}
                </Text>
              </View>

              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Vigencia</Text>
                <Text style={styles.paymentValue}>
                  {formatDate(purchase.pago_expira_en)}
                </Text>
              </View>

              {purchase.estado === "pagada" ? (
                <View style={styles.paymentConfirmedBox}>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.success}
                  />

                  <View style={styles.paymentConfirmedText}>
                    <Text style={styles.paymentConfirmedTitle}>
                      Pago OXXO confirmado
                    </Text>
                    <Text style={styles.paymentConfirmedDescription}>
                      {formatDate(purchase.pago_confirmado_en)} ·{" "}
                      {purchase.autorizacion_pago || "No disponible"}
                    </Text>
                  </View>
                </View>
              ) : purchase.estado === "pendiente" ? (
                <>
                  <View style={styles.pendingPaymentBox}>
                    <Ionicons
                      name="time-outline"
                      size={21}
                      color={colors.warning}
                    />

                    <Text style={styles.pendingPaymentText}>
                      La compra está Pendiente. El envío no puede comenzar
                      hasta confirmar el pago.
                    </Text>
                  </View>

                  {purchase.pago_oxxo_vencido ? (
                    <View style={styles.expiredPaymentBox}>
                      <Text style={styles.expiredPaymentText}>
                        La referencia venció. Cancela esta compra y genera una
                        nueva referencia.
                      </Text>
                    </View>
                  ) : purchase.puede_confirmar_pago_oxxo ? (
                    <Pressable
                      style={[
                        styles.simulatePaymentButton,
                        payingOxxo && styles.disabledPaymentButton,
                      ]}
                      disabled={payingOxxo}
                      onPress={confirmSimulatedOxxoPayment}
                    >
                      {payingOxxo ? (
                        <ActivityIndicator color={colors.white} />
                      ) : (
                        <>
                          <Ionicons
                            name="cash-outline"
                            size={20}
                            color={colors.white}
                          />

                          <Text style={styles.simulatePaymentText}>
                            Confirmar pago realizado en OXXO
                          </Text>
                        </>
                      )}
                    </Pressable>
                  ) : null}
                </>
              ) : null}
            </View>
          )}
        </View>

        <View style={styles.shippingCard}>
          <Text style={styles.sectionTitle}>Seguimiento del envío</Text>

          {shipmentCancelled ? (
            <View style={styles.cancelledShipment}>
              <Ionicons
                name="close-circle-outline"
                size={24}
                color={colors.danger}
              />
              <Text style={styles.cancelledShipmentText}>
                El envío fue cancelado.
              </Text>
            </View>
          ) : (
            <View style={styles.timeline}>
              <View style={styles.timelineItem}>
                <View style={[styles.dot, styles.dotActive]} />
                <View style={styles.timelineText}>
                  <Text style={styles.timelineTitle}>
                    Pendiente de envío
                  </Text>
                  <Text style={styles.timelineDate}>
                    Pedido registrado
                  </Text>
                </View>
              </View>

              <View style={styles.timelineItem}>
                <View
                  style={[
                    styles.dot,
                    inTransitReached && styles.dotActive,
                  ]}
                />
                <View style={styles.timelineText}>
                  <Text style={styles.timelineTitle}>
                    En tránsito
                  </Text>
                  <Text style={styles.timelineDate}>
                    {purchase.en_transito_en
                      ? formatDate(purchase.en_transito_en)
                      : "Aún no iniciado"}
                  </Text>
                </View>
              </View>

              <View style={styles.timelineItem}>
                <View
                  style={[
                    styles.dot,
                    deliveredReached && styles.dotActive,
                  ]}
                />
                <View style={styles.timelineText}>
                  <Text style={styles.timelineTitle}>
                    Entregado
                  </Text>
                  <Text style={styles.timelineDate}>
                    {purchase.entregada_en
                      ? formatDate(purchase.entregada_en)
                      : "Pendiente"}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitleOutside}>Productos</Text>

        {purchase.items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/articulo/[id]",
                  params: {
                    id: String(item.articulo_id),
                  },
                })
              }
            >
              <Text style={styles.itemName}>{item.nombre}</Text>

              <View style={styles.row}>
                <Text style={styles.label}>Cantidad</Text>
                <Text style={styles.value}>{item.cantidad}</Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.label}>Precio unitario</Text>
                <Text style={styles.value}>
                  {formatCurrency(item.precio_unitario)}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.label}>Subtotal</Text>
                <Text style={styles.subtotal}>
                  {formatCurrency(item.subtotal)}
                </Text>
              </View>
            </Pressable>

            {purchase.estado === "pagada" &&
            (item.puede_resenar || item.resenado) ? (
              <Pressable
                style={[
                  styles.reviewButton,
                  item.resenado && styles.reviewButtonCompleted,
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/resena/[articulo_id]",
                    params: {
                      articulo_id: String(item.articulo_id),
                    },
                  })
                }
              >
                <Ionicons
                  name={item.resenado ? "star" : "star-outline"}
                  size={19}
                  color={
                    item.resenado
                      ? colors.success
                      : colors.primary
                  }
                />

                <Text
                  style={[
                    styles.reviewButtonText,
                    item.resenado &&
                      styles.reviewButtonTextCompleted,
                  ]}
                >
                  {item.resenado
                    ? "Ver o editar mi reseña"
                    : "Escribir reseña"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ))}

        {purchase.estado === "cancelada" ? (
          <View style={styles.cancelCard}>
            <Text style={styles.cancelTitle}>
              Compra cancelada
            </Text>

            <Text style={styles.cancelText}>
              Fecha: {formatDate(purchase.cancelada_en)}
            </Text>

            <Text style={styles.cancelText}>
              Cancelada por: {actorLabel(purchase.cancelada_por)}
            </Text>

            <Text style={styles.cancelText}>
              Motivo:{" "}
              {purchase.motivo_cancelacion || "No especificado"}
            </Text>
          </View>
        ) : purchase.puede_cancelar ? (
          <Pressable
            style={styles.cancelButton}
            onPress={() => setCancelModal(true)}
          >
            <Ionicons
              name="close-circle-outline"
              size={20}
              color={colors.danger}
            />

            <Text style={styles.cancelButtonText}>
              Cancelar compra
            </Text>
          </Pressable>
        ) : (
          <View style={styles.cancelUnavailable}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color={colors.textMuted}
            />

            <Text style={styles.cancelUnavailableText}>
              El cliente solo puede cancelar antes de que el pedido
              salga a reparto.
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={cancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Cancelar compra #{purchase.id}
            </Text>

            <Text style={styles.modalText}>
              La compra permanecerá en el historial y las unidades se
              devolverán al inventario.
            </Text>

            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Escribe el motivo"
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.reasonInput}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalSecondary}
                disabled={cancelling}
                onPress={() => setCancelModal(false)}
              >
                <Text style={styles.modalSecondaryText}>
                  Volver
                </Text>
              </Pressable>

              <Pressable
                style={styles.modalDanger}
                disabled={cancelling}
                onPress={submitCancellation}
              >
                {cancelling ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.modalDangerText}>
                    Confirmar
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 34,
  },
  summary: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: colors.secondary,
    alignItems: "center",
  },
  iconBox: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  purchaseId: {
    marginTop: 15,
    color: colors.white,
    fontSize: 24,
    fontWeight: "900",
  },
  date: {
    marginTop: 5,
    color: "#CBD5E1",
    fontSize: 13,
  },
  totalLabel: {
    marginTop: 20,
    color: "#CBD5E1",
    fontSize: 13,
  },
  totalValue: {
    marginTop: 3,
    color: colors.white,
    fontSize: 30,
    fontWeight: "900",
  },
  statusGrid: {
    marginTop: 14,
    flexDirection: "row",
    gap: 12,
  },
  statusCard: {
    flex: 1,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statusLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
  },
  statusValue: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "900",
  },
  successText: {
    color: colors.success,
  },
  warningText: {
    color: colors.warning,
  },
  dangerText: {
    color: colors.danger,
  },
  infoText: {
    color: "#0369A1",
  },
  paymentCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  paymentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  paymentIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  cardPaymentIcon: {
    backgroundColor: colors.primarySoft,
  },
  oxxoPaymentIcon: {
    backgroundColor: "#FEF3C7",
  },
  paymentHeaderText: {
    flex: 1,
  },
  paymentTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  paymentMethod: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
  },
  cardPaymentDetails: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  oxxoPaymentDetails: {
    marginTop: 16,
    gap: 11,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  paymentLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  paymentValue: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
    textAlign: "right",
  },
  simulationNote: {
    marginTop: 4,
    padding: 11,
    borderRadius: 13,
    backgroundColor: colors.surfaceMuted,
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  referenceBox: {
    padding: 14,
    borderRadius: 15,
    backgroundColor: "#FFFBEB",
    alignItems: "center",
  },
  referenceLabel: {
    color: "#92400E",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  referenceValue: {
    marginTop: 6,
    color: "#78350F",
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  pendingPaymentBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.warningSoft,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
  pendingPaymentText: {
    flex: 1,
    color: colors.warning,
    fontSize: 11,
    lineHeight: 17,
  },
  paymentConfirmedBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.successSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  paymentConfirmedText: {
    flex: 1,
  },
  paymentConfirmedTitle: {
    color: colors.success,
    fontSize: 13,
    fontWeight: "900",
  },
  paymentConfirmedDescription: {
    marginTop: 3,
    color: colors.success,
    fontSize: 10,
    lineHeight: 15,
  },
  expiredPaymentBox: {
    padding: 12,
    borderRadius: 13,
    backgroundColor: colors.dangerSoft,
  },
  expiredPaymentText: {
    color: colors.danger,
    fontSize: 11,
    lineHeight: 17,
  },
  simulatePaymentButton: {
    minHeight: 51,
    borderRadius: 16,
    backgroundColor: "#D97706",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  simulatePaymentText: {
    color: colors.white,
    fontWeight: "900",
  },
  disabledPaymentButton: {
    opacity: 0.55,
  },
  shippingCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  sectionTitleOutside: {
    marginTop: 23,
    marginBottom: 12,
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  timeline: {
    marginTop: 17,
    gap: 17,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dotActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  timelineText: {
    flex: 1,
  },
  timelineTitle: {
    color: colors.text,
    fontWeight: "900",
  },
  timelineDate: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
  },
  cancelledShipment: {
    marginTop: 15,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  cancelledShipmentText: {
    color: colors.danger,
    fontWeight: "800",
  },
  itemCard: {
    marginBottom: 12,
    padding: 17,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemName: {
    marginBottom: 13,
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  row: {
    marginTop: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
  },
  value: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  subtotal: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "900",
  },
  reviewButton: {
    marginTop: 16,
    minHeight: 49,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  reviewButtonCompleted: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  reviewButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "900",
  },
  reviewButtonTextCompleted: {
    color: colors.success,
  },
  cancelCard: {
    marginTop: 15,
    padding: 17,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
  },
  cancelTitle: {
    color: colors.danger,
    fontSize: 17,
    fontWeight: "900",
  },
  cancelText: {
    marginTop: 7,
    color: colors.danger,
    lineHeight: 20,
  },
  cancelButton: {
    marginTop: 16,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  cancelButtonText: {
    color: colors.danger,
    fontWeight: "900",
  },
  cancelUnavailable: {
    marginTop: 15,
    padding: 13,
    borderRadius: 15,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cancelUnavailableText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    padding: 22,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCard: {
    width: "100%",
    padding: 20,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  modalText: {
    marginTop: 8,
    color: colors.textMuted,
    lineHeight: 20,
  },
  reasonInput: {
    minHeight: 105,
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    color: colors.text,
  },
  modalActions: {
    marginTop: 16,
    flexDirection: "row",
    gap: 10,
  },
  modalSecondary: {
    flex: 1,
    minHeight: 49,
    borderRadius: 15,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSecondaryText: {
    color: colors.text,
    fontWeight: "900",
  },
  modalDanger: {
    flex: 1,
    minHeight: 49,
    borderRadius: 15,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  modalDangerText: {
    color: colors.white,
    fontWeight: "900",
  },
});
