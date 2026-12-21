import type { ChurchSettings } from './church';

export type LoginLayoutMode = 'split' | 'stacked' | 'form-only';
export type LoginAlignX = 'left' | 'center' | 'right';
export type LoginAlignY = 'top' | 'center' | 'bottom';
export type LoginImageFit = 'cover' | 'contain' | 'fill' | 'custom';
export type LoginPhotoShape = 'circle' | 'rounded' | 'square';

export interface LoginAppearanceConfig {
  // 1–2. Background image & colors
  bgImageDataUrl: string;
  bgImageFit: LoginImageFit;
  bgImageWidthPercent: number; // 20..250 (used when custom)
  bgImageHeightPercent: number; // 0 = auto (preserves aspect ratio!), 20..250
  bgImageZoomPercent: number; // 50..250
  bgImagePosX: number; // 0..100%
  bgImagePosY: number; // 0..100%
  bgOverlayColor: string;
  bgOverlayOpacity: number; // 0..95
  bgColorTop: string;
  bgColorMid: string;
  bgColorBottom: string;

  // 3. Owner photo (strictly separate from Church Logo)
  showOwnerPhoto: boolean;
  ownerPhotoSizePx: number; // 40..150
  ownerPhotoShape: LoginPhotoShape;
  ownerPhotoPosition: LoginAlignX;
  ownerPhotoOffsetX: number; // -200..200
  ownerPhotoOffsetY: number; // -120..120
  ownerPhotoBorderColor: string;
  ownerPhotoRingColor: string;
  showOwnerNameBadge: boolean;
  ownerNameColor: string;
  ownerNameBgColor: string;

  // 4. Church Logo (preserved & separate)
  showChurchLogo: boolean;
  logoSizePx: number; // 36..140
  logoPosition: LoginAlignX;
  logoOffsetX: number; // -200..200
  logoOffsetY: number; // -120..120
  logoRingColor: string;

  // 5–6. App title & extra login texts
  synodText: string; // blank = fallback to settings.identity.synodName
  churchTitleText: string; // blank = fallback to churchName + resortName
  loginTitleText: string;
  loginSubtitleText: string;
  verseText: string;
  cardHeadingText: string;
  cardSubheadingText: string;
  footerCreatorText: string;
  footerCopyrightText: string;

  // 7–8. Global & per-element text colors, fonts, sizes
  globalFontFamily: string;
  globalTextColor: string;
  globalBold: boolean;
  globalItalic: boolean;

  synodFontFamily: string;
  synodFontSizePx: number;
  synodColor: string;
  synodBold: boolean;

  churchTitleFontFamily: string;
  churchTitleFontSizePx: number;
  churchTitleColor: string;
  churchTitleBold: boolean;

  loginTitleFontFamily: string;
  loginTitleFontSizePx: number;
  loginTitleColor: string;
  loginTitleBold: boolean;

  loginSubtitleFontFamily: string;
  loginSubtitleFontSizePx: number;
  loginSubtitleColor: string;
  loginSubtitleBold: boolean;

  titleBadgeBgColor: string;
  titleBadgeBorderColor: string;

  verseColor: string;
  verseFontSizePx: number;
  cardHeadingColor: string;
  cardHeadingFontSizePx: number;
  cardSubheadingColor: string;
  cardSubheadingFontSizePx: number;
  labelColor: string;
  footerTextColor: string;
  footerSubtextColor: string;
  footerFontSizePx: number;

  // 9–13. Card / Panel size, colors, opacity, position, shape
  cardMaxWidthPx: number; // 420..1180
  cardPaddingPx: number; // 12..48
  cardBgColor: string;
  cardOpacityPercent: number; // 30..100
  headerBannerTopColor: string;
  headerBannerMidColor: string;
  headerBannerBottomColor: string;
  bodyLeftBgColor: string;
  bodyRightBgColor: string;
  cardBorderColor: string;
  cardBorderWidthPx: number; // 0..8
  cardRingColor: string;
  cardBorderRadiusPx: number; // 0..40
  cardShowShadow: boolean;
  cardAlignX: LoginAlignX;
  cardAlignY: LoginAlignY;
  cardOffsetX: number; // -200..200
  cardOffsetY: number; // -150..150

  // 14–16. Login button color, label, size & shape
  buttonText: string;
  buttonBgColor: string;
  buttonBgBottomColor: string;
  buttonTextColor: string;
  buttonBorderColor: string;
  buttonHeightPx: number; // 36..72
  buttonWidthPercent: number; // 40..100
  buttonBorderRadiusPx: number; // 0..40
  buttonFontSizePx: number; // 11..22

