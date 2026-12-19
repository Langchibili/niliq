export const STUDENT_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  'http://192.168.43.207:1387/api';

export function studentApiUrl(path: string): string {
  if (!path.startsWith('/')) throw new Error('API paths must start with /');
  if (path.includes('?') || path.includes('#')) {
    throw new Error('API paths must not contain query or fragment data');
  }
  return `${STUDENT_API_BASE_URL.replace(/\/$/, '')}${path}`;
}
