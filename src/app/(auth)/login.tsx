import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { KeyboardAwareScrollView } from "../../components/KeyboardAwareScrollView";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../services/api";
import { colors } from "../../theme/colors";

export default function LoginScreen() {
  const { iniciarSesion } = useAuth();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");

    if (!correo.trim() || !password) {
      setError("Completa correo y contraseña.");
      return;
    }

    setSending(true);

    try {
      await iniciarSesion(correo, password);
      router.replace("/(tabs)/perfil");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible iniciar sesión.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAwareScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Iniciar sesión</Text>
      <Text style={styles.description}>
        Accede como usuario comprador.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.label}>Correo</Text>
      <TextInput
        value={correo}
        onChangeText={setCorreo}
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="usuario@techmarket.com"
      />

      <Text style={styles.label}>Contraseña</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        style={styles.input}
        secureTextEntry
        placeholder="Contraseña"
      />

      <Pressable style={styles.button} onPress={submit} disabled={sending}>
        {sending ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.buttonText}>Entrar</Text>
        )}
      </Pressable>

      <Pressable onPress={() => router.replace("/(auth)/registro")}>
        <Text style={styles.link}>Crear una cuenta</Text>
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 29,
    fontWeight: "900",
  },
  description: {
    marginTop: 8,
    color: colors.textMuted,
  },
  error: {
    marginTop: 18,
    padding: 13,
    borderRadius: 14,
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  label: {
    marginTop: 20,
    marginBottom: 7,
    color: colors.text,
    fontWeight: "800",
  },
  input: {
    minHeight: 54,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  button: {
    marginTop: 24,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: colors.white,
    fontWeight: "900",
  },
  link: {
    marginTop: 20,
    color: colors.primary,
    fontWeight: "900",
    textAlign: "center",
  },
});
