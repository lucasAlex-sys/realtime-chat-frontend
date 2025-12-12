import { useEffect, useMemo, useState } from "react";
import { loginUser, registerUser } from "../api/authApi";
import { useAuth } from "../auth/AuthContext";
import { Navigate, useNavigate } from "react-router-dom";
import "./LoginPage.css";

const identifierRegex = /^[a-zA-Z0-9._]{3,20}$/;

export function LoginPage() {
  const { auth, setAuthData } = useAuth();
  const navigate = useNavigate();

  if (auth) {
    const me = auth.identifier ?? auth.username;
    return <Navigate to={`/u/${me}`} replace />;
  }

  // Register-only
  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");

  // Login-only
  const [username, setUsername] = useState("");

  // Shared
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";

  const effectiveUsername = useMemo(
    () => (isLogin ? username.trim() : identifier.trim()),
    [isLogin, username, identifier]
  );

  useEffect(() => {
    setStatus(null);
    setPassword("");
    if (isLogin) {
      setIdentifier("");
      setDisplayName("");
    } else {
      setUsername("");
    }
  }, [isLogin]);

  function validateRegister(): string | null {
    if (!displayName.trim()) return "Informe seu nome de exibição.";
    if (!identifierRegex.test(identifier.trim())) {
      return "Identificador inválido. Use 3-20 caracteres: letras, números, . ou _.";
    }
    if (!password) return "Informe uma senha.";
    return null;
  }

  function validateLogin(): string | null {
    if (!username.trim()) return "Informe seu username.";
    if (!password) return "Informe sua senha.";
    return null;
  }

  async function handleRegister() {
    const error = validateRegister();
    if (error) {
      setStatus(error);
      return;
    }

    setStatus(null);
    setLoading(true);

    try {
      await registerUser({
        username: identifier.trim(),
        password,
      });

      setStatus("Registrado com sucesso. Agora faça login.");
      setMode("login");
      setUsername(identifier.trim());
    } catch (e: any) {
      setStatus(e?.message ?? "Erro ao registrar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    const error = validateLogin();
    if (error) {
      setStatus(error);
      return;
    }

    setStatus(null);
    setLoading(true);

    try {
      const res = await loginUser({
        username: username.trim(),
        password,
      });

      setAuthData({
        token: res.token,
        userId: Number(res.userId),
        username: res.username,
        identifier: res.username,
      });

      navigate(`/u/${res.username}`, { replace: true });
    } catch (e: any) {
      setStatus(e?.message ?? "Erro ao logar.");
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setMode((m) => (m === "login" ? "register" : "login"));
  }

  const isSuccess =
    status &&
    (status.toLowerCase().includes("sucesso") ||
      status.toLowerCase().includes("agora"));

  return (
    <div className="login-page">
      <div className="login-card">
        <header className="login-header">
          <h1 className="login-title">Chat SD</h1>
          <p className="login-subtitle">{isLogin ? "Entrar" : "Registrar"}</p>
        </header>

        <div className="login-body">
          {!isLogin && (
            <>
              <label className="login-label">Nome de exibição</label>
              <input
                className="login-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Lucas Silva"
              />

              <label className="login-label">Identificador único</label>
              <input
                className="login-input"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="lucas"
              />
              <div className="login-helper">
                Esse será o seu @ e o que vai na URL.
              </div>
            </>
          )}

          {isLogin && (
            <>
              <label className="login-label">Username</label>
              <input
                className="login-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="seu identificador"
              />
            </>
          )}

          <label className="login-label">Password</label>
          <input
            className="login-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {status && (
            <div
              className={`login-status ${
                isSuccess ? "login-status-success" : "login-status-error"
              }`}
            >
              {status}
            </div>
          )}

          <div className="login-actions">
            <button
              className="login-btn login-btn-primary"
              disabled={loading}
              onClick={isLogin ? handleLogin : handleRegister}
              title={effectiveUsername ? `Usuário: ${effectiveUsername}` : ""}
            >
              {loading ? "..." : isLogin ? "Entrar" : "Registrar"}
            </button>

            <button
              className="login-btn login-btn-secondary"
              type="button"
              onClick={toggleMode}
            >
              {isLogin ? "Quero registrar" : "Quero entrar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
