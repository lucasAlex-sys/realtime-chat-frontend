import { useEffect, useRef, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import { useNavigate, useParams } from "react-router-dom";
import type { User, MessageHistoryItem, RealtimeMessage } from "../types";
import { useAuth } from "../auth/AuthContext";
import { getHistory } from "../api/chatApi";
import {
  createChatConnection,
  onReceiveMessage,
  sendMessage,
  startConnection,
  stopConnection,
} from "../realtime/signalrClient";
import { getAllUsers } from "../api/authApi";

import "./ChatPage.css";

type UiMessage = {
  key: string;
  mine: boolean;
  text: string;
};

function makeKey() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}_${Math.random()}`;
}

export function ChatPage() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const { identifier } = useParams();

  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [text, setText] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const connRef = useRef<HubConnection | null>(null);
  const selectedRef = useRef<User | null>(null);

  if (!auth) return null;

  const meId = Number(auth.userId);
  const me = auth.username;
  const token = auth.token;

  // manter o selecionado em ref pro handler do SignalR
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // ------------------------------
  // CARREGAR USUÁRIOS DO BACK
  // ------------------------------
  useEffect(() => {
    if (!token) return;

    let alive = true;

    (async () => {
      try {
        const list = await getAllUsers(token);
        if (!alive) return;
        setUsers(list);
      } catch (err) {
        console.error("Erro ao buscar usuários", err);
      }
    })();

    return () => {
      alive = false;
    };
  }, [token]);

  // pré-selecionar usuário pela rota /u/:me/chat/:identifier
  useEffect(() => {
    if (!identifier || users.length === 0) return;

    const u = users.find(
      (x) => x.username.toLowerCase() === identifier.toLowerCase()
    );

    if (u) setSelected(u);
  }, [identifier, users]);

  // ------------------------------
  // SIGNALR
  // ------------------------------
  useEffect(() => {
    if (!token) return;
    if (connRef.current) return;

    const conn = createChatConnection(token);
    connRef.current = conn;

    const handler = (msg: RealtimeMessage) => {
      const sel = selectedRef.current;
      if (!sel) return;

      const sender = Number(msg.senderId);
      const target = Number(msg.targetUserId);

      const rightChat =
        (sender === sel.id && target === meId) ||
        (sender === meId && target === sel.id);

      if (!rightChat) return;

      const newMsg: UiMessage = {
        key: makeKey(),
        mine: sender === meId,
        text: msg.text,
      };

      setMessages((prev) => [...prev, newMsg]);
    };

    onReceiveMessage(conn, handler);

    startConnection(conn).catch((e) =>
      console.error("[SignalR] start error", e)
    );

    return () => {
      try {
        conn.off?.("ReceiveMessage", handler);
      } catch {}
      stopConnection(conn);
      connRef.current = null;
    };
  }, [token, meId]);

  // ------------------------------
  // HISTÓRICO (SEM DATA)
  // ------------------------------
  useEffect(() => {
    if (!selected) {
      setMessages([]);
      return;
    }

    let alive = true;

    (async () => {
      try {
        const hist: MessageHistoryItem[] = await getHistory(
          selected.id,
          token,
          logout
        );
        if (!alive) return;

        const mapped: UiMessage[] = hist.map((m) => ({
          key: String(m.id),
          mine: m.senderId === meId,
          text: m.text,
        }));

        setMessages(mapped);
      } catch (err) {
        console.error("Erro ao carregar histórico", err);
        if (!alive) return;
        setMessages([]);
      }
    })();

    return () => {
      alive = false;
    };
  }, [selected, token, meId, logout]);

  // scroll sempre que a lista mudar
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ------------------------------
  // ENVIAR (SEM DATA / SEM OTIMISTA)
  // ------------------------------
  async function handleSend() {
    const sel = selected;
    if (!sel) return;
    const content = text.trim();
    const conn = connRef.current;
    if (!content || !conn) return;

    setText("");

    try {
      await sendMessage(conn, sel.id, content);
    } catch (e) {
      console.error("Erro ao enviar", e);
    }
  }

  // ------------------------------
  // UI
  // ------------------------------
  return (
    <div className="chat-layout">
      <aside className="chat-sidebar">
        <div className="chat-sidebar-header">
          <div className="chat-logo">SD Chat</div>

          <div className="chat-me-card">
            <span className="chat-me-label">Logado como</span>
            <div className="chat-me-info">
              <div className="avatar avatar-sm">{me[0].toUpperCase()}</div>
              <div className="chat-me-text">@{me}</div>
            </div>
          </div>
        </div>

        <section className="chat-users-section">
          <div className="chat-users-title">Usuários</div>

          <ul className="chat-users-list">
            {users.map((u) => {
              const active = selected?.id === u.id;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    className={`chat-user-btn ${active ? "is-active" : ""}`}
                    onClick={() => {
                      setSelected(u);
                      navigate(`/u/${me}/chat/${u.username}`, {
                        replace: true,
                      });
                    }}
                  >
                    <div className="avatar avatar-sm">
                      {u.username[0].toUpperCase()}
                    </div>
                    <div>@{u.username}</div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <button
          className="chat-logout-btn"
          onClick={() => {
            logout();
            navigate(`/u/${me}`);
          }}
        >
          Sair
        </button>
      </aside>

      <main className="chat-main">
        <header className="chat-header">
          <div className="chat-header-info">
            <div className="chat-header-user">
              {selected ? `@${selected.username}` : "Selecione um usuário"}
            </div>
            <div className="chat-header-subtitle">Conversa privada</div>
          </div>
        </header>

        <section className="chat-messages">
          {!selected && (
            <div className="chat-empty">
              Escolha um usuário para começar a conversar.
            </div>
          )}

          {selected &&
            messages.map((m) => (
              <div
                key={m.key}
                className={`chat-bubble-row ${m.mine ? "mine" : "theirs"}`}
              >
                <article
                  className={`chat-bubble ${
                    m.mine ? "chat-bubble-mine" : "chat-bubble-theirs"
                  }`}
                >
                  <div className="chat-bubble-main">
                    <span className="chat-bubble-text">{m.text}</span>
                  </div>
                </article>
              </div>
            ))}

          <div ref={bottomRef} />
        </section>

        <footer className="chat-input-area">
          <input
            className="chat-input"
            placeholder={
              selected ? "Digite sua mensagem..." : "Selecione alguém"
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!selected}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <button
            type="button"
            className="chat-send-btn"
            disabled={!selected || !text.trim()}
            onClick={handleSend}
          >
            Enviar
          </button>
        </footer>
      </main>
    </div>
  );
}
