// src/components/ChoiceChip.tsx
// Toggle chip used for filter pills (Home) and answer tiles (AI Gift Finder).
// Uses aria-pressed so screen readers announce "selected / not selected".

import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';

export interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
  emoji?: string;
  variant?: 'pill' | 'tile';
  disabled?: boolean;
}

export default function ChoiceChip({
  label,
  selected,
  onClick,
  emoji,
  variant = 'pill',
  disabled = false,
}: ChoiceChipProps) {
  const base = variant === 'tile' ? styles.tile : styles.pill;
  const state: CSSProperties = selected
    ? {
        backgroundColor: variant === 'tile' ? COLORS.pinkBg : COLORS.primary,
        color: variant === 'tile' ? COLORS.ink : COLORS.white,
        borderColor: variant === 'tile' ? COLORS.pink : COLORS.primary,
        boxShadow: variant === 'tile' ? `0 0 0 2px ${COLORS.pink}` : '0 2px 6px rgba(118, 86, 165, 0.3)',
      }
    : {
        backgroundColor: COLORS.white,
        color: COLORS.ink,
        borderColor: variant === 'tile' ? COLORS.primary : 'rgba(118, 86, 165, 0.45)',
        boxShadow: variant === 'tile' ? '0 3px 6px rgba(75, 35, 101, 0.12)' : 'none',
      };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      style={{ ...base, ...state, opacity: disabled ? 0.45 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
    >
      {emoji && (
        <span aria-hidden="true" style={variant === 'tile' ? styles.tileEmoji : styles.pillEmoji}>
          {emoji}
        </span>
      )}
      <span>{label}</span>
      {selected && variant === 'tile' && (
        <span aria-hidden="true" style={styles.tileCheck}>
          ✓
        </span>
      )}
    </button>
  );
}

const styles = {
  pill: {
    minHeight: MIN_TOUCH,
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '0 16px',
    borderRadius: 999,
    border: '1.5px solid',
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 600,
    whiteSpace: 'nowrap',
    transition: 'background-color 120ms ease, color 120ms ease',
  },
  pillEmoji: {
    fontSize: 16,
    lineHeight: 1,
  },
  tile: {
    position: 'relative',
    minHeight: 92,
    minWidth: MIN_TOUCH,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '10px 6px',
    borderRadius: 14,
    border: '1.5px solid',
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: 600,
    textAlign: 'center',
    lineHeight: 1.25,
    transition: 'box-shadow 120ms ease, background-color 120ms ease',
  },
  tileEmoji: {
    fontSize: 30,
    lineHeight: 1,
  },
  tileCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: '50%',
    backgroundColor: COLORS.pink,
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
} satisfies Record<string, CSSProperties>;

