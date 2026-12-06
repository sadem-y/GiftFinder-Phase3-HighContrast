// src/pages/CheckoutPage.tsx
// Three-step checkout from the PDF: Shipping → Payment → Review.
// - Delivery details with inline, accessible validation and an error summary.
// - Delivery time window and payment method (Card / Apple Pay / Cash on Delivery).
// - Full order summary (items, quantities, gift wrap, notes, delivery, total).
// Card details are validated here but never stored: only brand + last 4 digits
// are passed on with the order.

import { useEffect, useRef, useState } from 'react';
import { useFrictionMonitor } from '../hooks/useFrictionMonitor';
import type { CSSProperties, ReactNode } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import { BrandHeader } from '../components/GiftLogo';
import GiftImage from '../components/GiftImage';
import ChoiceChip from '../components/ChoiceChip';
import { GIFT_CATALOG, formatPrice } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';
import { GIFT_WRAP_PRICE, getCartTotals, getLineTotal } from '../utils/cart';
import type { CartItem } from '../utils/cart';
import {
  CARD_FIELDS,
  CARD_FIELD_LABELS,
  DELIVERY_NOTES_MAX_LENGTH,
  SAUDI_CITIES,
  SHIPPING_FIELDS,
  SHIPPING_FIELD_LABELS,
  detectCardBrand,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  formatSaudiPhone,
  normalizeSaudiPhone,
  validateCard,
  validateCardField,
  validateShipping,
  validateShippingField,
} from '../utils/checkoutValidation';
import type {
  CardErrors,
  CardField,
  CardFormValues,
  ShippingErrors,
  ShippingField,
  ShippingFormValues,
} from '../utils/checkoutValidation';
import { DELIVERY_WINDOWS, PAYMENT_METHODS, getDeliveryWindowLabel, getPaymentLabel } from '../utils/orders';
import type { DeliveryDetails, DeliveryWindow, PaymentMethod, PaymentSummary } from '../utils/orders';

export interface CheckoutPageProps {
  cart: CartItem[];
  /** Last used delivery details, to prefill the form. */
  savedDelivery: DeliveryDetails | null;
  /** Leaves checkout and returns to the cart. */
  onBack: () => void;
  onPlaceOrder: (delivery: DeliveryDetails, payment: PaymentSummary) => void;
}

type Step = 0 | 1 | 2;

interface SummaryError {
  fieldId: string;
  label: string;
}

const STEP_LABELS = ['Shipping', 'Payment', 'Review'];
const PLACE_ORDER_DELAY_MS = 900;

const EMPTY_CARD: CardFormValues = { cardName: '', cardNumber: '', cardExpiry: '', cardCvv: '' };

function initialShipping(saved: DeliveryDetails | null): ShippingFormValues {
  if (!saved) {
    return { recipientName: '', phone: '', city: '', address: '', postalCode: '', notes: '' };
  }
  const normalized = normalizeSaudiPhone(saved.phone);
  return {
    recipientName: saved.recipientName,
    phone: normalized ? formatSaudiPhone(normalized) : saved.phone,
    city: saved.city,
    address: saved.address,
    postalCode: saved.postalCode,
    notes: saved.notes,
  };
}

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const value = ids.filter(Boolean).join(' ');
  return value.length > 0 ? value : undefined;
}

function focusField(id: string) {
  window.setTimeout(() => {
    const element = document.getElementById(id);
    if (element) element.focus();
  }, 0);
}

// ---------- Icons ----------

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke={COLORS.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StepIcon({ index, color }: { index: number; color: string }) {
  if (index === 0) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="7" cy="17.5" r="1.8" fill={color} />
        <circle cx="17" cy="17.5" r="1.8" fill={color} />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="5.5" width="18" height="13" rx="2.5" stroke={color} strokeWidth="2" />
        <path d="M3 10h18" stroke={color} strokeWidth="2" />
        <path d="M7 15h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx="12" cy="12" r="11" fill={COLORS.errorBorder} />
      <rect x="11" y="6" width="2" height="8" rx="1" fill={COLORS.white} />
      <circle cx="12" cy="17.5" r="1.3" fill={COLORS.white} />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" stroke={COLORS.mutedText} strokeWidth="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke={COLORS.mutedText} strokeWidth="2" />
    </svg>
  );
}

// ---------- Field wrapper ----------

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}

