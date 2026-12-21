import type { ChurchSettings } from './church';

export type HomeBgFitMode = 'cover' | 'contain' | 'custom';
export type HomeAlignX = 'left' | 'center' | 'right';
export type HomePhotoShape = 'circle' | 'rounded' | 'square';
export type HomeThemePreset = 'navy-gold' | 'royal-blue' | 'bright-sky' | 'classic-slate';
export type HomeFontScale = 'compact' | 'normal' | 'comfortable';

/**
 * Strictly separate appearance configuration for the Main App / Beranda page.
 * Changes here NEVER affect LoginAppearanceConfig and vice versa.
 */
export interface HomeAppearanceConfig {
  // Background image for Header / Beranda Banner
  headerBgImageDataUrl: string;
  headerBgFit: HomeBgFitMode;
  headerBgWidthPercent: number; // 20..250 (used when custom)
  headerBgHeightPercent: number; // 0 = auto (keep aspect ratio!), 20..250
  headerBgZoomPercent: number; // 50..250
  headerBgPosX: number; // 0..100%
  headerBgPosY: number; // 0..100%
  headerBgOverlayColor: string;
  headerBgOverlayOpacity: number; // 0..95

  // Optional background image for Main Beranda / Welcome canvas
  welcomeBgImageDataUrl: string;
  welcomeBgFit: HomeBgFitMode;
  welcomeBgWidthPercent: number; // 20..250
  welcomeBgHeightPercent: number; // 0 = auto (keep aspect ratio!), 20..250
  welcomeBgZoomPercent: number; // 50..250
  welcomeBgPosX: number; // 0..100%
  welcomeBgPosY: number; // 0..100%
  welcomeBgOverlayColor: string;
  welcomeBgOverlayOpacity: number; // 0..95

  // Background colors
  pageBgTop: string;
  pageBgMid: string;
  pageBgBottom: string;
  headerBgTop: string;
  headerBgMid: string;
  headerBgBottom: string;
  frameBgColor: string;
  welcomeBgTop: string;
  welcomeBgMid: string;
  welcomeBgBottom: string;

  // Spacing & Layout
  pagePaddingPx: number; // 0..40
  headerPaddingY: number; // 6..48
  contentGapPx: number; // 4..32
  contentPaddingPx: number; // 4..32
  showDefaultHeaderWaves: boolean;
  showDefaultChurchSketch: boolean;

  // Church Logo (separate from Login logo controls)
  showChurchLogo: boolean;
  logoSizePx: number; // 28..130
  logoPosition: HomeAlignX;
  logoOffsetX: number; // -200..200
  logoOffsetY: number; // -80..80

  // Owner Photo (separate from Login owner photo controls)
  showOwnerPhoto: boolean;
  ownerPhotoSizePx: number; // 44..140
  ownerPhotoShape: HomePhotoShape;
  ownerPhotoPosition: HomeAlignX;
  ownerPhotoOffsetX: number; // -200..200
  ownerPhotoOffsetY: number; // -80..80

  // Theme, Sidebar, Header Text & Typography Scale (modern landscape workspace)
  themePreset: HomeThemePreset;
  sidebarBgColor: string;
  sidebarTextColor: string;
  sidebarAccentColor: string;
  sidebarWidthPx: number; // 220..340
  headerTextColor: string;
  uiFontScale: HomeFontScale;
}

