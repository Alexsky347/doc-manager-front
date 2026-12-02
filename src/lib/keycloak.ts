import { keycloakConfig } from "@/config/keycloak";
import Keycloak from "keycloak-js";

// Single instance for the whole app: keycloak-js keeps the tokens in memory
// (not in localStorage, out of reach of injected scripts) and refreshes them.
export const keycloak = new Keycloak(keycloakConfig);

// Seconds of validity under which the access token is refreshed before a request
export const MIN_TOKEN_VALIDITY = 30;

let initPromise: Promise<boolean> | null = null;

/**
 * Authorization Code flow with PKCE: the user signs in on Keycloak's page and
 * the browser never sees a client secret. "login-required" redirects to that
 * page when there is no session yet. Called once, even under StrictMode.
 */
export function initKeycloak(): Promise<boolean> {
  initPromise ??= keycloak.init({
    onLoad: "login-required",
    pkceMethod: "S256",
    // The session iframe needs third-party cookies, blocked by most browsers
    checkLoginIframe: false,
  });
  return initPromise;
}

/**
 * Access token valid for at least MIN_TOKEN_VALIDITY seconds. When the session
 * itself is over (refresh token expired or revoked), goes back to the login page.
 */
export async function getValidToken(): Promise<string> {
  try {
    await keycloak.updateToken(MIN_TOKEN_VALIDITY);
  } catch {
    await keycloak.login();
  }
  if (!keycloak.token) {
    throw new Error("Not authenticated");
  }
  return keycloak.token;
}
