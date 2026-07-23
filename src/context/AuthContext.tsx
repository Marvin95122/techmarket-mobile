import * as SecureStore from "expo-secure-store";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ApiError,
  getProfile,
  loginRequest,
  registerRequest,
} from "../services/api";

import {
  RegistroInput,
  Usuario,
} from "../types";

const TOKEN_KEY = "techmarket_token";
const USER_KEY = "techmarket_user";

interface AuthContextValue {
  token: string | null;
  usuario: Usuario | null;

  // Se conservan ambos nombres para compatibilidad.
  cargando: boolean;
  cargandoSesion: boolean;

  autenticado: boolean;

  iniciarSesion: (
    correo: string,
    password: string,
  ) => Promise<void>;

  registrar: (
    input: RegistroInput,
  ) => Promise<void>;

  cerrarSesion: () => Promise<void>;
  actualizarPerfil: () => Promise<void>;
}

const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined,
  );

async function saveSession(
  token: string,
  usuario: Usuario,
): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(
      TOKEN_KEY,
      token,
    ),

    SecureStore.setItemAsync(
      USER_KEY,
      JSON.stringify(usuario),
    ),
  ]);
}

async function deleteSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [token, setToken] =
    useState<string | null>(null);

  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [cargandoSesion, setCargandoSesion] =
    useState(true);

  const cerrarSesion =
    useCallback(async () => {
      await deleteSession();
      setToken(null);
      setUsuario(null);
    }, []);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const [storedToken, storedUser] =
          await Promise.all([
            SecureStore.getItemAsync(
              TOKEN_KEY,
            ),

            SecureStore.getItemAsync(
              USER_KEY,
            ),
          ]);

        if (!storedToken || !storedUser) {
          return;
        }

        const parsedUser =
          JSON.parse(storedUser) as Usuario;

        if (parsedUser.rol !== "usuario") {
          await deleteSession();
          return;
        }

        if (mounted) {
          setToken(storedToken);
          setUsuario(parsedUser);
        }

        try {
          const freshUser =
            await getProfile(storedToken);

          if (
            freshUser.rol !== "usuario"
          ) {
            await cerrarSesion();
            return;
          }

          if (mounted) {
            setUsuario(freshUser);

            await SecureStore.setItemAsync(
              USER_KEY,
              JSON.stringify(freshUser),
            );
          }
        } catch (error) {
          if (
            error instanceof ApiError &&
            error.status === 401
          ) {
            await cerrarSesion();
          }

          // Si solamente falló la red,
          // se conserva temporalmente la sesión local.
        }
      } catch {
        await deleteSession();
      } finally {
        if (mounted) {
          setCargandoSesion(false);
        }
      }
    }

    restoreSession();

    return () => {
      mounted = false;
    };
  }, [cerrarSesion]);

  const iniciarSesion =
    useCallback(
      async (
        correo: string,
        password: string,
      ) => {
        const response =
          await loginRequest(
            correo.trim(),
            password,
          );

        if (
          response.usuario.rol ===
          "administrador"
        ) {
          throw new ApiError(
            "El administrador debe utilizar el panel web.",
            403,
          );
        }

        if (
          response.usuario.rol !==
          "usuario"
        ) {
          throw new ApiError(
            "Solo las cuentas con rol usuario pueden iniciar sesión en la aplicación móvil.",
            403,
          );
        }

        await saveSession(
          response.token,
          response.usuario,
        );

        setToken(response.token);
        setUsuario(response.usuario);
      },
      [],
    );

  const registrar =
    useCallback(
      async (
        input: RegistroInput,
      ) => {
        await registerRequest({
          nombre: input.nombre.trim(),
          correo: input.correo.trim(),
          password: input.password,
        });

        await iniciarSesion(
          input.correo,
          input.password,
        );
      },
      [iniciarSesion],
    );

  const actualizarPerfil =
    useCallback(async () => {
      if (!token) {
        return;
      }

      try {
        const freshUser =
          await getProfile(token);

        if (
          freshUser.rol !== "usuario"
        ) {
          await cerrarSesion();

          throw new ApiError(
            "La cuenta ya no tiene acceso móvil.",
            403,
          );
        }

        setUsuario(freshUser);

        await SecureStore.setItemAsync(
          USER_KEY,
          JSON.stringify(freshUser),
        );
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          await cerrarSesion();
        }

        throw error;
      }
    }, [cerrarSesion, token]);

  const value =
    useMemo<AuthContextValue>(
      () => ({
        token,
        usuario,

        cargando:
          cargandoSesion,

        cargandoSesion,

        autenticado:
          Boolean(token && usuario),

        iniciarSesion,
        registrar,
        cerrarSesion,
        actualizarPerfil,
      }),
      [
        token,
        usuario,
        cargandoSesion,
        iniciarSesion,
        registrar,
        cerrarSesion,
        actualizarPerfil,
      ],
    );

  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth():
  AuthContextValue {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth debe utilizarse dentro de AuthProvider.",
    );
  }

  return context;
}
