// src/utils/orders.ts
// Order model and helpers. An Order is a snapshot: it copies names and prices
// at the time of purchase, so later catalog changes never alter past orders.

import { GIFT_CATALOG } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';
import { getCartTotals, getLineTotal } from './cart';
import type { CartItem } from './cart';

export type PaymentMethod = 'card' | 'apple-pay' | 'cash';
export type DeliveryWindow = 'asap' | 'morning' | 'afternoon' | 'evening';

export interface DeliveryWindowOption {
  id: DeliveryWindow;
  label: string;
  detail: string;
}

export const DELIVERY_WINDOWS: DeliveryWindowOption[] = [
  { id: 'asap', label: 'As soon as possible', detail: 'Same day if ordered before 2 pm' },
  { id: 'morning', label: 'Morning', detail: '9 am – 12 pm' },
  { id: 'afternoon', label: 'Afternoon', detail: '12 pm – 5 pm' },
  { id: 'evening', label: 'Evening', detail: '5 pm – 9 pm' },
];

export interface PaymentMethodOption {
  id: PaymentMethod;
  label: string;
  detail: string;
  emoji: string;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  { id: 'card', label: 'Credit / Debit Card', detail: 'Visa, Mastercard, Amex', emoji: '💳' },
  { id: 'apple-pay', label: 'Apple Pay', detail: 'Confirm with Face ID or Touch ID', emoji: '📱' },
  { id: 'cash', label: 'Cash on Delivery', detail: 'Pay the courier when the gift arrives', emoji: '💵' },
];

export interface DeliveryDetails {
  recipientName: string;
  /** Normalized, e.g. +966512345678 */
  phone: string;
  city: string;
  address: string;
  postalCode: string;
  notes: string;
  deliveryWindow: DeliveryWindow;
}

export interface PaymentSummary {
  method: PaymentMethod;
  /** Only for cards. The full card number is never stored. */
  cardBrand: string | null;
  cardLast4: string | null;
}

export interface OrderLine {
  giftId: string;
  name: string;
  image: string;
  fallbackEmoji: string;
  unitPrice: number;
  quantity: number;
  giftWrap: boolean;
  giftNote: string;
  lineTotal: number;
}

export interface Order {
  orderNumber: string;
  createdAt: string; // ISO date
  lines: OrderLine[];
  delivery: DeliveryDetails;
  payment: PaymentSummary;
  itemCount: number;
  subtotal: number;
  giftWrapTotal: number;
  deliveryFee: number;
  total: number;
}

function randomSixDigits(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return String(100000 + (buffer[0] % 900000));
  }
  return String(100000 + Math.floor(Math.random() * 900000));
}

/** "GF" + 6 digits, e.g. GF483920, never repeating an existing number. */
export function generateOrderNumber(existingNumbers: string[] = []): string {
  let candidate = `GF${randomSixDigits()}`;
  while (existingNumbers.includes(candidate)) {
    candidate = `GF${randomSixDigits()}`;
  }
  return candidate;
}

export function getPaymentLabel(payment: PaymentSummary): string {
  if (payment.method === 'card') {
    return payment.cardLast4 ? `${payment.cardBrand ?? 'Card'} •••• ${payment.cardLast4}` : 'Card';
  }
  if (payment.method === 'apple-pay') return 'Apple Pay';
  return 'Cash on Delivery';
}

export function getDeliveryWindowLabel(id: DeliveryWindow): string {
  const option = DELIVERY_WINDOWS.find((item) => item.id === id);
  return option ? `${option.label} (${option.detail})` : id;
}

export interface CreateOrderOptions {
  catalog?: Gift[];
  now?: Date;
  existingNumbers?: string[];
}

export function createOrder(
  cart: CartItem[],
  delivery: DeliveryDetails,
  payment: PaymentSummary,
  options: CreateOrderOptions = {},
): Order {
  const catalog = options.catalog ?? GIFT_CATALOG;
  const now = options.now ?? new Date();

  const lines: OrderLine[] = [];
  cart.forEach((item) => {
    const gift = catalog.find((candidate) => candidate.id === item.giftId);
    if (!gift) return;
    lines.push({
      giftId: gift.id,
      name: gift.name,
      image: gift.image,
      fallbackEmoji: gift.fallbackEmoji,
      unitPrice: gift.price,
      quantity: item.quantity,
      giftWrap: item.giftWrap,
      giftNote: item.giftNote,
      lineTotal: getLineTotal(item, gift),
    });
  });

  const totals = getCartTotals(cart, catalog);

  return {
    orderNumber: generateOrderNumber(options.existingNumbers ?? []),
    createdAt: now.toISOString(),
    lines,
    delivery,
    payment,
    itemCount: totals.itemCount,
    subtotal: totals.subtotal,
    giftWrapTotal: totals.giftWrapTotal,
    deliveryFee: totals.delivery,
    total: totals.total,
  };
}

/** "Fri, 27 Nov 2026, 1:36 am" */
export function formatOrderDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Expected delivery day: today for ASAP orders before 2 pm, otherwise tomorrow. */
export function getEstimatedDelivery(isoDate: string, deliveryWindow: DeliveryWindow): string {
  const placed = new Date(isoDate);
  if (Number.isNaN(placed.getTime())) return '';
  const sameDay = deliveryWindow === 'asap' && placed.getHours() < 14;
  const day = new Date(placed);
  if (!sameDay) day.setDate(day.getDate() + 1);
  const dayLabel = sameDay
    ? 'Today'
    : day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const option = DELIVERY_WINDOWS.find((item) => item.id === deliveryWindow);
  if (!option || option.id === 'asap') return dayLabel;
  return `${dayLabel}, ${option.detail}`;
}

export function isOrderArray(value: unknown): value is Order[] {
  return (
    Array.isArray(value) &&
    value.every(
      (order) =>
        typeof order === 'object' &&
        order !== null &&
        typeof (order as Order).orderNumber === 'string' &&
        typeof (order as Order).createdAt === 'string' &&
        Array.isArray((order as Order).lines) &&
        typeof (order as Order).total === 'number' &&
        typeof (order as Order).delivery === 'object' &&
        typeof (order as Order).payment === 'object',
    )
  );
}

export function isDeliveryDetails(value: unknown): value is DeliveryDetails | null {
  if (value === null) return true;
  if (typeof value !== 'object') return false;
  const details = value as DeliveryDetails;
  return (
    typeof details.recipientName === 'string' &&
    typeof details.phone === 'string' &&
    typeof details.city === 'string' &&
    typeof details.address === 'string' &&
    typeof details.postalCode === 'string' &&
    typeof details.notes === 'string' &&
    typeof details.deliveryWindow === 'string'
  );
}