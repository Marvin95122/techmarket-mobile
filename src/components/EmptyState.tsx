import { Ionicons } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    View,
} from "react-native";

import { colors } from "../theme/colors";

interface EmptyStateProps {
  title: string;
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function EmptyState({
  title,
  message,
  icon = "cube-outline",
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons
          name={icon}
          size={38}
          color={colors.textMuted}
        />
      </View>

      <Text style={styles.title}>
        {title}
      </Text>

      <Text style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 250,
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
  },

  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    marginTop: 16,
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },

  message: {
    marginTop: 7,
    maxWidth: 280,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});