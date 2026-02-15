// Keycloak configuration - update these values for your setup
export const keycloakConfig = {
  url: import.meta.env.VITE_KEYCLOAK_URL || "/auth",
  realm: import.meta.env.VITE_KEYCLOAK_REALM || "your-realm",
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "your-client-id",
  clientSecret: import.meta.env.VITE_KEYCLOAK_CLIENT_SECRET || "",
};
