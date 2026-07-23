import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme/colors";

export default function AiCenterScreen() {
  const { autenticado } = useAuth();

  if (!autenticado) {
    return (
      <View style={styles.guest}>
        <Ionicons
          name="lock-closed-outline"
          size={48}
          color={colors.primary}
        />

        <Text style={styles.guestTitle}>Inicia sesión para continuar</Text>

        <Text style={styles.guestText}>
          Las herramientas inteligentes guardan sus resultados en tu historial personal.
        </Text>

        <Pressable
          style={styles.loginButton}
          onPress={() => router.replace("/(auth)/login")}
        >
          <Text style={styles.loginText}>Iniciar sesión</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>¿Cómo podemos ayudarte?</Text>

      <Text style={styles.subtitle}>
        Utiliza el catálogo real de TechMarket Oaxaca para resolver dudas y encontrar productos.
      </Text>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/ia/chat")}
      >
        <View style={[styles.icon, styles.chatIcon]}>
          <Ionicons
            name="chatbubbles-outline"
            size={30}
            color="#6D28D9"
          />
        </View>

        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Chat de productos</Text>
          <Text style={styles.cardDescription}>
            Pregunta por existencias, precios y promociones.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={22}
          color={colors.textMuted}
        />
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/ia/recomendaciones")}
      >
        <View style={[styles.icon, styles.recommendIcon]}>
          <Ionicons
            name="sparkles-outline"
            size={30}
            color="#B45309"
          />
        </View>

        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Recomendaciones</Text>
          <Text style={styles.cardDescription}>
            Indica presupuesto y uso para recibir opciones.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={22}
          color={colors.textMuted}
        />
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/ia/historial")}
      >
        <View style={[styles.icon, styles.historyIcon]}>
          <Ionicons
            name="time-outline"
            size={30}
            color={colors.success}
          />
        </View>

        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Historial</Text>
          <Text style={styles.cardDescription}>
            Consulta tus resultados anteriores.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={22}
          color={colors.textMuted}
        />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 34,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 9,
    marginBottom: 22,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    minHeight: 98,
    marginBottom: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  chatIcon: {
    backgroundColor: "#EDE9FE",
  },
  recommendIcon: {
    backgroundColor: "#FEF3C7",
  },
  historyIcon: {
    backgroundColor: colors.successSoft,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  cardDescription: {
    marginTop: 5,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  guest: {
    flex: 1,
    padding: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  guestTitle: {
    marginTop: 18,
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
    textAlign: "center",
  },
  guestText: {
    marginTop: 8,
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
  loginText: {
    color: colors.white,
    fontWeight: "900",
  },
});
