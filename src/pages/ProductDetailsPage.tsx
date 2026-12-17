// src/pages/ProductDetailsPage.tsx
// Full gift details: image, price, rating, occasion/match tags, description,
// "Why this gift fits" (when opened from the AI Gift Finder), "Why is it a
// great gift?", gift wrap + gift note, quantity, Save toggle and Add to Cart.

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftImage from '../components/GiftImage';
import { HeartIcon } from '../components/GiftCard';
import { formatPrice } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';
import { AGE_GROUP_LABELS, CATEGORY_EMOJI, OCCASION_EMOJI, RECIPIENT_LABELS } from '../utils/giftLabels';
import { GIFT_NOTE_MAX_LENGTH, GIFT_WRAP_PRICE, MAX_QUANTITY, clampQuantity } from '../utils/cart';
import type { CartItem } from '../utils/cart';
import type { GiftMatch } from '../utils/giftMatching';

export interface ProductDetailsPageProps {
  gift: Gift;
  match?: GiftMatch;
  isFavorite: boolean;
  onToggleFavorite: (giftId: string) => void;
  /** The gift's current cart line, if it is already in the cart. */
  cartItem?: CartItem;
  /** Saves this exact line (quantity, wrap, note) to the cart. */
  onSaveToCart: (item: CartItem) => void;
  onGoToCart: () => void;
  onBack: () => void;
}

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke={COLORS.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckCircle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="11" fill={COLORS.success} />
      <path d="m7 12.5 3.2 3.2L17 9" stroke={COLORS.white} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ProductDetailsPage({
  gift,
  match,
  isFavorite,
  onToggleFavorite,
  cartItem,
  onSaveToCart,
  onGoToCart,
  onBack,
}: ProductDetailsPageProps) {
  const [quantity, setQuantity] = useState(cartItem ? cartItem.quantity : 1);
  const [giftWrap, setGiftWrap] = useState(cartItem ? cartItem.giftWrap : false);
  const [giftNote, setGiftNote] = useState(cartItem ? cartItem.giftNote : '');
  const [noteOpen, setNoteOpen] = useState(cartItem ? cartItem.giftNote.length > 0 : false);
  const [justSaved, setJustSaved] = useState(false);

  const inCart = cartItem !== undefined;
  const unitPrice = gift.price + (giftWrap ? GIFT_WRAP_PRICE : 0);
  const lineTotal = unitPrice * quantity;
  const noteLength = giftNote.length;
  const noteNearLimit = noteLength >= GIFT_NOTE_MAX_LENGTH - 20;

  const markChanged = () => setJustSaved(false);

  const changeQuantity = (next: number) => {
    setQuantity(clampQuantity(next));
    markChanged();
  };

  const handlePrimary = () => {
    if (justSaved) {
      onGoToCart();
      return;
    }
    onSaveToCart({ giftId: gift.id, quantity, giftWrap, giftNote: giftNote.trim() });
    setJustSaved(true);
  };

  const primaryLabel = justSaved ? 'Proceed to Cart' : inCart ? 'Update Cart' : 'Add to Cart';

  return (
    <div className="giftfinder-product-page" style={styles.page}>
      <div style={styles.column}>
        <div style={styles.topBar}>
          <button type="button" onClick={onBack} style={styles.backButton}>
            <BackIcon />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(gift.id)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remove ${gift.name} from saved` : `Save ${gift.name}`}
            style={styles.roundButton}
          >
            <HeartIcon filled={isFavorite} size={24} />
          </button>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: 540, margin: '0 auto' }}>
          <GiftImage gift={gift} height={220} borderRadius={14} fit="contain" />
          {match && <span style={styles.matchBadge}>{match.score}% match</span>}
        </div>

        <div style={styles.headerRow}>
          <h1 id="details-title" tabIndex={-1} style={styles.name}>
            {gift.name}
          </h1>
          <p style={styles.rating}>
            <span aria-hidden="true" style={{ color: '#F5B700' }}>
              ★
            </span>{' '}
            {gift.rating.toFixed(1)} <span style={{ color: COLORS.mutedText }}>({gift.reviewsCount} reviews)</span>
          </p>
        </div>
        <p style={styles.price}>{formatPrice(gift.price)}</p>

        <section aria-labelledby="details-tags-title" style={{ marginTop: 14 }}>
          <h2 id="details-tags-title" style={styles.smallHeading}>
            Perfect for
          </h2>
          <ul style={styles.tagList}>
            {gift.occasion.map((item) => (
              <li key={item} style={styles.tag}>
                <span aria-hidden="true">{OCCASION_EMOJI[item]}</span> {item}
              </li>
            ))}
            {gift.recipient.map((item) => (
              <li key={item} style={{ ...styles.tag, backgroundColor: COLORS.lavenderBg }}>
                {RECIPIENT_LABELS[item]}
              </li>
            ))}
            {gift.ageGroup.map((item) => (
              <li key={item} style={{ ...styles.tag, backgroundColor: COLORS.lavenderBg }}>
                Ages {AGE_GROUP_LABELS[item]}
              </li>
            ))}
            {gift.category.map((item) => (
              <li key={item} style={{ ...styles.tag, backgroundColor: '#FFF8DB', borderColor: COLORS.accent }}>
                <span aria-hidden="true">{CATEGORY_EMOJI[item]}</span> {item}
              </li>
            ))}
          </ul>
        </section>

        <p style={styles.description}>{gift.description}</p>

        {match && (
          <section aria-labelledby="details-fit-title" style={styles.fitBox}>
            <h2 id="details-fit-title" style={{ ...styles.smallHeading, color: COLORS.primary }}>
              Why this gift fits
            </h2>
            <ul style={styles.checkList}>
              {match.reasons.map((reason) => (
                <li key={reason} style={styles.checkItem}>
                  <span aria-hidden="true" style={{ color: COLORS.success, fontWeight: 700 }}>
                    ✓
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
              {match.caution && (
                <li style={{ ...styles.checkItem, color: COLORS.errorText, fontWeight: 600 }}>
                  <span aria-hidden="true">!</span>
                  <span>{match.caution}</span>
                </li>
              )}
            </ul>
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(118, 86, 165, 0.18)' }}>
                      <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>How your match score is calculated</h4>
                      <div style={{ display: 'grid', gap: 7 }}>
                        {match.breakdown.map((criterion) => (
                          <div key={criterion.label} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
                            <span style={{ fontSize: 12 }}>{criterion.label}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                              {Number(criterion.earned.toFixed(1))} / {criterion.possible} pts
                            </span>
                            <div style={{ gridColumn: '1 / -1', height: 6, borderRadius: 999, background: 'rgba(118, 86, 165, 0.14)', overflow: 'hidden' }}>
                              <div style={{ width: `${(criterion.earned / criterion.possible) * 100}%`, height: '100%', background: COLORS.primary, borderRadius: 999 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p style={{ margin: '8px 0 0', fontSize: 11, color: COLORS.mutedText, lineHeight: 1.4 }}>
                        The percentage is based on the questions you answered. Optional questions you skipped are not counted.
                      </p>
                    </div>
          </section>
        )}

        <section aria-labelledby="details-reasons-title" style={{ marginTop: 18 }}>
          <h2 id="details-reasons-title" style={styles.smallHeading}>
            Why is it a great gift?
          </h2>
          <ul style={styles.checkList}>
            {gift.reasons.map((reason) => (
              <li key={reason} style={styles.checkItem}>
                <span aria-hidden="true" style={{ color: COLORS.success, fontWeight: 700 }}>
                  ✓
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="details-options-title" style={styles.optionsCard}>
          <h2 id="details-options-title" style={styles.smallHeading}>
            Gift options
          </h2>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={giftWrap}
              onChange={(event) => {
                setGiftWrap(event.target.checked);
                markChanged();
              }}
              style={styles.checkbox}
            />
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontWeight: 600 }}>Gift wrapping</span>
              <span style={{ fontSize: 13, color: COLORS.mutedText }}>
                Wrapped with a ribbon, +{formatPrice(GIFT_WRAP_PRICE)} each
              </span>
            </span>
            <span aria-hidden="true" style={{ fontSize: 22 }}>
              🎀
            </span>
          </label>

          {noteOpen ? (
            <div style={{ marginTop: 8 }}>
              <label htmlFor="gift-note" style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                Gift note
              </label>
              <textarea
                id="gift-note"
                value={giftNote}
                maxLength={GIFT_NOTE_MAX_LENGTH}
                rows={3}
                placeholder="Happy birthday! Wishing you a wonderful year 💜"
                aria-describedby="gift-note-help gift-note-count"
                onChange={(event) => {
                  setGiftNote(event.target.value);
                  markChanged();
                }}
                style={styles.textarea}
              />
              <div style={styles.noteFooter}>
                <span id="gift-note-help">Printed on a card inside the box.</span>
                <span
                  id="gift-note-count"
                  aria-live={noteNearLimit ? 'polite' : 'off'}
                  style={{ color: noteNearLimit ? COLORS.errorText : COLORS.mutedText, fontWeight: noteNearLimit ? 700 : 500 }}
                >
                  {noteLength}/{GIFT_NOTE_MAX_LENGTH}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGiftNote('');
                  setNoteOpen(false);
                  markChanged();
                }}
                style={styles.linkButton}
              >
                Remove note
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setNoteOpen(true)} style={styles.addNoteButton}>
              <span aria-hidden="true">✍️</span> Add a gift note
            </button>
          )}

          <div style={styles.quantityRow}>
            <span id="quantity-label" style={{ fontWeight: 600 }}>
              Quantity
            </span>
            <div role="group" aria-labelledby="quantity-label" style={styles.stepper}>
              <button
                type="button"
                onClick={() => changeQuantity(quantity - 1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                style={{ ...styles.stepperButton, opacity: quantity <= 1 ? 0.4 : 1 }}
              >
                −
              </button>
              <span aria-live="polite" style={styles.stepperValue}>
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => changeQuantity(quantity + 1)}
                disabled={quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                style={{ ...styles.stepperButton, opacity: quantity >= MAX_QUANTITY ? 0.4 : 1 }}
              >
                +
              </button>
            </div>
          </div>
        </section>
      </div>

      <div style={styles.actionBarWrap}>
        <div style={styles.actionBar}>
          <div style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 12, color: COLORS.mutedText }}>Total</span>
            <span style={{ fontSize: 18, fontWeight: 800 }}>{formatPrice(lineTotal)}</span>
          </div>
          <div aria-live="polite" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
            {justSaved && (
              <span style={styles.savedNote}>
                <CheckCircle />
                <span>{inCart ? 'In your cart' : 'Added'}</span>
              </span>
            )}
            <button
              type="button"
              onClick={handlePrimary}
              style={{
                ...styles.primaryButton,
                backgroundColor: justSaved ? COLORS.ink : COLORS.primary,
              }}
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: COLORS.pinkBg,
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    paddingBottom: 130,
    boxSizing: 'border-box',
  },
  column: {
    width: '100%',
    maxWidth: 560,
    margin: '0 auto',
    padding: '0 20px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 0',
  },
  backButton: {
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '0 14px 0 6px',
    marginLeft: -6,
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.white,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(75, 35, 101, 0.12)',
  },
  roundButton: {
    width: 48,
    height: 48,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: COLORS.white,
    boxShadow: '0 2px 6px rgba(75, 35, 101, 0.12)',
    cursor: 'pointer',
    padding: 0,
  },
  matchBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    padding: '6px 12px',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: 700,
  },
  headerRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 16,
  },
  name: {
    margin: 0,
    fontSize: 24,
    fontWeight: 800,
    outline: 'none',
  },
  rating: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
  },
  price: {
    margin: '4px 0 0',
    fontSize: 22,
    fontWeight: 800,
    color: '#C2185B',
  },
  smallHeading: {
    margin: '0 0 8px',
    fontSize: 16,
    fontWeight: 700,
  },
  tagList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    padding: '5px 10px',
    borderRadius: 999,
    backgroundColor: COLORS.white,
    border: '1px solid rgba(118, 86, 165, 0.3)',
    fontSize: 13,
    fontWeight: 600,
  },
  description: {
    margin: '16px 0 0',
    fontSize: 15,
    lineHeight: 1.6,
  },
  fitBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.lavenderBg,
    border: `1.5px solid ${COLORS.primary}`,
  },
  checkList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  checkItem: {
    display: 'flex',
    gap: 8,
    fontSize: 14,
    lineHeight: 1.45,
  },
  optionsCard: {
    marginTop: 20,
    padding: 16,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  checkboxRow: {
    minHeight: 56,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    cursor: 'pointer',
  },
  checkbox: {
    width: 24,
    height: 24,
    margin: 10,
    flexShrink: 0,
    accentColor: COLORS.primary,
    cursor: 'pointer',
  },
  addNoteButton: {
    minHeight: 48,
    width: '100%',
    marginTop: 8,
    padding: '0 14px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    border: `1.5px dashed ${COLORS.primary}`,
    borderRadius: 12,
    backgroundColor: COLORS.lavenderBg,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px 14px',
    border: `1.5px solid ${COLORS.inputBorder}`,
    borderRadius: 12,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    color: COLORS.ink,
    resize: 'vertical',
    minHeight: 88,
  },
  noteFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
    fontSize: 12,
    color: COLORS.mutedText,
  },
  linkButton: {
    minHeight: MIN_TOUCH,
    padding: '0 4px',
    background: 'transparent',
    border: 'none',
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  quantityRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  stepper: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: 2,
    borderRadius: 999,
    backgroundColor: COLORS.lavenderBg,
  },
  stepperButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    border: 'none',
    borderRadius: '50%',
    backgroundColor: COLORS.white,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 22,
    fontWeight: 700,
    cursor: 'pointer',
    lineHeight: 1,
  },
  stepperValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: 700,
  },
  actionBarWrap: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    display: 'flex',
    justifyContent: 'center',
    padding: '0 12px calc(10px + env(safe-area-inset-bottom))',
  },
  actionBar: {
    width: '100%',
    maxWidth: 536,
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 10px 10px 18px',
    borderRadius: 20,
    backgroundColor: COLORS.white,
    boxShadow: '0 4px 18px rgba(75, 35, 101, 0.2)',
  },
  savedNote: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    fontSize: 13,
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },
  primaryButton: {
    minHeight: 52,
    padding: '0 22px',
    border: 'none',
    borderRadius: 999,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    boxShadow: '0 4px 10px rgba(118, 86, 165, 0.3)',
  },
} satisfies Record<string, CSSProperties>;
