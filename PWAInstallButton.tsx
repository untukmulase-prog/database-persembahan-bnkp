import { useState } from 'react';
import { Download, Share2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'login';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { canInstallNative, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canInstallNative) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'login'
      ? 'inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227] bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#0A2463] shadow-sm hover:bg-[#FFF9E6] transition-colors cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227] bg-gradient-to-b from-[#FFFDF2] to-[#FCEBB6] px-2.5 py-1 text-[11px] font-bold text-[#0A2463] shadow-sm hover:brightness-95 transition-all cursor-pointer whitespace-nowrap';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass} title="Pasang Aplikasi di HP Android / Komputer">
        {isIOS ? <Share2 className="h-3.5 w-3.5 text-[#0A3D91]" /> : <Download className="h-3.5 w-3.5 text-[#0A3D91]" />}
        <span>Pasang Aplikasi</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0A2463]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#C9A227] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#0A3D8F] via-[#135FC2] to-[#0A3D8F] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-[#FDE047]" />
                <h2 id="pwa-guide-title" className="text-sm font-extrabold">
                  Pasang Aplikasi di Perangkat Anda
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-white/90 hover:bg-white/15 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4 text-xs sm:text-sm text-[#0F2547] leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-semibold text-[#0A2463]">Panduan untuk iPhone / iPad (Safari):</p>
                  <ol className="list-decimal space-y-1.5 pl-5">
                    <li>
                      Ketuk ikon <strong>Bagikan (Share)</strong> di bagian bawah layar Safari.
                    </li>
                    <li>
                      Gulir lalu pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                    </li>
                    <li>
                      Ketuk <strong>Tambah (Add)</strong> untuk memasang ikon BNKP Dima di layar utama.
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#0A2463]">Panduan untuk HP Android (Chrome) / Laptop:</p>
                  <ol className="list-decimal space-y-1.5 pl-5">
                    <li>
                      Buka aplikasi ini melalui browser <strong>Google Chrome</strong> atau <strong>Edge</strong>.
                    </li>
                    <li>
                      Ketuk menu titik tiga (<strong>⋮</strong>) di pojok kanan atas browser.
                    </li>
                    <li>
                      Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi (Install app)</strong>.
                    </li>
                    <li>Konfirmasi pemasangan agar aplikasi dapat dibuka langsung seperti aplikasi Android.</li>
                  </ol>
                </>
              )}

              <div className="rounded-lg border border-[#BDD7F5] bg-[#EFF6FF] p-2.5 text-[11px] text-[#0A3D8F]">
                Catatan: Jika aplikasi dibuka di dalam bingkai pratinjau, buka tautan langsung aplikasi di tab Chrome untuk mengaktifkan tombol pasang otomatis.
              </div>
            </div>

            <div className="flex justify-end border-t border-[#DCEBFF] bg-[#F5FAFF] px-4 py-2.5">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-xl bg-gradient-to-b from-[#2A7FE4] to-[#0A3D8F] px-4 py-1.5 text-xs font-bold text-white shadow hover:brightness-110 cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
