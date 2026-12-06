// src/utils/giftLabels.ts
// Display labels and emoji for the catalog's recipient, occasion and age values.

import type { GiftAgeGroup, GiftCategory, GiftOccasion, GiftRecipient } from '../data/giftCatalog';

export const RECIPIENT_LABELS: Record<GiftRecipient, string> = {
  Female: 'For Her',
  Male: 'For Him',
  Kids: 'Kids',
};

export const RECIPIENT_EMOJI: Record<GiftRecipient, string> = {
  Female: '👗',
  Male: '👔',
  Kids: '🧸',
};

export const OCCASION_EMOJI: Record<GiftOccasion, string> = {
  Graduation: '🎓',
  Birthday: '🎂',
  Anniversary: '💞',
  Wedding: '💍',
  Other: '✨',
};

export const CATEGORY_EMOJI: Record<GiftCategory, string> = {
  'Best Sellers': '🔥',
  'New Arrivals': '⭐',
  'Under 100 SAR': '🏷️',
};

export const AGE_GROUP_LABELS: Record<GiftAgeGroup, string> = {
  '18-24': '18 – 24',
  '25-39': '25 – 39',
  '40 and over': '40 and over',
};

/** "Sara Ahmed" → "SA" */
export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** ["a"] → "a", ["a","b"] → "a and b", ["a","b","c"] → "a, b and c" */
export function joinWithAnd(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}