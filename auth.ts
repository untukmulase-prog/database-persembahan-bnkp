import { apiRequest, setAuthToken } from './api';

const LEGACY_OWNER_AUTH_KEY = 'bnkp_dm_r34_owner_auth_v2';
const LEGACY_ADMIN_AUTH_KEY = 'bnkp_dm_r34_admin_accounts_v1';
const LEGACY_AUTH_KEY = 'bnkp_dm_r34_auth_v1';
const LEGACY_SESSION_KEY = 'bnkp_dm_r34_session_v1';

export const MAX_ADMIN_ACCOUNTS = 3;

export type UserRole = 'owner' | 'admin';
export type AdminSlotId = 'admin-1' | 'admin-2' | 'admin-3';
export const ADMIN_SLOT_IDS: AdminSlotId[] = ['admin-1', 'admin-2', 'admin-3'];

export interface AdminPermissions {
  canInputWeekly: boolean;
  canViewRecap: boolean;
  canManageReceipts: boolean;
  canDeleteRecords: boolean;
  canBackupRestore: boolean;
  /** Selalu false untuk seluruh Admin (ditegakkan di server). */
  canManageSettings: boolean;
}

export const OWNER_FULL_PERMISSIONS: AdminPermissions = {
  canInputWeekly: true,
  canViewRecap: true,
  canManageReceipts: true,
  canDeleteRecords: true,
  canBackupRestore: true,
  canManageSettings: true,
};

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  canInputWeekly: true,
  canViewRecap: true,
  canManageReceipts: true,
  canDeleteRecords: false,
  canBackupRestore: false,
  canManageSettings: false,
};

export interface AuthSession {
  role: UserRole;
  accountId: 'owner' | AdminSlotId;
  name: string;
  email: string;
  permissions: AdminPermissions;
}

export interface OwnerAccountSummary {
  email: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
  viaEnv?: boolean;
}

export interface AdminAccountSummary {
  id: AdminSlotId;
  name: string;
  email: string;
  permissions: AdminPermissions;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: UserRole | 'guest';
  actorName: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  status: 'ok' | 'denied' | 'error';
}

export interface AuthStatusResponse {
  hasOwner: boolean;
  ownerConfiguredViaEnv: boolean;
  ownerName: string;
}

/**
 * Membersihkan kredensial/sesi lama yang dulu disimpan di browser agar tidak ada password
 * maupun token yang tertinggal di localStorage atau sessionStorage.
 */
export function purgeLegacyPlaintextAuth(): void {
  try {
    localStorage.removeItem(LEGACY_AUTH_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem(LEGACY_OWNER_AUTH_KEY);
    localStorage.removeItem(LEGACY_ADMIN_AUTH_KEY);
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {
    // ignore storage access issues
  }
}

export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  purgeLegacyPlaintextAuth();
  const res = await apiRequest<{
    ok: boolean;
    hasOwner: boolean;
    ownerConfiguredViaEnv: boolean;
    ownerName: string;
  }>('/api/auth/status', { skipAuth: true });
  if (!res.ok || !res.data) {
    return { hasOwner: false, ownerConfiguredViaEnv: false, ownerName: '' };
  }
  return {
    hasOwner: Boolean(res.data.hasOwner),
    ownerConfiguredViaEnv: Boolean(res.data.ownerConfiguredViaEnv),
    ownerName: res.data.ownerName || '',
  };
}

export async function setupOwnerAccount(params: {
  ownerName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest<{ ok: boolean }>('/api/auth/setup-owner', {
    method: 'POST',
    skipAuth: true,
    body: params,
  });
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function loginAccount(
  email: string,
  password: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const res = await apiRequest<{ ok: boolean; token: string; session: AuthSession }>(
    '/api/auth/login',
    {
      method: 'POST',
      skipAuth: true,
      body: { email, password },
    }
  );
  if (!res.ok || !res.data?.token || !res.data?.session) {
    return { ok: false, error: res.error || 'Email atau Password tidak sesuai.' };
  }
  setAuthToken(res.data.token);
  return { ok: true, session: res.data.session };
}

export async function logoutAccount(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST' });
  setAuthToken(null);
}

export async function fetchCurrentSession(): Promise<{
  ok: boolean;
  session?: AuthSession;
  ownerSummary?: OwnerAccountSummary | null;
}> {
  const res = await apiRequest<{
    ok: boolean;
    session: AuthSession;
    ownerSummary: OwnerAccountSummary | null;
  }>('/api/auth/me');
  if (!res.ok || !res.data?.session) {
    return { ok: false };
  }
  return {
    ok: true,
    session: res.data.session,
    ownerSummary: res.data.ownerSummary,
  };
}

export async function changeOwnerCredentials(params: {
  currentPassword: string;
  newEmail?: string;
  newOwnerName?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; ownerSummary?: OwnerAccountSummary; error?: string }> {
  const res = await apiRequest<{ ok: boolean; ownerSummary?: OwnerAccountSummary }>(
    '/api/auth/owner/credentials',
    {
      method: 'POST',
      body: params,
    }
  );
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, ownerSummary: res.data?.ownerSummary };
}

export async function fetchAdminAccounts(): Promise<{
  ok: boolean;
  admins: AdminAccountSummary[];
  error?: string;
}> {
  const res = await apiRequest<{ ok: boolean; admins: AdminAccountSummary[] }>('/api/admins');
  if (!res.ok || !res.data) {
    return { ok: false, admins: [], error: res.error };
  }
  return { ok: true, admins: Array.isArray(res.data.admins) ? res.data.admins : [] };
}

export async function saveAdminAccount(params: {
  slotId: AdminSlotId;
  name: string;
  email: string;
  password?: string;
  confirmPassword?: string;
  permissions: AdminPermissions;
  active: boolean;
}): Promise<{ ok: boolean; admin?: AdminAccountSummary; error?: string }> {
  const res = await apiRequest<{ ok: boolean; admin: AdminAccountSummary }>(
    `/api/admins/${encodeURIComponent(params.slotId)}`,
    {
      method: 'PUT',
      body: {
        name: params.name,
        email: params.email,
        password: params.password || undefined,
        confirmPassword: params.confirmPassword || undefined,
        permissions: {
          ...params.permissions,
          canManageSettings: false,
        },
        active: params.active,
      },
    }
  );
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, admin: res.data?.admin };
}

export async function deleteAdminAccount(
  slotId: AdminSlotId
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(`/api/admins/${encodeURIComponent(slotId)}`, {
    method: 'DELETE',
  });
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function fetchAuditLogs(): Promise<{
  ok: boolean;
  logs: AuditLogEntry[];
  error?: string;
}> {
  const res = await apiRequest<{ ok: boolean; auditLogs: AuditLogEntry[] }>('/api/audit-logs');
  if (!res.ok || !res.data) {
    return { ok: false, logs: [], error: res.error };
  }
  return { ok: true, logs: Array.isArray(res.data.auditLogs) ? res.data.auditLogs : [] };
}
