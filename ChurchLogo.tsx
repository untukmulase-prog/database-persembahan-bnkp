import { useState } from 'react';
import { DEFAULT_CHURCH_EMBLEM_URL } from '../data/defaults';

interface ChurchLogoProps {
  logoDataUrl?: string;
  size?: number;
  className?: string;
  alt?: string;
}

export function ChurchLogo({
  logoDataUrl,
  size = 56,
  className = '',
  alt = 'Logo BNKP Jemaat Dima Muzoi Resort 34',
}: ChurchLogoProps) {
  const [failed, setFailed] = useState(false);
  const src = logoDataUrl || DEFAULT_CHURCH_EMBLEM_URL;

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-full border-2 border-[#C9A227] bg-[#0B2D5B] text-[#FBF5E1] ${className}`}
        aria-label={alt}
      >
        <svg viewBox="0 0 48 48" className="h-[68%] w-[68%]" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="24" cy="24" r="19" stroke="#C9A227" strokeWidth="2" />
          <path d="M24 11v26M16 19h16" stroke="#FBF5E1" strokeLinecap="round" strokeWidth="3.2" />
          <path d="M13 33c3-2 7-2 11 0 4-2 8-2 11 0" stroke="#C9A227" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full border border-[#DEC26B] bg-white object-contain p-0.5 ${className}`}
    />
  );
}