export const HOME_THEME_PRESETS: Array<{
  id: HomeThemePreset;
  label: string;
  description: string;
  patch: Partial<HomeAppearanceConfig>;
}> = [
  {
    id: 'navy-gold',
    label: 'Navy & Emas (Utama)',
    description: 'Biru navy elegan, biru terang pendukung, aksen emas, latar putih.',
    patch: {
      themePreset: 'navy-gold',
      sidebarBgColor: '#0B2D5B',
      sidebarTextColor: '#FFFFFF',
      sidebarAccentColor: '#C9A227',
      headerBgTop: '#FFFFFF',
      headerBgMid: '#FFFFFF',
      headerBgBottom: '#F6F8FC',
      headerTextColor: '#0B2D5B',
      pageBgTop: '#F2F5FA',
      pageBgMid: '#F2F5FA',
      pageBgBottom: '#EBF0F7',
      frameBgColor: '#FFFFFF',
      welcomeBgTop: '#0B2D5B',
      welcomeBgMid: '#164B8A',
      welcomeBgBottom: '#1F5CA6',
    },
  },
  {
    id: 'royal-blue',
    label: 'Biru Royal',
    description: 'Biru kerajaan tegas dengan sentuhan emas hangat.',
    patch: {
      themePreset: 'royal-blue',
      sidebarBgColor: '#0F3D7A',
      sidebarTextColor: '#FFFFFF',
      sidebarAccentColor: '#E5B928',
      headerBgTop: '#F8FBFF',
      headerBgMid: '#EFF5FD',
      headerBgBottom: '#E5EFFB',
      headerTextColor: '#0A2463',
      pageBgTop: '#EDF3FB',
      pageBgMid: '#EDF3FB',
      pageBgBottom: '#E2ECF8',
      frameBgColor: '#FFFFFF',
      welcomeBgTop: '#0F3D7A',
      welcomeBgMid: '#1A5BB0',
      welcomeBgBottom: '#2B78D6',
    },
  },
  {
    id: 'bright-sky',
    label: 'Biru Terang Modern',
    description: 'Nuansa biru cerah bersih dengan kontras teks navy tinggi.',
    patch: {
      themePreset: 'bright-sky',
      sidebarBgColor: '#14498C',
      sidebarTextColor: '#FFFFFF',
      sidebarAccentColor: '#D4AD30',
      headerBgTop: '#FFFFFF',
      headerBgMid: '#F2F7FE',
      headerBgBottom: '#E6F0FC',
      headerTextColor: '#0E356B',
      pageBgTop: '#F0F6FD',
      pageBgMid: '#F4F8FE',
      pageBgBottom: '#E7F0FB',
      frameBgColor: '#FFFFFF',
      welcomeBgTop: '#1658A8',
      welcomeBgMid: '#2472CC',
      welcomeBgBottom: '#408FE0',
    },
  },
  {
    id: 'classic-slate',
    label: 'Navy Klasik Gelap',
    description: 'Sidebar navy pekat profesional untuk fokus penuh pada angka.',
    patch: {
      themePreset: 'classic-slate',
      sidebarBgColor: '#071D3B',
      sidebarTextColor: '#F8FAFC',
      sidebarAccentColor: '#C9A227',
      headerBgTop: '#FFFFFF',
      headerBgMid: '#F8FAFC',
      headerBgBottom: '#F1F5F9',
      headerTextColor: '#071D3B',
      pageBgTop: '#F1F5F9',
      pageBgMid: '#F1F5F9',
      pageBgBottom: '#E6ECF3',
      frameBgColor: '#FFFFFF',
      welcomeBgTop: '#071D3B',
      welcomeBgMid: '#0F305C',
      welcomeBgBottom: '#18447D',
    },
  },
];

