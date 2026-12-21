import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react';
import type { ChurchSettings, WeeklyRecord } from '../types/church';
import { hexToRgba, mergeLoginAppearance } from '../types/loginAppearance';
import { buildBgImageStyle } from '../types/homeAppearance';
import {
  fetchAuthStatus,
  loginAccount,
  setupOwnerAccount,
  type AuthSession,
} from '../utils/auth';
import { ChurchLogo } from './ChurchLogo';
import { LoginRecapSummary } from './LoginRecapSummary';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  settings: ChurchSettings;
  weeklyRecords: WeeklyRecord[];
  onLoginSuccess: (session: AuthSession) => void;
  /** When true, renders non-interactive scaled live preview inside Pengaturan Pemilik */
  previewMode?: boolean;
}

type AuthPanelMode = 'login' | 'owner-setup';

export function LoginScreen({
  settings,
  weeklyRecords,
  onLoginSuccess,
  previewMode = false,
}: LoginScreenProps) {
  const [statusLoading, setStatusLoading] = useState(!previewMode);
  const [accountExists, setAccountExists] = useState<boolean>(true);
  const [ownerViaEnv, setOwnerViaEnv] = useState<boolean>(false);
  const [mode, setMode] = useState<AuthPanelMode>('login');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const [setupOwnerName, setSetupOwnerName] = useState(settings.media.ownerName || '');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [isSavingSetup, setIsSavingSetup] = useState(false);

  const [showRecapPanel, setShowRecapPanel] = useState(false);

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        setAccountExists(status.hasOwner);
        setOwnerViaEnv(status.ownerConfiguredViaEnv);
        setMode(status.hasOwner ? 'login' : 'owner-setup');
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [previewMode]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) return;
    setLoginError('');
    setLoginNotice('');

    if (statusLoading) return;

    if (!accountExists) {
      setMode('owner-setup');
      setSetupError(
        'Belum ada akun pemilik yang terdaftar. Silakan buat Email dan Password sendiri terlebih dahulu.'
      );
      return;
    }

    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail) {
      setLoginError('Mohon masukkan Email Anda.');
      return;
    }
    if (!loginPassword) {
      setLoginError('Mohon masukkan Password Anda.');
      return;
    }

    setIsChecking(true);
    try {
      const result = await loginAccount(trimmedEmail, loginPassword);
      if (result.ok) {
        setLoginPassword('');
        onLoginSuccess(result.session);
      } else {
        setLoginError(result.error);
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleFirstTimeSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) return;
    setSetupError('');
    setIsSavingSetup(true);

    try {
      const result = await setupOwnerAccount({
        ownerName: setupOwnerName,
        email: setupEmail,
        password: setupPassword,
        confirmPassword: setupConfirmPassword,
      });

      if (!result.ok) {
        setSetupError(result.error || 'Gagal membuat akun pemilik.');
        return;
      }

      setAccountExists(true);
      setSetupPassword('');
      setSetupConfirmPassword('');
      setLoginEmail('');
      setLoginPassword('');
      setLoginNotice(
        'Akun pemilik berhasil dibuat dan kata sandi tersimpan aman di server. Silakan login menggunakan Email dan Password Anda.'
      );
      setMode('login');
    } finally {
      setIsSavingSetup(false);
    }
  };

  const openMode = (next: AuthPanelMode) => {
    if (previewMode) return;
    setMode(next);
    setLoginError('');
    setSetupError('');
  };

  // Merge all 20 customizable login appearance properties (preserving legacy saved data)
  const la = mergeLoginAppearance(settings);
  const synodDisplay =
    la.synodText.trim() || settings.identity.synodName || 'BANUA NIHA KERISO PROTESTAN';
  const churchLineDisplay =
    la.churchTitleText.trim() ||
    `${settings.identity.churchName || 'JEMAAT DIMA MUZOI'} ${
      settings.identity.resortName || 'RESORT 34'
    }`.trim();

  const ownerPhotoShapeCls =
    la.ownerPhotoShape === 'circle'
      ? 'rounded-full'
      : la.ownerPhotoShape === 'square'
      ? 'rounded-md'
      : 'rounded-xl';

  const alignXCls =
    la.cardAlignX === 'left'
      ? 'items-start'
      : la.cardAlignX === 'right'
      ? 'items-end'
      : 'items-center';

  const alignYCls =
    la.cardAlignY === 'top'
      ? 'justify-start'
      : la.cardAlignY === 'bottom'
      ? 'justify-end'
      : 'justify-center';

  const isDefaultGradient =
    !la.bgImageDataUrl &&
    la.bgColorTop.toUpperCase() === '#0A62CF' &&
    la.bgColorMid.toUpperCase() === '#4BA4F7' &&
    la.bgColorBottom.toUpperCase() === '#D8EEFF';

  const baseFont = la.globalFontFamily || undefined;
  const globalFontStyle = la.globalItalic ? 'italic' : 'normal';

  const logoPosClass =
    la.logoPosition === 'left'
      ? 'justify-start'
      : la.logoPosition === 'right'
      ? 'justify-end'
      : 'justify-center';

  const cardRgbaBg = hexToRgba(la.cardBgColor, la.cardOpacityPercent);
  const inputStyle: React.CSSProperties = {
    backgroundColor: la.inputBgColor,
    color: la.inputTextColor,
    borderColor: la.inputBorderColor,
    height: `${la.inputHeightPx}px`,
    borderRadius: `${la.inputBorderRadiusPx}px`,
    fontSize: `${la.inputFontSizePx}px`,
    fontFamily: baseFont,
  };

  const showLeftPane = la.layoutMode !== 'form-only';
  const bodyGridCls =
    la.layoutMode === 'stacked'
      ? 'grid grid-cols-1'
      : showLeftPane
      ? 'grid grid-cols-1 md:grid-cols-12'
      : 'grid grid-cols-1';

  const isDefaultCardHeader =
    la.headerBannerTopColor.toUpperCase() === '#0A62CF' &&
    la.headerBannerMidColor.toUpperCase() === '#1B6FD8' &&
    la.headerBannerBottomColor.toUpperCase() === '#4DA3F5';

  const leftPanelBg = isDefaultGradient
    ? 'linear-gradient(160deg, #071E3D 0%, #0B2D5B 52%, #164B8A 100%)'
    : isDefaultCardHeader
    ? 'linear-gradient(160deg, #071E3D 0%, #0B2D5B 52%, #164B8A 100%)'
    : `linear-gradient(160deg, ${la.headerBannerTopColor} 0%, ${la.headerBannerMidColor} 55%, ${la.headerBannerBottomColor} 100%)`;

  const cardWidthPx = Math.max(la.cardMaxWidthPx, showLeftPane && la.layoutMode !== 'stacked' ? 980 : la.cardMaxWidthPx);

  return (
    <div
      className={`relative w-full overflow-x-hidden flex flex-col justify-between ${
        previewMode ? 'min-h-[540px] rounded-xl overflow-hidden border border-slate-300' : 'min-h-screen'
      }`}
      style={{
        background: isDefaultGradient
          ? 'linear-gradient(135deg, #071D3B 0%, #0B2D5B 48%, #164B8A 100%)'
          : `linear-gradient(180deg, ${la.bgColorTop} 0%, ${la.bgColorMid} 52%, ${la.bgColorBottom} 100%)`,
        color: la.globalTextColor,
        fontFamily: baseFont,
        fontStyle: globalFontStyle,
      }}
    >
      {/* Backdrop: Custom uploaded Login Background Image OR clean Navy/Gold institutional backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {la.bgImageDataUrl ? (
          <>
            <div
              className="absolute inset-0"
              style={buildBgImageStyle({
                src: la.bgImageDataUrl,
                fit: la.bgImageFit,
                widthPercent: la.bgImageWidthPercent,
                heightPercent: la.bgImageHeightPercent,
                zoomPercent: la.bgImageZoomPercent,
                posX: la.bgImagePosX,
                posY: la.bgImagePosY,
              })}
              aria-hidden="true"
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(180deg, ${hexToRgba(
                  la.bgOverlayColor,
                  la.bgOverlayOpacity
                )} 0%, ${hexToRgba(
                  la.bgOverlayColor,
                  Math.min(95, la.bgOverlayOpacity + 10)
                )} 100%)`,
              }}
            />
          </>
        ) : (
          <>
            <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#2563A8]/25 blur-3xl" />
            <div className="absolute -bottom-32 -right-24 h-[460px] w-[460px] rounded-full bg-[#C9A227]/15 blur-3xl" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-[#C9A227] to-transparent opacity-70" />
          </>
        )}
      </div>

      {/* Top right subtle PWA install trigger */}
      {!previewMode && (
        <div className="relative z-20 flex items-center justify-end px-4 pt-3 sm:px-6">
          <PWAInstallButton variant="login" />
        </div>
      )}

      {/* Main Positioned Landscape Login Frame */}
      <main
        className={`relative z-10 flex flex-1 flex-col ${alignXCls} ${alignYCls}`}
        style={{ padding: `${Math.max(12, la.pagePaddingPx)}px` }}
      >
        <div
          className="w-full overflow-hidden transition-all"
          style={{
            maxWidth: `${cardWidthPx}px`,
            borderRadius: `${la.cardBorderRadiusPx}px`,
            border:
              la.cardBorderWidthPx > 0
                ? `${la.cardBorderWidthPx}px solid ${la.cardBorderColor}`
                : '1px solid rgba(201, 162, 39, 0.35)',
            boxShadow: la.cardShowShadow
              ? '0 24px 60px rgba(4, 18, 40, 0.48)'
              : `0 0 0 1px ${la.cardRingColor}`,
            backgroundColor: cardRgbaBg,
            transform:
              la.cardOffsetX !== 0 || la.cardOffsetY !== 0
                ? `translate(${la.cardOffsetX}px, ${la.cardOffsetY}px)`
                : undefined,
          }}
        >
          {/* Landscape Split Body: LEFT Identity (Logo BNKP + Foto Pemilik + Full App Name) | RIGHT Login Form */}
          <div className={bodyGridCls}>
            {/* Left Side: Church Identity, Logo BNKP, Owner Photo & Full App Name */}
            {showLeftPane && (
              <div
                className={`relative flex flex-col items-center justify-between overflow-hidden text-center text-white ${
                  la.layoutMode === 'stacked' ? 'border-b' : 'md:col-span-5 md:border-r'
                }`}
                style={{
                  background: leftPanelBg,
                  borderColor: 'rgba(201, 162, 39, 0.45)',
                  paddingTop: `${Math.max(24, la.headerPaddingY + 12)}px`,
                  paddingBottom: `${Math.max(24, la.headerPaddingY + 12)}px`,
                  paddingLeft: `${Math.max(20, la.cardPaddingPx)}px`,
                  paddingRight: `${Math.max(20, la.cardPaddingPx)}px`,
                }}
              >
                {/* Subtle radial highlight */}
                <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-56 w-56 rounded-full bg-white/10 blur-3xl" />

                {/* Top: Logo BNKP + Synod & Church Identity */}
                <div className="relative z-10 flex w-full flex-col items-center">
                  {la.showChurchLogo && (
                    <div
                      className={`flex w-full ${logoPosClass} mb-4`}
                      style={{
                        transform:
                          la.logoOffsetX !== 0 || la.logoOffsetY !== 0
                            ? `translate(${la.logoOffsetX}px, ${la.logoOffsetY}px)`
                            : undefined,
                      }}
                    >
                      <div
                        className="rounded-full bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                        style={{
                          boxShadow: `0 8px 24px rgba(0,0,0,0.28), 0 0 0 2px ${la.logoRingColor || la.accentColor}`,
                        }}
                      >
                        <ChurchLogo
                          logoDataUrl={settings.media.logoDataUrl}
                          size={Math.max(64, la.logoSizePx)}
                        />
                      </div>
                    </div>
                  )}

                  <p
                    style={{
                      fontFamily: la.synodFontFamily || baseFont,
                      fontSize: `${la.synodFontSizePx}px`,
                      color: la.synodColor,
                      fontWeight: la.synodBold ? 700 : 500,
                    }}
                    className="tracking-[0.08em] uppercase opacity-95"
                  >
                    {synodDisplay}
                  </p>
                  <h1
                    style={{
                      fontFamily: la.churchTitleFontFamily || baseFont,
                      fontSize: `${Math.max(18, la.churchTitleFontSizePx)}px`,
                      color: la.churchTitleColor,
                      fontWeight: la.churchTitleBold ? 800 : 600,
                      textWrap: 'balance',
                    }}
                    className="mt-1 tracking-wide uppercase leading-snug"
                  >
                    {churchLineDisplay}
                  </h1>

                  <div
                    className="mx-auto my-3 h-[2px] w-24"
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${la.accentColor} 50%, transparent 100%)`,
                    }}
                  />

                  <p
                    style={{
                      fontFamily: la.loginTitleFontFamily || baseFont,
                      fontSize: `${Math.max(13, la.loginTitleFontSizePx)}px`,
                      color: '#FDE68A',
                      fontWeight: la.loginTitleBold ? 700 : 500,
                      textWrap: 'balance',
                    }}
                    className="max-w-sm leading-snug"
                  >
                    {la.loginTitleText}
                  </p>
                  <p
                    style={{
                      fontFamily: la.loginSubtitleFontFamily || baseFont,
                      fontSize: `${Math.max(11, la.loginSubtitleFontSizePx)}px`,
                      color: 'rgba(226, 232, 240, 0.9)',
                      fontWeight: la.loginSubtitleBold ? 600 : 400,
                    }}
                    className="mt-1 max-w-xs leading-relaxed"
                  >
                    {la.loginSubtitleText}
                  </p>
                </div>

                {/* Middle: Foto Pemilik Aplikasi (clearly displayed on left side) */}
                {la.showOwnerPhoto && (
                  <div
                    className="relative z-10 my-5 flex flex-col items-center"
                    style={{
                      transform:
                        la.ownerPhotoOffsetX !== 0 || la.ownerPhotoOffsetY !== 0
                          ? `translate(${la.ownerPhotoOffsetX}px, ${la.ownerPhotoOffsetY}px)`
                          : undefined,
                    }}
                  >
                    <div
                      className={`flex items-center justify-center overflow-hidden bg-white shadow-[0_10px_28px_rgba(0,0,0,0.34)] ${ownerPhotoShapeCls}`}
                      style={{
                        width: `${Math.max(88, la.ownerPhotoSizePx)}px`,
                        height: `${Math.max(88, la.ownerPhotoSizePx)}px`,
                        border: `3px solid ${la.ownerPhotoBorderColor || la.accentColor}`,
                      }}
                    >
                      {settings.media.ownerPhotoDataUrl ? (
                        <img
                          src={settings.media.ownerPhotoDataUrl}
                          alt={`Foto Pemilik: ${settings.media.ownerName || 'Pemilik Aplikasi'}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex flex-col items-center justify-center px-2 text-center"
                          style={{ color: '#0B2D5B' }}
                        >
                          <User className="h-8 w-8 opacity-75" />
                          <span className="mt-1 text-[10px] font-bold leading-tight">
                            Foto Pemilik
                          </span>
                        </div>
                      )}
                    </div>
                    {la.showOwnerNameBadge && (
                      <div className="mt-2.5 text-center">
                        <p className="text-[11px] font-medium tracking-wide text-blue-200/90">
                          Pemilik Aplikasi
                        </p>
                        <p
                          className="text-sm font-bold tracking-wide"
                          style={{ color: '#FFFFFF' }}
                        >
                          {settings.media.ownerName || 'Pemilik Aplikasi'}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom: Verse */}
                {la.verseText && (
                  <p
                    className="relative z-10 max-w-[290px] border-t border-white/15 pt-3 text-center italic leading-relaxed"
                    style={{
                      color: 'rgba(241, 245, 249, 0.85)',
                      fontSize: `${Math.max(11, la.verseFontSizePx)}px`,
                    }}
                  >
                    {la.verseText}
                  </p>
                )}
              </div>
            )}

            {/* Right Side: Clean Email & Password Login Form */}
            <div
              className={`flex flex-col justify-center ${
                showLeftPane && la.layoutMode !== 'stacked' ? 'md:col-span-7' : ''
              }`}
              style={{
                padding: `${Math.max(24, la.cardPaddingPx)}px`,
                backgroundColor: hexToRgba(la.bodyRightBgColor || '#FFFFFF', la.cardOpacityPercent),
                gap: `${la.sectionGapPx}px`,
              }}
            >
              {/* Show compact identity header only if left pane is hidden */}
              {!showLeftPane && (
                <div className="flex flex-col items-center text-center border-b border-slate-200 pb-4">
                  {la.showChurchLogo && (
                    <div className="mb-2">
                      <ChurchLogo logoDataUrl={settings.media.logoDataUrl} size={Math.max(52, la.logoSizePx)} />
                    </div>
                  )}
                  <p className="text-xs font-bold uppercase tracking-wider text-[#164B8A]">
                    {synodDisplay}
                  </p>
                  <h1 className="mt-0.5 text-lg font-extrabold uppercase text-[#0B2D5B]">
                    {churchLineDisplay}
                  </h1>
                  <p className="mt-1 text-xs font-semibold text-slate-600">{la.loginTitleText}</p>
                </div>
              )}
              {/* Menu Tab: Login | Pengaturan Akun Pemilik */}
              <div
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#BDD7F5] p-1"
                style={{ backgroundColor: la.tabContainerBgColor }}
              >
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  style={
                    mode === 'login'
                      ? { backgroundColor: la.activeTabBgColor, color: la.activeTabTextColor }
                      : { color: la.iconColor }
                  }
                  className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-extrabold transition-all cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => openMode('owner-setup')}
                  style={
                    mode === 'owner-setup'
                      ? { backgroundColor: la.activeTabBgColor, color: la.activeTabTextColor }
                      : { color: la.iconColor }
                  }
                  className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer"
                >
                  <UserCog className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Pengaturan Akun Pemilik</span>
                </button>
              </div>

              {mode === 'login' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${la.sectionGapPx}px` }}>
                  <div className="flex items-center gap-2 border-b border-[#E2EEFC] pb-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow"
                      style={{
                        background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                      }}
                    >
                      <ShieldCheck className="h-5 w-5" style={{ color: la.accentColor }} />
                    </div>
                    <div>
                      <h2
                        className="font-extrabold leading-tight"
                        style={{
                          color: la.cardHeadingColor,
                          fontSize: `${la.cardHeadingFontSizePx}px`,
                        }}
                      >
                        {la.cardHeadingText}
                      </h2>
                      <p
                        style={{
                          color: la.cardSubheadingColor,
                          fontSize: `${la.cardSubheadingFontSizePx}px`,
                        }}
                      >
                        {accountExists
                          ? la.cardSubheadingText
                          : 'Belum ada akun pemilik. Buka tab Pengaturan Akun Pemilik untuk membuatnya.'}
                      </p>
                    </div>
                  </div>

                  {loginNotice && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{loginNotice}</span>
                    </div>
                  )}

                  {!accountExists && !previewMode && (
                    <div className="rounded-xl border border-[#C9A227] bg-[#FFFBEB] px-3 py-2.5 text-xs text-[#78350F]">
                      <p className="font-bold">Penggunaan Pertama:</p>
                      <p className="mt-0.5">
                        Tidak ada password otomatis atau bawaan. Silakan klik{' '}
                        <button
                          type="button"
                          onClick={() => openMode('owner-setup')}
                          className="font-extrabold text-[#0A3D8F] underline cursor-pointer"
                        >
                          Pengaturan Akun Pemilik
                        </button>{' '}
                        untuk menentukan Email dan Password sendiri.
                      </p>
                    </div>
                  )}

                  <form
                    onSubmit={handleLoginSubmit}
                    autoComplete="off"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: `${la.inputGapPx}px`,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${la.inputGapPx}px`,
                        transform:
                          la.inputOffsetX !== 0 || la.inputOffsetY !== 0
                            ? `translate(${la.inputOffsetX}px, ${la.inputOffsetY}px)`
                            : undefined,
                      }}
                    >
                      <div>
                        <label
                          htmlFor={previewMode ? undefined : 'login-email'}
                          className="mb-1.5 block text-xs font-bold"
                          style={{ color: la.labelColor }}
                        >
                          Email
                        </label>
                        <div className="relative">
                          <Mail
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                            style={{ color: la.iconColor }}
                          />
                          <input
                            id={previewMode ? undefined : 'login-email'}
                            type="email"
                            readOnly={previewMode}
                            autoComplete="username"
                            value={loginEmail}
                            onChange={(e) => {
                              setLoginEmail(e.target.value);
                              if (loginError) setLoginError('');
                            }}
                            placeholder="Masukkan email pemilik atau admin resmi"
                            style={inputStyle}
                            className="w-full border-2 pl-10 pr-3 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0C5BC4]/20"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor={previewMode ? undefined : 'login-password'}
                            className="block text-xs font-bold"
                            style={{ color: la.labelColor }}
                          >
                            Password
                          </label>
                          {accountExists && (
                            <button
                              type="button"
                              onClick={() => openMode('owner-setup')}
                              className="inline-flex items-center gap-1 text-[11.5px] font-bold hover:underline cursor-pointer"
                              style={{ color: la.iconColor }}
                            >
                              <KeyRound className="h-3 w-3" />
                              Ganti Password
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                            style={{ color: la.iconColor }}
                          />
                          <input
                            id={previewMode ? undefined : 'login-password'}
                            type={showLoginPassword ? 'text' : 'password'}
                            readOnly={previewMode}
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => {
                              setLoginPassword(e.target.value);
                              if (loginError) setLoginError('');
                            }}
                            placeholder="Masukkan password Anda"
                            style={inputStyle}
                            className="w-full border-2 pl-10 pr-28 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0C5BC4]/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-lg border border-[#BDD7F5] bg-white px-2 py-1 text-[11px] font-bold hover:bg-[#EBF4FF] cursor-pointer"
                            style={{ color: la.iconColor }}
                            aria-label={showLoginPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                          >
                            {showLoginPassword ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Sembunyi</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Tampilkan</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label
                        className="inline-flex items-center gap-2 font-medium cursor-pointer select-none"
                        style={{ color: la.cardSubheadingColor }}
                      >
                        <input
                          type="checkbox"
                          checked={showLoginPassword}
                          onChange={(e) => setShowLoginPassword(e.target.checked)}
                          className="h-4 w-4 rounded border-[#7FB3EE]"
                        />
                        Tampilkan Password
                      </label>
                    </div>

                    {loginError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                      >
                        {loginError}
                      </div>
                    )}

                    <div className="flex justify-center">
                      <button
                        type="submit"
                        disabled={isChecking}
                        style={{
                          width: `${la.buttonWidthPercent}%`,
                          height: `${la.buttonHeightPx}px`,
                          borderRadius: `${la.buttonBorderRadiusPx}px`,
                          fontSize: `${la.buttonFontSizePx}px`,
                          color: la.buttonTextColor,
                          border: `2px solid ${la.buttonBorderColor}`,
                          background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                          boxShadow: `0 6px 16px rgba(8,59,138,0.3), 0 0 0 1px ${la.buttonBgBottomColor}`,
                        }}
                        className="flex items-center justify-center gap-2 px-5 font-extrabold hover:brightness-110 active:translate-y-[1px] transition-all disabled:opacity-60 cursor-pointer"
                      >
                        <LogIn className="h-4 w-4" style={{ color: la.accentColor }} />
                        <span>{isChecking ? 'Memeriksa...' : la.buttonText || 'MASUK'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              ) : !accountExists ? (
                <>
                  <div className="flex items-center gap-2 border-b border-[#E2EEFC] pb-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow"
                      style={{
                        background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                      }}
                    >
                      <UserCog className="h-5 w-5" style={{ color: la.accentColor }} />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold leading-tight" style={{ color: la.cardHeadingColor }}>
                        Pengaturan Akun Pemilik
                      </h2>
                      <p className="text-[11.5px]" style={{ color: la.cardSubheadingColor }}>
                        Penggunaan pertama: tentukan sendiri Email &amp; Password pemilik aplikasi.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleFirstTimeSetup} className="space-y-3" autoComplete="off">
                    <div>
                      <label htmlFor="setup-owner" className="mb-1 block text-xs font-bold" style={{ color: la.labelColor }}>
                        Nama Pemilik
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: la.iconColor }} />
                        <input
                          id="setup-owner"
                          type="text"
                          value={setupOwnerName}
                          onChange={(e) => setSetupOwnerName(e.target.value)}
                          placeholder="Nama pemilik aplikasi"
                          style={inputStyle}
                          className="w-full border-2 pl-10 pr-3 font-medium placeholder:text-slate-400 focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="setup-email" className="mb-1 block text-xs font-bold" style={{ color: la.labelColor }}>
                        Email Pemilik
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: la.iconColor }} />
                        <input
                          id="setup-email"
                          type="email"
                          value={setupEmail}
                          onChange={(e) => setSetupEmail(e.target.value)}
                          placeholder="Masukkan email pilihan Anda"
                          style={inputStyle}
                          className="w-full border-2 pl-10 pr-3 font-medium placeholder:text-slate-400 focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="setup-password" className="mb-1 block text-xs font-bold" style={{ color: la.labelColor }}>
                          Password Baru
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: la.iconColor }} />
                          <input
                            id="setup-password"
                            type={showSetupPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={setupPassword}
                            onChange={(e) => setSetupPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            style={inputStyle}
                            className="w-full border-2 pl-10 pr-3 font-medium placeholder:text-slate-400 focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="setup-confirm" className="mb-1 block text-xs font-bold" style={{ color: la.labelColor }}>
                          Konfirmasi Password
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: la.iconColor }} />
                          <input
                            id="setup-confirm"
                            type={showSetupPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={setupConfirmPassword}
                            onChange={(e) => setSetupConfirmPassword(e.target.value)}
                            placeholder="Ulangi password"
                            style={inputStyle}
                            className="w-full border-2 pl-10 pr-3 font-medium placeholder:text-slate-400 focus:outline-none"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none" style={{ color: la.cardSubheadingColor }}>
                      <input
                        type="checkbox"
                        checked={showSetupPassword}
                        onChange={(e) => setShowSetupPassword(e.target.checked)}
                        className="h-4 w-4 rounded border-[#7FB3EE]"
                      />
                      Tampilkan Password saat mengetik
                    </label>

                    {setupError && (
                      <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                        {setupError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSavingSetup}
                      style={{
                        height: `${la.buttonHeightPx}px`,
                        borderRadius: `${la.buttonBorderRadiusPx}px`,
                        fontSize: `${la.buttonFontSizePx}px`,
                        color: la.buttonTextColor,
                        border: `2px solid ${la.buttonBorderColor}`,
                        background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                      }}
                      className="flex w-full items-center justify-center gap-2 px-5 font-extrabold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" style={{ color: la.accentColor }} />
                      <span>{isSavingSetup ? 'Menyimpan...' : 'SIMPAN AKUN PEMILIK'}</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2EEFC] pb-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow"
                      style={{
                        background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                      }}
                    >
                      <KeyRound className="h-5 w-5" style={{ color: la.accentColor }} />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold leading-tight" style={{ color: la.cardHeadingColor }}>
                        Pengaturan Akun Pemilik
                      </h2>
                      <p className="text-[11.5px]" style={{ color: la.cardSubheadingColor }}>
                        Dilindungi oleh verifikasi hak akses server.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-[#8FC0EC] bg-[#F3F8FF] p-3.5 text-xs text-[#0A2463]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A5BC4]" />
                    <div className="space-y-1.5">
                      <p className="font-bold">
                        {ownerViaEnv
                          ? 'Akun Pemilik dikelola melalui pengaturan server.'
                          : 'Perubahan Email, Password, serta akun 3 Admin hanya dapat dilakukan setelah login sebagai Pemilik Aplikasi.'}
                      </p>
                      <p className="text-[11.5px] text-[#334155]">
                        Silakan masuk terlebih dahulu menggunakan Email dan Password Pemilik, lalu buka menu{' '}
                        <strong>Pengaturan</strong>.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openMode('login')}
                    style={{
                      height: `${la.buttonHeightPx}px`,
                      borderRadius: `${la.buttonBorderRadiusPx}px`,
                      fontSize: `${la.buttonFontSizePx}px`,
                      color: la.buttonTextColor,
                      border: `2px solid ${la.buttonBorderColor}`,
                      background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                    }}
                    className="flex w-full items-center justify-center gap-2 px-5 font-extrabold hover:brightness-110 transition-all cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" style={{ color: la.accentColor }} />
                    <span>Kembali ke Halaman Login</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Dedicated Menu Trigger: Ringkasan Hasil Persembahan (closed by default) */}
          {la.showRecapMenu && (
            <div
              className="border-t border-[#D4E6FA] px-4 py-2.5 sm:px-6"
              style={{ backgroundColor: la.recapBannerBgColor }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!previewMode) setShowRecapPanel(true);
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[#8FC0EC] bg-white px-3.5 py-2.5 text-left shadow-sm transition-all hover:border-[#C9A227] hover:bg-[#FFFDF5] cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm"
                    style={{
                      background: `linear-gradient(180deg, ${la.buttonBgColor} 0%, ${la.buttonBgBottomColor} 100%)`,
                      color: la.accentColor,
                    }}
                  >
                    <BarChart3 className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-extrabold" style={{ color: la.cardHeadingColor }}>
                      Ringkasan Hasil Persembahan
                    </span>
                    <span className="block text-[11px] font-medium" style={{ color: la.cardSubheadingColor }}>
                      Informasi ringkas berdasarkan data tersimpan
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: la.iconColor }} />
              </button>
            </div>
          )}

          {/* Credit & Copyright Footer inside Login Card */}
          <div
            className="px-4 py-3 text-center"
            style={{
              backgroundColor: la.footerBgColor,
              borderTop: `2px solid ${la.accentColor}`,
            }}
          >
            <p
              className="font-bold tracking-wide"
              style={{ color: la.footerTextColor, fontSize: `${la.footerFontSizePx}px` }}
            >
              {la.footerCreatorText}
            </p>
            <p
              className="mt-0.5 font-medium opacity-95"
              style={{
                color: la.footerSubtextColor,
                fontSize: `${Math.max(9.5, la.footerFontSizePx - 1)}px`,
              }}
            >
              {la.footerCopyrightText}
            </p>
          </div>
        </div>
      </main>

      {!previewMode && showRecapPanel && (
        <LoginRecapSummary
          weeklyRecords={weeklyRecords}
          settings={settings}
          onClose={() => setShowRecapPanel(false)}
        />
      )}

      {!previewMode && <div className="relative z-10 h-4" />}
    </div>
  );
}
