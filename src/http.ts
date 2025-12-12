// src/http.ts

export async function http<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();

  if (!res.ok) {
    try {
      const json = JSON.parse(text);
      throw new Error(json?.message || text || `HTTP ${res.status}`);
    } catch {
      throw new Error(text || `HTTP ${res.status}`);
    }
  }

  if (!text) {
    // @ts-expect-error
    return undefined;
  }

  return JSON.parse(text) as T;
}

/**
 * httpAuth:
 * - injeta Authorization Bearer
 * - se 401:
 *    chama onUnauthorized()
 *    lança erro
 *
 * Não limpa storage aqui.
 * Essa responsabilidade deve ficar no AuthContext via logout().
 */
export async function httpAuth<T>(
  url: string,
  token: string,
  onUnauthorized: () => void,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();

  if (res.status === 401) {
    onUnauthorized();
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    try {
      const json = JSON.parse(text);
      throw new Error(json?.message || text || `HTTP ${res.status}`);
    } catch {
      throw new Error(text || `HTTP ${res.status}`);
    }
  }

  if (!text) {
    // @ts-expect-error
    return undefined;
  }

  return JSON.parse(text) as T;
}
