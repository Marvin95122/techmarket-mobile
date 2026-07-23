import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
} from "react-native";
import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { ApiError, categories } from "../../services/api";
import { colors } from "../../theme/colors";
import { Categoria } from "../../types";

export default function CategoriesScreen() {
  const [data, setData] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");

    try {
      setData(await categories());
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar las categorías.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState text="Cargando categorías..." />;

  if (error && data.length === 0) {
    return <ErrorState message={error} retry={() => load()} />;
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          colors={[colors.primary]}
        />
      }
      ListHeaderComponent={
        <>
          <Text style={styles.title}>Explora por categoría</Text>
          <Text style={styles.description}>
            Selecciona una categoría para ver sus productos.
          </Text>
        </>
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() =>
            router.push({
              pathname: "/categoria/[id]",
              params: { id: String(item.id), nombre: item.nombre },
            })
          }
        >
          <Text style={styles.name}>{item.nombre}</Text>
          <Text style={styles.text}>
            {item.descripcion || "Productos disponibles."}
          </Text>
          <Text style={styles.count}>
            {item.total_articulos ?? 0} artículo(s)
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 28,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
  },
  description: {
    marginTop: 7,
    marginBottom: 18,
    color: colors.textMuted,
  },
  card: {
    marginBottom: 14,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  text: {
    marginTop: 5,
    color: colors.textMuted,
    lineHeight: 20,
  },
  count: {
    marginTop: 9,
    color: colors.primary,
    fontWeight: "800",
  },
});
