import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../theme/colors";

interface ErrorStateProps {
  message: string;
  retry?: () => void;
  onRetry?: () => void;
}

export function ErrorState({
  message,
  retry,
  onRetry,
}: ErrorStateProps) {
  const retryAction = onRetry || retry;

  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <Ionicons
          name="cloud-offline-outline"
          size={32}
          color={colors.danger}
        />
      </View>

      <Text style={styles.title}>
        No se pudo cargar
      </Text>

      <Text style={styles.message}>
        {message}
      </Text>

      {retryAction ? (
        <Pressable
          style={styles.button}
          onPress={retryAction}
        >
          <Ionicons
            name="refresh"
            size={18}
            color={colors.white}
          />

          <Text style={styles.buttonText}>
            Reintentar
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  button: {
    marginTop: 20,
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 22,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "900",
  },
});
