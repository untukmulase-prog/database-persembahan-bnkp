import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'border-[#C9A227] bg-[#0B2D5B] text-white'
      : toast.type === 'error'
      ? 'border-red-300 bg-red-800 text-white'
      : 'border-[#164B8A] bg-white text-[#0B2D5B]';

  return (
    <div className="fixed bottom-20 right-4 z-50 max-w-sm no-print">
      <div
        role="status"
        className={`flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg transition-all duration-150 ${styles}`}
      >
        {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#DEC26B]" />}
        {toast.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-red-200" />}
        {toast.type === 'info' && <Info className="h-4 w-4 shrink-0 text-[#164B8A]" />}
        <p className="text-xs font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-auto rounded p-0.5 opacity-75 hover:opacity-100"
          aria-label="Tutup notifikasi"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
