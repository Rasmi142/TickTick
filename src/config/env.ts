export type AppEnvironment = 'testing' | 'production';

export const PRODUCTION_APP_URL = 'https://ticktick.vercel.app';
export const TESTING_APP_URL = 'http://localhost:3000';
export const TESTING_API_URL = 'http://localhost:5000/api';
export const TESTING_SOCKET_URL = 'http://localhost:5000';

export const getAppEnv = (): AppEnvironment => {
  const raw = String(
    process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || 'testing'
  )
    .trim()
    .toLowerCase();
  return raw === 'production' || raw === 'prod' ? 'production' : 'testing';
};

export const getFrontendOrigin = (): string => {
  if (process.env.NEXT_PUBLIC_APP_URL && process.env.NEXT_PUBLIC_APP_URL.trim()) {
    return process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return getAppEnv() === 'production' ? PRODUCTION_APP_URL : TESTING_APP_URL;
};

export const getApiBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.trim()) {
    return process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/$/, '');
  }
  const prodApi = process.env.NEXT_PUBLIC_PROD_API_URL?.trim();
  if (getAppEnv() === 'production' && prodApi) {
    return prodApi.replace(/\/$/, '');
  }
  return TESTING_API_URL;
};

export const getSocketBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_SOCKET_URL && process.env.NEXT_PUBLIC_SOCKET_URL.trim()) {
    return process.env.NEXT_PUBLIC_SOCKET_URL.trim().replace(/\/$/, '');
  }
  const prodSocket = process.env.NEXT_PUBLIC_PROD_SOCKET_URL?.trim();
  if (getAppEnv() === 'production' && prodSocket) {
    return prodSocket.replace(/\/$/, '');
  }
  return getApiBaseUrl().replace(/\/api\/?$/, '') || TESTING_SOCKET_URL;
};
