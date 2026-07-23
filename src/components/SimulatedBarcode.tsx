import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

interface SimulatedBarcodeProps {
  value: string;
}

export function SimulatedBarcode({ value }: SimulatedBarcodeProps) {
  const digits = value.replace(/\D/g, "");

  const bars: Array<{
    width: number;
    height: number;
  }> = [];

  for (let index = 0; index < digits.length; index += 1) {
    const digit = Number(digits[index]);

    bars.push(
      {
        width: 1 + (digit % 3),
        height: 54 + ((digit + index) % 3) * 7,
      },
      {
        width: 1 + ((digit + index) % 2),
        height: 58 + (digit % 2) * 10,
      },
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.bars} accessibilityLabel={`Código ${digits}`}>
        {bars.map((bar, index) => (
          <View
            key={`${index}-${bar.width}-${bar.height}`}
            style={[
              styles.bar,
              {
                width: bar.width,
                height: bar.height,
              },
            ]}
          />
        ))}
      </View>

      <Text style={styles.value}>{digits}</Text>
      <Text style={styles.caption}>CÓDIGO DE BARRAS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: "center",
  },
  bars: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 2,
    overflow: "hidden",
  },
  bar: {
    backgroundColor: colors.black,
  },
  value: {
    marginTop: 10,
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  caption: {
    marginTop: 4,
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
});
