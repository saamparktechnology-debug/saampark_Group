export const SAAMPARK_PUBLIC_API_BASE =
  process.env.SAAMPARK_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_SAAMPARK_API_URL ||
  'https://api.saamparktechnology.com/api/v1/public';

export const SAAMPARK_TENANT_DOMAIN =
  process.env.SAAMPARK_TENANT_DOMAIN ||
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_DOMAIN ||
  'crm.saamparktechnology.com';

export const SAAMPARK_CLIENT_PORTAL_URL =
  'https://crm.saamparktechnology.com/client-login';

export const SAAMPARK_API_ORIGIN = SAAMPARK_PUBLIC_API_BASE.replace(
  /\/api\/v1\/public\/?$/,
  ''
);

export function resolveCrmAssetUrl(relativePath?: string | null): string | null {
  if (!relativePath) return null;
  if (/^https?:\/\//i.test(relativePath)) return relativePath;
  if (relativePath.startsWith('/uploads/')) {
    return `${SAAMPARK_API_ORIGIN}${relativePath}`;
  }
  return relativePath;
}

export async function publicCrmFetch<T = any>(
  path: string,
  init?: RequestInit
): Promise<{ status: number; json: { success: boolean; message?: string; code?: string; data?: T; meta?: any; details?: any } }> {
  const isFormData =
    typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const res = await fetch(`${SAAMPARK_PUBLIC_API_BASE}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      'X-Tenant-Domain': SAAMPARK_TENANT_DOMAIN,
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({
    success: false,
    message: `Invalid JSON response (${res.status})`,
  }));
  return { status: res.status, json };
}
