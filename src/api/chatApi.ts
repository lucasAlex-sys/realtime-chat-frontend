import { CHAT_API_URL } from "../config";
import type { MessageHistoryItem } from "../types";

export async function getHistory(
  otherUserId: number,
  token: string,
  logout: () => void
): Promise<MessageHistoryItem[]> {
  try {
    const res = await fetch(`${CHAT_API_URL}/messages/${otherUserId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 401) {
      logout();
      return [];
    }

    if (!res.ok) return [];

    return res.json();
  } catch {
    return [];
  }
}
