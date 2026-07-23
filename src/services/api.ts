import {
  Articulo,
  CarritoResponse,
  Categoria,
  Compra,
  ComprasResponse,
  CrearCompraInput,
  ConsultaIa,
  ConsultasIaResponse,
  IaChatResponse,
  IaRecommendationResponse,
  LoginResponse,
  Marca,
  RecomendacionInput,
  RegistroInput,
  Resena,
  Usuario,
} from "../types";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;

export const API_URL = (
  configuredApiUrl || "http://10.65.57.201:3000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

type ApiOptions = RequestInit & {
  token?: string | null;
  timeoutMs?: number;
};

function errorMessage(data: unknown, fallback: string): string {
  if (typeof data === "string" && data.trim()) return data;

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const key of ["mensaje", "message", "error", "detalle"]) {
      const value = record[key];

      if (typeof value === "string" && value.trim()) {
        return value;
      }

      if (Array.isArray(value) && value.length > 0) {
        return value.map(String).join(", ");
      }
    }

    if (Array.isArray(record.errores)) {
      return record.errores.map(String).join(", ");
    }
  }

  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const {
    token,
    timeoutMs = 20000,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = new Headers(customHeaders);

  headers.set("Accept", "application/json");

  if (fetchOptions.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    const text = await response.text();
    let data: unknown = null;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      throw new ApiError(
        errorMessage(data, `La solicitud falló con código ${response.status}.`),
        response.status,
        data,
      );
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(
        "La conexión con el servidor tardó demasiado.",
        408,
      );
    }

    throw new ApiError(
      `No fue posible conectarse con ${API_URL}. Verifica Rails, la IP y la red.`,
      0,
      error,
    );
  } finally {
    clearTimeout(timeout);
  }
}

function extractCollection<T>(
  data: unknown,
  possibleKeys: string[],
): T[] {
  if (Array.isArray(data)) return data as T[];
  if (!data || typeof data !== "object") return [];

  const record = data as Record<string, unknown>;

  for (const key of possibleKeys) {
    if (Array.isArray(record[key])) {
      return record[key] as T[];
    }
  }

  return [];
}

function extractEntity<T>(
  data: unknown,
  possibleKeys: string[],
): T {
  if (!data || typeof data !== "object") return data as T;

  const record = data as Record<string, unknown>;

  for (const key of possibleKeys) {
    const value = record[key];

    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as T;
    }
  }

  return data as T;
}

export function loginRequest(
  correo: string,
  password: string,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/login", {
    method: "POST",
    body: JSON.stringify({ correo, password }),
  });
}

export async function registerRequest(
  input: RegistroInput,
): Promise<Usuario> {
  const data = await apiRequest<unknown>("/usuarios", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return extractEntity<Usuario>(data, ["usuario"]);
}

export async function getProfile(token: string): Promise<Usuario> {
  const data = await apiRequest<unknown>("/perfil", { token });
  return extractEntity<Usuario>(data, ["usuario", "perfil"]);
}

export async function getArticles(query = ""): Promise<Articulo[]> {
  const suffix = query ? `?${query}` : "";
  const data = await apiRequest<unknown>(`/articulos${suffix}`);

  return extractCollection<Articulo>(
    data,
    ["articulos", "data", "items"],
  );
}

export async function getArticle(
  id: number | string,
): Promise<Articulo> {
  const data = await apiRequest<unknown>(`/articulos/${id}`);

  return extractEntity<Articulo>(
    data,
    ["articulo", "data"],
  );
}

export async function getCategories(): Promise<Categoria[]> {
  const data = await apiRequest<unknown>("/categorias");

  return extractCollection<Categoria>(
    data,
    ["categorias", "data", "items"],
  );
}

export async function getBrands(): Promise<Marca[]> {
  const data = await apiRequest<unknown>("/marcas");

  return extractCollection<Marca>(
    data,
    ["marcas", "data", "items"],
  );
}

export async function getReviews(
  articleId?: number | string,
): Promise<Resena[]> {
  const suffix = articleId ? `?articulo_id=${articleId}` : "";
  const data = await apiRequest<unknown>(`/resenas${suffix}`);

  return extractCollection<Resena>(
    data,
    ["resenas", "data", "items"],
  );
}

export async function createReview(
  token: string,
  articleId: number,
  rating: number,
  comment: string,
): Promise<Resena> {
  const data = await apiRequest<unknown>("/resenas", {
    method: "POST",
    token,
    body: JSON.stringify({
      articulo_id: articleId,
      calificacion: rating,
      comentario: comment,
    }),
  });

  return extractEntity<Resena>(data, ["resena"]);
}

export async function updateReview(
  token: string,
  reviewId: number,
  rating: number,
  comment: string,
): Promise<Resena> {
  const data = await apiRequest<unknown>(`/resenas/${reviewId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({
      calificacion: rating,
      comentario: comment,
    }),
  });

  return extractEntity<Resena>(data, ["resena"]);
}

export function deleteReview(
  token: string,
  reviewId: number,
): Promise<{ mensaje: string; resena: Resena }> {
  return apiRequest(`/resenas/${reviewId}`, {
    method: "DELETE",
    token,
  });
}

export function getCart(token: string): Promise<CarritoResponse> {
  return apiRequest<CarritoResponse>("/carrito", { token });
}

export function addCartItem(
  token: string,
  articleId: number,
  quantity: number,
) {
  return apiRequest<{
    mensaje: string;
    total: number | string;
  }>(`/carrito/items/${articleId}`, {
    method: "POST",
    token,
    body: JSON.stringify({ cantidad: quantity }),
  });
}

export function updateCartItem(
  token: string,
  itemId: number,
  quantity: number,
) {
  return apiRequest<{
    mensaje: string;
    total: number | string;
  }>(`/carrito/items/${itemId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ cantidad: quantity }),
  });
}

