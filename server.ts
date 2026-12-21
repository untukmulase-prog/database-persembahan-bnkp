import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Resolve persistent data store strictly inside project root /.data
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'bnkp-store.json');
if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration.');
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam
const MAX_AUDIT_LOGS = 1000;
const MAX_ADMINS = 3;
const ADMIN_SLOT_IDS = ['admin-1', 'admin-2', 'admin-3'] as const;
type AdminSlotId = (typeof ADMIN_SLOT_IDS)[number];
type UserRole = 'owner' | 'admin';

interface AdminPermissions {
  canInputWeekly: boolean;
  canViewRecap: boolean;
  canManageReceipts: boolean;
  canDeleteRecords: boolean;
  canBackupRestore: boolean;
  canManageSettings: boolean;
}

const OWNER_FULL_PERMISSIONS: AdminPermissions = {
  canInputWeekly: true,
  canViewRecap: true,
  canManageReceipts: true,
  canDeleteRecords: true,
  canBackupRestore: true,
  canManageSettings: true,
};

const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  canInputWeekly: true,
  canViewRecap: true,
  canManageReceipts: true,
  canDeleteRecords: false,
  canBackupRestore: false,
  canManageSettings: false,
};

interface StoredOwnerAccount {
  email: string;
  ownerName: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAdminAccount {
  id: AdminSlotId;
  name: string;
  email: string;
  saltHex: string;
  hashHex: string;
  permissions: AdminPermissions;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuditLogEntry {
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

interface AuthSession {
  role: UserRole;
  accountId: 'owner' | AdminSlotId;
  name: string;
  email: string;
  permissions: AdminPermissions;
}

interface ServerSessionRecord {
  token: string;
  accountId: 'owner' | AdminSlotId;
  role: UserRole;
  createdAt: number;
  expiresAt: number;
}

interface StoreShape {
  owner: StoredOwnerAccount | null;
  admins: StoredAdminAccount[];
  settings: Record<string, unknown> | null;
  weeklyRecords: Array<Record<string, unknown>>;
  receipts: Array<Record<string, unknown>>;
  auditLogs: AuditLogEntry[];
  serverSeeded: boolean;
}

const EMPTY_STORE: StoreShape = {
  owner: null,
  admins: [],
  settings: null,
  weeklyRecords: [],
  receipts: [],
  auditLogs: [],
  serverSeeded: false,
};

function sanitizeAdminPermissions(raw: unknown): AdminPermissions {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    canInputWeekly: typeof src.canInputWeekly === 'boolean' ? src.canInputWeekly : DEFAULT_ADMIN_PERMISSIONS.canInputWeekly,
    canViewRecap: typeof src.canViewRecap === 'boolean' ? src.canViewRecap : DEFAULT_ADMIN_PERMISSIONS.canViewRecap,
    canManageReceipts: typeof src.canManageReceipts === 'boolean' ? src.canManageReceipts : DEFAULT_ADMIN_PERMISSIONS.canManageReceipts,
    canDeleteRecords: typeof src.canDeleteRecords === 'boolean' ? src.canDeleteRecords : DEFAULT_ADMIN_PERMISSIONS.canDeleteRecords,
    canBackupRestore: typeof src.canBackupRestore === 'boolean' ? src.canBackupRestore : DEFAULT_ADMIN_PERMISSIONS.canBackupRestore,
    // Security invariant: Admin can NEVER manage main app settings
    canManageSettings: false,
  };
}

function hashPassword(password: string): { saltHex: string; hashHex: string } {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {
    saltHex: salt.toString('hex'),
    hashHex: derived.toString('hex'),
  };
}

function verifyPassword(password: string, saltHex: string, hashHex: string): boolean {
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const derived = crypto.scryptSync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyEnvPassword(candidate: string, configured: string): boolean {
  if (!candidate || !configured) return false;
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function readStore(): StoreShape {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { ...EMPTY_STORE, admins: [], weeklyRecords: [], receipts: [], auditLogs: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      owner: parsed.owner ?? null,
      admins: Array.isArray(parsed.admins)
        ? parsed.admins
            .filter((a) => a && ADMIN_SLOT_IDS.includes(a.id))
            .slice(0, MAX_ADMINS)
            .map((a) => ({
              ...a,
              permissions: sanitizeAdminPermissions(a.permissions),
            }))
        : [],
      settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
      weeklyRecords: Array.isArray(parsed.weeklyRecords) ? parsed.weeklyRecords : [],
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs.slice(0, MAX_AUDIT_LOGS) : [],
      serverSeeded: Boolean(parsed.serverSeeded),
    };
  } catch {
    return { ...EMPTY_STORE, admins: [], weeklyRecords: [], receipts: [], auditLogs: [] };
  }
}

function writeStore(next: StoreShape): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = path.resolve(DATA_DIR, `bnkp-store.${process.pid}.${Date.now()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary path.');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreShape = readStore();
const sessions = new Map<string, ServerSessionRecord>();

function getEnvOwnerConfig(): { active: boolean; email: string; password: string; name: string } {
  const email = (process.env.OWNER_INITIAL_EMAIL || '').trim().toLowerCase();
  const password = process.env.OWNER_INITIAL_PASSWORD || '';
  const name = (process.env.OWNER_INITIAL_NAME || 'Pemilik Aplikasi').trim() || 'Pemilik Aplikasi';
  return {
    active: Boolean(email && isValidEmail(email) && password.length >= 6),
    email,
    password,
    name,
  };
}

function hasAnyOwner(): boolean {
  return getEnvOwnerConfig().active || store.owner !== null;
}

function getEffectiveOwnerInfo(): { email: string; ownerName: string; createdAt: string; updatedAt: string; viaEnv: boolean } | null {
  const envCfg = getEnvOwnerConfig();
  if (envCfg.active) {
    return {
      email: envCfg.email,
      ownerName: store.owner?.ownerName || envCfg.name,
      createdAt: store.owner?.createdAt || new Date().toISOString(),
      updatedAt: store.owner?.updatedAt || new Date().toISOString(),
      viaEnv: true,
    };
  }
  if (!store.owner) return null;
  return {
    email: store.owner.email,
    ownerName: store.owner.ownerName,
    createdAt: store.owner.createdAt,
    updatedAt: store.owner.updatedAt,
    viaEnv: false,
  };
}

function addAuditLog(entry: {
  actorId: string;
  actorRole: UserRole | 'guest';
  actorName: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  status?: 'ok' | 'denied' | 'error';
}): void {
  const log: AuditLogEntry = {
    id: `log-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
    timestamp: new Date().toISOString(),
    actorId: entry.actorId,
    actorRole: entry.actorRole,
    actorName: entry.actorName,
    actorEmail: entry.actorEmail,
    action: entry.action,
    target: entry.target,
    detail: entry.detail,
    status: entry.status ?? 'ok',
  };
  store.auditLogs = [log, ...store.auditLogs].slice(0, MAX_AUDIT_LOGS);
  writeStore(store);
}

function createSession(accountId: 'owner' | AdminSlotId, role: UserRole): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessions.set(token, {
    token,
    accountId,
    role,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function revokeSessionsForAccount(accountId: 'owner' | AdminSlotId, keepToken?: string): void {
  for (const [token, sess] of sessions.entries()) {
    if (sess.accountId === accountId && token !== keepToken) {
      sessions.delete(token);
    }
  }
}

function buildLiveSession(rec: ServerSessionRecord): AuthSession | null {
  if (Date.now() > rec.expiresAt) {
    sessions.delete(rec.token);
    return null;
  }
  if (rec.role === 'owner') {
    const ownerInfo = getEffectiveOwnerInfo();
    if (!ownerInfo) return null;
    return {
      role: 'owner',
      accountId: 'owner',
      name: ownerInfo.ownerName || 'Pemilik Aplikasi',
      email: ownerInfo.email,
      permissions: { ...OWNER_FULL_PERMISSIONS },
    };
  }
  const admin = store.admins.find((a) => a.id === rec.accountId);
  if (!admin || !admin.active) {
    sessions.delete(rec.token);
    return null;
  }
  return {
    role: 'admin',
    accountId: admin.id,
    name: admin.name || admin.id,
    email: admin.email,
    permissions: sanitizeAdminPermissions(admin.permissions),
  };
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(auth.trim());
  return match ? match[1] : null;
}

interface AuthedRequest extends Request {
  authSession?: AuthSession;
  authToken?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Sesi tidak ditemukan. Silakan login terlebih dahulu.' });
    return;
  }
  const rec = sessions.get(token);
  if (!rec) {
    res.status(401).json({ ok: false, error: 'Sesi telah berakhir atau dicabut. Silakan login kembali.' });
    return;
  }
  const live = buildLiveSession(rec);
  if (!live) {
    res.status(401).json({ ok: false, error: 'Akun tidak aktif atau sesi sudah kedaluwarsa.' });
    return;
  }
  // Sliding expiration window
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  req.authSession = live;
  req.authToken = token;
  next();
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  const s = req.authSession;
  if (!s) {
    res.status(401).json({ ok: false, error: 'Silakan login terlebih dahulu.' });
    return;
  }
  if (s.role !== 'owner') {
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'AKSES_DITOLAK',
      target: `${req.method} ${req.path}`,
      detail: 'Percobaan akses fitur khusus Pemilik Aplikasi oleh akun Admin ditolak oleh server.',
      status: 'denied',
    });
    res.status(403).json({
      ok: false,
      error: 'Akses ditolak. Fitur ini hanya dapat diakses oleh Pemilik Aplikasi.',
    });
    return;
  }
  next();
}

function requirePermission(
  perm: Exclude<keyof AdminPermissions, 'canManageSettings'>,
  deniedMessage: string
) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const s = req.authSession;
    if (!s) {
      res.status(401).json({ ok: false, error: 'Silakan login terlebih dahulu.' });
      return;
    }
    if (s.role === 'owner' || s.permissions[perm]) {
      next();
      return;
    }
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'AKSES_DITOLAK',
      target: `${req.method} ${req.path}`,
      detail: deniedMessage,
      status: 'denied',
    });
    res.status(403).json({ ok: false, error: deniedMessage });
  };
}

