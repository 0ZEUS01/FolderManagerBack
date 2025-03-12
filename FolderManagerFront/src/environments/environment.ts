export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
} as const;

export type Environment = typeof environment;

export const API_URL = environment.apiUrl;
