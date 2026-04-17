export interface AuthRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  fullName: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  status: number;
  message: string;
  token: string;
  username: string;
  fullName: string;
  provider: string;
}

export interface CurrentUser {
  username: string;
  fullName: string;
  provider: string;
  role?: string;
  isGuest: boolean;
}