function sanitizeSettingsForRole(
  settings: Record<string, unknown> | null,
  role: UserRole
): Record<string, unknown> | null {
  if (!settings) return null;
  if (role === 'owner') return settings;
  // Strip private security PIN & internal admin contact metadata for Admin sessions
  const copy = JSON.parse(JSON.stringify(settings)) as Record<string, unknown>;
  if (copy.appearance && typeof copy.appearance === 'object') {
    const appObj = copy.appearance as Record<string, unknown>;
    delete appObj.pinCode;
  }
  return copy;
}

function isSafeImageSrc(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed) || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  return '';
}

function safeCssColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*[\d.,\s]+\)$/.test(trimmed)) return trimmed;
  return undefined;
}

function safeNum(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.max(min, Math.min(max, value));
}

function safeStr(value: unknown, maxLen = 240): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.slice(0, maxLen);
}

function sanitizeLoginAppearanceForPublic(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const enumVal = (v: unknown, allowed: string[]) =>
    typeof v === 'string' && allowed.includes(v) ? v : undefined;

  if (r.bgImageDataUrl !== undefined) out.bgImageDataUrl = isSafeImageSrc(r.bgImageDataUrl);
  const bgFit = enumVal(r.bgImageFit, ['cover', 'contain', 'fill', 'custom']);
  if (bgFit) out.bgImageFit = bgFit;
  const colorFields = [
    'bgOverlayColor', 'bgColorTop', 'bgColorMid', 'bgColorBottom',
    'ownerPhotoBorderColor', 'ownerPhotoRingColor', 'ownerNameColor', 'ownerNameBgColor',
    'logoRingColor', 'globalTextColor', 'synodColor', 'churchTitleColor',
    'loginTitleColor', 'loginSubtitleColor', 'titleBadgeBgColor', 'titleBadgeBorderColor',
    'verseColor', 'cardHeadingColor', 'cardSubheadingColor', 'labelColor',
    'footerTextColor', 'footerSubtextColor', 'cardBgColor',
    'headerBannerTopColor', 'headerBannerMidColor', 'headerBannerBottomColor',
    'bodyLeftBgColor', 'bodyRightBgColor', 'cardBorderColor', 'cardRingColor',
    'buttonBgColor', 'buttonBgBottomColor', 'buttonTextColor', 'buttonBorderColor',
    'inputBgColor', 'inputTextColor', 'inputBorderColor',
    'iconColor', 'accentColor', 'tabContainerBgColor', 'activeTabBgColor',
    'activeTabTextColor', 'recapBannerBgColor', 'footerBgColor',
  ];
  for (const k of colorFields) {
    const c = safeCssColor(r[k]);
    if (c !== undefined) out[k] = c;
  }

  const numBounds: Record<string, [number, number]> = {
    bgOverlayOpacity: [0, 95],
    bgImageWidthPercent: [20, 250],
    bgImageHeightPercent: [0, 250],
    bgImageZoomPercent: [50, 250],
    bgImagePosX: [0, 100],
    bgImagePosY: [0, 100],
    ownerPhotoSizePx: [36, 160],
    ownerPhotoOffsetX: [-200, 200],
    ownerPhotoOffsetY: [-120, 120],
    logoSizePx: [32, 160],
    logoOffsetX: [-200, 200],
    logoOffsetY: [-120, 120],
    synodFontSizePx: [8, 40],
    churchTitleFontSizePx: [10, 48],
    loginTitleFontSizePx: [8, 36],
    loginSubtitleFontSizePx: [8, 30],
    verseFontSizePx: [8, 24],
    cardHeadingFontSizePx: [10, 36],
    cardSubheadingFontSizePx: [8, 24],
    footerFontSizePx: [8, 24],
    cardMaxWidthPx: [360, 1280],
    cardPaddingPx: [4, 60],
    cardOpacityPercent: [20, 100],
    cardBorderWidthPx: [0, 10],
    cardBorderRadiusPx: [0, 48],
    cardOffsetX: [-200, 200],
    cardOffsetY: [-150, 150],
    buttonHeightPx: [32, 80],
    buttonWidthPercent: [30, 100],
    buttonBorderRadiusPx: [0, 48],
    buttonFontSizePx: [10, 24],
    inputHeightPx: [30, 72],
    inputBorderRadiusPx: [0, 36],
    inputFontSizePx: [10, 22],
    inputGapPx: [4, 40],
    inputOffsetX: [-80, 80],
    inputOffsetY: [-60, 60],
    headerPaddingY: [6, 60],
    sectionGapPx: [2, 48],
    pagePaddingPx: [0, 60],
  };
  for (const [k, [mn, mx]] of Object.entries(numBounds)) {
    const n = safeNum(r[k], mn, mx);
    if (n !== undefined) out[k] = n;
  }

  const boolFields = [
    'showOwnerPhoto', 'showOwnerNameBadge', 'showChurchLogo',
    'globalBold', 'globalItalic', 'synodBold', 'churchTitleBold',
    'loginTitleBold', 'loginSubtitleBold', 'cardShowShadow',
    'showBibleIllustration', 'showRecapMenu',
  ];
  for (const k of boolFields) {
    if (typeof r[k] === 'boolean') out[k] = r[k];
  }

  const strFields = [
    'synodText', 'churchTitleText', 'loginTitleText', 'loginSubtitleText',
    'verseText', 'cardHeadingText', 'cardSubheadingText',
    'footerCreatorText', 'footerCopyrightText', 'buttonText',
    'globalFontFamily', 'synodFontFamily', 'churchTitleFontFamily',
    'loginTitleFontFamily', 'loginSubtitleFontFamily',
  ];
  for (const k of strFields) {
    const s = safeStr(r[k], k === 'verseText' ? 360 : 180);
    if (s !== undefined) out[k] = s;
  }

  const shape = enumVal(r.ownerPhotoShape, ['circle', 'rounded', 'square']);
  if (shape) out.ownerPhotoShape = shape;
  const oPos = enumVal(r.ownerPhotoPosition, ['left', 'center', 'right']);
  if (oPos) out.ownerPhotoPosition = oPos;
  const lPos = enumVal(r.logoPosition, ['left', 'center', 'right']);
  if (lPos) out.logoPosition = lPos;
  const cX = enumVal(r.cardAlignX, ['left', 'center', 'right']);
  if (cX) out.cardAlignX = cX;
  const cY = enumVal(r.cardAlignY, ['top', 'center', 'bottom']);
  if (cY) out.cardAlignY = cY;
  const layout = enumVal(r.layoutMode, ['split', 'stacked', 'form-only']);
  if (layout) out.layoutMode = layout;

  return out;
}

