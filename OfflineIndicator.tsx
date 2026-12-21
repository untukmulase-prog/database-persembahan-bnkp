import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      className="no-print fixed bottom-3 left-3 z-[80] flex items-center gap-2 rounded-xl border border-[#C9A227] bg-[#0A2463] px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-4 w-4 text-[#FDE047]" />
      <span>Mode Offline — Data tetap tersimpan aman di perangkat ini.</span>
    </div>
  );
}
