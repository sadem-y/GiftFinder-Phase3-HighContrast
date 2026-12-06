// src/components/GiftCard.tsx
// Product card: tap the card to open details, heart to save, cart to add.
// The open/save/cart controls are sibling buttons (no nested buttons).

import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftImage from './GiftImage';
import { formatPrice } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';

export interface GiftCardProps {
  gift: Gift;
  isFavorite: boolean;
  onToggleFavorite: (giftId: string) => void;
  onOpen: (gift: Gift) => void;
  onAddToCart?: (gift: Gift) => void;
  imageHeight?: number;
}

export function HeartIcon({ filled, size = 22 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.8 3.9 4.5 7.3 4.5c2 0 3.5 1.1 4.7 2.7 1.2-1.6 2.7-2.7 4.7-2.7 3.4 0 5.6 3.3 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z"
        fill={filled ? COLORS.pink : 'none'}
        stroke={COLORS.pink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CartIcon({ color = COLORS.ink, size = 20 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 4h2l2.4 11h10.2L20 8H6.3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="19" r="1.6" fill={color} />
      <circle cx="17" cy="19" r="1.6" fill={color} />
    </svg>
  );
}

export default function GiftCard({
  gift,
  isFavorite,
  onToggleFavorite,
  onOpen,
  onAddToCart,
  imageHeight = 130,
}: GiftCardProps) {
  return (
    <div style={styles.card}>
      <button
        type="button"
        onClick={() => onOpen(gift)}
        aria-label={`${gift.name}, ${formatPrice(gift.price)}, rated ${gift.rating.toFixed(1)} from ${gift.reviewsCount} reviews. View details`}
        style={{ ...styles.mainButton, paddingBottom: onAddToCart ? 14 : 12 }}
      >
        <GiftImage gift={gift} height={imageHeight} borderRadius={14} />
        <span style={styles.name}>{gift.name}</span>
        <span style={styles.rating} aria-hidden="true">
          <span style={{ color: '#F5B700' }}>★</span> {gift.rating.toFixed(1)}{' '}
          <span style={{ color: COLORS.mutedText }}>({gift.reviewsCount})</span>
        </span>
        <span style={styles.price} aria-hidden="true">
          {formatPrice(gift.price)}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(gift.id)}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Remove ${gift.name} from saved` : `Save ${gift.name}`}
        style={styles.heartButton}
      >
        <HeartIcon filled={isFavorite} />
      </button>

      {onAddToCart && (
        <button
          type="button"
          onClick={() => onAddToCart(gift)}
          aria-label={`Add ${gift.name} to cart`}
          style={styles.cartButton}
        >
          <CartIcon />
        </button>
      )}
    </div>
  );
}

const styles = {
  card: {
    position: 'relative',
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.1)',
    overflow: 'hidden',
  },
  mainButton: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
    padding: 8,
    background: 'transparent',
    border: 'none',
    textAlign: 'left',
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    cursor: 'pointer',
  },
  name: {
    marginTop: 6,
    padding: '0 4px',
    fontSize: 14,
    fontWeight: 700,
    lineHeight: 1.3,
  },
  rating: {
    padding: '0 4px',
    fontSize: 12,
    fontWeight: 600,
  },
  price: {
    padding: '0 4px',
    fontSize: 14,
    fontWeight: 700,
    color: '#C2185B',
  },
  heartButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    boxShadow: '0 2px 6px rgba(75, 35, 101, 0.15)',
    cursor: 'pointer',
    padding: 0,
  },
  cartButton: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    border: 'none',
    backgroundColor: COLORS.accent,
    cursor: 'pointer',
    padding: 0,
  },
} satisfies Record<string, CSSProperties>;