function buildPublicChurchSummary(settings: Record<string, unknown> | null) {
  if (!settings) return null;
  const media = (settings.media ?? {}) as Record<string, unknown>;
  const identity = (settings.identity ?? {}) as Record<string, unknown>;
  const appearance = (settings.appearance ?? {}) as Record<string, unknown>;
  const safeLoginAppearance = sanitizeLoginAppearanceForPublic(appearance.loginAppearance);
  return {
    identity: {
      synodName: identity.synodName ?? 'BANUA NIHA KERISO PROTESTAN',
      churchName: identity.churchName ?? 'JEMAAT DIMA MUZOI',
      resortName: identity.resortName ?? 'RESORT 34',
      districtLine: identity.districtLine ?? '',
      address: '',
      phone: '',
      email: '',
      bankAccount: '',
      motto: identity.motto ?? '',
      showLetterheadInPrint: identity.showLetterheadInPrint ?? true,
    },
    media: {
      logoDataUrl: isSafeImageSrc(media.logoDataUrl),
      ownerPhotoDataUrl: isSafeImageSrc(media.ownerPhotoDataUrl),
      ownerPhotoShape: media.ownerPhotoShape ?? 'rounded',
      showOwnerPhotoInHeader: media.showOwnerPhotoInHeader ?? true,
      ownerName: media.ownerName ?? 'Hadirat Lase',
      ownerRole: media.ownerRole ?? 'Pemilik Aplikasi',
      logoSizePx: media.logoSizePx ?? 64,
    },
    appearance: {
      headerBannerDataUrl: isSafeImageSrc(appearance.headerBannerDataUrl),
      loginBgDataUrl: isSafeImageSrc(appearance.loginBgDataUrl),
      loginBgOverlayOpacity:
        typeof appearance.loginBgOverlayOpacity === 'number'
          ? Math.max(0, Math.min(90, appearance.loginBgOverlayOpacity))
          : 35,
      loginTitle: typeof appearance.loginTitle === 'string' ? appearance.loginTitle : '',
      loginSubtitle: typeof appearance.loginSubtitle === 'string' ? appearance.loginSubtitle : '',
      showOwnerPhotoOnLogin: appearance.showOwnerPhotoOnLogin !== false,
      appTitleFontFamily:
        typeof appearance.appTitleFontFamily === 'string'
          ? appearance.appTitleFontFamily
          : undefined,
      appTitleColor:
        typeof appearance.appTitleColor === 'string' ? appearance.appTitleColor : undefined,
      appTitleSizePx:
        typeof appearance.appTitleSizePx === 'number' ? appearance.appTitleSizePx : undefined,
      appTitleBold:
        typeof appearance.appTitleBold === 'boolean' ? appearance.appTitleBold : undefined,
      ...(safeLoginAppearance ? { loginAppearance: safeLoginAppearance } : {}),
    },
    currency: settings.currency ?? null,
    tableStructure: Array.isArray(settings.tableStructure) ? settings.tableStructure : [],
    officials: Array.isArray(settings.officials)
      ? settings.officials.map((o) => {
          const obj = (o ?? {}) as Record<string, unknown>;
          return {
            id: obj.id,
            roleLabel: obj.roleLabel,
            name: obj.name,
            titleOrNip: obj.titleOrNip ?? '',
            signatureDataUrl: '',
          };
        })
      : [],
    print: {
      placeOfSigning: ((settings.print ?? {}) as Record<string, unknown>).placeOfSigning ?? 'Dima Muzoi',
    },
  };
}

