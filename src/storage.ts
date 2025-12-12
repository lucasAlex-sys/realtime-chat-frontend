export type StoredAuth = {
  token: string;
  userId: number;
  username: string;
  identifier?: string;
};

export const KEY = "chat-sd-auth";

export function saveAuth(data: StoredAuth) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function loadAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed?.token || parsed.userId == null || !parsed?.username)
      return null;

    return {
      ...parsed,
      userId: Number(parsed.userId), // conversão garantida
    } as StoredAuth;
  } catch {
    return null;
  }
}

export function clearAuth() {
  localStorage.removeItem(KEY);
}
