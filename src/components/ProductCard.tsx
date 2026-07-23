import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../theme/colors";
import { Articulo } from "../types";

import {
  finalPrice,
  formatCurrency,
  hasDiscount,
  relationName,
} from "../utils/format";

interface ProductCardProps {
  item?: Articulo;
  article?: Articulo;
}

export function ProductCard({
  item,
  article,
}: ProductCardProps) {
  /*
   * Algunas pantallas anteriores envían:
   *
   * <ProductCard item={producto} />
   *
   * La pantalla profesional nueva envía:
   *
   * <ProductCard article={producto} />
   *
   * Con esta línea aceptamos ambas formas.
   */
  const product = article ?? item;

  /*
   * Evita que la aplicación falle si por alguna razón
   * no se recibió un producto.
   */
  if (!product) {
    return null;
  }

  const discounted = hasDiscount(product);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={() =>
        router.push({
          pathname: "/articulo/[id]",
          params: {
            id: String(product.id),
          },
        })
      }
    >
      <View style={styles.imageArea}>
        {product.imagen_url ? (
          <Image
            source={{
              uri: product.imagen_url,
            }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imageFallback}>
            <Ionicons
              name="hardware-chip-outline"
              size={45}
              color={colors.primary}
            />
          </View>
        )}

        {discounted ? (
          <View style={styles.offerBadge}>
            <Text style={styles.offerText}>
              OFERTA
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        <Text
          style={styles.category}
          numberOfLines={1}
        >
          {relationName(
            product.categoria,
            "Producto",
          )}
        </Text>

        <Text
          style={styles.name}
          numberOfLines={2}
        >
          {product.nombre}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.finalPrice}>
            {formatCurrency(
              finalPrice(product),
            )}
          </Text>

          {discounted ? (
            <Text style={styles.originalPrice}>
              {formatCurrency(
                product.precio,
              )}
            </Text>
          ) : null}
        </View>

        <View style={styles.footer}>
          <View
            style={[
              styles.stockBadge,

              product.stock > 0
                ? styles.availableBadge
                : styles.unavailableBadge,
            ]}
          >
            <Text
              style={[
                styles.stockText,

                product.stock > 0
                  ? styles.availableText
                  : styles.unavailableText,
              ]}
            >
              {product.stock > 0
                ? `${product.stock} disponibles`
                : "Sin stock"}
            </Text>
          </View>

          <View style={styles.viewButton}>
            <Text style={styles.viewText}>
              Ver producto
            </Text>

            <Ionicons
              name="arrow-forward"
              size={17}
              color={colors.primary}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 21,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },

  cardPressed: {
    opacity: 0.86,
    transform: [
      {
        scale: 0.995,
      },
    ],
  },

  imageArea: {
    height: 190,
    backgroundColor: colors.surfaceMuted,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  offerBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.danger,
  },

  offerText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  content: {
    padding: 16,
  },

  category: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },

  name: {
    minHeight: 49,
    marginTop: 6,
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "900",
  },

  priceRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },

  finalPrice: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900",
  },

  originalPrice: {
    color: colors.textMuted,
    fontSize: 13,
    textDecorationLine: "line-through",
  },

  footer: {
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  stockBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
  },

  availableBadge: {
    backgroundColor: colors.successSoft,
  },

  unavailableBadge: {
    backgroundColor: colors.dangerSoft,
  },

  stockText: {
    fontSize: 11,
    fontWeight: "900",
  },

  availableText: {
    color: colors.success,
  },

  unavailableText: {
    color: colors.danger,
  },

  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  viewText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "900",
  },
});