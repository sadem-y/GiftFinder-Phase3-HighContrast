// src/components/GiftLogo.tsx
// The Gift Finder gift-box-with-heart mark, drawn as inline SVG so it never
// depends on an uploaded image file.


import { COLORS } from '../theme/colors';

export interface GiftLogoProps {
  size?: number;
  title?: string;
  decorative?: boolean;
}

export function GiftLogo({ size = 40, title = 'Gift Finder', decorative = false }: GiftLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* Bow loops */}
      <path
        d="M60 30 C45 8, 22 10, 26 26 C29 36, 46 34, 60 30 Z"
        fill="none"
        stroke={COLORS.pink}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <path
        d="M60 30 C75 8, 98 10, 94 26 C91 36, 74 34, 60 30 Z"
        fill="none"
        stroke={COLORS.pink}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      {/* Lid */}
      <rect x="14" y="30" width="92" height="16" rx="6" fill={COLORS.pink} />
      {/* Box */}
      <rect x="20" y="42" width="80" height="68" rx="14" fill={COLORS.ink} />
      <rect x="30" y="52" width="60" height="48" rx="8" fill={COLORS.white} />
      {/* Heart */}
      <path
        d="M60 92 C48 82, 40 75, 40 67 C40 61, 45 57, 50 57 C54 57, 58 60, 60 63 C62 60, 66 57, 70 57 C75 57, 80 61, 80 67 C80 75, 72 82, 60 92 Z"
        fill={COLORS.pink}
      />
    </svg>
  );
}

export interface BrandHeaderProps {
  size?: number;
}

/** Logo + "Gift Finder" wordmark used at the top of the auth screens. */
export function BrandHeader({ size = 34 }: BrandHeaderProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <GiftLogo size={size} decorative />
      <span style={{ fontSize: 20, fontWeight: 700, color: COLORS.ink }}>Gift Finder</span>
    </div>
  );
}

export default GiftLogo;

