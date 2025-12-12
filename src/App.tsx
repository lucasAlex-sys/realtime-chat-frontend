import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { LoginPage } from "./components/LoginPage";
import { ChatPage } from "./components/ChatPage";

export default function App() {
  const { auth } = useAuth();

  // ✅ DESLOGADO
  if (!auth) {
    return (
      <Routes>
        {/* raiz deslogado nunca pode ficar sem rota */}
        <Route path="/" element={<Navigate to="/u/guest" replace />} />

        <Route path="/u/:meIdentifier" element={<LoginPage />} />
        <Route path="/u/:meIdentifier/chat/:identifier" element={<LoginPage />} />

        {/* fallback seguro */}
        <Route path="*" element={<Navigate to="/u/guest" replace />} />
      </Routes>
    );
  }

  // ✅ LOGADO
  const me = auth.identifier ?? auth.username;

  return (
    <Routes>
      <Route path="/" element={<Navigate to={`/u/${me}`} replace />} />

      <Route path="/u/:meIdentifier" element={<ChatPage />} />
      <Route path="/u/:meIdentifier/chat/:identifier" element={<ChatPage />} />

      <Route path="*" element={<Navigate to={`/u/${me}`} replace />} />
    </Routes>
  );
}