function computeWeeklyRecordTotal(
  record: Record<string, unknown>,
  settings: Record<string, unknown> | null
): number {
  const entries = (record.entries ?? {}) as Record<string, { amount?: number }>;
  const structure = Array.isArray(settings?.tableStructure)
    ? (settings!.tableStructure as Array<{
        id: string;
        active?: boolean;
        items?: Array<{ id: string; active?: boolean; rowType?: string }>;
      }>)
    : null;
  if (!structure) {
    return Object.values(entries).reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
  }
  let total = 0;
  for (const sec of structure) {
    if (!sec?.active || !Array.isArray(sec.items)) continue;
    for (const item of sec.items) {
      if (!item?.active || item.rowType === 'subHeader' || item.rowType === 'subTotal') continue;
      const val = Number(entries[`${sec.id}:${item.id}`]?.amount ?? 0);
      if (Number.isFinite(val)) total += val;
    }
  }
  return total;
}

function isSimpleOriginSafe(req: Request): boolean {
  // Block cross-origin state changes via unexpected Origin header (defense in depth alongside Bearer token)
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (!host) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));

// Security headers for API responses (avoiding X-Frame-Options because preview runs inside iframe)
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Origin check for mutating API routes
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !isSimpleOriginSafe(req)) {
    res.status(403).json({ ok: false, error: 'Permintaan lintas origin tidak diizinkan.' });
    return;
  }
  next();
});

// ------------------------------------------------------------
// PUBLIC ROUTES (zero sensitive data exposed)
// ------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/auth/status', (_req, res) => {
  const ownerInfo = getEffectiveOwnerInfo();
  const envCfg = getEnvOwnerConfig();
  res.json({
    ok: true,
    hasOwner: hasAnyOwner(),
    ownerConfiguredViaEnv: envCfg.active,
    ownerName: ownerInfo?.ownerName || '',
    ownerEmailHint: '', // Never expose login email publicly
  });
});

app.get('/api/public/summary', (_req, res) => {
  // Only returns weekly A–H records (without private notes) and safe branding for Login Recap Summary
  const safeWeekly = store.weeklyRecords.map((rec) => ({
    id: rec.id,
    periodKey: rec.periodKey,
    periodYear: rec.periodYear,
    periodMonth: rec.periodMonth,
    periodWeek: rec.periodWeek,
    docNumber: rec.docNumber,
    date: rec.date,
    weekNumber: rec.weekNumber,
    sundayName: rec.sundayName,
    entries: rec.entries ?? {},
    notes: '',
  }));
  res.json({
    ok: true,
    serverSeeded: store.serverSeeded,
    weeklyRecords: safeWeekly,
    churchSummary: buildPublicChurchSummary(store.settings),
  });
});

