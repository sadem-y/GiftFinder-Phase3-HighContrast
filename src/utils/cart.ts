// src/utils/cart.ts
// Pure cart helpers. Every function returns a new array (safe for React state).

import { GIFT_CATALOG } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';

export const GIFT_WRAP_PRICE = 10; // SAR per item
export const DELIVERY_FEE = 15; // SAR per order (from the PDF checkout)
export const MAX_QUANTITY = 10;
export const GIFT_NOTE_MAX_LENGTH = 150;

export interface CartItem {
  giftId: string;
  quantity: number;
  giftWrap: boolean;
  giftNote: string;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  giftWrapTotal: number;
  delivery: number;
  total: number;
}

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));
}

export function findCartItem(cart: CartItem[], giftId: string): CartItem | undefined {
  return cart.find((item) => item.giftId === giftId);
}

/** Quick add from a card: +1 to an existing line, or a new plain line. */
export function addGiftToCart(cart: CartItem[], giftId: string, quantity = 1): CartItem[] {
  const existing = findCartItem(cart, giftId);
  if (existing) {
    return cart.map((item) =>
      item.giftId === giftId ? { ...item, quantity: clampQuantity(item.quantity + quantity) } : item,
    );
  }
  return [...cart, { giftId, quantity: clampQuantity(quantity), giftWrap: false, giftNote: '' }];
}

/** From the details page: replace the line with exactly these options. */
export function upsertCartItem(cart: CartItem[], next: CartItem): CartItem[] {
  const cleaned: CartItem = {
    giftId: next.giftId,
    quantity: clampQuantity(next.quantity),
    giftWrap: next.giftWrap,
    giftNote: next.giftNote.trim().slice(0, GIFT_NOTE_MAX_LENGTH),
  };
  if (findCartItem(cart, next.giftId)) {
    return cart.map((item) => (item.giftId === next.giftId ? cleaned : item));
  }
  return [...cart, cleaned];
}

export function updateCartItem(
  cart: CartItem[],
  giftId: string,
  changes: Partial<Omit<CartItem, 'giftId'>>,
): CartItem[] {
  return cart.map((item) => {
    if (item.giftId !== giftId) return item;
    const merged = { ...item, ...changes };
    return { ...merged, quantity: clampQuantity(merged.quantity) };
  });
}

export function removeCartItem(cart: CartItem[], giftId: string): CartItem[] {
  return cart.filter((item) => item.giftId !== giftId);
}

/** Puts a removed line back where it was (used by Undo). */
export function insertCartItemAt(cart: CartItem[], item: CartItem, index: number): CartItem[] {
  const withoutDuplicate = removeCartItem(cart, item.giftId);
  const safeIndex = Math.max(0, Math.min(index, withoutDuplicate.length));
  return [...withoutDuplicate.slice(0, safeIndex), item, ...withoutDuplicate.slice(safeIndex)];
}

export function getCartCount(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getLineTotal(item: CartItem, gift: Gift): number {
  return (gift.price + (item.giftWrap ? GIFT_WRAP_PRICE : 0)) * item.quantity;
}

export function getCartTotals(cart: CartItem[], catalog: Gift[] = GIFT_CATALOG): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  let giftWrapTotal = 0;

  cart.forEach((item) => {
    const gift = catalog.find((candidate) => candidate.id === item.giftId);
    if (!gift) return;
    itemCount += item.quantity;
    subtotal += gift.price * item.quantity;
    if (item.giftWrap) giftWrapTotal += GIFT_WRAP_PRICE * item.quantity;
  });

  const delivery = itemCount > 0 ? DELIVERY_FEE : 0;
  return { itemCount, subtotal, giftWrapTotal, delivery, total: subtotal + giftWrapTotal + delivery };
}

export function isCartItemArray(value: unknown): value is CartItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CartItem).giftId === 'string' &&
        typeof (item as CartItem).quantity === 'number' &&
        typeof (item as CartItem).giftWrap === 'boolean' &&
        typeof (item as CartItem).giftNote === 'string',
    )
  );
}