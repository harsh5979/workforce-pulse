const channel = 'workforce.session';
let leaving = false;

export function expireSession() {
  if (typeof window === 'undefined' || leaving || !location.pathname.startsWith('/dashboard')) return;
  leaving = true;
  window.dispatchEvent(new Event('workforce-expired'));
  document.body.hidden = true;
  location.replace('/login?expired=1&next=' + encodeURIComponent(location.pathname + location.search));
}

export function sessionChanged() {
  try { localStorage.setItem(channel, crypto.randomUUID()); } catch {}
}

export function listenForChanges() {
  function reload(event: StorageEvent) {
    if (event.key === channel) location.reload();
  }
  window.addEventListener('storage', reload);
  return () => window.removeEventListener('storage', reload);
}

export async function sessionFetch(url: string, options?: RequestInit) {
  const response = await fetch(url, { ...options, credentials: 'include' });
  if (response.status === 401) expireSession();
  return response;
}

export function destination() {
  const next = new URLSearchParams(location.search).get('next');
  if (next && /^\/dashboard(?:[/?]|$)/.test(next)) {
    const url = new URL(next, location.origin);
    if (url.origin === location.origin && /^\/dashboard(?:\/|$)/.test(url.pathname)) return url.href;
  }
  return '/dashboard';
}
