import type { CountryCode } from '../types/chess';

interface CountryFlagProps {
  code: CountryCode;
  label: string;
}

export function CountryFlag({ code, label }: CountryFlagProps) {
  return (
    <span
      className="inline-flex items-center justify-center w-5 h-3.5 rounded-[2px] overflow-hidden border border-white/15 shrink-0"
      title={label}
      aria-label={label}
    >
      {code === 'NO' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="16" fill="#BA0C2F" />
          <rect x="6" width="4" height="16" fill="#FFFFFF" />
          <rect y="6" width="22" height="4" fill="#FFFFFF" />
          <rect x="7" width="2" height="16" fill="#00205B" />
          <rect y="7" width="22" height="2" fill="#00205B" />
        </svg>
      )}
      {code === 'US' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="16" fill="#B22234" />
          <rect y="2" width="22" height="1.4" fill="#FFFFFF" />
          <rect y="4.8" width="22" height="1.4" fill="#FFFFFF" />
          <rect y="7.6" width="22" height="1.4" fill="#FFFFFF" />
          <rect y="10.4" width="22" height="1.4" fill="#FFFFFF" />
          <rect y="13.2" width="22" height="1.4" fill="#FFFFFF" />
          <rect width="10" height="8.8" fill="#3C3B6E" />
        </svg>
      )}
      {code === 'CZ' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="8" fill="#FFFFFF" />
          <rect y="8" width="22" height="8" fill="#D7141A" />
          <polygon points="0,0 11,8 0,16" fill="#11457E" />
        </svg>
      )}
      {code === 'IN' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="5.3" fill="#FF9933" />
          <rect y="5.3" width="22" height="5.4" fill="#FFFFFF" />
          <rect y="10.7" width="22" height="5.3" fill="#138808" />
          <circle cx="11" cy="8" r="1.8" fill="none" stroke="#000080" strokeWidth="0.7" />
        </svg>
      )}
      {code === 'FR' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="7.3" height="16" fill="#0055A4" />
          <rect x="7.3" width="7.4" height="16" fill="#FFFFFF" />
          <rect x="14.7" width="7.3" height="16" fill="#EF4135" />
        </svg>
      )}
      {code === 'GB' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="16" fill="#012169" />
          <path d="M0,0 L22,16 M22,0 L0,16" stroke="#FFFFFF" strokeWidth="2.6" />
          <path d="M0,0 L22,16 M22,0 L0,16" stroke="#C8102E" strokeWidth="1.2" />
          <rect x="9" width="4" height="16" fill="#FFFFFF" />
          <rect y="6" width="22" height="4" fill="#FFFFFF" />
          <rect x="9.8" width="2.4" height="16" fill="#C8102E" />
          <rect y="6.8" width="22" height="2.4" fill="#C8102E" />
        </svg>
      )}
      {code === 'UZ' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="5" fill="#0099B5" />
          <rect y="5" width="22" height="0.8" fill="#CE1126" />
          <rect y="5.8" width="22" height="4.4" fill="#FFFFFF" />
          <rect y="10.2" width="22" height="0.8" fill="#CE1126" />
          <rect y="11" width="22" height="5" fill="#1EB53A" />
        </svg>
      )}
      {code === 'DE' && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="5.3" fill="#000000" />
          <rect y="5.3" width="22" height="5.4" fill="#DD0000" />
          <rect y="10.7" width="22" height="5.3" fill="#FFCE00" />
        </svg>
      )}
    </span>
  );
}
