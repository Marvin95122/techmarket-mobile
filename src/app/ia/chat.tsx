import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import {
  ApiError,
  sendChatQuestion,
} from "../../services/api";
import { colors } from "../../theme/colors";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

const suggestions = [
  "¿Cuál es el producto más económico?",
  "¿Qué promociones tienen disponibles?",
  "¿Qué productos tienen mayor stock?",
];

export default function AiChatScreen() {
  const {
    autenticado,
    token,
    cerrarSesion,
  } = useAuth();

  const scrollRef = useRef<ScrollView>(null);

  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        "Hola. Soy el asistente de TechMarket Oaxaca. Puedo responder preguntas usando el catálogo disponible.",
    },
  ]);

  async function submitQuestion(value?: string) {
    const cleanQuestion = (value ?? question).trim();

    if (!autenticado || !token) {
      Alert.alert(
        "Inicia sesión",
        "El asistente necesita una cuenta de usuario.",
        [
          {
            text: "Ir al login",
            onPress: () => router.replace("/(auth)/login"),
          },
        ],
      );

      return;
    }

    if (!cleanQuestion || sending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: cleanQuestion,
    };

    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setSending(true);

    try {
      const response = await sendChatQuestion(
        token,
        cleanQuestion,
      );

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: response.respuesta,
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        requestError.status === 401
      ) {
        await cerrarSesion();

        Alert.alert(
          "Sesión expirada",
          "Inicia sesión nuevamente para utilizar el asistente.",
          [
            {
              text: "Ir al login",
              onPress: () => router.replace("/(auth)/login"),
            },
          ],
        );

        return;
      }

      const errorText =
        requestError instanceof ApiError
          ? requestError.message
          : "No fue posible obtener una respuesta.";

      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text:
            requestError instanceof ApiError &&
            requestError.status === 502
              ? "El servicio de inteligencia artificial está recibiendo muchas solicitudes. Espera un momento e inténtalo nuevamente."
              : errorText,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: true })
          }
        >
          <View style={styles.assistantIdentity}>
            <View style={styles.assistantIcon}>
              <Ionicons
                name="sparkles"
                size={22}
                color="#6D28D9"
              />
            </View>

            <View>
              <Text style={styles.assistantName}>Asistente TechMarket</Text>
              <Text style={styles.assistantStatus}>Catálogo en tiempo real</Text>
            </View>
          </View>

          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.message,
                message.role === "user"
                  ? styles.userMessage
                  : styles.assistantMessage,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  message.role === "user" && styles.userMessageText,
                ]}
              >
                {message.text}
              </Text>
            </View>
          ))}

          {sending ? (
            <View style={[styles.message, styles.assistantMessage]}>
              <View style={styles.typing}>
                <ActivityIndicator
                  size="small"
                  color="#6D28D9"
                />

                <Text style={styles.typingText}>
                  Analizando el catálogo...
                </Text>
              </View>
            </View>
          ) : null}

          {messages.length === 1 ? (
            <View style={styles.suggestions}>
              <Text style={styles.suggestionsTitle}>
                Preguntas sugeridas
              </Text>

              {suggestions.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  style={styles.suggestion}
                  onPress={() => submitQuestion(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>

                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={colors.primary}
                  />
                </Pressable>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.composer}>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Escribe una pregunta sobre el catálogo"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            maxLength={1000}
          />

          <Pressable
            style={[
              styles.sendButton,
              (!question.trim() || sending) && styles.sendButtonDisabled,
            ]}
            disabled={!question.trim() || sending}
            onPress={() => submitQuestion()}
          >
            <Ionicons
              name="send"
              size={20}
              color={colors.white}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  messages: {
    padding: 17,
    paddingBottom: 24,
  },
  assistantIdentity: {
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  assistantIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
  },
  assistantName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  assistantStatus: {
    marginTop: 2,
    color: colors.success,
    fontSize: 11,
    fontWeight: "700",
  },
  message: {
    maxWidth: "86%",
    marginBottom: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  assistantMessage: {
    alignSelf: "flex-start",
    borderTopLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  userMessage: {
    alignSelf: "flex-end",
    borderTopRightRadius: 6,
    backgroundColor: colors.primary,
  },
  messageText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  userMessageText: {
    color: colors.white,
  },
  typing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  typingText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  suggestions: {
    marginTop: 10,
  },
  suggestionsTitle: {
    marginBottom: 9,
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
  },
  suggestion: {
    minHeight: 52,
    marginBottom: 9,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  suggestionText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
  },
  composer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 9,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 14,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
});
