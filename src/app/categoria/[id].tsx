import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../../components/ErrorState";
import { LoadingState } from "../../components/LoadingState";
import { ProductCard } from "../../components/ProductCard";
import { ApiError, articles } from "../../services/api";
import { colors } from "../../theme/colors";
import { Articulo } from "../../types";

export default function CategoryScreen() {
  const { id, nombre } = useLocalSearchParams<{
    id: string;
    nombre?: string;
  }>();

  const [data, setData] = useState<Articulo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      setData(
        await articles(`categoria_id=${encodeURIComponent(id)}`),
      );
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible consultar los productos.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState text="Cargando productos..." />;

  if (error && data.length === 0) {
    return <ErrorState message={error} retry={load} />;
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <ProductCard item={item} />}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.label}>CATEGORÍA</Text>
          <Text style={styles.title}>{nombre || `Categoría #${id}`}</Text>
          <Text style={styles.total}>{data.length} producto(s)</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 18,
    padding: 20,
    borderRadius: 22,
    backgroundColor: colors.secondary,
  },
  label: {
    color: "#93C5FD",
    fontWeight: "900",
  },
  title: {
    marginTop: 6,
    color: colors.white,
    fontSize: 26,
    fontWeight: "900",
  },
  total: {
    marginTop: 7,
    color: "#CBD5E1",
  },
});
