// src/data/giftCatalog.ts
// Product catalog for Gift Finder, taken from the product pages in
// "Giftfinderproject (2).pdf". Prices are in SAR.
//
// Images: put files in /public/images/ using the exact file names below.
// Until a file exists, <GiftImage /> shows the gift's fallbackEmoji tile and
// an "Image coming soon" badge automatically.

export type GiftCategory = 'Best Sellers' | 'New Arrivals' | 'Under 100 SAR';
export type GiftOccasion = 'Graduation' | 'Birthday' | 'Anniversary' | 'Wedding' | 'Other';
export type GiftRecipient = 'Female' | 'Male' | 'Kids';
export type GiftAgeGroup = '18-24' | '25-39' | '40 and over';

export interface Gift {
  id: string;
  name: string;
  price: number; // SAR
  rating: number; // 0–5
  reviewsCount: number;
  category: GiftCategory[];
  occasion: GiftOccasion[];
  recipient: GiftRecipient[];
  ageGroup: GiftAgeGroup[];
  description: string;
  reasons: string[]; // "Why is it a great gift?"
  image: string; // path under /public, e.g. /images/luxury-perfume.png
  fallbackEmoji: string; // shown when the image file isn't uploaded yet
}

export const GIFT_CATEGORIES: GiftCategory[] = ['Best Sellers', 'New Arrivals', 'Under 100 SAR'];
export const GIFT_OCCASIONS: GiftOccasion[] = ['Graduation', 'Birthday', 'Anniversary', 'Wedding', 'Other'];
export const GIFT_RECIPIENTS: GiftRecipient[] = ['Female', 'Male', 'Kids'];
export const GIFT_AGE_GROUPS: GiftAgeGroup[] = ['18-24', '25-39', '40 and over'];

export const UNDER_100_LIMIT = 100;