function Field({ id, label, error, hint, optional = false, children }: FieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={styles.label}>
        {label} {optional && <span style={styles.optional}>(optional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} style={styles.hint}>
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} style={styles.errorText}>
            <AlertIcon />
            <span>{error}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- Page ----------

export default function CheckoutPage({ cart, savedDelivery, onBack, onPlaceOrder }: CheckoutPageProps) {
  const [step, setStep] = useState<Step>(0);
  const [shipping, setShipping] = useState<ShippingFormValues>(() => initialShipping(savedDelivery));
  const [deliveryWindow, setDeliveryWindow] = useState<DeliveryWindow>(
    savedDelivery ? savedDelivery.deliveryWindow : 'asap',
  );
  const [shippingErrors, setShippingErrors] = useState<ShippingErrors>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [card, setCard] = useState<CardFormValues>(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [summaryErrors, setSummaryErrors] = useState<SummaryError[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const {
  frictionLog,
  focusMode,
  startField,
  endField,
  recordFieldError,
} = useFrictionMonitor();
useEffect(() => {
  if (frictionLog.length > 0) {
    console.table(frictionLog);
  }
}, [frictionLog]);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef<Step>(step);

  // Only react to real step changes (safe under React StrictMode's double effects).
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    window.scrollTo({ top: 0 });
    if (stepHeadingRef.current) stepHeadingRef.current.focus({ preventScroll: true });
  }, [step]);

  const lines = cart
    .map((item) => ({ item, gift: GIFT_CATALOG.find((candidate) => candidate.id === item.giftId) }))
    .filter((line): line is { item: CartItem; gift: Gift } => line.gift !== undefined);
  const totals = getCartTotals(cart);

  // ----- Shipping handlers -----

  const changeShipping = (field: ShippingField, value: string) => {
    const next = { ...shipping, [field]: value };
    setShipping(next);
    if (shippingErrors[field] && validateShippingField(field, next) === undefined) {
      setShippingErrors((previous) => ({ ...previous, [field]: undefined }));
    }
    setSummaryErrors((previous) => previous.filter((item) => item.fieldId !== field));
  };

  const blurShipping = (field: ShippingField) => {
    setFocusedId(null);
    const value = shipping[field];
    if (value.trim().length === 0) return;
    const message = validateShippingField(field, shipping);
    if (message) recordFieldError(field);
    setShippingErrors((previous) => ({ ...previous, [field]: message }));
    if (field === 'phone' && message === undefined) {
      const normalized = normalizeSaudiPhone(value);
      if (normalized) setShipping((previous) => ({ ...previous, phone: formatSaudiPhone(normalized) }));
    }
  };

  // ----- Card handlers -----

  const changeCard = (field: CardField, rawValue: string) => {
    let value = rawValue;
    if (field === 'cardNumber') value = formatCardNumber(rawValue);
    if (field === 'cardExpiry') value = formatExpiry(rawValue);
    if (field === 'cardCvv') value = digitsOnly(rawValue).slice(0, 4);
    const next = { ...card, [field]: value };
    setCard(next);
    if (cardErrors[field] && validateCardField(field, next) === undefined) {
      setCardErrors((previous) => ({ ...previous, [field]: undefined }));
    }
    setSummaryErrors((previous) => previous.filter((item) => item.fieldId !== field));
  };

  const blurCard = (field: CardField) => {
    setFocusedId(null);
    if (card[field].trim().length === 0) return;
    const message = validateCardField(field, card);
    setCardErrors((previous) => ({ ...previous, [field]: message }));
  };

  // ----- Step navigation -----

  const continueFromShipping = () => {
    const errors = validateShipping(shipping);
    const invalid = SHIPPING_FIELDS.filter((field) => errors[field] !== undefined);
    setShippingErrors(errors);
    if (invalid.length > 0) {
      invalid.forEach((field) => recordFieldError(field));
      setSummaryErrors(invalid.map((field) => ({ fieldId: field, label: SHIPPING_FIELD_LABELS[field] })));
      focusField(invalid[0]);
      return;
    }
    const normalized = normalizeSaudiPhone(shipping.phone);
    if (normalized) setShipping((previous) => ({ ...previous, phone: formatSaudiPhone(normalized) }));
    setSummaryErrors([]);
    setStep(1);
  };

  const continueFromPayment = () => {
    if (paymentMethod === 'card') {
      const errors = validateCard(card);
      const invalid = CARD_FIELDS.filter((field) => errors[field] !== undefined);
      setCardErrors(errors);
      if (invalid.length > 0) {
        setSummaryErrors(invalid.map((field) => ({ fieldId: field, label: CARD_FIELD_LABELS[field] })));
        focusField(invalid[0]);
        return;
      }
    }
    setSummaryErrors([]);
    setStep(2);
  };

  const goToStep = (target: Step) => {
    setSummaryErrors([]);
    setStep(target);
  };

  const handleBack = () => {
    if (step === 0) onBack();
    else goToStep((step - 1) as Step);
  };

  const buildDelivery = (): DeliveryDetails => ({
    recipientName: shipping.recipientName.trim(),
    phone: normalizeSaudiPhone(shipping.phone) ?? shipping.phone.trim(),
    city: shipping.city,
    address: shipping.address.trim(),
    postalCode: shipping.postalCode.trim(),
    notes: shipping.notes.trim(),
    deliveryWindow,
  });

  const buildPayment = (): PaymentSummary => {
    if (paymentMethod === 'card') {
      const digits = digitsOnly(card.cardNumber);
      return { method: 'card', cardBrand: detectCardBrand(digits), cardLast4: digits.slice(-4) };
    }
    return { method: paymentMethod, cardBrand: null, cardLast4: null };
  };

  const placeOrder = () => {
    if (placing) return;
    setPlacing(true);
    const delivery = buildDelivery();
    const payment = buildPayment();
    window.setTimeout(() => onPlaceOrder(delivery, payment), PLACE_ORDER_DELAY_MS);
  };

  // ----- Shared pieces -----

  const inputStyle = (id: string, hasError: boolean): CSSProperties => ({
    ...styles.input,
    borderColor: hasError ? COLORS.errorBorder : COLORS.inputBorder,
    backgroundColor: hasError ? '#FFF7F8' : COLORS.white,
    boxShadow:
      focusedId === id
        ? `0 0 0 3px ${hasError ? 'rgba(229, 57, 80, 0.25)' : 'rgba(118, 86, 165, 0.25)'}`
        : 'none',
  });

  const errorSummary = summaryErrors.length > 0 && (
    <div role="alert" style={styles.summaryBox}>
      <AlertIcon />
      <div>
        <p style={{ margin: 0 }}>
          {summaryErrors.length === 1 ? 'Please fix 1 field:' : `Please fix ${summaryErrors.length} fields:`}
        </p>
        <ul style={{ margin: '4px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {summaryErrors.map((item) => (
            <li key={item.fieldId}>
              <button type="button" onClick={() => focusField(item.fieldId)} style={styles.summaryLink}>
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const totalsCard = (
    <section aria-labelledby="checkout-totals-title" style={styles.card}>
      <h2 id="checkout-totals-title" style={styles.cardTitle}>
        Order Summary
      </h2>
      <dl style={{ margin: 0 }}>
        <div style={styles.totalRow}>
          <dt>
            Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
          </dt>
          <dd style={styles.totalValue}>{formatPrice(totals.subtotal)}</dd>
        </div>
        {totals.giftWrapTotal > 0 && (
          <div style={styles.totalRow}>
            <dt>Gift wrapping</dt>
            <dd style={styles.totalValue}>{formatPrice(totals.giftWrapTotal)}</dd>
          </div>
        )}
        <div style={styles.totalRow}>
          <dt>Delivery</dt>
          <dd style={styles.totalValue}>{formatPrice(totals.delivery)}</dd>
        </div>
        <div style={{ ...styles.totalRow, ...styles.grandTotalRow }}>
          <dt>Total</dt>
          <dd style={{ ...styles.totalValue, color: '#C2185B' }}>
            {formatPrice(totals.total)}
          </dd>
        </div>
      </dl>
    </section>
  );

  // ----- Empty cart guard -----

  if (lines.length === 0) {
    return (
      <div style={styles.page}>
        <div style={styles.column}>
          <div style={styles.topBar}>
            <button type="button" onClick={onBack} aria-label="Back to cart" style={styles.iconButton}>
              <BackIcon />
            </button>
            <BrandHeader />
          </div>
          <h1 id="checkout-title" tabIndex={-1} style={styles.title}>
            Checkout
          </h1>
          <div style={{ ...styles.card, textAlign: 'center', marginTop: 20 }}>
            <p style={{ margin: '0 0 12px', fontWeight: 700 }}>Your cart is empty.</p>
            <button type="button" onClick={onBack} style={styles.primaryButton}>
              Back to cart
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----- Render -----

  return (
    <div style={styles.page}>
      <div style={styles.column}>
        <div style={styles.topBar}>
          <button
            type="button"
            onClick={handleBack}
            aria-label={step === 0 ? 'Back to cart' : `Back to ${STEP_LABELS[step - 1]}`}
            style={styles.iconButton}
            disabled={placing}
          >
            <BackIcon />
          </button>
          <BrandHeader />
        </div>

        <h1 id="checkout-title" tabIndex={-1} style={styles.title}>
          Checkout
        </h1>
        <p style={styles.subtitle}>Complete your purchase</p>

        <ol aria-label="Checkout steps" style={styles.stepper}>
          {STEP_LABELS.map((label, index) => {
            const done = index < step;
            const current = index === step;
            const circleStyle: CSSProperties = {
              ...styles.stepCircle,
              backgroundColor: current ? COLORS.primary : done ? COLORS.lavenderBg : COLORS.white,
              borderColor: current || done ? COLORS.primary : 'rgba(118, 86, 165, 0.35)',
            };
            const iconColor = current ? COLORS.white : done ? COLORS.primary : COLORS.mutedText;
            const content = (
              <>
                <span style={circleStyle}>
                  <StepIcon index={done ? 2 : index} color={iconColor} />
                </span>
                <span style={{ fontSize: 12, fontWeight: current ? 700 : 600 }}>{label}</span>
              </>
            );
            return (
              <li key={label} aria-current={current ? 'step' : undefined} style={styles.stepItem}>
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      ...styles.stepLine,
                      backgroundColor: index <= step ? COLORS.primary : 'rgba(118, 86, 165, 0.25)',
                    }}
                  />
                )}
                {done && !placing ? (
                  <button
                    type="button"
                    onClick={() => goToStep(index as Step)}
                    aria-label={`${label}, completed. Edit`}
                    style={styles.stepButton}
                  >
                    {content}
                  </button>
                ) : (
                  <span style={{ ...styles.stepButton, cursor: 'default', color: current ? COLORS.ink : COLORS.mutedText }}>
                    {content}
                    <span style={styles.visuallyHidden}>{current ? ', current step' : ', not started'}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {/* ---------- Step 1: Shipping ---------- */}
        {step === 0 && (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              continueFromShipping();
            }}
            style={styles.form}
          >
            <h2 ref={stepHeadingRef} tabIndex={-1} style={styles.stepHeading}>
              Shipping Information
            </h2>
            {errorSummary}
            {focusMode && (

  <div

    role="status"

    style={{

      padding: 12,

      borderRadius: 12,

      backgroundColor: COLORS.lavenderBg,

      border: `1.5px solid ${COLORS.primary}`,

      color: COLORS.ink,

    }}

  >

    <strong>✨ Focus mode activated</strong>

    <p style={{ margin: '4px 0 0', fontSize: 13 }}>

      We noticed some difficulty. Complete the required fields first.

      Optional details have been simplified.

    </p>

    {frictionLog.length > 0 && (

      <p style={{ margin: '4px 0 0', fontSize: 12 }}>

        Friction detected in: {frictionLog[frictionLog.length - 1].field}

      </p>

    )}

  </div>

)}

            <Field id="recipientName" label="Recipient name" error={shippingErrors.recipientName}>
              <input
                id="recipientName"
                type="text"
                value={shipping.recipientName}
                placeholder="Who is receiving the gift?"
                autoComplete="name"
                autoCapitalize="words"
                aria-invalid={shippingErrors.recipientName ? true : undefined}
                aria-describedby={describedBy(shippingErrors.recipientName && 'recipientName-error')}
                onChange={(event) => changeShipping('recipientName', event.target.value)}
                onFocus={() => {

  setFocusedId('recipientName');

  startField('recipientName');

}}

onBlur={() => {

  endField('recipientName');

  blurShipping('recipientName');

}}
                style={inputStyle('recipientName', Boolean(shippingErrors.recipientName))}
              />
            </Field>

            <Field
              id="phone"
              label="Phone number"
              hint="Saudi mobile, e.g. 05X XXX XXXX. The courier will call this number."
              error={shippingErrors.phone}
            >
              <input
                id="phone"
                type="tel"
                value={shipping.phone}
                placeholder="05X XXX XXXX"
                autoComplete="tel"
                inputMode="tel"
                aria-invalid={shippingErrors.phone ? true : undefined}
                aria-describedby={describedBy('phone-hint', shippingErrors.phone && 'phone-error')}
                onChange={(event) => changeShipping('phone', event.target.value)}
                onFocus={() => {

  setFocusedId('phone');

  startField('phone');

}}

onBlur={() => {

  endField('phone');

  blurShipping('phone');

}}
                style={inputStyle('phone', Boolean(shippingErrors.phone))}
              />
            </Field>

            <div style={styles.twoColumns}>
              <Field id="city" label="City" error={shippingErrors.city}>
                <select
                  id="city"
                  value={shipping.city}
                  aria-invalid={shippingErrors.city ? true : undefined}
                  aria-describedby={describedBy(shippingErrors.city && 'city-error')}
                  onChange={(event) => {
                    changeShipping('city', event.target.value);
                    setShippingErrors((previous) => ({ ...previous, city: undefined }));
                  }}
                  onFocus={() => setFocusedId('city')}
                  onBlur={() => setFocusedId(null)}
                  style={{ ...inputStyle('city', Boolean(shippingErrors.city)), appearance: 'auto', cursor: 'pointer' }}
                >
                  <option value="">Choose a city</option>
                  {SAUDI_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="postalCode" label="Postal code" optional error={shippingErrors.postalCode}>
                <input
                  id="postalCode"
                  type="text"
                  value={shipping.postalCode}
                  placeholder="12345"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  maxLength={5}
                  aria-invalid={shippingErrors.postalCode ? true : undefined}
                  aria-describedby={describedBy(shippingErrors.postalCode && 'postalCode-error')}
                  onChange={(event) => changeShipping('postalCode', digitsOnly(event.target.value))}
                  onFocus={() => setFocusedId('postalCode')}
                  onBlur={() => blurShipping('postalCode')}
                  style={inputStyle('postalCode', Boolean(shippingErrors.postalCode))}
                />
              </Field>
            </div>

            <Field id="address" label="Address" hint="Street, building and district." error={shippingErrors.address}>
              <input
                id="address"
                type="text"
                value={shipping.address}
                placeholder="123 King Fahd Rd, Al Olaya"
                autoComplete="street-address"
                aria-invalid={shippingErrors.address ? true : undefined}
                aria-describedby={describedBy('address-hint', shippingErrors.address && 'address-error')}
                onChange={(event) => changeShipping('address', event.target.value)}
                onFocus={() => {
  setFocusedId('address');
  startField('address');
}}
onBlur={() => {
  endField('address');
  blurShipping('address');
}}
                style={inputStyle('address', Boolean(shippingErrors.address))}
              />
            </Field>

             {!focusMode && (
  <>
            <Field
              id="notes"
              label="Delivery notes"
              optional
              hint={`${shipping.notes.length}/${DELIVERY_NOTES_MAX_LENGTH} · e.g. “Call when outside, it’s a surprise!”`}
              error={shippingErrors.notes}
            >

              <textarea
                id="notes"
                value={shipping.notes}
                rows={3}
                maxLength={DELIVERY_NOTES_MAX_LENGTH}
                placeholder="Anything the courier should know?"
                aria-invalid={shippingErrors.notes ? true : undefined}
                aria-describedby={describedBy('notes-hint', shippingErrors.notes && 'notes-error')}
                onChange={(event) => changeShipping('notes', event.target.value)}
                onFocus={() => setFocusedId('notes')}
                onBlur={() => blurShipping('notes')}
                style={{ ...inputStyle('notes', Boolean(shippingErrors.notes)), minHeight: 88, resize: 'vertical' }}
              />
            </Field>

            <div>
              <p id="delivery-window-label" style={styles.label}>
                Delivery time
              </p>
              <div role="group" aria-labelledby="delivery-window-label" style={styles.windowGrid}>
                {DELIVERY_WINDOWS.map((option) => (
                  <ChoiceChip
                    key={option.id}
                    variant="tile"
                    label={`${option.label} · ${option.detail}`}
                    selected={deliveryWindow === option.id}
                    onClick={() => setDeliveryWindow(option.id)}
                  />
                ))}
              </div>
            </div>
  </>
)}
            {totalsCard}

            <button type="submit" style={{ ...styles.primaryButton, width: '100%' }}>
              Continue to Payment →
            </button>
          </form>
        )}

        {/* ---------- Step 2: Payment ---------- */}
        {step === 1 && (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              continueFromPayment();
            }}
            style={styles.form}
          >
            <h2 ref={stepHeadingRef} tabIndex={-1} style={styles.stepHeading}>
              Payment Method
            </h2>
            {errorSummary}

            <fieldset style={styles.fieldset}>
              <legend style={styles.visuallyHidden}>Choose a payment method</legend>
              {PAYMENT_METHODS.map((option) => {
                const selected = paymentMethod === option.id;
                return (
                  <label
                    key={option.id}
                    style={{
                      ...styles.radioCard,
                      borderColor: selected ? COLORS.primary : 'rgba(118, 86, 165, 0.3)',
                      boxShadow: selected ? `0 0 0 2px ${COLORS.primary}` : 'none',
                      backgroundColor: selected ? COLORS.lavenderBg : COLORS.white,
                    }}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={option.id}
                      checked={selected}
                      onChange={() => {
                        setPaymentMethod(option.id);
                        setSummaryErrors([]);
                      }}
                      style={styles.radio}
                    />
                    <span aria-hidden="true" style={{ fontSize: 22 }}>
                      {option.emoji}
                    </span>
                    <span style={{ flex: 1 }}>
                      <span style={{ display: 'block', fontWeight: 700 }}>{option.label}</span>
                      <span style={{ fontSize: 13, color: COLORS.mutedText }}>{option.detail}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {paymentMethod === 'card' && (
              <div style={{ ...styles.card, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field id="cardName" label="Name on card" error={cardErrors.cardName}>
                  <input
                    id="cardName"
                    type="text"
                    value={card.cardName}
                    placeholder="SARA AHMED"
                    autoComplete="cc-name"
                    autoCapitalize="characters"
                    aria-invalid={cardErrors.cardName ? true : undefined}
                    aria-describedby={describedBy(cardErrors.cardName && 'cardName-error')}
                    onChange={(event) => changeCard('cardName', event.target.value)}
                    onFocus={() => setFocusedId('cardName')}
                    onBlur={() => blurCard('cardName')}
                    style={inputStyle('cardName', Boolean(cardErrors.cardName))}
                  />
                </Field>

                <Field id="cardNumber" label="Card number" error={cardErrors.cardNumber}>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="cardNumber"
                      type="text"
                      value={card.cardNumber}
                      placeholder="1234 5678 9012 3456"
                      autoComplete="cc-number"
                      inputMode="numeric"
                      maxLength={23}
                      aria-invalid={cardErrors.cardNumber ? true : undefined}
                      aria-describedby={describedBy(cardErrors.cardNumber && 'cardNumber-error')}
                      onChange={(event) => changeCard('cardNumber', event.target.value)}
                      onFocus={() => setFocusedId('cardNumber')}
                      onBlur={() => blurCard('cardNumber')}
                      style={{ ...inputStyle('cardNumber', Boolean(cardErrors.cardNumber)), paddingRight: 110 }}
                    />
                    {digitsOnly(card.cardNumber).length > 0 && (
                      <span aria-live="polite" style={styles.brandBadge}>
                        {detectCardBrand(card.cardNumber)}
                      </span>
                    )}
                  </div>
                </Field>

                <div style={styles.twoColumns}>
                  <Field id="cardExpiry" label="Expiry (MM/YY)" error={cardErrors.cardExpiry}>
                    <input
                      id="cardExpiry"
                      type="text"
                      value={card.cardExpiry}
                      placeholder="08/28"
                      autoComplete="cc-exp"
                      inputMode="numeric"
                      maxLength={5}
                      aria-invalid={cardErrors.cardExpiry ? true : undefined}
                      aria-describedby={describedBy(cardErrors.cardExpiry && 'cardExpiry-error')}
                      onChange={(event) => changeCard('cardExpiry', event.target.value)}
                      onFocus={() => setFocusedId('cardExpiry')}
                      onBlur={() => blurCard('cardExpiry')}
                      style={inputStyle('cardExpiry', Boolean(cardErrors.cardExpiry))}
                    />
                  </Field>
                  <Field id="cardCvv" label="CVV" error={cardErrors.cardCvv}>
                    <input
                      id="cardCvv"
                      type="password"
                      value={card.cardCvv}
                      placeholder="123"
                      autoComplete="cc-csc"
                      inputMode="numeric"
                      maxLength={4}
                      aria-invalid={cardErrors.cardCvv ? true : undefined}
                      aria-describedby={describedBy(cardErrors.cardCvv && 'cardCvv-error')}
                      onChange={(event) => changeCard('cardCvv', event.target.value)}
                      onFocus={() => setFocusedId('cardCvv')}
                      onBlur={() => blurCard('cardCvv')}
                      style={inputStyle('cardCvv', Boolean(cardErrors.cardCvv))}
                    />
                  </Field>
                </div>

                <p style={{ ...styles.hint, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <LockIcon />
                  Your card details are only used for this order and are never saved.
                </p>
              </div>
            )}

            {paymentMethod === 'apple-pay' && (
              <p style={styles.infoNote}>You’ll confirm the payment with Apple Pay when you place the order.</p>
            )}

            {paymentMethod === 'cash' && (
              <p style={styles.infoNote}>
                Please have {formatPrice(totals.total)} ready when the courier arrives. Exact change helps.
              </p>
            )}

            {totalsCard}

            <button type="submit" style={{ ...styles.primaryButton, width: '100%' }}>
              Continue to Review →
            </button>
          </form>
        )}

        {/* ---------- Step 3: Review ---------- */}
        {step === 2 && (
          <div style={styles.form}>
            <h2 ref={stepHeadingRef} tabIndex={-1} style={styles.stepHeading}>
              Review your order
            </h2>

            <section aria-labelledby="review-items-title" style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 id="review-items-title" style={styles.cardTitle}>
                  Your Order ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
                </h3>
                <button type="button" onClick={onBack} disabled={placing} style={styles.editButton}>
                  Edit cart
                </button>
              </div>
              <ul style={styles.itemList}>
                {lines.map(({ item, gift }) => (
                  <li key={item.giftId} style={styles.itemRow}>
                    <div style={{ width: 64, flexShrink: 0 }}>
                      <GiftImage gift={gift} height={64} borderRadius={12} showBadge={false} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 700 }}>{gift.name}</p>
                      <p style={styles.itemMeta}>
                        {item.quantity} × {formatPrice(gift.price)}
                      </p>
                      {item.giftWrap && (
                        <p style={styles.itemMeta}>
                          <span aria-hidden="true">🎀 </span>Gift wrap +{formatPrice(GIFT_WRAP_PRICE)} each
                        </p>
                      )}
                      {item.giftNote.length > 0 && (
                        <p style={{ ...styles.itemMeta, fontStyle: 'italic', wordBreak: 'break-word' }}>
                          <span aria-hidden="true">✍️ </span>“{item.giftNote}”
                        </p>
                      )}
                    </div>
                    <span style={styles.itemTotal}>{formatPrice(getLineTotal(item, gift))}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="review-delivery-title" style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 id="review-delivery-title" style={styles.cardTitle}>
                  Delivery Address
                </h3>
                <button type="button" onClick={() => goToStep(0)} disabled={placing} style={styles.editButton}>
                  Change
                </button>
              </div>
              <p style={styles.reviewLine}>
                <strong>{shipping.recipientName.trim()}</strong>
              </p>
              <p style={styles.reviewLine}>{shipping.phone}</p>
              <p style={styles.reviewLine}>
                {shipping.address.trim()}, {shipping.city}
                {shipping.postalCode.trim() ? ` ${shipping.postalCode.trim()}` : ''}
              </p>
              <p style={styles.reviewLine}>
                <span style={{ color: COLORS.mutedText }}>Delivery time:</span> {getDeliveryWindowLabel(deliveryWindow)}
              </p>
              {shipping.notes.trim().length > 0 && (
                <p style={{ ...styles.reviewLine, wordBreak: 'break-word' }}>
                  <span style={{ color: COLORS.mutedText }}>Notes:</span> {shipping.notes.trim()}
                </p>
              )}
            </section>

            <section aria-labelledby="review-payment-title" style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 id="review-payment-title" style={styles.cardTitle}>
                  Payment Method
                </h3>
                <button type="button" onClick={() => goToStep(1)} disabled={placing} style={styles.editButton}>
                  Change
                </button>
              </div>
              <p style={styles.reviewLine}>{getPaymentLabel(buildPayment())}</p>
            </section>

            {totalsCard}

            <button
              type="button"
              onClick={placeOrder}
              disabled={placing}
              aria-busy={placing}
              style={{
                ...styles.primaryButton,
                width: '100%',
                backgroundColor: placing ? COLORS.disabled : COLORS.primary,
                cursor: placing ? 'wait' : 'pointer',
              }}
            >
              {placing ? 'Placing your order…' : `Place Order · ${formatPrice(totals.total)}`}
            </button>
            <p style={{ ...styles.hint, textAlign: 'center' }}>Demo checkout: no real payment is taken.</p>
          </div>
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
    paddingBottom: 48,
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
    gap: 4,
    minHeight: 60,
    paddingTop: 8,
    marginLeft: -10,
  },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    borderRadius: 12,
    background: 'transparent',
    cursor: 'pointer',
    padding: 0,
  },
  title: {
    margin: '10px 0 0',
    fontSize: 26,
    fontWeight: 800,
    outline: 'none',
  },
  subtitle: {
    margin: '2px 0 0',
    fontSize: 16,
    color: COLORS.ink,
  },
  stepper: {
    listStyle: 'none',
    margin: '20px 0 8px',
    padding: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
  },
  stepItem: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
  },
  stepLine: {
    position: 'absolute',
    top: 22,
    right: 'calc(50% + 26px)',
    width: 'calc(100% - 52px)',
    height: 2,
  },
  stepButton: {
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: 0,
    border: 'none',
    background: 'transparent',
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    cursor: 'pointer',
  },
  stepCircle: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    border: '2px solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    marginTop: 12,
  },
  stepHeading: {
    margin: 0,
    fontSize: 18,
    fontWeight: 700,
    outline: 'none',
  },
  label: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: COLORS.ink,
  },
  optional: {
    fontWeight: 500,
    color: COLORS.mutedText,
  },
  input: {
    width: '100%',
    minHeight: 52,
    boxSizing: 'border-box',
    padding: '12px 14px',
    fontSize: 16,
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    border: '1.5px solid',
    borderRadius: 12,
    outline: 'none',
    transition: 'box-shadow 120ms ease, border-color 120ms ease',
  },
  hint: {
    margin: 0,
    fontSize: 13,
    color: COLORS.mutedText,
    lineHeight: 1.4,
  },
  errorText: {
    display: 'flex',
    gap: 6,
    margin: 0,
    fontSize: 13,
    fontWeight: 500,
    color: COLORS.errorText,
    lineHeight: 1.4,
  },
  summaryBox: {
    display: 'flex',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    border: `1.5px solid ${COLORS.errorBorder}`,
    color: COLORS.errorText,
    fontSize: 14,
    fontWeight: 600,
  },
  summaryLink: {
    minHeight: MIN_TOUCH,
    padding: '0 8px',
    border: 'none',
    background: 'transparent',
    color: COLORS.errorText,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  twoColumns: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: 12,
  },
  windowGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 10,
    marginTop: 8,
  },
  fieldset: {
    margin: 0,
    padding: 0,
    border: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  radioCard: {
    minHeight: 64,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 14px',
    borderRadius: 14,
    border: '1.5px solid',
    cursor: 'pointer',
  },
  radio: {
    width: 22,
    height: 22,
    margin: 0,
    flexShrink: 0,
    accentColor: COLORS.primary,
    cursor: 'pointer',
  },
  brandBadge: {
    position: 'absolute',
    right: 10,
    top: '50%',
    transform: 'translateY(-50%)',
    padding: '4px 10px',
    borderRadius: 8,
    backgroundColor: COLORS.lavenderBg,
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: 800,
  },
  infoNote: {
    margin: 0,
    padding: '12px 14px',
    borderRadius: 12,
    backgroundColor: COLORS.lavenderBg,
    fontSize: 14,
    lineHeight: 1.45,
  },
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.08)',
  },
  cardTitle: {
    margin: '0 0 8px',
    fontSize: 16,
    fontWeight: 700,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  editButton: {
    minHeight: MIN_TOUCH,
    padding: '0 14px',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.accent,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
  },
  itemList: {
    listStyle: 'none',
    margin: '4px 0 0',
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
  reviewLine: {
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
  grandTotalRow: {
    marginTop: 6,
    paddingTop: 10,
    borderTop: `1.5px solid ${COLORS.lavenderBg}`,
    fontSize: 18,
    fontWeight: 800,
  },
  primaryButton: {
    minHeight: 54,
    padding: '0 24px',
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
  visuallyHidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: 0,
  },
} satisfies Record<string, CSSProperties>;

