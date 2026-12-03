import { initKeycloak, keycloak, MIN_TOKEN_VALIDITY } from "@/lib/keycloak";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AuthContext } from "./AuthContext";

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Refresh ahead of expiry, so that an idle tab still has a valid token
    keycloak.onTokenExpired = () => {
      keycloak.updateToken(MIN_TOKEN_VALIDITY).catch(() => keycloak.login());
    };
    keycloak.onAuthLogout = () => setIsAuthenticated(false);

    initKeycloak()
      .then((authenticated) => {
        setIsAuthenticated(authenticated);
        setUsername(
          (keycloak.tokenParsed?.preferred_username as string | undefined) ??
            null,
        );
        // Display only: the backend checks the role on every admin call
        setIsAdmin(keycloak.hasRealmRole("admin"));
      })
      .catch((error: unknown) => console.error("Keycloak init failed", error))
      .finally(() => setIsLoading(false));
  }, []);

  const logout = useCallback(async () => {
    // Ends the Keycloak session too, then comes back to the app (login page)
    await keycloak.logout({ redirectUri: globalThis.location.origin });
  }, []);

  const contextValue = useMemo(
    () => ({ isAuthenticated, username, isAdmin, logout, isLoading }),
    [isAuthenticated, username, isAdmin, isLoading, logout],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