  // 17–18. Email & password input colors, size & position
  inputBgColor: string;
  inputTextColor: string;
  inputBorderColor: string;
  inputHeightPx: number; // 34..64
  inputBorderRadiusPx: number; // 0..32
  inputFontSizePx: number; // 11..20
  inputGapPx: number; // 6..32
  inputOffsetX: number; // -60..60
  inputOffsetY: number; // -40..40

  // 19. Icon & misc element colors
  iconColor: string;
  accentColor: string;
  tabContainerBgColor: string;
  activeTabBgColor: string;
  activeTabTextColor: string;
  recapBannerBgColor: string;
  footerBgColor: string;
  showBibleIllustration: boolean;
  showRecapMenu: boolean;

  // 20. Spacing & overall layout
  layoutMode: LoginLayoutMode;
  headerPaddingY: number; // 8..48
  sectionGapPx: number; // 4..36
  pagePaddingPx: number; // 0..48
}

export const DEFAULT_LOGIN_APPEARANCE: LoginAppearanceConfig = {
  bgImageDataUrl: '',
  bgImageFit: 'cover',
  bgImageWidthPercent: 100,
  bgImageHeightPercent: 0,
  bgImageZoomPercent: 100,
  bgImagePosX: 50,
  bgImagePosY: 50,
  bgOverlayColor: '#0A2463',
  bgOverlayOpacity: 35,
  bgColorTop: '#0A62CF',
  bgColorMid: '#4BA4F7',
  bgColorBottom: '#D8EEFF',

  showOwnerPhoto: true,
  ownerPhotoSizePx: 72,
  ownerPhotoShape: 'rounded',
  ownerPhotoPosition: 'left',
  ownerPhotoOffsetX: 0,
  ownerPhotoOffsetY: 0,
  ownerPhotoBorderColor: '#FFFFFF',
  ownerPhotoRingColor: '#FDE047',
  showOwnerNameBadge: true,
  ownerNameColor: '#FFF9D2',
  ownerNameBgColor: '#082E6B',

  showChurchLogo: true,
  logoSizePx: 64,
  logoPosition: 'center',
  logoOffsetX: 0,
  logoOffsetY: 0,
  logoRingColor: '#FDE047',

  synodText: '',
  churchTitleText: '',
  loginTitleText: 'Buku Catatan Persembahan Kebaktian Minggu',
  loginSubtitleText: 'Bukti Penerimaan Persembahan Kebaktian Minggu',
  verseText: '“Biarlah masing-masing memberikan menurut kerelaan hatinya.” — 2 Korintus 9:7',
  cardHeadingText: 'Masuk ke Aplikasi',
  cardSubheadingText: 'Khusus 1 Pemilik Aplikasi dan 3 Admin resmi terdaftar.',
  footerCreatorText: 'Pembuat Aplikasi: Hadirat S. Lase',
  footerCopyrightText: 'Hak Cipta © 2027 BNKP Jemaat Dima Muzoi Resort 34',

  globalFontFamily: '',
  globalTextColor: '#0A2463',
  globalBold: false,
  globalItalic: false,

  synodFontFamily: '',
  synodFontSizePx: 15,
  synodColor: '#FFFFFF',
  synodBold: true,

  churchTitleFontFamily: '',
  churchTitleFontSizePx: 24,
  churchTitleColor: '#FFF9D2',
  churchTitleBold: true,

  loginTitleFontFamily: '',
  loginTitleFontSizePx: 14,
  loginTitleColor: '#0A2463',
  loginTitleBold: true,

  loginSubtitleFontFamily: '',
  loginSubtitleFontSizePx: 13,
  loginSubtitleColor: '#0A3D91',
  loginSubtitleBold: true,

  titleBadgeBgColor: '#FFFFFF',
  titleBadgeBorderColor: '#FFFFFF',

  verseColor: '#0A3D8F',
  verseFontSizePx: 11.5,
  cardHeadingColor: '#0A2463',
  cardHeadingFontSizePx: 16,
  cardSubheadingColor: '#475569',
  cardSubheadingFontSizePx: 12,
  labelColor: '#0A2463',
  footerTextColor: '#FDE047',
  footerSubtextColor: '#FFFFFF',
  footerFontSizePx: 12,

  cardMaxWidthPx: 920,
  cardPaddingPx: 24,
  cardBgColor: '#FFFFFF',
  cardOpacityPercent: 95,
  headerBannerTopColor: '#0A5BC4',
  headerBannerMidColor: '#2A86E8',
  headerBannerBottomColor: '#8DCBFF',
  bodyLeftBgColor: '#E7F4FF',
  bodyRightBgColor: '#FFFFFF',
  cardBorderColor: '#FFFFFF',
  cardBorderWidthPx: 3,
  cardRingColor: '#C9A227',
  cardBorderRadiusPx: 16,
  cardShowShadow: true,
  cardAlignX: 'center',
  cardAlignY: 'center',
  cardOffsetX: 0,
  cardOffsetY: 0,

  buttonText: 'MASUK',
  buttonBgColor: '#338CF0',
  buttonBgBottomColor: '#083B8A',
  buttonTextColor: '#FFFFFF',
  buttonBorderColor: '#FFFFFF',
  buttonHeightPx: 46,
  buttonWidthPercent: 100,
  buttonBorderRadiusPx: 16,
  buttonFontSizePx: 14,

  inputBgColor: '#F8FBFF',
  inputTextColor: '#0A2463',
  inputBorderColor: '#7FB3EE',
  inputHeightPx: 42,
  inputBorderRadiusPx: 12,
  inputFontSizePx: 14,
  inputGapPx: 16,
  inputOffsetX: 0,
  inputOffsetY: 0,

  iconColor: '#0A3D91',
  accentColor: '#C9A227',
  tabContainerBgColor: '#EFF6FF',
  activeTabBgColor: '#0A3D8F',
  activeTabTextColor: '#FFFFFF',
  recapBannerBgColor: '#EEF5FF',
  footerBgColor: '#082E6B',
  showBibleIllustration: true,
  showRecapMenu: true,

  layoutMode: 'split',
  headerPaddingY: 20,
  sectionGapPx: 16,
  pagePaddingPx: 16,
};

