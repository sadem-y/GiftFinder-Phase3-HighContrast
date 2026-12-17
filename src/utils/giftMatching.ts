// src/utils/giftMatching.ts
// Scoring engine for the AI Gift Finder. Each gift earns points for matching
// the recipient, occasion, interests, age group and budget, and every point it
// earns becomes a plain-language "Why this gift fits" reason.

import { GIFT_CATALOG, formatPrice } from '../data/giftCatalog';
import type { Gift, GiftAgeGroup, GiftOccasion, GiftRecipient } from '../data/giftCatalog';
import { AGE_GROUP_LABELS, joinWithAnd } from './giftLabels';

// ---------- Interests ----------

export type GiftInterest = 'beauty' | 'fashion' | 'home' | 'sweets' | 'tech' | 'cute' | 'coffee' | 'romance';

export interface InterestOption {
  id: GiftInterest;
  label: string;
  emoji: string;
}

export const INTEREST_OPTIONS: InterestOption[] = [
  { id: 'beauty', label: 'Beauty & scents', emoji: '💄' },
  { id: 'fashion', label: 'Fashion & jewelry', emoji: '💎' },
  { id: 'home', label: 'Home & cozy', emoji: '🏡' },
  { id: 'sweets', label: 'Sweets & treats', emoji: '🍬' },
  { id: 'tech', label: 'Music & tech', emoji: '🎧' },
  { id: 'cute', label: 'Cute & cuddly', emoji: '🧸' },
  { id: 'coffee', label: 'Coffee & tea', emoji: '☕' },
  { id: 'romance', label: 'Romantic', emoji: '💐' },
];

// Interest tags per gift id (kept here so giftCatalog.ts stays unchanged).
const GIFT_INTERESTS: Record<string, GiftInterest[]> = {
  'luxury-perfume': ['beauty', 'fashion'],
  'teddy-bear': ['cute', 'romance'],
  'cute-mug': ['coffee', 'home', 'cute'],
  'rose-bouquet': ['romance', 'home'],
  'scented-candle': ['home', 'beauty'],
  'chocolate-box': ['sweets', 'romance'],
  'butterfly-necklace': ['fashion', 'romance'],
  'pink-handbag': ['fashion'],
  headphones: ['tech'],
};

export function getGiftInterests(giftId: string): GiftInterest[] {
  return GIFT_INTERESTS[giftId] ?? [];
}

export function getInterestLabel(id: GiftInterest): string {
  const option = INTEREST_OPTIONS.find((item) => item.id === id);
  return option ? option.label : id;
}

// ---------- Answers ----------

export const BUDGET_MIN = 0;
export const BUDGET_MAX = 1000;
export const BUDGET_STEP = 10;
export const MAX_INTERESTS = 3;

export interface FinderAnswers {
  recipient: GiftRecipient | null;
  ageGroup: GiftAgeGroup | null;
  occasion: GiftOccasion | null;
  interests: GiftInterest[];
  minBudget: number;
  maxBudget: number;
}

export const EMPTY_FINDER_ANSWERS: FinderAnswers = {
  recipient: null,
  ageGroup: null,
  occasion: null,
  interests: [],
  minBudget: BUDGET_MIN,
  maxBudget: BUDGET_MAX,
};

// ---------- Matching ----------

export interface MatchCriterion {
  label: string;
  earned: number;
  possible: number;
}

export interface GiftMatch {
  gift: Gift;
  /** 0–100, based only on the criteria the user answered. */
  score: number;
  reasons: string[];
  /** Visible point-by-point explanation of the match score. */
  breakdown: MatchCriterion[];
  /** Shown as a warning, e.g. when the gift is above the budget. */
  caution: string | null;
  aboveBudget: boolean;
}

export interface RecommendationResult {
  matches: GiftMatch[];
  /** True when nothing fit the budget, so the closest matches are shown instead. */
  relaxedBudget: boolean;
}

const WEIGHTS = {
  recipient: 30,
  occasion: 25,
  interests: 25,
  age: 10,
  budget: 10,
} as const;

const MIN_MATCH_SCORE = 50;

function recipientReason(recipient: GiftRecipient): string {
  if (recipient === 'Female') return 'A lovely pick for her';
  if (recipient === 'Male') return 'A great pick for him';
  return 'Kid-friendly and fun to unwrap';
}

function occasionReason(occasion: GiftOccasion): string {
  if (occasion === 'Other') return 'Versatile enough for any occasion';
  const article = occasion === 'Anniversary' ? 'an' : 'a';
  return `A thoughtful choice for ${article} ${occasion.toLowerCase()}`;
}

