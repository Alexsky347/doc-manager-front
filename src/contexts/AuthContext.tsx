import type { LoginCredentials } from "@/types/auth";
import { createContext } from "react";

interface AuthContextType {
  isAuthenticated: boolean;
  accessToken: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
