/**
 * Token sesi autentikasi disimpan HANYA di memori JavaScript/React (bukan di localStorage/sessionStorage).
 * Seluruh verifikasi izin dan autentikasi diperiksa oleh server Express pada setiap permintaan API.
 */
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    skipAuth?: boolean;
  } = {}
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!options.skipAuth && memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  try {
    const res = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: 'same-origin',
    });

    const json = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof json?.error === 'string' ? json.error : 'Permintaan gagal diproses server.',
      };
    }
    return {
      ok: true,
      status: res.status,
      data: json,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Tidak dapat terhubung ke server aplikasi. Pastikan koneksi aktif.',
    };
  }
}
