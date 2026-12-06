// src/pages/OrderConfirmationPage.tsx
// "Your Order is Confirmed!" screen from the PDF: order number (copyable),
// delivery estimate, an expandable full order summary, and Back to Home.

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftLogo from '../components/GiftLogo';
import GiftImage from '../components/GiftImage';
import { formatPrice } from '../data/giftCatalog';
import { GIFT_WRAP_PRICE } from '../utils/cart';
import { formatSaudiPhone } from '../utils/checkoutValidation';
import {
  formatOrderDate,
  getDeliveryWindowLabel,
  getEstimatedDelivery,
  getPaymentLabel,
} from '../utils/orders';
import type { Order } from '../utils/orders';

export interface OrderConfirmationPageProps {
  order: Order;
  onBackToHome: () => void;
}

type CopyState = 'idle' | 'copied' | 'failed';

function ReceiptIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" stroke={COLORS.primary} strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 8h6M9 12h6M9 16h3" stroke={COLORS.primary} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2.5" stroke={COLORS.primary} strokeWidth="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke={COLORS.primary} strokeWidth="2" />
    </svg>
  );
}

function CheckBadge() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={COLORS.success} stroke={COLORS.white} strokeWidth="4" />
      <path d="m19 33 9 9 17-18" stroke={COLORS.white} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function OrderConfirmationPage({ order, onBackToHome }: OrderConfirmationPageProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>('idle');

  const copyOrderNumber = async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(order.orderNumber);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    window.setTimeout(() => setCopyState('idle'), 2500);
  };

  const { delivery } = order;
  const phoneLabel = delivery.phone.startsWith('+966') ? formatSaudiPhone(delivery.phone) : delivery.phone;
  const estimated = getEstimatedDelivery(order.createdAt, delivery.deliveryWindow);

  return (
    <div style={styles.page}>
      <div style={styles.column}>
        <div style={styles.illustration}>
          <GiftLogo size={150} decorative />
          <span style={styles.checkBadge}>
            <CheckBadge />
          </span>
        </div>

        <h1 id="confirmation-title" tabIndex={-1} style={styles.title}>
          Your Order is Confirmed!
        </h1>
        <p style={styles.subtitle}>
          Thank you for shopping with Gift Finder <span aria-hidden="true">💜</span>
        </p>

        <div style={styles.orderNumberCard}>
          <ReceiptIcon />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Order Number</p>
            <p style={styles.orderNumber}>#{order.orderNumber}</p>
          </div>
          <button type="button" onClick={copyOrderNumber} aria-label="Copy order number" style={styles.copyButton}>
            <CopyIcon />
          </button>
        </div>
        <p aria-live="polite" style={styles.copyStatus}>
          {copyState === 'copied' && 'Order number copied.'}
          {copyState === 'failed' && 'Couldn’t copy automatically. Please note the number above.'}
        </p>

        <dl style={styles.infoCard}>
          <div style={styles.infoRow}>
            <dt style={styles.infoLabel}>Placed</dt>
            <dd style={styles.infoValue}>{formatOrderDate(order.createdAt)}</dd>
          </div>
          <div style={styles.infoRow}>
            <dt style={styles.infoLabel}>Estimated delivery</dt>
            <dd style={styles.infoValue}>{estimated}</dd>
          </div>
          <div style={styles.infoRow}>
            <dt style={styles.infoLabel}>Delivering to</dt>
            <dd style={styles.infoValue}>
              {delivery.recipientName}, {delivery.city}
            </dd>
          </div>
          <div style={styles.infoRow}>
            <dt style={styles.infoLabel}>Payment</dt>
            <dd style={styles.infoValue}>{getPaymentLabel(order.payment)}</dd>
          </div>
          <div style={{ ...styles.infoRow, borderBottom: 'none' }}>
            <dt style={styles.infoLabel}>Total</dt>
            <dd style={{ ...styles.infoValue, fontSize: 17, fontWeight: 800, color: '#C2185B' }}>
              {formatPrice(order.total)}
            </dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={() => setShowDetails((previous) => !previous)}
          aria-expanded={showDetails}
          aria-controls="order-details"
          style={styles.primaryButton}
        >
          {showDetails ? 'Hide Order ↑' : 'View Order →'}
        </button>

        {showDetails && (
          <section id="order-details" aria-label="Order details" style={styles.detailsCard}>
            <h2 style={styles.sectionTitle}>
              Items ({order.itemCount} {order.itemCount === 1 ? 'item' : 'items'})
            </h2>
            <ul style={styles.itemList}>
              {order.lines.map((line) => (
                <li key={line.giftId} style={styles.itemRow}>
                  <div style={{ width: 60, flexShrink: 0 }}>
                    <GiftImage gift={line} height={60} borderRadius={12} showBadge={false} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 700 }}>{line.name}</p>
                    <p style={styles.itemMeta}>
                      {line.quantity} × {formatPrice(line.unitPrice)}
                    </p>
                    {line.giftWrap && (
                      <p style={styles.itemMeta}>
                        <span aria-hidden="true">🎀 </span>Gift wrap +{formatPrice(GIFT_WRAP_PRICE)} each
                      </p>
                    )}
                    {line.giftNote.length > 0 && (
                      <p style={{ ...styles.itemMeta, fontStyle: 'italic', wordBreak: 'break-word' }}>
                        <span aria-hidden="true">✍️ </span>“{line.giftNote}”
                      </p>
                    )}
                  </div>
                  <span style={styles.itemTotal}>{formatPrice(line.lineTotal)}</span>
                </li>
              ))}
            </ul>

            <h2 style={{ ...styles.sectionTitle, marginTop: 18 }}>Delivery</h2>
            <p style={styles.detailLine}>
              <strong>{delivery.recipientName}</strong> · {phoneLabel}
            </p>
            <p style={styles.detailLine}>
              {delivery.address}, {delivery.city}
              {delivery.postalCode ? ` ${delivery.postalCode}` : ''}
            </p>
            <p style={styles.detailLine}>{getDeliveryWindowLabel(delivery.deliveryWindow)}</p>
            {delivery.notes.length > 0 && (
              <p style={{ ...styles.detailLine, wordBreak: 'break-word' }}>
                <span style={{ color: COLORS.mutedText }}>Notes:</span> {delivery.notes}
              </p>
            )}

            <h2 style={{ ...styles.sectionTitle, marginTop: 18 }}>Payment</h2>
            <dl style={{ margin: 0 }}>
              <div style={styles.totalRow}>
                <dt>Subtotal</dt>
                <dd style={styles.totalValue}>{formatPrice(order.subtotal)}</dd>
              </div>
              {order.giftWrapTotal > 0 && (
                <div style={styles.totalRow}>
                  <dt>Gift wrapping</dt>
                  <dd style={styles.totalValue}>{formatPrice(order.giftWrapTotal)}</dd>
                </div>
              )}
              <div style={styles.totalRow}>
                <dt>Delivery</dt>
                <dd style={styles.totalValue}>{formatPrice(order.deliveryFee)}</dd>
              </div>
              <div style={{ ...styles.totalRow, ...styles.grandTotal }}>
                <dt>Total ({getPaymentLabel(order.payment)})</dt>
                <dd style={styles.totalValue}>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>
        )}

        <button type="button" onClick={onBackToHome} style={styles.secondaryButton}>
          Back to Home
        </button>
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
    paddingBottom: 48,
    boxSizing: 'border-box',
  },
  column: {
    width: '100%',
    maxWidth: 520,
    margin: '0 auto',
    padding: '0 20px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  illustration: {
    position: 'relative',
    alignSelf: 'center',
    marginTop: 40,
  },
  checkBadge: {
    position: 'absolute',
    right: -14,
    bottom: -6,
  },
  title: {
    margin: '12px 0 0',
    textAlign: 'center',
    fontSize: 26,
    fontWeight: 800,
    outline: 'none',
  },
  subtitle: {
    margin: 0,
    textAlign: 'center',
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: 500,
  },
  orderNumberCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    padding: '14px 10px 14px 16px',
    borderRadius: 18,
    backgroundColor: COLORS.lavenderBg,
    border: `1.5px solid ${COLORS.primary}`,
  },
  orderNumber: {
    margin: '2px 0 0',
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: 1,
    color: COLORS.ink,
  },
  copyButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    borderRadius: 12,
    backgroundColor: COLORS.white,
    cursor: 'pointer',
    padding: 0,
  },
  copyStatus: {
    margin: '-6px 0 0',
    minHeight: 18,
    fontSize: 13,
    fontWeight: 600,
    color: COLORS.ink,
    textAlign: 'center',
  },
  infoCard: {
    margin: 0,
    padding: '6px 16px',
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
    padding: '10px 0',
    borderBottom: `1px solid ${COLORS.lavenderBg}`,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.mutedText,
  },
  infoValue: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
    textAlign: 'right',
  },
  primaryButton: {
    minHeight: 54,
    width: '100%',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(118, 86, 165, 0.3)',
  },
  secondaryButton: {
    minHeight: 54,
    width: '100%',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.accent,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(255, 222, 102, 0.45)',
  },
  detailsCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  sectionTitle: {
    margin: '0 0 10px',
    fontSize: 16,
    fontWeight: 700,
  },
  itemList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  itemRow: {
    display: 'flex',
    gap: 12,
    alignItems: 'flex-start',
  },
  itemMeta: {
    margin: '2px 0 0',
    fontSize: 13,
    color: COLORS.mutedText,
  },
  itemTotal: {
    fontWeight: 800,
    color: '#C2185B',
    whiteSpace: 'nowrap',
  },
  detailLine: {
    margin: '2px 0',
    fontSize: 14,
    lineHeight: 1.5,
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    padding: '5px 0',
    fontSize: 15,
  },
  totalValue: {
    margin: 0,
    fontWeight: 700,
  },
  grandTotal: {
    marginTop: 6,
    paddingTop: 10,
    borderTop: `1.5px solid ${COLORS.lavenderBg}`,
    fontSize: 17,
    fontWeight: 800,
  },
} satisfies Record<string, CSSProperties>;

