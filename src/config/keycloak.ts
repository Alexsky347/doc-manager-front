// Keycloak configuration. The client is public (PKCE-capable): never put a secret here,
// every VITE_ variable ends up in the JavaScript sent to the browser.
export const keycloakConfig = {
  url: import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8090",
  realm: import.meta.env.VITE_KEYCLOAK_REALM || "doc-manager-realme",
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "doc-manager-front",
};
