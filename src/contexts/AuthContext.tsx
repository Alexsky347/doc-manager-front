import { createContext } from "react";

interface AuthContextType {
  isAuthenticated: boolean;
  username: string | null;
  isAdmin: boolean;
  logout: () => Promise<void>;
  isLoading: boolean;
}
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