export const GIFT_CATALOG: Gift[] = [
  {
    id: 'luxury-perfume',
    name: 'Luxury Perfume',
    price: 320,
    rating: 4.8,
    reviewsCount: 256,
    category: ['Best Sellers'],
    occasion: ['Birthday', 'Anniversary', 'Wedding', 'Graduation'],
    recipient: ['Female'],
    ageGroup: ['18-24', '25-39', '40 and over'],
    description:
      'A classy and elegant perfume with a long-lasting scent, perfect as a gift for special occasions.',
    reasons: [
      'Elegant and practical',
      'Suitable for birthdays and special events',
      'A popular and loved choice',
    ],
    image: 'https://images.unsplash.com/photo-1709662217659-c7966220219f?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200',
    fallbackEmoji: '🌸',
  },
  {
    id: 'teddy-bear',
    name: 'Teddy Bear',
    price: 47,
    rating: 4.8,
    reviewsCount: 312,
    category: ['Best Sellers', 'Under 100 SAR'],
    occasion: ['Birthday', 'Anniversary', 'Other'],
    recipient: ['Female', 'Kids'],
    ageGroup: ['18-24', '25-39'],
    description: 'A soft and cuddly teddy bear, a perfect heartfelt gift for your loved ones.',
    reasons: [
      'Cute and comforting',
      'A classic gift for all ages',
      'Perfect for special occasions',
    ],
    image: 'https://images.rawpixel.com/image_800/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDI0LTAxL3Jhd3BpeGVsb2ZmaWNlMTVfcGhvdG9fb2ZfYV90ZWRkeWJlYXJfdG95c2luZ2xlX3BuZ19pc29sYXRlZF9vbl9kYjdiNDYwYS0yN2NlLTQzY2EtOWIxMC0wMzhhNTlhNTc5ZTVfMS5qcGc.jpg',
    fallbackEmoji: '🧸',
  },
  {
    id: 'cute-mug',
    name: 'Cute Mug',
    price: 45,
    rating: 4.8,
    reviewsCount: 245,
    category: ['New Arrivals', 'Under 100 SAR'],
    occasion: ['Birthday', 'Graduation', 'Other'],
    recipient: ['Female', 'Male'],
    ageGroup: ['18-24', '25-39', '40 and over'],
    description: 'A cute and stylish mug, perfect for coffee or tea lovers.',
    reasons: [
      'Practical and reusable',
      'A thoughtful gift for daily use',
      'Ideal for coffee and tea lovers',
    ],
    image: 'https://alamkari.com/cdn/shop/files/alamkari-india-ceramic-bunny-face-sculpted-mug-1153770256.jpg?v=1743669010',
    fallbackEmoji: '☕',
  },
  {
    id: 'rose-bouquet',
    name: 'Rose Bouquet',
    price: 80,
    rating: 4.9,
    reviewsCount: 186,
    category: ['Best Sellers', 'Under 100 SAR'],
    occasion: ['Anniversary', 'Birthday', 'Wedding'],
    recipient: ['Female'],
    ageGroup: ['18-24', '25-39', '40 and over'],
    description:
      'A beautiful bouquet of fresh pink roses, perfect for expressing love and appreciation.',
    reasons: [
      'A romantic and thoughtful gift',
      'Perfect for birthdays and anniversaries',
      'Beautiful and elegant presentation',
    ],
    image: 'https://cdn1.igp.com/f_auto%2Cq_auto%2Ct_pnopt20prodlp/products/p-bunch-of-15-pink-roses-4820-m.jpg',
    fallbackEmoji: '🌹',
  },
  {
    id: 'scented-candle',
    name: 'Scented Candle',
    price: 60,
    rating: 4.8,
    reviewsCount: 156,
    category: ['New Arrivals', 'Under 100 SAR'],
    occasion: ['Birthday', 'Wedding', 'Other'],
    recipient: ['Female'],
    ageGroup: ['25-39', '40 and over'],
    description:
      'A beautiful scented candle with a soft floral fragrance, perfect for creating a relaxing atmosphere.',
    reasons: [
      'Creates a warm and cozy atmosphere',
      'Elegant and beautiful design',
      'Perfect for relaxation and self-care',
    ],
    image: 'https://brooklyncandlestudio.com/cdn/shop/files/santa-fe-jar-candle-brooklyn-candle-studio-740438.jpg?crop=center&height=1200&v=1737013738&width=1200',
    fallbackEmoji: '🕯️',
  },
  {
    id: 'chocolate-box',
    name: 'Chocolate Box',
    price: 70,
    rating: 4.8,
    reviewsCount: 298,
    category: ['Best Sellers', 'Under 100 SAR'],
    occasion: ['Birthday', 'Anniversary', 'Graduation', 'Other'],
    recipient: ['Female', 'Male', 'Kids'],
    ageGroup: ['18-24', '25-39', '40 and over'],
    description:
      'A delicious assortment of premium chocolates, perfect for any special occasion.',
    reasons: [
      'A sweet and timeless gift',
      'Perfect for special occasions',
      'Beautiful gift box presentation',
    ],
    image: 'https://images.unsplash.com/photo-1687795097254-f019f9d7fd17?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200',
    fallbackEmoji: '🍫',
  },
  {
    id: 'butterfly-necklace',
    name: 'Butterfly Necklace',
    price: 115,
    rating: 4.8,
    reviewsCount: 220,
    category: ['New Arrivals'],
    occasion: ['Birthday', 'Anniversary', 'Graduation'],
    recipient: ['Female'],
    ageGroup: ['18-24', '25-39'],
    description:
      'A delicate and elegant butterfly necklace, perfect for adding a special touch to any outfit.',
    reasons: [
      'Elegant and feminine design',
      'A meaningful gift for someone special',
      'Perfect for birthdays and celebrations',
    ],
    image: 'https://shopstud.in/cdn/shop/files/O1CN014tcIir2AUrHABudUw__2213308878207-0-cib.jpg?v=1735485383&width=416',
    fallbackEmoji: '🦋',
  },
  {
    id: 'pink-handbag',
    name: 'Pink Handbag',
    price: 200,
    rating: 4.9,
    reviewsCount: 205,
    category: ['New Arrivals'],
    occasion: ['Birthday', 'Anniversary', 'Graduation'],
    recipient: ['Female'],
    ageGroup: ['25-39', '40 and over'],
    description: 'A stylish and elegant handbag, perfect for everyday use and special occasions.',
    reasons: [
      'Elegant and fashionable design',
      'Practical and easy to carry',
      'Perfect for someone special',
    ],
    image: 'https://static.wixstatic.com/media/ddd1cc_b0b2d46821a5467fb5feb5c80e5df577~mv2.png/v1/fit/w_500%2Ch_500%2Cq_90/file.png',
    fallbackEmoji: '👜',
  },
  {
    // The PDF shows Headphones (250 SAR) on the AI results screen but has no
    // product page for it, so rating, reviews, description and reasons below
    // are placeholders written to match the other products. Replace as needed.
    id: 'headphones',
    name: 'Headphones',
    price: 250,
    rating: 4.7,
    reviewsCount: 198,
    category: ['Best Sellers'],
    occasion: ['Graduation', 'Birthday'],
    recipient: ['Female', 'Male'],
    ageGroup: ['18-24', '25-39'],
    description:
      'Comfortable wireless headphones with rich, clear sound, perfect for music, study and travel.',
    reasons: [
      'Useful every day',
      'Great for students and music lovers',
      'A modern and popular choice',
    ],
    image: 'https://resource.myaiart.io/myaiart/generated/image/a886d73e66c84aac9bd7165d8a52b502.jpg',
    fallbackEmoji: '🎧',
  },
];

