import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../theme/colors";

interface LoadingStateProps {
  text?: string;
  message?: string;
}

export function LoadingState({
  text,
  message,
}: LoadingStateProps) {
  const visibleMessage = message || text || "Cargando...";

  return (
    <View style={styles.container}>
      <ActivityIndicator
        size="large"
        color={colors.primary}
      />

      <Text style={styles.text}>
        {visibleMessage}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
  },
  text: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: "center",
  },
});
