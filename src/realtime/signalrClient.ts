import * as signalR from "@microsoft/signalr";
import { CHAT_API_URL } from "../config";
import type { RealtimeMessage } from "../types";

export function createChatConnection(token: string) {
  const url = `${CHAT_API_URL}/chat`;

  console.log("[SignalR] building connection ->", url);

  return new signalR.HubConnectionBuilder()
    .withUrl(url, {
      accessTokenFactory: () => token,
      transport: signalR.HttpTransportType.WebSockets,
      skipNegotiation: true, // você já estava usando assim e está conectando
    })
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Information)
    .build();
}

export function onReceiveMessage(
  conn: signalR.HubConnection,
  handler: (message: RealtimeMessage) => void
) {
  conn.on("ReceiveMessage", handler);
}

export async function startConnection(conn: signalR.HubConnection) {
  if (conn.state === signalR.HubConnectionState.Connected) return;

  console.log("[SignalR] starting...");
  await conn.start();
}

export async function stopConnection(conn: signalR.HubConnection) {
  try {
    await conn.stop();
  } catch {
    // ignore
  }
  console.log("[SignalR] stopped");
}

export async function sendMessage(
  conn: signalR.HubConnection,
  targetUserId: number,
  text: string
) {
  if (conn.state !== signalR.HubConnectionState.Connected) {
    console.warn("[SignalR] not connected");
    return;
  }

  // 🔴 IMPORTANTE: o Hub espera string, então convertemos aqui
  const targetAsString = String(targetUserId);

  console.log("[SignalR] SendMessage ->", {
    targetUserId: targetAsString,
    text,
  });

  await conn.invoke("SendMessage", targetAsString, text);
}
