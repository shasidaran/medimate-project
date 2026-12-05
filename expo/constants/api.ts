const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!configuredApiUrl && process.env.NODE_ENV === 'production') {
  throw new Error('EXPO_PUBLIC_API_URL must be set for production builds');
}

export const API_BASE_URL = (configuredApiUrl || 'http://localhost:3000').replace(/\/+$/, '');
