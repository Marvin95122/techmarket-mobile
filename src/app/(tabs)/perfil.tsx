import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme/colors";

interface MenuOptionProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  iconBackground?: string;
  iconColor?: string;
}

function MenuOption({
  icon,
  title,
  subtitle,
  onPress,
  iconBackground = colors.primarySoft,
  iconColor = colors.primary,
}: MenuOptionProps) {
  return (
    <Pressable style={styles.menuOption} onPress={onPress}>
      <View style={[styles.menuIcon, { backgroundColor: iconBackground }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>

      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const {
    autenticado,
    usuario,
    cargandoSesion,
    cerrarSesion,
  } = useAuth();

  if (cargandoSesion) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Recuperando sesión...</Text>
      </View>
    );
  }

  if (!autenticado || !usuario) {
    return (
      <ScrollView contentContainerStyle={styles.guestContainer}>
        <View style={styles.guestIcon}>
          <Ionicons
            name="person-outline"
            size={46}
            color={colors.primary}
          />
        </View>

        <Text style={styles.guestTitle}>Bienvenido a TechMarket</Text>

        <Text style={styles.guestDescription}>
          Explora el catálogo como invitado o crea una cuenta para comprar,
          escribir reseñas y utilizar el asistente inteligente.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.primaryButtonText}>Iniciar sesión</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push("/(auth)/registro")}
        >
          <Text style={styles.secondaryButtonText}>Crear cuenta</Text>
        </Pressable>

        <View style={styles.guestTools}>
          <Text style={styles.guestToolsTitle}>También puedes explorar</Text>

          <MenuOption
            icon="chatbubbles-outline"
            title="Asistente inteligente"
            subtitle="Necesita una sesión de usuario"
            onPress={() => router.push("/(auth)/login")}
            iconBackground="#EDE9FE"
            iconColor="#6D28D9"
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.userContainer}>
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {usuario.nombre.trim().charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.profileIdentity}>
          <Text style={styles.userName}>{usuario.nombre}</Text>
          <Text style={styles.userEmail}>{usuario.correo}</Text>

          <View style={styles.activeBadge}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>Cuenta activa</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Inteligencia artificial</Text>

      <View style={styles.menuGroup}>
        <MenuOption
          icon="chatbubbles-outline"
          title="Chat de productos"
          subtitle="Pregunta por precios, stock y promociones"
          onPress={() => router.push("/ia/chat")}
          iconBackground="#EDE9FE"
          iconColor="#6D28D9"
        />

        <View style={styles.divider} />

        <MenuOption
          icon="sparkles-outline"
          title="Recomendaciones"
          subtitle="Encuentra opciones según tu presupuesto"
          onPress={() => router.push("/ia/recomendaciones")}
          iconBackground="#FEF3C7"
          iconColor="#B45309"
        />

        <View style={styles.divider} />

        <MenuOption
          icon="time-outline"
          title="Historial de IA"
          subtitle="Consulta tus preguntas y recomendaciones"
          onPress={() => router.push("/ia/historial")}
          iconBackground="#DCFCE7"
          iconColor="#15803D"
        />
      </View>

      <Text style={styles.sectionTitle}>Mi actividad</Text>

      <View style={styles.menuGroup}>
        <MenuOption
          icon="receipt-outline"
          title="Mis compras"
          subtitle="Consulta pedidos y detalles"
          onPress={() => router.push("/(tabs)/compras")}
        />

        <View style={styles.divider} />

        <MenuOption
          icon="cart-outline"
          title="Mi carrito"
          subtitle="Revisa los productos seleccionados"
          onPress={() => router.push("/(tabs)/carrito")}
        />
      </View>

      <View style={styles.accountCard}>
        <Text style={styles.accountTitle}>Datos de la cuenta</Text>

        <View style={styles.accountRow}>
          <Text style={styles.accountLabel}>Identificador</Text>
          <Text style={styles.accountValue}>#{usuario.id}</Text>
        </View>

        <View style={styles.accountRow}>
          <Text style={styles.accountLabel}>Rol</Text>
          <Text style={styles.accountValue}>{usuario.rol}</Text>
        </View>
      </View>

      <Pressable
        style={styles.logoutButton}
        onPress={async () => {
          await cerrarSesion();

          Alert.alert(
            "Sesión cerrada",
            "Puedes continuar explorando como invitado.",
          );
        }}
      >
        <Ionicons
          name="log-out-outline"
          size={20}
          color={colors.danger}
        />

        <Text style={styles.logoutText}>Cerrar sesión</Text>
      </Pressable>

      <Text style={styles.tokenNote}>
        La sesión actual del backend expira aproximadamente en tres minutos.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    color: colors.textMuted,
  },
  guestContainer: {
    flexGrow: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  guestIcon: {
    width: 90,
    height: 90,
    borderRadius: 29,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  guestTitle: {
    marginTop: 21,
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    textAlign: "center",
  },
  guestDescription: {
    marginTop: 10,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  primaryButton: {
    marginTop: 26,
    width: "100%",
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: colors.white,
    fontWeight: "900",
  },
  secondaryButton: {
    marginTop: 12,
    width: "100%",
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: "900",
  },
  guestTools: {
    marginTop: 25,
    width: "100%",
  },
  guestToolsTitle: {
    marginBottom: 10,
    color: colors.text,
    fontWeight: "900",
  },
  userContainer: {
    padding: 18,
    paddingBottom: 34,
  },
  profileHeader: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.white,
    fontSize: 29,
    fontWeight: "900",
  },
  profileIdentity: {
    flex: 1,
  },
  userName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  userEmail: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 13,
  },
  activeBadge: {
    marginTop: 9,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  activeText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: "800",
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 10,
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  menuGroup: {
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  menuOption: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  menuSubtitle: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  accountCard: {
    marginTop: 22,
    padding: 17,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
  },
  accountTitle: {
    marginBottom: 8,
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  accountRow: {
    marginTop: 9,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  accountLabel: {
    color: colors.textMuted,
  },
  accountValue: {
    color: colors.text,
    fontWeight: "800",
  },
  logoutButton: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: {
    color: colors.danger,
    fontWeight: "900",
  },
  tokenNote: {
    marginTop: 14,
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
  },
});
