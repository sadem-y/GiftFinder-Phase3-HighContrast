// src/pages/HomeView.tsx
// Home / Browse: greeting, search, AI Gift Finder banner, quick filter pills
// (category, occasion, recipient, budget) and a responsive grid of gift cards.

import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftLogo from '../components/GiftLogo';
import GiftCard from '../components/GiftCard';
import ChoiceChip from '../components/ChoiceChip';
import { GIFT_CATALOG, GIFT_CATEGORIES, GIFT_OCCASIONS, GIFT_RECIPIENTS, searchGifts } from '../data/giftCatalog';
import type { Gift, GiftCategory, GiftOccasion, GiftRecipient } from '../data/giftCatalog';
import { CATEGORY_EMOJI, OCCASION_EMOJI, RECIPIENT_LABELS, getInitials } from '../utils/giftLabels';

type BudgetFilter = 'under-100' | '100-200' | 'over-200';

interface BudgetOption {
  id: BudgetFilter;
  label: string;
  matches: (price: number) => boolean;
}

const BUDGET_OPTIONS: BudgetOption[] = [
  { id: 'under-100', label: 'Under 100 SAR', matches: (price) => price < 100 },
  { id: '100-200', label: '100 – 200 SAR', matches: (price) => price >= 100 && price <= 200 },
  { id: 'over-200', label: 'Over 200 SAR', matches: (price) => price > 200 },
];

// "Under 100 SAR" is already a budget pill, so the category row skips it.
const CATEGORY_PILLS: GiftCategory[] = GIFT_CATEGORIES.filter((category) => category !== 'Under 100 SAR');

export interface HomeViewProps {
  userName: string;
  favoriteIds: string[];
  onToggleFavorite: (giftId: string) => void;
  onOpenGift: (gift: Gift) => void;
  onAddToCart: (gift: Gift) => void;
  onOpenFinder: () => void;
  gifts?: Gift[];
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke={COLORS.primary} strokeWidth="2.2" />
      <path d="m16.5 16.5 4 4" stroke={COLORS.primary} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="giftfinder-filter-card" style={styles.filterCard}>
      <p id={id} style={styles.filterLabel}>
        {label}
      </p>
      <div role="group" aria-labelledby={id} style={styles.pillRow}>
        {children}
      </div>
    </div>
  );
}