export function deleteCartItem(
  token: string,
  itemId: number,
) {
  return apiRequest<{
    mensaje: string;
    total: number | string;
  }>(`/carrito/items/${itemId}`, {
    method: "DELETE",
    token,
  });
}

export async function getPurchases(
  token: string,
): Promise<Compra[]> {
  const data = await apiRequest<ComprasResponse>("/compras", {
    token,
  });

  return data.compras || [];
}

export function getPurchase(
  token: string,
  purchaseId: number | string,
): Promise<Compra> {
  return apiRequest<Compra>(`/compras/${purchaseId}`, {
    token,
  });
}



export async function cancelPurchase(
  token: string,
  purchaseId: number | string,
  reason: string,
): Promise<Compra> {
  const data = await apiRequest<{
    mensaje: string;
    compra: Compra;
  }>(`/compras/${purchaseId}/cancelar`, {
    method: "PATCH",
    token,
    body: JSON.stringify({
      motivo: reason,
    }),
  });

  return data.compra;
}

export async function createPurchase(
  token: string,
  input: CrearCompraInput,
): Promise<Compra> {
  const data = await apiRequest<{
    mensaje: string;
    compra: Compra;
  }>("/compras", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });

  return data.compra;
}

export async function simulateOxxoPayment(
  token: string,
  purchaseId: number | string,
): Promise<Compra> {
  const data = await apiRequest<{
    mensaje: string;
    compra: Compra;
  }>(`/compras/${purchaseId}/simular_pago_oxxo`, {
    method: "PATCH",
    token,
  });

  return data.compra;
}

export function sendChatQuestion(
  token: string,
  question: string,
): Promise<IaChatResponse> {
  return apiRequest<IaChatResponse>("/ia/chat", {
    method: "POST",
    token,
    timeoutMs: 45000,
    body: JSON.stringify({ pregunta: question }),
  });
}

export function requestRecommendations(
  token: string,
  input: RecomendacionInput,
): Promise<IaRecommendationResponse> {
  return apiRequest<IaRecommendationResponse>(
    "/ia/recomendaciones",
    {
      method: "POST",
      token,
      timeoutMs: 45000,
      body: JSON.stringify({
        presupuesto: input.presupuesto,
        uso: input.uso,
        categoria_id: input.categoria_id || undefined,
        marca_id: input.marca_id || undefined,
      }),
    },
  );
}

export async function getAiHistory(
  token: string,
): Promise<ConsultaIa[]> {
  const data = await apiRequest<ConsultasIaResponse>(
    "/consultas_ia",
    { token },
  );

  return data.consultas || [];
}

export function deleteAiHistoryItem(
  token: string,
  consultationId: number,
): Promise<{ mensaje: string }> {
  return apiRequest(`/consultas_ia/${consultationId}`, {
    method: "DELETE",
    token,
  });
}

// Alias conservados para compatibilidad con las fases anteriores.
export const login = loginRequest;
export const register = registerRequest;
export const profile = getProfile;
export const articles = getArticles;
export const article = getArticle;
export const categories = getCategories;
export const brands = getBrands;
export const reviews = getReviews;
