// src/utils/checkoutValidation.ts
// Validation and input formatting for the checkout form (delivery details and
// card payment). Every validator returns an error message, or undefined if OK.

export const SAUDI_CITIES = [
  'Riyadh',
  'Jeddah',
  'Mecca',
  'Medina',
  'Dammam',
  'Khobar',
  'Dhahran',
  'Taif',
  'Tabuk',
  'Abha',
  'Buraidah',
  'Hail',
  'Jazan',
  'Najran',
] as const;

export const DELIVERY_NOTES_MAX_LENGTH = 200;

export type ShippingField = 'recipientName' | 'phone' | 'city' | 'address' | 'postalCode' | 'notes';
export type CardField = 'cardName' | 'cardNumber' | 'cardExpiry' | 'cardCvv';

export type ShippingErrors = Partial<Record<ShippingField, string>>;
export type CardErrors = Partial<Record<CardField, string>>;

export interface ShippingFormValues {
  recipientName: string;
  phone: string;
  city: string;
  address: string;
  postalCode: string;
  notes: string;
}

export interface CardFormValues {
  cardName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
}

export const SHIPPING_FIELD_LABELS: Record<ShippingField, string> = {
  recipientName: 'Recipient name',
  phone: 'Phone number',
  city: 'City',
  address: 'Address',
  postalCode: 'Postal code',
  notes: 'Delivery notes',
};

export const CARD_FIELD_LABELS: Record<CardField, string> = {
  cardName: 'Name on card',
  cardNumber: 'Card number',
  cardExpiry: 'Expiry date',
  cardCvv: 'Security code (CVV)',
};

// ---------- Delivery details ----------

export function validateRecipientName(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter the recipient’s name.';
  if (trimmed.length < 2) return 'The name must be at least 2 characters.';
  if (/\d/.test(trimmed)) return 'The name can’t contain numbers.';
  return undefined;
}

/**
 * Accepts 05XXXXXXXX, 5XXXXXXXX, +9665XXXXXXXX or 009665XXXXXXXX (spaces and
 * dashes allowed) and returns +9665XXXXXXXX, or null if it isn't a Saudi mobile.
 */
export function normalizeSaudiPhone(value: string): string | null {
  const digits = value.replace(/[\s\-()]/g, '');
  let local: string | null = null;
  if (/^05\d{8}$/.test(digits)) local = digits.slice(1);
  else if (/^5\d{8}$/.test(digits)) local = digits;
  else if (/^\+9665\d{8}$/.test(digits)) local = digits.slice(4);
  else if (/^009665\d{8}$/.test(digits)) local = digits.slice(5);
  else if (/^9665\d{8}$/.test(digits)) local = digits.slice(3);
  return local ? `+966${local}` : null;
}

/** +966512345678 → "+966 51 234 5678" */
export function formatSaudiPhone(normalized: string): string {
  const local = normalized.replace('+966', '');
  return `+966 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
}

export function validatePhone(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter a phone number so the courier can reach the recipient.';
  if (/[a-z]/i.test(trimmed)) return 'Phone numbers can only contain digits.';
  if (normalizeSaudiPhone(trimmed) === null) return 'Enter a Saudi mobile number, like 05X XXX XXXX.';
  return undefined;
}

export function validateCity(value: string): string | undefined {
  if (value.trim().length === 0) return 'Please choose a city.';
  if (!(SAUDI_CITIES as readonly string[]).includes(value)) return 'Please choose a city from the list.';
  return undefined;
}

export function validateAddress(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter the delivery address.';
  if (trimmed.length < 8) return 'Please add more detail, like the street and district.';
  return undefined;
}

export function validatePostalCode(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  if (!/^\d{5}$/.test(trimmed)) return 'Saudi postal codes are 5 digits, like 12345.';
  return undefined;
}

export function validateNotes(value: string): string | undefined {
  if (value.length > DELIVERY_NOTES_MAX_LENGTH) {
    return `Please keep notes under ${DELIVERY_NOTES_MAX_LENGTH} characters.`;
  }
  return undefined;
}

export function validateShippingField(field: ShippingField, values: ShippingFormValues): string | undefined {
  if (field === 'recipientName') return validateRecipientName(values.recipientName);
  if (field === 'phone') return validatePhone(values.phone);
  if (field === 'city') return validateCity(values.city);
  if (field === 'address') return validateAddress(values.address);
  if (field === 'postalCode') return validatePostalCode(values.postalCode);
  return validateNotes(values.notes);
}

export const SHIPPING_FIELDS: ShippingField[] = ['recipientName', 'phone', 'city', 'address', 'postalCode', 'notes'];

export function validateShipping(values: ShippingFormValues): ShippingErrors {
  const errors: ShippingErrors = {};
  SHIPPING_FIELDS.forEach((field) => {
    const message = validateShippingField(field, values);
    if (message) errors[field] = message;
  });
  return errors;
}

// ---------- Card payment ----------

export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'Card';

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = digitsOnly(cardNumber);
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

/** Standard Luhn checksum used by all major card networks. */
export function passesLuhn(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits.charAt(i));
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

/** "4242424242424242" → "4242 4242 4242 4242" (Amex: 4-6-5). */
export function formatCardNumber(value: string): string {
  const digits = digitsOnly(value).slice(0, 19);
  if (detectCardBrand(digits) === 'Amex') {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)].filter(Boolean).join(' ');
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** "1228" → "12/28" while typing. */
export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCardName(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter the name shown on the card.';
  if (/\d/.test(trimmed)) return 'The name on the card can’t contain numbers.';
  return undefined;
}

export function validateCardNumber(value: string): string | undefined {
  const digits = digitsOnly(value);
  if (digits.length === 0) return 'Please enter your card number.';
  if (digits.length < 13 || digits.length > 19) return 'Card numbers are 13 to 19 digits long.';
  if (!passesLuhn(digits)) return 'This card number doesn’t look right. Please check it.';
  return undefined;
}

export function validateCardExpiry(value: string, now: Date = new Date()): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter the expiry date.';
  const match = /^(\d{2})\/(\d{2})$/.exec(trimmed);
  if (!match) return 'Use the format MM/YY, like 08/28.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'The month must be between 01 and 12.';
  const endOfExpiryMonth = new Date(year, month, 1);
  if (endOfExpiryMonth <= now) return 'This card has expired.';
  if (year > now.getFullYear() + 20) return 'Please check the expiry year.';
  return undefined;
}

export function validateCardCvv(value: string, cardNumber: string): string | undefined {
  const digits = digitsOnly(value);
  const expected = detectCardBrand(cardNumber) === 'Amex' ? 4 : 3;
  if (digits.length === 0) return 'Please enter the security code.';
  if (digits.length !== expected) return `The security code is ${expected} digits.`;
  return undefined;
}

export function validateCardField(field: CardField, values: CardFormValues, now: Date = new Date()): string | undefined {
  if (field === 'cardName') return validateCardName(values.cardName);
  if (field === 'cardNumber') return validateCardNumber(values.cardNumber);
  if (field === 'cardExpiry') return validateCardExpiry(values.cardExpiry, now);
  return validateCardCvv(values.cardCvv, values.cardNumber);
}

export const CARD_FIELDS: CardField[] = ['cardName', 'cardNumber', 'cardExpiry', 'cardCvv'];

export function validateCard(values: CardFormValues, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {};
  CARD_FIELDS.forEach((field) => {
    const message = validateCardField(field, values, now);
    if (message) errors[field] = message;
  });
  return errors;
}