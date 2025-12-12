// Requisições / respostas de auth
export type RegisterRequest = {
  username: string;
  password: string;
};

export type RegisterResponse = {
  id: number;
  username: string;
};

export type LoginRequest = {
  username: string;
  password: string;
};

export type LoginResponse = {
  token: string;
  username: string;
  userId: number; // backend retorna int (3, 4, ...)
};

// Histórico vindo da API /messages/{otherUserId}
export type MessageHistoryItem = {
  id: number;
  senderId: number;      // id do remetente (int no banco)
  receiverId: number;    // id do destinatário
  text: string;
  createdAt: string;     // DateTime do banco em string
};

// Mensagem em tempo real via SignalR
export type RealtimeMessage = {
  senderId: number;
  targetUserId: number;
  text: string;
  sentAt: string;
};

// Usuário mockado no frontend
export type User = {
  id: number;            // int (3, 4, ...)
  username: string;
};
