import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

export function BackButton({
  onClick,
  disabled = false,
  className = '',
}: BackButtonProps) {
  return (
    <div className={`no-print flex items-center ${className}`}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1D70D5] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2463] shadow-xs hover:bg-[#E6F2FF] active:translate-y-[1px] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        <span>Kembali</span>
      </button>
    </div>
  );
}