export const DEFAULT_HOME_APPEARANCE: HomeAppearanceConfig = {
  headerBgImageDataUrl: '',
  headerBgFit: 'cover',
  headerBgWidthPercent: 100,
  headerBgHeightPercent: 0,
  headerBgZoomPercent: 100,
  headerBgPosX: 50,
  headerBgPosY: 50,
  headerBgOverlayColor: '#0B2D5B',
  headerBgOverlayOpacity: 15,

  welcomeBgImageDataUrl: '',
  welcomeBgFit: 'cover',
  welcomeBgWidthPercent: 100,
  welcomeBgHeightPercent: 0,
  welcomeBgZoomPercent: 100,
  welcomeBgPosX: 50,
  welcomeBgPosY: 50,
  welcomeBgOverlayColor: '#0B2D5B',
  welcomeBgOverlayOpacity: 45,

  pageBgTop: '#F2F5FA',
  pageBgMid: '#F2F5FA',
  pageBgBottom: '#EBF0F7',
  headerBgTop: '#FFFFFF',
  headerBgMid: '#FFFFFF',
  headerBgBottom: '#F6F8FC',
  frameBgColor: '#FFFFFF',
  welcomeBgTop: '#0B2D5B',
  welcomeBgMid: '#164B8A',
  welcomeBgBottom: '#1F5CA6',

  pagePaddingPx: 0,
  headerPaddingY: 12,
  contentGapPx: 16,
  contentPaddingPx: 20,
  showDefaultHeaderWaves: false,
  showDefaultChurchSketch: false,

  showChurchLogo: true,
  logoSizePx: 44,
  logoPosition: 'left',
  logoOffsetX: 0,
  logoOffsetY: 0,

  showOwnerPhoto: true,
  ownerPhotoSizePx: 42,
  ownerPhotoShape: 'circle',
  ownerPhotoPosition: 'right',
  ownerPhotoOffsetX: 0,
  ownerPhotoOffsetY: 0,

  themePreset: 'navy-gold',
  sidebarBgColor: '#0B2D5B',
  sidebarTextColor: '#FFFFFF',
  sidebarAccentColor: '#C9A227',
  sidebarWidthPx: 268,
  headerTextColor: '#0B2D5B',
  uiFontScale: 'normal',
};

/**
 * Merges saved homeAppearance with defaults while gracefully preserving legacy
 * headerBannerDataUrl & ownerPhotoShape without affecting Login appearance.
 */
export function mergeHomeAppearance(settings: ChurchSettings): HomeAppearanceConfig {
  const a = settings.appearance ?? ({} as ChurchSettings['appearance']);
  const saved = a.homeAppearance ?? {};
  return {
    ...DEFAULT_HOME_APPEARANCE,
    headerBgImageDataUrl: a.headerBannerDataUrl ?? DEFAULT_HOME_APPEARANCE.headerBgImageDataUrl,
    showOwnerPhoto: settings.media?.showOwnerPhotoInHeader !== false,
    ownerPhotoShape: settings.media?.ownerPhotoShape ?? DEFAULT_HOME_APPEARANCE.ownerPhotoShape,
    ...saved,
  };
}

export function buildBgImageStyle(params: {
  src: string;
  fit: 'cover' | 'contain' | 'fill' | 'custom';
  widthPercent: number;
  heightPercent: number; // 0 = auto (preserves aspect ratio!)
  zoomPercent: number;
  posX: number;
  posY: number;
}): React.CSSProperties {
  if (!params.src) return {};
  const sizeCss =
    params.fit === 'custom'
      ? `${Math.max(20, Math.min(250, params.widthPercent || 100))}% ${
          params.heightPercent > 0
            ? `${Math.max(20, Math.min(250, params.heightPercent))}%`
            : 'auto'
        }`
      : params.fit === 'fill'
      ? '100% 100%'
      : params.fit;

  const zoom = Math.max(0.5, Math.min(2.5, (params.zoomPercent || 100) / 100));
  const px = Math.max(0, Math.min(100, params.posX ?? 50));
  const py = Math.max(0, Math.min(100, params.posY ?? 50));

  return {
    backgroundImage: `url("${params.src}")`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: sizeCss,
    backgroundPosition: `${px}% ${py}%`,
    transform: zoom !== 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${px}% ${py}%`,
  };
}

export const ALIGN_PRESETS_9: Array<{ label: string; x: number; y: number }> = [
  { label: 'Kiri Atas', x: 0, y: 0 },
  { label: 'Tengah Atas', x: 50, y: 0 },
  { label: 'Kanan Atas', x: 100, y: 0 },
  { label: 'Kiri Tengah', x: 0, y: 50 },
  { label: 'Tengah', x: 50, y: 50 },
  { label: 'Kanan Tengah', x: 100, y: 50 },
  { label: 'Kiri Bawah', x: 0, y: 100 },
  { label: 'Tengah Bawah', x: 50, y: 100 },
  { label: 'Kanan Bawah', x: 100, y: 100 },
];