export function isWithinBudget(gift: Gift, minBudget: number, maxBudget: number): boolean {
  return gift.price >= minBudget && gift.price <= maxBudget;
}

/** Gifts for the chosen recipient that fit the budget (used for live hints). */
export function countGiftsInBudget(answers: FinderAnswers, catalog: Gift[] = GIFT_CATALOG): number {
  return catalog.filter(
    (gift) =>
      (answers.recipient === null || gift.recipient.includes(answers.recipient)) &&
      isWithinBudget(gift, answers.minBudget, answers.maxBudget),
  ).length;
}

export function scoreGift(gift: Gift, answers: FinderAnswers): GiftMatch {
  let earned = 0;
  let possible = 0;
  const reasons: string[] = [];
  const breakdown: MatchCriterion[] = [];

  const addCriterion = (label: string, points: number, maxPoints: number) => {
    earned += points;
    possible += maxPoints;
    breakdown.push({ label, earned: points, possible: maxPoints });
  };

  if (answers.recipient) {
    const matched = gift.recipient.includes(answers.recipient);
    addCriterion('Recipient', matched ? WEIGHTS.recipient : 0, WEIGHTS.recipient);
    if (matched) reasons.push(recipientReason(answers.recipient));
  }

  if (answers.occasion) {
    const matched = gift.occasion.includes(answers.occasion);
    addCriterion('Occasion', matched ? WEIGHTS.occasion : 0, WEIGHTS.occasion);
    if (matched) reasons.push(occasionReason(answers.occasion));
  }

  if (answers.interests.length > 0) {
    const giftInterests = getGiftInterests(gift.id);
    const matched = answers.interests.filter((interest) => giftInterests.includes(interest));
    const points = (WEIGHTS.interests * matched.length) / answers.interests.length;
    addCriterion('Interests', points, WEIGHTS.interests);
    if (matched.length > 0) {
      const labels = matched.map((interest) => getInterestLabel(interest).toLowerCase());
      reasons.push(`Matches their love of ${joinWithAnd(labels)}`);
    }
  }

  if (answers.ageGroup && answers.recipient !== 'Kids') {
    const matched = gift.ageGroup.includes(answers.ageGroup);
    addCriterion('Age group', matched ? WEIGHTS.age : 0, WEIGHTS.age);
    if (matched) reasons.push(`Popular with the ${AGE_GROUP_LABELS[answers.ageGroup]} age group`);
  }

  const aboveBudget = gift.price > answers.maxBudget;
  if (isWithinBudget(gift, answers.minBudget, answers.maxBudget)) {
    addCriterion('Budget', WEIGHTS.budget, WEIGHTS.budget);
    reasons.push(`Fits your budget at ${formatPrice(gift.price)}`);
  } else if (gift.price < answers.minBudget) {
    addCriterion('Budget', WEIGHTS.budget / 2, WEIGHTS.budget);
    reasons.push(`Comes in under your budget at ${formatPrice(gift.price)}`);
  } else {
    addCriterion('Budget', 0, WEIGHTS.budget);
  }

  const caution = aboveBudget ? `A little above your budget at ${formatPrice(gift.price)}` : null;

  if (gift.rating >= 4.8) {
    reasons.push(`Loved by shoppers: ${gift.rating.toFixed(1)}★ from ${gift.reviewsCount} reviews`);
  }

  const score = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  return { gift, score, reasons, breakdown, caution, aboveBudget };
}

function compareMatches(a: GiftMatch, b: GiftMatch): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.gift.rating !== a.gift.rating) return b.gift.rating - a.gift.rating;
  return b.gift.reviewsCount - a.gift.reviewsCount;
}

/**
 * Returns the best matches for the answers. Gifts for a different recipient
 * are never suggested. If nothing fits the budget, the closest matches are
 * returned with relaxedBudget = true so the UI can say so.
 */
export function recommendGifts(
  answers: FinderAnswers,
  catalog: Gift[] = GIFT_CATALOG,
  limit = 4,
): RecommendationResult {
  const forRecipient = catalog.filter(
    (gift) => answers.recipient === null || gift.recipient.includes(answers.recipient),
  );

  const affordable = forRecipient
    .filter((gift) => gift.price <= answers.maxBudget)
    .map((gift) => scoreGift(gift, answers))
    .filter((match) => match.score >= MIN_MATCH_SCORE)
    .sort(compareMatches);

  if (affordable.length > 0) {
    return { matches: affordable.slice(0, limit), relaxedBudget: false };
  }

  const closest = forRecipient
    .map((gift) => scoreGift(gift, answers))
    .sort(compareMatches)
    .slice(0, limit);

  return { matches: closest, relaxedBudget: true };
}