export type RolUsuario = "usuario" | "administrador" | "invitado";

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  activo?: boolean;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activa?: boolean;
  total_articulos?: number;
}

export interface Marca {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activa?: boolean;
  total_articulos?: number;
}

export interface PromocionResumen {
  id?: number;
  nombre?: string;
  codigo?: string | null;
  tipo_descuento?: string;
  valor?: number | string;
}

export interface Articulo {
  id: number;
  nombre: string;
  descripcion?: string | null;
  precio: number | string;
  precio_final?: number | string | null;
  stock: number;
  imagen_url?: string | null;
  categoria_id?: number;
  marca_id?: number;
  categoria?: Categoria | string | null;
  marca?: Marca | string | null;
  promocion?: PromocionResumen | null;
  promedio_calificacion?: number | string | null;
  total_resenas?: number;
}

export interface Resena {
  id: number;
  calificacion: number;
  comentario: string;
  usuario_id?: number;
  articulo_id?: number;
  usuario?: Usuario | string | null;
  articulo?: Articulo | string | null;
  created_at?: string;
  updated_at?: string;
}

export interface LoginResponse {
  mensaje?: string;
  token: string;
  usuario: Usuario;
}

export interface RegistroInput {
  nombre: string;
  correo: string;
  password: string;
}

export interface CarritoArticulo {
  id: number;
  nombre: string;
  precio_original: number | string;
  precio_unitario: number | string;
  stock: number;
  promocion?: {
    id: number;
    nombre: string;
  } | null;
}

export interface CarritoItem {
  id: number;
  cantidad: number;
  subtotal: number | string;
  articulo: CarritoArticulo;
}

export interface CarritoResponse {
  mensaje: string;
  total: number | string;
  items: CarritoItem[];
}

export interface CompraItem {
  id: number;
  articulo_id: number;
  nombre: string;
  cantidad: number;
  precio_unitario: number | string;
  subtotal: number | string;

  // Información enviada por Rails para controlar el flujo de reseñas.
  puede_resenar?: boolean;
  resenado?: boolean;
  resena_id?: number | null;
}

export type EstadoCompra = "pagada" | "pendiente" | "cancelada";
export type EstadoEnvio =
  | "pendiente"
  | "en_transito"
  | "entregado"
  | "cancelado";

export type MetodoPago = "tarjeta" | "oxxo";

export interface DatosTarjetaInput {
  titular: string;
  numero: string;
  vencimiento: string;
  cvv: string;
}

export interface CrearCompraInput {
  metodo_pago: MetodoPago;
  datos_tarjeta?: DatosTarjetaInput;
}

export interface Compra {
  id: number;
  total: number | string;
  estado: EstadoCompra | string;
  estado_envio: EstadoEnvio | string;
  metodo_pago: MetodoPago | string;
  referencia_pago?: string | null;
  codigo_barras?: string | null;
  pago_confirmado_en?: string | null;
  pago_expira_en?: string | null;
  pago_oxxo_vencido?: boolean;
  tarjeta_ultimos4?: string | null;
  tarjeta_marca?: string | null;
  autorizacion_pago?: string | null;
  fecha: string;
  cancelada_en?: string | null;
  cancelada_por?: "cliente" | "administrador" | string | null;
  motivo_cancelacion?: string | null;
  en_transito_en?: string | null;
  entregada_en?: string | null;
  puede_confirmar_pago_oxxo?: boolean;
  puede_cancelar?: boolean;
  puede_actualizar_envio?: boolean;
  siguiente_estado_envio?: EstadoEnvio | null;
  usuario: {
    id: number;
    nombre: string;
    correo: string;
  };
  items: CompraItem[];
}

export interface ComprasResponse {
  mensaje: string;
  total: number;
  compras: Compra[];
}

export interface IaUso {
  input_tokens?: number;
  output_tokens?: number;
  total_tokens?: number;
  [key: string]: unknown;
}

export interface IaChatResponse {
  mensaje: string;
  consulta_id: number;
  funcion: string;
  proveedor: string;
  modelo: string;
  respuesta: string;
  uso?: IaUso;
}

export interface ProductoRecomendado {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: {
    id: number;
    nombre: string;
  };
  marca: {
    id: number;
    nombre: string;
  };
  precio_original: number;
  precio_final: number;
  stock: number;
  calificacion_promedio: number;
  total_resenas: number;
  promocion?: {
    id: number;
    nombre: string;
    tipo_descuento: string;
    valor: number;
  } | null;
}

export interface RecomendacionInput {
  presupuesto: number;
  uso: string;
  categoria_id?: number | null;
  marca_id?: number | null;
}

export interface IaRecommendationResponse {
  mensaje: string;
  consulta_id: number;
  funcion: string;
  proveedor: string;
  modelo: string;
  respuesta: string;
  productos_recomendados: ProductoRecomendado[];
  filtros: {
    presupuesto: number;
    uso: string;
    categoria?: {
      id: number;
      nombre: string;
    } | null;
    marca?: {
      id: number;
      nombre: string;
    } | null;
  };
  uso_api?: IaUso;
}

export interface ConsultaIa {
  id: number;
  usuario_id?: number | null;
  tipo: "chatbot" | "recomendacion" | "personalizacion" | string;
  pregunta: string;
  respuesta: string;
  contexto?: Record<string, unknown>;
  created_at: string;
  updated_at?: string;
}

export interface ConsultasIaResponse {
  mensaje: string;
  total: number;
  consultas: ConsultaIa[];
}