// ---------- Helpers ----------

export function formatPrice(price: number): string {
  return `${price.toLocaleString('en-US')} SAR`;
}

export function getGiftById(id: string): Gift | undefined {
  return GIFT_CATALOG.find((gift) => gift.id === id);
}

export function getGiftsByCategory(category: GiftCategory, catalog: Gift[] = GIFT_CATALOG): Gift[] {
  return catalog.filter((gift) => gift.category.includes(category));
}

export function searchGifts(query: string, catalog: Gift[] = GIFT_CATALOG): Gift[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) {
    return catalog;
  }
  return catalog.filter((gift) => {
    const haystack = [
      gift.name,
      gift.description,
      ...gift.category,
      ...gift.occasion,
      ...gift.recipient,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export interface GiftFilter {
  recipient?: GiftRecipient;
  occasion?: GiftOccasion;
  ageGroup?: GiftAgeGroup;
  minPrice?: number;
  maxPrice?: number;
}

/** Used by the AI Gift Finder (Part 2) to match the questionnaire answers. */
export function filterGifts(filter: GiftFilter, catalog: Gift[] = GIFT_CATALOG): Gift[] {
  return catalog.filter((gift) => {
    if (filter.recipient && !gift.recipient.includes(filter.recipient)) return false;
    if (filter.occasion && !gift.occasion.includes(filter.occasion)) return false;
    if (filter.ageGroup && !gift.ageGroup.includes(filter.ageGroup)) return false;
    if (typeof filter.minPrice === 'number' && gift.price < filter.minPrice) return false;
    if (typeof filter.maxPrice === 'number' && gift.price > filter.maxPrice) return false;
    return true;
  });
}

/**
 * Returns the names of gifts whose "Under 100 SAR" tag disagrees with their
 * price. Call it in a test or once at startup; an empty array means all good.
 */
export function findCatalogPriceTagMismatches(catalog: Gift[] = GIFT_CATALOG): string[] {
  return catalog
    .filter((gift) => gift.category.includes('Under 100 SAR') !== gift.price < UNDER_100_LIMIT)
    .map((gift) => gift.name);
}