// One-time atomic first-run Owner setup (locked forever once claimed or env override is set)
app.post('/api/auth/setup-owner', (req, res) => {
  const envCfg = getEnvOwnerConfig();
  if (envCfg.active) {
    res.status(409).json({
      ok: false,
      error: 'Akun pemilik sudah dikonfigurasi melalui pengaturan server.',
    });
    return;
  }
  if (store.owner !== null) {
    res.status(409).json({
      ok: false,
      error: 'Akun pemilik sudah terdaftar. Gunakan menu Ganti Password untuk memperbarui sandi.',
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const ownerName = typeof body.ownerName === 'string' ? body.ownerName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!ownerName) {
    res.status(400).json({ ok: false, error: 'Mohon isi Nama Pemilik.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ ok: false, error: 'Masukkan alamat Email yang valid.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ ok: false, error: 'Password minimal harus 6 karakter.' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ ok: false, error: 'Konfirmasi Password tidak cocok dengan Password yang dibuat.' });
    return;
  }

  const { saltHex, hashHex } = hashPassword(password);
  const now = new Date().toISOString();
  store.owner = {
    email,
    ownerName,
    saltHex,
    hashHex,
    createdAt: now,
    updatedAt: now,
  };
  writeStore(store);

  addAuditLog({
    actorId: 'owner',
    actorRole: 'owner',
    actorName: ownerName,
    actorEmail: email,
    action: 'SETUP_PEMILIK',
    target: 'Akun Pemilik',
    detail: 'Akun Pemilik Aplikasi berhasil dibuat dan dikunci di server.',
  });

  res.status(201).json({ ok: true });
});

app.post('/api/auth/login', (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    res.status(400).json({ ok: false, error: 'Mohon masukkan Email dan Password Anda.' });
    return;
  }

  // 1. Check Owner (env override takes precedence)
  const envCfg = getEnvOwnerConfig();
  if (envCfg.active && email === envCfg.email) {
    if (verifyEnvPassword(password, envCfg.password)) {
      const token = createSession('owner', 'owner');
      const session: AuthSession = {
        role: 'owner',
        accountId: 'owner',
        name: store.owner?.ownerName || envCfg.name,
        email: envCfg.email,
        permissions: { ...OWNER_FULL_PERMISSIONS },
      };
      addAuditLog({
        actorId: 'owner',
        actorRole: 'owner',
        actorName: session.name,
        actorEmail: session.email,
        action: 'LOGIN',
        target: 'Sistem',
        detail: 'Pemilik Aplikasi berhasil masuk.',
      });
      res.json({ ok: true, token, session });
      return;
    }
    addAuditLog({
      actorId: 'guest',
      actorRole: 'guest',
      actorName: 'Tidak dikenal',
      actorEmail: email,
      action: 'LOGIN_GAGAL',
      target: 'Akun Pemilik',
      detail: 'Kata sandi Pemilik tidak sesuai.',
      status: 'denied',
    });
    res.status(401).json({ ok: false, error: 'Email atau Password tidak sesuai. Silakan periksa kembali.' });
    return;
  }

  if (!envCfg.active && store.owner && email === store.owner.email) {
    if (verifyPassword(password, store.owner.saltHex, store.owner.hashHex)) {
      const token = createSession('owner', 'owner');
      const session: AuthSession = {
        role: 'owner',
        accountId: 'owner',
        name: store.owner.ownerName || 'Pemilik Aplikasi',
        email: store.owner.email,
        permissions: { ...OWNER_FULL_PERMISSIONS },
      };
      addAuditLog({
        actorId: 'owner',
        actorRole: 'owner',
        actorName: session.name,
        actorEmail: session.email,
        action: 'LOGIN',
        target: 'Sistem',
        detail: 'Pemilik Aplikasi berhasil masuk.',
      });
      res.json({ ok: true, token, session });
      return;
    }
    addAuditLog({
      actorId: 'guest',
      actorRole: 'guest',
      actorName: 'Tidak dikenal',
      actorEmail: email,
      action: 'LOGIN_GAGAL',
      target: 'Akun Pemilik',
      detail: 'Kata sandi Pemilik tidak sesuai.',
      status: 'denied',
    });
    res.status(401).json({ ok: false, error: 'Email atau Password tidak sesuai. Silakan periksa kembali.' });
    return;
  }

  // 2. Check up to 3 Admin accounts
  const matchedAdmin = store.admins.find((a) => a.email === email);
  if (matchedAdmin) {
    if (!matchedAdmin.active) {
      addAuditLog({
        actorId: matchedAdmin.id,
        actorRole: 'admin',
        actorName: matchedAdmin.name,
        actorEmail: matchedAdmin.email,
        action: 'LOGIN_DITOLAK',
        target: 'Akun Admin',
        detail: 'Percobaan login ditolak karena akun sedang dinonaktifkan Pemilik.',
        status: 'denied',
      });
      res.status(403).json({
        ok: false,
        error: 'Akun admin ini sedang dinonaktifkan oleh Pemilik Aplikasi.',
      });
      return;
    }
    if (verifyPassword(password, matchedAdmin.saltHex, matchedAdmin.hashHex)) {
      const token = createSession(matchedAdmin.id, 'admin');
      const session: AuthSession = {
        role: 'admin',
        accountId: matchedAdmin.id,
        name: matchedAdmin.name || matchedAdmin.id,
        email: matchedAdmin.email,
        permissions: sanitizeAdminPermissions(matchedAdmin.permissions),
      };
      addAuditLog({
        actorId: matchedAdmin.id,
        actorRole: 'admin',
        actorName: session.name,
        actorEmail: session.email,
        action: 'LOGIN',
        target: 'Sistem',
        detail: `${matchedAdmin.id.replace('admin-', 'Admin ')} berhasil masuk.`,
      });
      res.json({ ok: true, token, session });
      return;
    }
    addAuditLog({
      actorId: matchedAdmin.id,
      actorRole: 'admin',
      actorName: matchedAdmin.name,
      actorEmail: matchedAdmin.email,
      action: 'LOGIN_GAGAL',
      target: 'Akun Admin',
      detail: 'Kata sandi Admin tidak sesuai.',
      status: 'denied',
    });
    res.status(401).json({ ok: false, error: 'Email atau Password tidak sesuai. Silakan periksa kembali.' });
    return;
  }

  addAuditLog({
    actorId: 'guest',
    actorRole: 'guest',
    actorName: 'Tidak terdaftar',
    actorEmail: email,
    action: 'LOGIN_GAGAL',
    target: 'Sistem',
    detail: 'Email tidak terdaftar pada sistem.',
    status: 'denied',
  });
  res.status(401).json({
    ok: false,
    error: 'Akun tidak terdaftar atau Password tidak sesuai. Hanya 1 Pemilik dan 3 Admin resmi yang dapat masuk.',
  });
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  const token = getBearerToken(req);
  if (token) {
    const rec = sessions.get(token);
    if (rec) {
      const live = buildLiveSession(rec);
      if (live) {
        addAuditLog({
          actorId: live.accountId,
          actorRole: live.role,
          actorName: live.name,
          actorEmail: live.email,
          action: 'LOGOUT',
          target: 'Sistem',
          detail: 'Pengguna keluar dari aplikasi.',
        });
      }
      sessions.delete(token);
    }
  }
  res.json({ ok: true });
});

// ------------------------------------------------------------
// AUTHENTICATED ROUTES
// ------------------------------------------------------------

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const ownerInfo = getEffectiveOwnerInfo();
  res.json({
    ok: true,
    session: req.authSession,
    ownerSummary:
      req.authSession!.role === 'owner' && ownerInfo
        ? {
            email: ownerInfo.email,
            ownerName: ownerInfo.ownerName,
            createdAt: ownerInfo.createdAt,
            updatedAt: ownerInfo.updatedAt,
            viaEnv: ownerInfo.viaEnv,
          }
        : null,
  });
});

app.get('/api/data', requireAuth, (req: AuthedRequest, res) => {
  const s = req.authSession!;
  const isOwner = s.role === 'owner';
  const canSeeReceipts = isOwner || s.permissions.canManageReceipts;

  res.json({
    ok: true,
    serverSeeded: store.serverSeeded,
    settings: sanitizeSettingsForRole(store.settings, s.role),
    weeklyRecords: store.weeklyRecords,
    receipts: canSeeReceipts ? store.receipts : [],
    auditLogs: isOwner ? store.auditLogs : [],
  });
});

// One-time initial sync from legacy browser localStorage (Owner-only)
app.post('/api/data/seed-initial', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const forceIfEmpty = !store.serverSeeded;
  if (!forceIfEmpty) {
    res.json({ ok: true, seeded: false });
    return;
  }
  if (body.settings && typeof body.settings === 'object') {
    store.settings = body.settings as Record<string, unknown>;
  }
  if (Array.isArray(body.weeklyRecords)) {
    store.weeklyRecords = body.weeklyRecords as Array<Record<string, unknown>>;
  }
  if (Array.isArray(body.receipts)) {
    store.receipts = body.receipts as Array<Record<string, unknown>>;
  }
  store.serverSeeded = true;
  writeStore(store);

  const s = req.authSession!;
  addAuditLog({
    actorId: s.accountId,
    actorRole: s.role,
    actorName: s.name,
    actorEmail: s.email,
    action: 'INISIALISASI_DATA',
    target: 'Server',
    detail: `Data awal (${store.weeklyRecords.length} catatan mingguan, ${store.receipts.length} bukti) disimpan ke server.`,
  });

  res.json({ ok: true, seeded: true });
});

