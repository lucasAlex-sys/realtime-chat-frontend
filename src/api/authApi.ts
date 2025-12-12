import { AUTH_API_URL } from "../config";
import { http } from "../http";
import type {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  LoginResponse,
  User,              // <-- importa o tipo User
} from "../types";

export function registerUser(body: RegisterRequest) {
  return http<RegisterResponse>(`${AUTH_API_URL}/Auth/register`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function loginUser(body: LoginRequest) {
  return http<LoginResponse>(`${AUTH_API_URL}/Auth/login`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Lista de usuários (exceto o logado, o back já filtra)
export async function getAllUsers(token: string): Promise<User[]> {
  const res = await fetch(`${AUTH_API_URL}/Auth/users`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("Erro ao buscar usuários.");
  }

  return res.json();
}
