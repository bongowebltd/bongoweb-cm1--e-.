let inMemoryCsrfToken: string | null = null;
let inMemoryCustomerToken: string | null = null;

export function setAdminCsrfToken(token: string | null) {
  inMemoryCsrfToken = token;
}

export function setCustomerIdToken(token: string | null) {
  inMemoryCustomerToken = token;
}

export async function apiFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (url.startsWith('/api/admin') && inMemoryCsrfToken) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }

  if (!url.startsWith('/api/admin') && inMemoryCustomerToken) {
    headers.set('Authorization', `Bearer ${inMemoryCustomerToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text || 'Unexpected response' };
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export function formatBdt(amount: number | null | undefined): string {
  const safe = Number(amount || 0);
  return `৳${safe.toLocaleString('en-US')}`;
}

export const BANGLADESH_DISTRICTS = [
  'ঢাকা',
  'গাজীপুর',
  'নারায়ণগঞ্জ',
  'চট্টগ্রাম',
  'সিলেট',
  'রাজশাহী',
  'খুলনা',
  'বরিশাল',
  'রংপুর',
  'ময়মনসিংহ',
  'কুমিল্লা',
  'নরসিংদী',
  'টাঙ্গাইল',
  'বগুড়া',
  'যশোর',
  'কক্সবাজার',
  'ফেনী',
  'নোয়াখালী',
  'দিনাজপুর',
  'পাবনা',
  'কুষ্টিয়া',
  'ফরিদপুর',
  'সাভার',
  'অন্যান্য জেলা',
];
