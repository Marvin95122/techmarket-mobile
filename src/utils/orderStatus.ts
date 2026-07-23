import {
  EstadoCompra,
  EstadoEnvio,
  MetodoPago,
} from "../types";

export function paymentStatusLabel(status: EstadoCompra | string) {
  return (
    {
      pendiente: "Pendiente",
      pagada: "Pagado",
      cancelada: "Cancelado",
    }[status] || status
  );
}

export function shippingStatusLabel(status: EstadoEnvio | string) {
  return (
    {
      pendiente: "Pendiente de envío",
      en_transito: "En tránsito",
      entregado: "Entregado",
      cancelado: "Cancelado",
    }[status] || status
  );
}

export function paymentMethodLabel(method: MetodoPago | string) {
  return (
    {
      tarjeta: "Tarjeta",
      oxxo: "Pago en OXXO",
    }[method] || method
  );
}
