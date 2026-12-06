// src/pages/SavedCartPage.tsx
// "Saved & Cart" tab: switch between the cart (quantity, gift wrap, notes,
// order summary, proceed to checkout) and saved gifts. Also shows the signed-in
// user with a Log out button.

import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftImage from '../components/GiftImage';
import GiftCard from '../components/GiftCard';
import { GIFT_CATALOG, formatPrice } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';
import { getInitials } from '../utils/giftLabels';
import { GIFT_WRAP_PRICE, MAX_QUANTITY, getCartTotals, getLineTotal } from '../utils/cart';
import type { CartItem } from '../utils/cart';

export type SavedCartSection = 'cart' | 'saved';

export interface SavedCartPageProps {
  userName: string;
  userEmail: string;
  section: SavedCartSection;
  onSectionChange: (section: SavedCartSection) => void;
  cart: CartItem[];
  favoriteIds: string[];
  onOpenGift: (gift: Gift) => void;
  onToggleFavorite: (giftId: string) => void;
  onAddToCart: (gift: Gift) => void;
  onUpdateCartItem: (giftId: string, changes: Partial<Omit<CartItem, 'giftId'>>) => void;
  onRemoveFromCart: (giftId: string) => void;
  onCheckout: () => void;
  onBrowse: () => void;
  onLogout: () => void;
}

function TrashIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke={COLORS.errorText} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function findGift(giftId: string): Gift | undefined {
  return GIFT_CATALOG.find((gift) => gift.id === giftId);
}

