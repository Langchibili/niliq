export const ADMIN_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ??
  'http://127.0.0.1:1387';

export function adminApiUrl(path: string): string {
  if (!path.startsWith('/api/') || path.includes('?') || path.includes('#')) {
    throw new Error('Admin API paths must be relative /api/ paths');
  }
  return `${ADMIN_API_BASE_URL}${path}`;
}