// Weekly records — Operational save (Owner OR Admin with canInputWeekly)
app.post(
  '/api/weekly',
  requireAuth,
  requirePermission('canInputWeekly', 'Akun Anda tidak memiliki izin untuk menginput atau menyimpan catatan mingguan.'),
  (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const record = body.record as Record<string, unknown> | undefined;
    if (!record || typeof record !== 'object' || typeof record.id !== 'string' || !record.id.trim()) {
      res.status(400).json({ ok: false, error: 'Data catatan mingguan tidak valid.' });
      return;
    }
    const now = new Date().toISOString();
    const periodKey = typeof record.periodKey === 'string' ? record.periodKey : '';
    const existingIdx = store.weeklyRecords.findIndex(
      (r) => r.id === record.id || (Boolean(periodKey) && r.periodKey === periodKey)
    );
    const cleaned: Record<string, unknown> = {
      ...record,
      updatedAt: now,
      updatedByName: req.authSession!.name,
      updatedById: req.authSession!.accountId,
      createdAt: existingIdx >= 0 ? store.weeklyRecords[existingIdx].createdAt ?? now : record.createdAt ?? now,
    };

    const isUpdate = existingIdx >= 0;
    if (isUpdate) {
      store.weeklyRecords[existingIdx] = cleaned;
    } else {
      store.weeklyRecords = [cleaned, ...store.weeklyRecords];
      if (store.settings && typeof store.settings.numbering === 'object' && store.settings.numbering !== null) {
        const numbering = store.settings.numbering as Record<string, unknown>;
        const curSeq = Number(numbering.weeklyNextSeq ?? 1);
        numbering.weeklyNextSeq = Number.isFinite(curSeq) ? curSeq + 1 : 2;
      }
    }
    store.serverSeeded = true;
    writeStore(store);

    const total = computeWeeklyRecordTotal(cleaned, store.settings);
    const s = req.authSession!;
    const silentDraft = body.isAutoDraft === true;
    if (!silentDraft) {
      addAuditLog({
        actorId: s.accountId,
        actorRole: s.role,
        actorName: s.name,
        actorEmail: s.email,
        action: isUpdate ? 'UBAH_MINGGUAN' : 'INPUT_MINGGUAN',
        target: String(cleaned.sundayName || cleaned.periodKey || cleaned.docNumber || cleaned.id),
        detail: `Menyimpan catatan mingguan A–H dengan jumlah total Rp ${total.toLocaleString('id-ID')}.`,
      });
    }

    res.json({
      ok: true,
      isUpdate,
      record: cleaned,
      weeklyNextSeq:
        store.settings && typeof store.settings.numbering === 'object' && store.settings.numbering !== null
          ? Number((store.settings.numbering as Record<string, unknown>).weeklyNextSeq ?? 1)
          : undefined,
    });
  }
);

app.delete(
  '/api/weekly/:id',
  requireAuth,
  requirePermission('canDeleteRecords', 'Anda tidak memiliki izin untuk menghapus catatan mingguan secara permanen.'),
  (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const target = store.weeklyRecords.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Catatan mingguan tidak ditemukan.' });
      return;
    }
    store.weeklyRecords = store.weeklyRecords.filter((r) => r.id !== id);
    writeStore(store);

    const s = req.authSession!;
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'HAPUS_MINGGUAN',
      target: String(target.sundayName || target.docNumber || id),
      detail: 'Catatan mingguan dihapus permanen.',
    });

    res.json({ ok: true });
  }
);

// Receipts — Operational save (Owner OR Admin with canManageReceipts)
app.post(
  '/api/receipts',
  requireAuth,
  requirePermission('canManageReceipts', 'Akun Anda tidak memiliki izin untuk mengelola Bukti Tanda Terima.'),
  (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const receipt = body.receipt as Record<string, unknown> | undefined;
    if (!receipt || typeof receipt !== 'object' || typeof receipt.id !== 'string' || !receipt.id.trim()) {
      res.status(400).json({ ok: false, error: 'Data Bukti Tanda Terima tidak valid.' });
      return;
    }
    const receivedFrom = typeof receipt.receivedFrom === 'string' ? receipt.receivedFrom.trim() : '';
    const amount = Number(receipt.amount ?? 0);
    if (!receivedFrom) {
      res.status(400).json({ ok: false, error: 'Kolom "Telah Terima Dari" wajib diisi.' });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ ok: false, error: 'Nominal Bukti Tanda Terima harus lebih dari 0.' });
      return;
    }

    const now = new Date().toISOString();
    const existingIdx = store.receipts.findIndex((r) => r.id === receipt.id);
    const cleaned: Record<string, unknown> = {
      ...receipt,
      receivedFrom,
      amount,
      updatedAt: now,
      updatedByName: req.authSession!.name,
      updatedById: req.authSession!.accountId,
      createdAt: existingIdx >= 0 ? store.receipts[existingIdx].createdAt ?? now : receipt.createdAt ?? now,
    };

    const isUpdate = existingIdx >= 0;
    if (isUpdate) {
      store.receipts[existingIdx] = cleaned;
    } else {
      store.receipts = [cleaned, ...store.receipts];
      if (store.settings && typeof store.settings.numbering === 'object' && store.settings.numbering !== null) {
        const numbering = store.settings.numbering as Record<string, unknown>;
        const curSeq = Number(numbering.receiptNextSeq ?? 1);
        numbering.receiptNextSeq = Number.isFinite(curSeq) ? curSeq + 1 : 2;
      }
    }
    store.serverSeeded = true;
    writeStore(store);

    const s = req.authSession!;
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: isUpdate ? 'UBAH_BUKTI' : 'INPUT_BUKTI',
      target: String(cleaned.receiptNumber || cleaned.id),
      detail: `Bukti Tanda Terima a.n. "${receivedFrom}" sebesar Rp ${amount.toLocaleString('id-ID')}.`,
    });

    res.json({
      ok: true,
      isUpdate,
      receipt: cleaned,
      receiptNextSeq:
        store.settings && typeof store.settings.numbering === 'object' && store.settings.numbering !== null
          ? Number((store.settings.numbering as Record<string, unknown>).receiptNextSeq ?? 1)
          : undefined,
    });
  }
);

