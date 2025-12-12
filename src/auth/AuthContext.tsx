import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { clearAuth, loadAuth, saveAuth, KEY, type StoredAuth } from "../storage";

type AuthContextValue = {
  auth: StoredAuth | null;
  isLogged: boolean;
  setAuthData: (data: StoredAuth) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getTokenExpiryMs(token: string): number | null {
  if (!token) return null;

  // mock token support
  const parts = token.split("-");
  if (parts.length === 4 && parts[0] === "mock" && parts[1] === "jwt") {
    const expMs = Number(parts[3]);
    return Number.isFinite(expMs) ? expMs : null;
  }

  // JWT real
  const jwtParts = token.split(".");
  if (jwtParts.length >= 2) {
    try {
      const payload = jwtParts[1].replace(/-/g, "+").replace(/_/g, "/");
      const json = JSON.parse(atob(payload));
      if (typeof json.exp === "number") return json.exp * 1000;
    } catch {
      return null;
    }
  }

  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadAuth());

  // sincroniza entre abas
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== KEY) return;
      setAuth(loadAuth());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // logout automático por expiração
  useEffect(() => {
    if (!auth?.token) return;

    const exp = getTokenExpiryMs(auth.token);
    if (!exp) return;

    const ms = exp - Date.now();
    if (ms <= 0) {
      clearAuth();
      setAuth(null);
      return;
    }

    const id = window.setTimeout(() => {
      clearAuth();
      setAuth(null);
    }, ms);

    return () => window.clearTimeout(id);
  }, [auth?.token]);

  const value = useMemo<AuthContextValue>(() => {
    return {
      auth,
      isLogged: !!auth?.token,
      setAuthData: (data) => {
        saveAuth(data);
        setAuth(data);
      },
      logout: () => {
        clearAuth();
        setAuth(null);
      },
    };
  }, [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
