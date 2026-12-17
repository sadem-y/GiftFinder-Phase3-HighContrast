// src/components/GiftImage.tsx
// Shows a gift's photo from /public/images/... (with automatic fallback path
// checks) and, if no image file exists, swaps cleanly to a fallback tile.

import React, { useEffect, useMemo, useState } from 'react';
import { COLORS } from '../theme/colors';
import type { Gift } from '../data/giftCatalog';

export interface GiftImageProps {
  gift: Pick<Gift, 'name' | 'image' | 'fallbackEmoji'>;
  height?: number;
  borderRadius?: number;
  showBadge?: boolean;
  fit?: 'cover' | 'contain';
}

type LoadState = 'loading' | 'loaded' | 'error';

function buildCandidateSources(rawImage?: string): string[] {
  if (!rawImage || !rawImage.trim()) return [];
  const trimmed = rawImage.trim();
  const normalized = trimmed.replace(/^\/+/, '');
  const baseName = normalized.split('/').pop() ?? normalized;

  const candidates = [
    trimmed,
    `/${normalized}`,
    `./${normalized}`,
    `/images/${baseName}`,
    `./images/${baseName}`,
    `/src/assets/${baseName}`,
  ];

  return Array.from(new Set(candidates.filter(Boolean)));
}

export function GiftImage({
  gift,
  height = 130,
  borderRadius = 14,
  showBadge = true,
  fit = 'cover',
}: GiftImageProps) {
  const candidates = useMemo(() => buildCandidateSources(gift.image), [gift.image]);
  const [candidateIndex, setCandidateIndex] = useState<number>(0);
  const [state, setState] = useState<LoadState>(
    candidates.length > 0 ? 'loading' : 'error'
  );

  useEffect(() => {
    setCandidateIndex(0);
    setState(candidates.length > 0 ? 'loading' : 'error');
  }, [candidates]);

  const currentSrc = candidates[candidateIndex];

  const handleImageError = () => {
    if (candidateIndex + 1 < candidates.length) {
      setCandidateIndex((prev) => prev + 1);
      setState('loading');
    } else {
      setState('error');
    }
  };

  const containerStyle: React.CSSProperties = {
    position: 'relative',
    width: '100%',
    height,
    borderRadius,
    overflow: 'hidden',
    background: `linear-gradient(135deg, ${COLORS.pinkBg} 0%, ${COLORS.lavenderBg} 100%)`,
  };

  if (state === 'error' || !currentSrc) {
    return (
      <div
        style={containerStyle}
        role="img"
        aria-label={`${gift.name} (image coming soon)`}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.round(height * 0.38),
            lineHeight: 1,
          }}
        >
          {gift.fallbackEmoji}
        </div>
        {showBadge && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 8,
              bottom: 8,
              padding: '3px 8px',
              borderRadius: 999,
              background: COLORS.white,
              color: COLORS.primary,
              fontSize: 10,
              fontWeight: 600,
              border: `1px solid ${COLORS.lavenderBg}`,
              boxShadow: '0 1px 3px rgba(75, 35, 101, 0.12)',
            }}
          >
            Image coming soon
          </span>
        )}
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <img
        key={currentSrc}
        src={currentSrc}
        alt={gift.name}
        loading="lazy"
        onLoad={() => setState('loaded')}
        onError={handleImageError}
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          display: 'block',
          opacity: state === 'loaded' ? 1 : 0,
          transition: 'opacity 200ms ease',
        }}
      />
    </div>
  );
}

export default GiftImage;