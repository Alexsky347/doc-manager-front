export interface KeycloakConfig {
  url: string;
  realm: string;
  clientId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface LoginCredentials {
  username: string;
  password: string;
}