app.delete(
  '/api/receipts/:id',
  requireAuth,
  requirePermission('canDeleteRecords', 'Anda tidak memiliki izin untuk menghapus Bukti Tanda Terima secara permanen.'),
  (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const target = store.receipts.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Bukti Tanda Terima tidak ditemukan.' });
      return;
    }
    store.receipts = store.receipts.filter((r) => r.id !== id);
    writeStore(store);

    const s = req.authSession!;
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'HAPUS_BUKTI',
      target: String(target.receiptNumber || id),
      detail: `Bukti Tanda Terima a.n. "${String(target.receivedFrom || '-')}" dihapus permanen.`,
    });

    res.json({ ok: true });
  }
);

// Backup Export — Owner OR Admin explicitly granted canBackupRestore
app.get(
  '/api/backup',
  requireAuth,
  requirePermission('canBackupRestore', 'Anda tidak memiliki izin untuk membuat cadangan data.'),
  (req: AuthedRequest, res) => {
    const now = new Date().toISOString();
    if (store.settings && typeof store.settings.backup === 'object' && store.settings.backup !== null) {
      (store.settings.backup as Record<string, unknown>).lastBackupAt = now;
      writeStore(store);
    }
    const s = req.authSession!;
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'UNDUH_CADANGAN',
      target: 'Cadangan JSON',
      detail: `Mengunduh cadangan (${store.weeklyRecords.length} catatan mingguan, ${store.receipts.length} bukti).`,
    });
    res.json({
      ok: true,
      payload: {
        appName: 'CATATAN PERSEMBAHAN BNKP JEMAAT DIMA MUZOI RESORT 34',
        version: '1.0.0',
        exportedAt: now,
        settings: store.settings,
        weeklyRecords: store.weeklyRecords,
        receipts: store.receipts,
      },
    });
  }
);

// Backup Restore — Owner OR Admin explicitly granted canBackupRestore
app.post(
  '/api/backup/restore',
  requireAuth,
  requirePermission('canBackupRestore', 'Anda tidak memiliki izin untuk memulihkan data dari cadangan.'),
  (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const payload = body.payload as Record<string, unknown> | undefined;
    if (!payload || typeof payload !== 'object' || !payload.settings || typeof payload.settings !== 'object') {
      res.status(400).json({ ok: false, error: 'File cadangan tidak valid.' });
      return;
    }
    // Only Owner may overwrite settings/format/design via restore
    if (req.authSession!.role === 'owner') {
      store.settings = payload.settings as Record<string, unknown>;
    }
    store.weeklyRecords = Array.isArray(payload.weeklyRecords)
      ? (payload.weeklyRecords as Array<Record<string, unknown>>)
      : [];
    store.receipts = Array.isArray(payload.receipts)
      ? (payload.receipts as Array<Record<string, unknown>>)
      : [];
    store.serverSeeded = true;
    writeStore(store);

    const s = req.authSession!;
    addAuditLog({
      actorId: s.accountId,
      actorRole: s.role,
      actorName: s.name,
      actorEmail: s.email,
      action: 'PULIHKAN_CADANGAN',
      target: 'Cadangan JSON',
      detail: `Memulihkan ${store.weeklyRecords.length} catatan mingguan dan ${store.receipts.length} bukti.`,
    });

    res.json({
      ok: true,
      settings: sanitizeSettingsForRole(store.settings, s.role),
      weeklyRecords: store.weeklyRecords,
      receipts: store.receipts,
    });
  }
);

// ------------------------------------------------------------
// STRICTLY OWNER-ONLY ROUTES
// ------------------------------------------------------------

app.put('/api/settings', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const settings = body.settings as Record<string, unknown> | undefined;
  if (!settings || typeof settings !== 'object') {
    res.status(400).json({ ok: false, error: 'Data pengaturan tidak valid.' });
    return;
  }
  store.settings = settings;
  store.serverSeeded = true;
  writeStore(store);

  const s = req.authSession!;
  const note = typeof body.auditNote === 'string' && body.auditNote.trim()
    ? body.auditNote.trim()
    : 'Memperbarui pengaturan utama / desain / format dokumen aplikasi.';
  addAuditLog({
    actorId: s.accountId,
    actorRole: s.role,
    actorName: s.name,
    actorEmail: s.email,
    action: 'UBAH_PENGATURAN',
    target: 'Pengaturan Aplikasi',
    detail: note,
  });

  res.json({ ok: true });
});

app.post('/api/data/factory-reset', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  store.settings = body.settings && typeof body.settings === 'object' ? (body.settings as Record<string, unknown>) : null;
  store.weeklyRecords = Array.isArray(body.weeklyRecords) ? (body.weeklyRecords as Array<Record<string, unknown>>) : [];
  store.receipts = Array.isArray(body.receipts) ? (body.receipts as Array<Record<string, unknown>>) : [];
  store.serverSeeded = Boolean(store.settings);
  writeStore(store);

  const s = req.authSession!;
  addAuditLog({
    actorId: s.accountId,
    actorRole: s.role,
    actorName: s.name,
    actorEmail: s.email,
    action: 'RESET_DATA',
    target: 'Seluruh Data',
    detail: 'Pemilik mengembalikan pengaturan dan catatan ke kondisi awal.',
  });

  res.json({ ok: true });
});

app.post('/api/auth/owner/credentials', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const envCfg = getEnvOwnerConfig();
  if (envCfg.active) {
    res.status(409).json({
      ok: false,
      error: 'Kredensial pemilik dikelola lewat variabel environment server (OWNER_INITIAL_EMAIL / OWNER_INITIAL_PASSWORD).',
    });
    return;
  }
  if (!store.owner) {
    res.status(400).json({ ok: false, error: 'Akun pemilik belum terdaftar.' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newEmailRaw = typeof body.newEmail === 'string' ? body.newEmail : store.owner.email;
  const newEmail = newEmailRaw.trim().toLowerCase();
  const newOwnerName = typeof body.newOwnerName === 'string' && body.newOwnerName.trim()
    ? body.newOwnerName.trim()
    : store.owner.ownerName;
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!verifyPassword(currentPassword, store.owner.saltHex, store.owner.hashHex)) {
    res.status(401).json({ ok: false, error: 'Password saat ini tidak sesuai.' });
    return;
  }
  if (!isValidEmail(newEmail)) {
    res.status(400).json({ ok: false, error: 'Masukkan alamat Email baru yang valid.' });
    return;
  }
  if (store.admins.some((a) => a.email === newEmail)) {
    res.status(409).json({ ok: false, error: 'Email tersebut sudah digunakan oleh akun Admin.' });
    return;
  }
  if (newPassword.length < 6) {
    res.status(400).json({ ok: false, error: 'Password baru minimal harus 6 karakter.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ ok: false, error: 'Konfirmasi Password baru tidak cocok.' });
    return;
  }

  const { saltHex, hashHex } = hashPassword(newPassword);
  store.owner = {
    ...store.owner,
    email: newEmail,
    ownerName: newOwnerName,
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);

  // Revoke other owner sessions while keeping the current session alive
  revokeSessionsForAccount('owner', req.authToken);

  addAuditLog({
    actorId: 'owner',
    actorRole: 'owner',
    actorName: newOwnerName,
    actorEmail: newEmail,
    action: 'GANTI_PASSWORD_PEMILIK',
    target: 'Akun Pemilik',
    detail: 'Email/password Pemilik Aplikasi diperbarui secara aman.',
  });

  res.json({
    ok: true,
    ownerSummary: {
      email: store.owner.email,
      ownerName: store.owner.ownerName,
      createdAt: store.owner.createdAt,
      updatedAt: store.owner.updatedAt,
      viaEnv: false,
    },
  });
});

app.get('/api/admins', requireAuth, requireOwner, (_req, res) => {
  res.json({
    ok: true,
    admins: store.admins.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      permissions: sanitizeAdminPermissions(a.permissions),
      active: a.active,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    })),
  });
});