/**
 * Merges saved loginAppearance with defaults while preserving all legacy fields
 * (loginBgDataUrl, loginBgOverlayOpacity, loginTitle, loginSubtitle, showOwnerPhotoOnLogin, etc.)
 */
export function mergeLoginAppearance(settings: ChurchSettings): LoginAppearanceConfig {
  const a = settings.appearance ?? ({} as ChurchSettings['appearance']);
  const saved = a.loginAppearance ?? {};
  return {
    ...DEFAULT_LOGIN_APPEARANCE,
    // Legacy migrations (only used when saved.field isn't explicitly defined)
    bgImageDataUrl: a.loginBgDataUrl ?? DEFAULT_LOGIN_APPEARANCE.bgImageDataUrl,
    bgOverlayOpacity:
      typeof a.loginBgOverlayOpacity === 'number'
        ? a.loginBgOverlayOpacity
        : DEFAULT_LOGIN_APPEARANCE.bgOverlayOpacity,
    showOwnerPhoto: a.showOwnerPhotoOnLogin !== false,
    ownerPhotoShape: settings.media?.ownerPhotoShape ?? DEFAULT_LOGIN_APPEARANCE.ownerPhotoShape,
    loginTitleText: a.loginTitle?.trim() || DEFAULT_LOGIN_APPEARANCE.loginTitleText,
    loginSubtitleText: a.loginSubtitle?.trim() || DEFAULT_LOGIN_APPEARANCE.loginSubtitleText,
    loginTitleColor: a.appTitleColor || DEFAULT_LOGIN_APPEARANCE.loginTitleColor,
    globalFontFamily: a.appTitleFontFamily || '',
    ...saved,
  };
}

/** Converts hex color + 0..100 opacity into rgba(...) safely. */
export function hexToRgba(hex: string, opacityPercent: number): string {
  const clean = (hex || '#FFFFFF').trim();
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  const match3 = /^#([0-9a-f]{3})$/i.exec(clean);
  const match6 = /^#([0-9a-f]{6})$/i.exec(clean);
  if (match3) {
    const r = parseInt(match3[1][0] + match3[1][0], 16);
    const g = parseInt(match3[1][1] + match3[1][1], 16);
    const b = parseInt(match3[1][2] + match3[1][2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (match6) {
    const r = parseInt(match6[1].slice(0, 2), 16);
    const g = parseInt(match6[1].slice(2, 4), 16);
    const b = parseInt(match6[1].slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return clean;
}
