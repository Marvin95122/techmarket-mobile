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

export default function RegisterScreen() {
  const { registrar } = useAuth();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");

    if (!nombre || !correo || !password || !confirmation) {
      setError("Completa todos los campos.");
      return;
    }

    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setSending(true);

    try {
      await registrar({ nombre, correo, password });
      router.replace("/(tabs)/perfil");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible crear la cuenta.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAwareScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Crear cuenta</Text>
      <Text style={styles.description}>
        Regístrate como usuario de TechMarket Oaxaca.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.label}>Nombre</Text>
      <TextInput
        value={nombre}
        onChangeText={setNombre}
        style={styles.input}
        placeholder="Nombre completo"
      />

      <Text style={styles.label}>Correo</Text>
      <TextInput
        value={correo}
        onChangeText={setCorreo}
        style={styles.input}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="correo@ejemplo.com"
      />

      <Text style={styles.label}>Contraseña</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        style={styles.input}
        secureTextEntry
        placeholder="Contraseña"
      />

      <Text style={styles.label}>Confirmar contraseña</Text>
      <TextInput
        value={confirmation}
        onChangeText={setConfirmation}
        style={styles.input}
        secureTextEntry
        placeholder="Repite la contraseña"
      />

      <Pressable style={styles.button} onPress={submit} disabled={sending}>
        {sending ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.buttonText}>Crear cuenta</Text>
        )}
      </Pressable>

      <Pressable onPress={() => router.replace("/(auth)/login")}>
        <Text style={styles.link}>Ya tengo una cuenta</Text>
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
    marginTop: 18,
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
