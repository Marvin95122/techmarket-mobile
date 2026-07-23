import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "../context/AuthContext";
import { colors } from "../theme/colors";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />

      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: "800",
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />

        <Stack.Screen
          name="articulo/[id]"
          options={{ title: "Detalle del producto" }}
        />

        <Stack.Screen
          name="categoria/[id]"
          options={{ title: "Productos por categoría" }}
        />

        <Stack.Screen
          name="compra/[id]"
          options={{ title: "Detalle de compra" }}
        />

        <Stack.Screen
          name="checkout"
          options={{ title: "Seleccionar pago" }}
        />

        <Stack.Screen
          name="resena/[articulo_id]"
          options={{ title: "Reseñar producto" }}
        />

        <Stack.Screen
          name="ia/index"
          options={{ title: "Asistente inteligente" }}
        />

        <Stack.Screen
          name="ia/chat"
          options={{ title: "Chat de productos" }}
        />

        <Stack.Screen
          name="ia/recomendaciones"
          options={{ title: "Recomendaciones" }}
        />

        <Stack.Screen
          name="ia/historial"
          options={{ title: "Historial de IA" }}
        />
      </Stack>
    </AuthProvider>
  );
}
