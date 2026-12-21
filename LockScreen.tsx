import { useState } from 'react';
import { Lock, LogIn } from 'lucide-react';
import { DEFAULT_SANCTUARY_BG_URL } from '../data/defaults';
import type { ChurchSettings } from '../types/church';
import { ChurchLogo } from './ChurchLogo';

interface LockScreenProps {
  settings: ChurchSettings;
  onUnlock: () => void;
}

export function LockScreen({ settings, onUnlock }: LockScreenProps) {
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const requirePin = settings.appearance.pinEnabled && settings.appearance.pinCode.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requirePin) {
      onUnlock();
      return;
    }
    if (pinInput.trim() === settings.appearance.pinCode.trim()) {
      setErrorMsg('');
      setPinInput('');
      onUnlock();
    } else {
      setErrorMsg('PIN yang dimasukkan salah. Silakan coba kembali.');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B2D5B] p-4">
      <img
        src={DEFAULT_SANCTUARY_BG_URL}
        alt="Gedung Gereja"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-25"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B2D5B]/80 via-[#0B2D5B]/75 to-[#081F40]/92" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#C9A227] bg-white shadow-2xl">
        <div className="bg-[#0B2D5B] px-6 py-6 text-center text-white border-b-2 border-[#C9A227]">
          <div className="mx-auto mb-3 flex justify-center">
            <ChurchLogo logoDataUrl={settings.media.logoDataUrl} size={76} />
          </div>
          <p className="text-[11px] font-semibold tracking-wider text-[#DEC26B] uppercase">
            {settings.identity.synodName}
          </p>
          <h1 className="font-serif-display mt-1 text-xl font-bold leading-snug">
            CATATAN PERSEMBAHAN
          </h1>
          <p className="text-xs font-medium text-blue-100 mt-0.5">
            {settings.identity.churchName} — {settings.identity.resortName}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
          {settings.media.ownerPhotoDataUrl && (
            <div className="flex flex-col items-center text-center">
              <img
                src={settings.media.ownerPhotoDataUrl}
                alt={settings.media.ownerName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full border-2 border-[#C9A227] object-cover"
              />
              <p className="mt-2 text-sm font-bold text-[#0B2D5B]">{settings.media.ownerName}</p>
              <p className="text-xs text-slate-500">{settings.media.ownerRole}</p>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-[#F0F5FA] p-3.5 text-center">
            <p className="text-xs font-medium text-[#0B2D5B]">
              Sesi aplikasi telah ditutup dengan aman. Seluruh catatan persembahan dan pengaturan Anda tersimpan di perangkat ini.
            </p>
          </div>

          {requirePin && (
            <div className="space-y-1.5">
              <label htmlFor="unlock-pin" className="flex items-center gap-1.5 text-xs font-semibold text-[#0B2D5B]">
                <Lock className="h-3.5 w-3.5 text-[#9E7B12]" />
                Masukkan PIN Pengaman
              </label>
              <input
                id="unlock-pin"
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Masukkan PIN..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-center font-mono text-base tracking-[0.35em] text-[#0B2D5B] focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/20"
              />
              {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2D5B] px-4 py-3 text-sm font-semibold text-white hover:bg-[#164B8A] transition-colors cursor-pointer"
          >
            <LogIn className="h-4 w-4 text-[#DEC26B]" />
            Buka Kembali Aplikasi
          </button>

          {settings.identity.motto && (
            <p className="text-center text-[11px] italic text-slate-500 leading-relaxed">
              {settings.identity.motto}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