export default function HomeView({
  userName,
  favoriteIds,
  onToggleFavorite,
  onOpenGift,
  onAddToCart,
  onOpenFinder,
  gifts = GIFT_CATALOG,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GiftCategory | null>(null);
  const [occasion, setOccasion] = useState<GiftOccasion | null>(null);
  const [recipient, setRecipient] = useState<GiftRecipient | null>(null);
  const [budget, setBudget] = useState<BudgetFilter | null>(null);

  const activeFilterCount = [category, occasion, recipient, budget].filter((value) => value !== null).length;
  const hasQuery = query.trim().length > 0;

  const visibleGifts = useMemo(() => {
    const budgetOption = BUDGET_OPTIONS.find((option) => option.id === budget);
    const filtered = gifts.filter((gift) => {
      if (category && !gift.category.includes(category)) return false;
      if (occasion && !gift.occasion.includes(occasion)) return false;
      if (recipient && !gift.recipient.includes(recipient)) return false;
      if (budgetOption && !budgetOption.matches(gift.price)) return false;
      return true;
    });
    return searchGifts(query, filtered);
  }, [gifts, category, occasion, recipient, budget, query]);

  const clearAll = () => {
    setQuery('');
    setCategory(null);
    setOccasion(null);
    setRecipient(null);
    setBudget(null);
  };

  const resultsLabel = visibleGifts.length === 1 ? '1 gift' : `${visibleGifts.length} gifts`;

  return (
    <div className="giftfinder-home-page" style={styles.page}>
      <div style={styles.column}>
        <header style={styles.header}>
          <div style={styles.avatar} aria-hidden="true">
            {getInitials(userName)}
          </div>
          <h1 id="home-title" tabIndex={-1} style={styles.greeting}>
            Hi, {userName} <span aria-hidden="true">👋🏼</span>
          </h1>
        </header>

        <form role="search" onSubmit={(event) => event.preventDefault()} style={styles.searchWrap}>
          <label htmlFor="home-search" style={styles.visuallyHidden}>
            Search for gifts
          </label>
          <input
            id="home-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for gifts..."
            autoComplete="off"
            enterKeyHint="search"
            style={styles.searchInput}
          />
          <button type="submit" aria-label="Search" style={styles.searchButton}>
            <SearchIcon />
          </button>
        </form>
      </div>

      <section aria-labelledby="home-banner-title" style={styles.bannerBand}>
        <div style={{ ...styles.column, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={styles.bannerEyebrow}>Not sure what to gift?</p>
            <h2 id="home-banner-title" style={styles.bannerTitle}>
              Find The Perfect Gift
            </h2>
            <p style={styles.bannerSubtitle}>Get smart gift recommendations</p>
            <button type="button" onClick={onOpenFinder} style={styles.findGiftButton}>
              <span>Find Gift</span>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1, color: COLORS.accent }}>
                +
              </span>
            </button>
          </div>
          <GiftLogo size={100} decorative />
        </div>
      </section>

      <div style={styles.column}>
        <section aria-labelledby="home-filters-title" style={{ marginTop: 18 }}>
          <h2 id="home-filters-title" style={styles.sectionTitle}>
            Browse Gifts
          </h2>

          <div style={styles.filterGrid}>
          <FilterRow label="Category">
            {CATEGORY_PILLS.map((item) => (
              <ChoiceChip
                key={item}
                label={item}
                emoji={CATEGORY_EMOJI[item]}
                selected={category === item}
                onClick={() => setCategory(category === item ? null : item)}
              />
            ))}
          </FilterRow>

          <FilterRow label="Occasion">
            {GIFT_OCCASIONS.map((item) => (
              <ChoiceChip
                key={item}
                label={item}
                emoji={OCCASION_EMOJI[item]}
                selected={occasion === item}
                onClick={() => setOccasion(occasion === item ? null : item)}
              />
            ))}
          </FilterRow>

          <FilterRow label="Gift for">
            {GIFT_RECIPIENTS.map((item) => (
              <ChoiceChip
                key={item}
                label={RECIPIENT_LABELS[item]}
                selected={recipient === item}
                onClick={() => setRecipient(recipient === item ? null : item)}
              />
            ))}
          </FilterRow>

          <FilterRow label="Budget">
            {BUDGET_OPTIONS.map((item) => (
              <ChoiceChip
                key={item.id}
                label={item.label}
                selected={budget === item.id}
                onClick={() => setBudget(budget === item.id ? null : item.id)}
              />
            ))}
          </FilterRow>
          </div>
        </section>

        <section aria-labelledby="home-results-title" style={{ marginTop: 22 }}>
          <div style={styles.resultsHeader}>
            <h2 id="home-results-title" style={{ ...styles.sectionTitle, margin: 0 }}>
              {hasQuery ? `Results for “${query.trim()}”` : activeFilterCount > 0 ? 'Filtered gifts' : 'All gifts'}
            </h2>
            {(activeFilterCount > 0 || hasQuery) && (
              <button type="button" onClick={clearAll} style={styles.clearButton}>
                Clear all
              </button>
            )}
          </div>
          <p aria-live="polite" style={styles.resultsCount}>
            {resultsLabel}
          </p>

          {visibleGifts.length === 0 ? (
            <div style={styles.emptyState}>
              <span aria-hidden="true" style={{ fontSize: 36 }}>
                🎁
              </span>
              <p style={{ margin: 0, fontWeight: 700 }}>No gifts match these filters.</p>
              <p style={{ margin: 0, fontSize: 14, color: COLORS.mutedText }}>
                Try removing a filter, or let the AI Gift Finder suggest something.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
                <button type="button" onClick={clearAll} style={styles.ghostButton}>
                  Clear filters
                </button>
                <button type="button" onClick={onOpenFinder} style={{ ...styles.findGiftButton, marginTop: 0 }}>
                  Try Gift Finder
                </button>
              </div>
            </div>
          ) : (
            <ul style={styles.grid}>
              {visibleGifts.map((gift) => (
                <li key={gift.id}>
                  <GiftCard
                    gift={gift}
                    isFavorite={favoriteIds.includes(gift.id)}
                    onToggleFavorite={onToggleFavorite}
                    onOpen={onOpenGift}
                    onAddToCart={onAddToCart}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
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
    maxWidth: 720,
    margin: '0 auto',
    padding: '0 20px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    paddingTop: 16,
    minHeight: MIN_TOUCH,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pink,
    color: COLORS.white,
    fontWeight: 700,
    fontSize: 16,
    border: `2px solid ${COLORS.white}`,
    boxShadow: '0 2px 6px rgba(75, 35, 101, 0.15)',
  },
  greeting: {
    margin: 0,
    fontSize: 18,
    fontWeight: 700,
    color: COLORS.ink,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    outline: 'none',
  },
  searchWrap: {
    position: 'relative',
    marginTop: 14,
    marginBottom: 18,
  },
  searchInput: {
    width: '100%',
    minHeight: 52,
    boxSizing: 'border-box',
    padding: '12px 56px 12px 16px',
    fontSize: 16,
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    backgroundColor: COLORS.white,
    border: `1.5px solid ${COLORS.primary}`,
    borderRadius: 14,
    outline: 'none',
    boxShadow: '0 3px 8px rgba(118, 86, 165, 0.15)',
  },
  searchButton: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    borderRadius: 12,
    padding: 0,
    cursor: 'pointer',
  },
  bannerBand: {
    backgroundColor: COLORS.white,
    padding: '20px 0 22px',
  },
  bannerEyebrow: {
    margin: 0,
    fontSize: 12,
    fontWeight: 600,
  },
  bannerTitle: {
    margin: '4px 0 2px',
    fontSize: 24,
    fontWeight: 800,
    lineHeight: 1.2,
  },
  bannerSubtitle: {
    margin: 0,
    fontSize: 13,
    fontWeight: 600,
  },
  findGiftButton: {
    marginTop: 16,
    minHeight: 48,
    padding: '0 22px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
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
  sectionTitle: {
    margin: '0 0 4px',
    fontSize: 18,
    fontWeight: 700,
  },
  filterGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
    gap: 14,
    marginTop: 16,
  },
  filterCard: {
    minWidth: 0,
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    border: '1px solid rgba(118, 86, 165, 0.22)',
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.06)',
    boxSizing: 'border-box',
    textAlign: 'left',
  },
  filterLabel: {
    margin: '0 0 12px',
    fontSize: 16,
    fontWeight: 800,
    color: COLORS.ink,
    textAlign: 'left',
  },
  pillRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    overflow: 'visible',
    margin: 0,
    padding: 0,
  },
  resultsHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: MIN_TOUCH,
  },
  resultsCount: {
    margin: '0 0 10px',
    fontSize: 13,
    color: COLORS.mutedText,
  },
  clearButton: {
    minHeight: MIN_TOUCH,
    padding: '0 12px',
    background: 'transparent',
    border: 'none',
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  grid: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))',
    gap: 12,
  },
  emptyState: {
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    textAlign: 'center',
    backgroundColor: COLORS.lavenderBg,
    borderRadius: 16,
  },
  ghostButton: {
    minHeight: 48,
    padding: '0 20px',
    border: `1.5px solid ${COLORS.primary}`,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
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

