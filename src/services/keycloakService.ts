import { keycloakConfig } from "@/config/keycloak";
import type { AuthTokens, LoginCredentials } from "@/types/auth";

class KeycloakService {
  private readonly tokenEndpoint: string;

  constructor() {
    this.tokenEndpoint = `${keycloakConfig.url}/realms/${keycloakConfig.realm}/protocol/openid-connect/token`;
  }

  async login(credentials: LoginCredentials): Promise<AuthTokens> {
    const params = new URLSearchParams({
      grant_type: "password",
      client_id: keycloakConfig.clientId,
      client_secret: keycloakConfig.clientSecret,
      username: credentials.username,
      password: credentials.password,
    });

    const response = await fetch(this.tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ error: "Unknown error" }));
      throw new Error(
        error.error_description || error.error || "Authentication failed",
      );
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    };
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const params = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: keycloakConfig.clientId,
      client_secret: keycloakConfig.clientSecret,
      refresh_token: refreshToken,
    });

    const response = await fetch(this.tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    if (!response.ok) {
      throw new Error("Token refresh failed");
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const logoutEndpoint = `${keycloakConfig.url}/realms/${keycloakConfig.realm}/protocol/openid-connect/logout`;

    const params = new URLSearchParams({
      client_id: keycloakConfig.clientId,
      refresh_token: refreshToken,
    });

    await fetch(logoutEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
  }
}

export const keycloakService = new KeycloakService();
