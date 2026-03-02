const TOKEN_KEY = 'chat_jwt';

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  // Set a non-httpOnly cookie so Next.js middleware (Edge runtime) can detect auth state
  document.cookie = `chat_authenticated=true; path=/; max-age=${60 * 60 * 24}; SameSite=Lax`;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  // Expire the cookie
  document.cookie = 'chat_authenticated=; path=/; max-age=0; SameSite=Lax';
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