app.put('/api/admins/:slotId', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const slotId = String(req.params.slotId || '') as AdminSlotId;
  if (!ADMIN_SLOT_IDS.includes(slotId)) {
    res.status(400).json({ ok: false, error: 'Slot admin tidak valid (maksimal 3 admin).' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
  const active = body.active !== false;
  const permissions = sanitizeAdminPermissions(body.permissions);

  if (!name) {
    res.status(400).json({ ok: false, error: 'Mohon isi Nama Admin.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ ok: false, error: 'Masukkan alamat Email Admin yang valid.' });
    return;
  }
  const ownerInfo = getEffectiveOwnerInfo();
  if (ownerInfo && ownerInfo.email === email) {
    res.status(409).json({ ok: false, error: 'Email Admin tidak boleh sama dengan Email Pemilik.' });
    return;
  }
  if (store.admins.some((a) => a.id !== slotId && a.email === email)) {
    res.status(409).json({ ok: false, error: 'Email tersebut sudah digunakan oleh Admin lain.' });
    return;
  }

  const existingIdx = store.admins.findIndex((a) => a.id === slotId);
  const existing = existingIdx >= 0 ? store.admins[existingIdx] : null;
  const changingPassword = Boolean(password || confirmPassword);

  if (!existing && !changingPassword) {
    res.status(400).json({ ok: false, error: 'Password wajib diisi saat membuat akun Admin baru.' });
    return;
  }
  if (changingPassword) {
    if (password.length < 6) {
      res.status(400).json({ ok: false, error: 'Password Admin minimal harus 6 karakter.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ ok: false, error: 'Konfirmasi Password Admin tidak cocok.' });
      return;
    }
  }

  const creds = changingPassword
    ? hashPassword(password)
    : { saltHex: existing!.saltHex, hashHex: existing!.hashHex };
  const now = new Date().toISOString();
  const nextRecord: StoredAdminAccount = {
    id: slotId,
    name,
    email,
    saltHex: creds.saltHex,
    hashHex: creds.hashHex,
    permissions,
    active,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    store.admins[existingIdx] = nextRecord;
  } else if (store.admins.length < MAX_ADMINS) {
    store.admins.push(nextRecord);
  } else {
    res.status(400).json({ ok: false, error: 'Maksimal hanya 3 akun Admin yang diizinkan.' });
    return;
  }
  writeStore(store);

  // If password changed or account deactivated, immediately revoke active sessions for this admin
  if (!active || changingPassword) {
    revokeSessionsForAccount(slotId);
  }

  const s = req.authSession!;
  const label = slotId.replace('admin-', 'Admin ');
  addAuditLog({
    actorId: s.accountId,
    actorRole: s.role,
    actorName: s.name,
    actorEmail: s.email,
    action: existing ? 'UBAH_ADMIN' : 'TAMBAH_ADMIN',
    target: `${label} (${name})`,
    detail: `Status: ${active ? 'Aktif' : 'Nonaktif'} | Izin: Tabel=${permissions.canInputWeekly ? 'Ya' : 'Tidak'}, Rekap=${permissions.canViewRecap ? 'Ya' : 'Tidak'}, Bukti=${permissions.canManageReceipts ? 'Ya' : 'Tidak'}, Hapus=${permissions.canDeleteRecords ? 'Ya' : 'Tidak'}, Cadangan=${permissions.canBackupRestore ? 'Ya' : 'Tidak'}.`,
  });

  res.json({
    ok: true,
    admin: {
      id: nextRecord.id,
      name: nextRecord.name,
      email: nextRecord.email,
      permissions: nextRecord.permissions,
      active: nextRecord.active,
      createdAt: nextRecord.createdAt,
      updatedAt: nextRecord.updatedAt,
    },
  });
});

app.delete('/api/admins/:slotId', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const slotId = String(req.params.slotId || '') as AdminSlotId;
  if (!ADMIN_SLOT_IDS.includes(slotId)) {
    res.status(400).json({ ok: false, error: 'Slot admin tidak valid.' });
    return;
  }
  const target = store.admins.find((a) => a.id === slotId);
  if (!target) {
    res.status(404).json({ ok: false, error: 'Akun admin tidak ditemukan.' });
    return;
  }
  store.admins = store.admins.filter((a) => a.id !== slotId);
  writeStore(store);
  revokeSessionsForAccount(slotId);

  const s = req.authSession!;
  addAuditLog({
    actorId: s.accountId,
    actorRole: s.role,
    actorName: s.name,
    actorEmail: s.email,
    action: 'HAPUS_ADMIN',
    target: `${slotId.replace('admin-', 'Admin ')} (${target.name})`,
    detail: 'Akun Admin dihapus dan seluruh sesi aktifnya dicabut.',
  });

  res.json({ ok: true });
});

app.get('/api/audit-logs', requireAuth, requireOwner, (_req, res) => {
  res.json({
    ok: true,
    auditLogs: store.auditLogs,
  });
});

// Unknown API route handler
app.all('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Endpoint tidak ditemukan.' });
});

// ------------------------------------------------------------
// FRONTEND SERVING (Vite dev middleware in dev, dist/ in prod)
// ------------------------------------------------------------
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server BNKP Dima Muzoi berjalan pada http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