export default function SavedCartPage({
  userName,
  userEmail,
  section,
  onSectionChange,
  cart,
  favoriteIds,
  onOpenGift,
  onToggleFavorite,
  onAddToCart,
  onUpdateCartItem,
  onRemoveFromCart,
  onCheckout,
  onBrowse,
  onLogout,
}: SavedCartPageProps) {
  const totals = getCartTotals(cart);
  const savedGifts = favoriteIds
    .map((id) => findGift(id))
    .filter((gift): gift is Gift => gift !== undefined);
  const cartLines = cart
    .map((item) => ({ item, gift: findGift(item.giftId) }))
    .filter((line): line is { item: CartItem; gift: Gift } => line.gift !== undefined);

  const tabs: { id: SavedCartSection; label: string; count: number }[] = [
    { id: 'cart', label: 'Cart', count: totals.itemCount },
    { id: 'saved', label: 'Saved', count: savedGifts.length },
  ];

  return (
    <div style={styles.page}>
      <div style={styles.column}>
        <header style={styles.header}>
          <h1 id="saved-title" tabIndex={-1} style={styles.title}>
            Saved & Cart
          </h1>
        </header>

        <div style={styles.profileCard}>
          <div style={styles.avatar} aria-hidden="true">
            {getInitials(userName)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>{userName}</p>
            <p style={styles.email}>{userEmail}</p>
          </div>
          <button type="button" onClick={onLogout} style={styles.logoutButton}>
            Log out
          </button>
        </div>

        <div role="group" aria-label="Show" style={styles.segmented}>
          {tabs.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSectionChange(tab.id)}
                style={{
                  ...styles.segment,
                  backgroundColor: active ? COLORS.primary : 'transparent',
                  color: active ? COLORS.white : COLORS.ink,
                }}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {section === 'cart' && (
          <section aria-label="Cart">
            {cartLines.length === 0 ? (
              <div style={styles.emptyState}>
                <span aria-hidden="true" style={{ fontSize: 40 }}>
                  🛒
                </span>
                <p style={{ margin: 0, fontWeight: 700 }}>Your cart is empty.</p>
                <p style={{ margin: 0, fontSize: 14, color: COLORS.mutedText }}>
                  Find something lovely and tap the cart button to add it.
                </p>
                <button type="button" onClick={onBrowse} style={styles.primaryButton}>
                  Browse gifts
                </button>
              </div>
            ) : (
              <>
                <ul style={styles.cartList}>
                  {cartLines.map(({ item, gift }) => (
                    <li key={item.giftId} style={styles.cartLine}>
                      <button
                        type="button"
                        onClick={() => onOpenGift(gift)}
                        aria-label={`View ${gift.name} details`}
                        style={styles.thumbButton}
                      >
                        <GiftImage gift={gift} height={84} borderRadius={12} showBadge={false} />
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={styles.lineTop}>
                          <button type="button" onClick={() => onOpenGift(gift)} style={styles.lineName}>
                            {gift.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFromCart(item.giftId)}
                            aria-label={`Remove ${gift.name} from cart`}
                            style={styles.iconButton}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                        <p style={styles.unitPrice}>{formatPrice(gift.price)} each</p>

                        <label style={styles.wrapToggle}>
                          <input
                            type="checkbox"
                            checked={item.giftWrap}
                            onChange={(event) => onUpdateCartItem(item.giftId, { giftWrap: event.target.checked })}
                            style={styles.checkbox}
                          />
                          <span>Gift wrap (+{formatPrice(GIFT_WRAP_PRICE)} each)</span>
                        </label>

                        {item.giftNote.length > 0 ? (
                          <p style={styles.notePreview}>
                            <span aria-hidden="true">✍️ </span>“{item.giftNote}”{' '}
                            <button type="button" onClick={() => onOpenGift(gift)} style={styles.inlineLink}>
                              Edit note
                            </button>
                          </p>
                        ) : (
                          <button type="button" onClick={() => onOpenGift(gift)} style={styles.inlineLink}>
                            Add a gift note
                          </button>
                        )}

                        <div style={styles.lineBottom}>
                          <div role="group" aria-label={`Quantity of ${gift.name}`} style={styles.stepper}>
                            <button
                              type="button"
                              onClick={() => onUpdateCartItem(item.giftId, { quantity: item.quantity - 1 })}
                              disabled={item.quantity <= 1}
                              aria-label={`Decrease quantity of ${gift.name}`}
                              style={{ ...styles.stepperButton, opacity: item.quantity <= 1 ? 0.4 : 1 }}
                            >
                              −
                            </button>
                            <span aria-live="polite" style={styles.stepperValue}>
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartItem(item.giftId, { quantity: item.quantity + 1 })}
                              disabled={item.quantity >= MAX_QUANTITY}
                              aria-label={`Increase quantity of ${gift.name}`}
                              style={{ ...styles.stepperButton, opacity: item.quantity >= MAX_QUANTITY ? 0.4 : 1 }}
                            >
                              +
                            </button>
                          </div>
                          <span style={styles.lineTotal}>{formatPrice(getLineTotal(item, gift))}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <section aria-labelledby="order-summary-title" style={styles.summaryCard}>
                  <h2 id="order-summary-title" style={styles.summaryTitle}>
                    Order Summary
                  </h2>
                  <dl style={{ margin: 0 }}>
                    <div style={styles.summaryRow}>
                      <dt>Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})</dt>
                      <dd style={styles.summaryValue}>{formatPrice(totals.subtotal)}</dd>
                    </div>
                    {totals.giftWrapTotal > 0 && (
                      <div style={styles.summaryRow}>
                        <dt>Gift wrapping</dt>
                        <dd style={styles.summaryValue}>{formatPrice(totals.giftWrapTotal)}</dd>
                      </div>
                    )}
                    <div style={styles.summaryRow}>
                      <dt>Delivery</dt>
                      <dd style={styles.summaryValue}>{formatPrice(totals.delivery)}</dd>
                    </div>
                    <div style={{ ...styles.summaryRow, ...styles.totalRow }}>
                      <dt>Total</dt>
                      <dd style={styles.summaryValue}>{formatPrice(totals.total)}</dd>
                    </div>
                  </dl>
                  <button type="button" onClick={onCheckout} style={{ ...styles.primaryButton, width: '100%', marginTop: 14 }}>
                    Proceed to Checkout
                  </button>
                </section>
              </>
            )}
          </section>
        )}

        {section === 'saved' && (
          <section aria-label="Saved gifts">
            {savedGifts.length === 0 ? (
              <div style={styles.emptyState}>
                <span aria-hidden="true" style={{ fontSize: 40 }}>
                  💜
                </span>
                <p style={{ margin: 0, fontWeight: 700 }}>No saved gifts yet.</p>
                <p style={{ margin: 0, fontSize: 14, color: COLORS.mutedText }}>
                  Tap the heart on any gift to keep it here.
                </p>
                <button type="button" onClick={onBrowse} style={styles.primaryButton}>
                  Browse gifts
                </button>
              </div>
            ) : (
              <ul style={styles.grid}>
                {savedGifts.map((gift) => (
                  <li key={gift.id}>
                    <GiftCard
                      gift={gift}
                      isFavorite
                      onToggleFavorite={onToggleFavorite}
                      onOpen={onOpenGift}
                      onAddToCart={onAddToCart}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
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
    paddingBottom: 110,
    boxSizing: 'border-box',
  },
  column: {
    width: '100%',
    maxWidth: 640,
    margin: '0 auto',
    padding: '0 20px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    paddingTop: 18,
  },
  title: {
    margin: 0,
    fontSize: 24,
    fontWeight: 800,
    outline: 'none',
  },
  profileCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  avatar: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pink,
    color: COLORS.white,
    fontWeight: 700,
  },
  email: {
    margin: 0,
    fontSize: 13,
    color: COLORS.mutedText,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  logoutButton: {
    minHeight: MIN_TOUCH,
    padding: '0 14px',
    border: `1.5px solid ${COLORS.primary}`,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  segmented: {
    display: 'flex',
    gap: 4,
    marginTop: 16,
    marginBottom: 14,
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    boxShadow: 'inset 0 0 0 1px rgba(118, 86, 165, 0.25)',
  },
  segment: {
    flex: 1,
    minHeight: MIN_TOUCH,
    border: 'none',
    borderRadius: 999,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
  },
  cartList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  cartLine: {
    display: 'flex',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  thumbButton: {
    width: 84,
    height: 84,
    flexShrink: 0,
    padding: 0,
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
  },
  lineTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  lineName: {
    minHeight: MIN_TOUCH,
    padding: 0,
    border: 'none',
    background: 'transparent',
    textAlign: 'left',
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    borderRadius: 12,
    background: 'transparent',
    cursor: 'pointer',
    padding: 0,
  },
  unitPrice: {
    margin: '-6px 0 0',
    fontSize: 13,
    color: COLORS.mutedText,
  },
  wrapToggle: {
    minHeight: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 14,
    cursor: 'pointer',
  },
  checkbox: {
    width: 22,
    height: 22,
    margin: 0,
    flexShrink: 0,
    accentColor: COLORS.primary,
    cursor: 'pointer',
  },
  notePreview: {
    margin: 0,
    fontSize: 13,
    color: COLORS.mutedText,
    wordBreak: 'break-word',
  },
  inlineLink: {
    minHeight: MIN_TOUCH,
    padding: '0 2px',
    border: 'none',
    background: 'transparent',
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: 700,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  lineBottom: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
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
    fontSize: 20,
    fontWeight: 700,
    cursor: 'pointer',
    lineHeight: 1,
  },
  stepperValue: {
    minWidth: 24,
    textAlign: 'center',
    fontWeight: 700,
  },
  lineTotal: {
    fontSize: 16,
    fontWeight: 800,
    color: '#C2185B',
  },
  summaryCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  summaryTitle: {
    margin: '0 0 10px',
    fontSize: 17,
    fontWeight: 700,
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    padding: '6px 0',
    fontSize: 15,
  },
  summaryValue: {
    margin: 0,
    fontWeight: 700,
  },
  totalRow: {
    marginTop: 6,
    paddingTop: 12,
    borderTop: `1.5px solid ${COLORS.lavenderBg}`,
    fontSize: 18,
    fontWeight: 800,
  },
  primaryButton: {
    minHeight: 52,
    padding: '0 24px',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(118, 86, 165, 0.3)',
  },
  emptyState: {
    padding: 28,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
    textAlign: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 18,
  },
  grid: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))',
    gap: 12,
  },
} satisfies Record<string, CSSProperties>;

