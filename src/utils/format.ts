import { Articulo, Categoria, Marca } from "../types";

export function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function relationName(
  relation: Categoria | Marca | string | null | undefined,
  fallback = "Sin especificar",
) {
  if (!relation) return fallback;
  return typeof relation === "string" ? relation : relation.nombre;
}

export function finalPrice(article: Articulo) {
  const promotional = Number(article.precio_final);
  const normal = Number(article.precio);

  return Number.isFinite(promotional) && promotional >= 0
    ? promotional
    : normal;
}

export function hasDiscount(article: Articulo) {
  return finalPrice(article) < Number(article.precio);
}
