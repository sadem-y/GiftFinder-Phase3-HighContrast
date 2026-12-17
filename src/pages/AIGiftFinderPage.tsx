// src/pages/AIGiftFinderPage.tsx
// Guided 4-step flow (recipient & age → occasion → interests → budget) that
// scores the catalog with recommendGifts() and explains each recommendation.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import { BrandHeader } from '../components/GiftLogo';
import GiftImage from '../components/GiftImage';
import ChoiceChip from '../components/ChoiceChip';
import { CartIcon, HeartIcon } from '../components/GiftCard';
import { GIFT_AGE_GROUPS, GIFT_OCCASIONS, GIFT_RECIPIENTS, formatPrice } from '../data/giftCatalog';
import type { Gift } from '../data/giftCatalog';
import { AGE_GROUP_LABELS, OCCASION_EMOJI, RECIPIENT_EMOJI, RECIPIENT_LABELS } from '../utils/giftLabels';
import {
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_STEP,
  EMPTY_FINDER_ANSWERS,
  INTEREST_OPTIONS,
  MAX_INTERESTS,
  countGiftsInBudget,
  getInterestLabel,
  recommendGifts,
} from '../utils/giftMatching';
import type { FinderAnswers, GiftInterest, GiftMatch } from '../utils/giftMatching';

export interface AIGiftFinderPageProps {
  favoriteIds: string[];
  onToggleFavorite: (giftId: string) => void;
  onOpenGift: (gift: Gift, match: GiftMatch) => void;
  onAddToCart: (gift: Gift) => void;
  onBrowseAll: () => void;
}

type Step = 0 | 1 | 2 | 3 | 'results';

const STEP_TITLES = ['Who is the gift for?', 'Choose the occasion', 'What do they love?', 'Set your budget'];
const TOTAL_STEPS = STEP_TITLES.length;

interface BudgetPreset {
  label: string;
  min: number;
  max: number;
}

const BUDGET_PRESETS: BudgetPreset[] = [
  { label: 'Under 100', min: 0, max: 100 },
  { label: '100 – 250', min: 100, max: 250 },
  { label: '250 – 500', min: 250, max: 500 },
  { label: 'Any budget', min: BUDGET_MIN, max: BUDGET_MAX },
];

function ArrowIcon({ direction, color }: { direction: 'left' | 'right'; color: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={direction === 'right' ? 'M4 12h15m0 0-5-5m5 5-5 5' : 'M20 12H5m0 0 5-5m-5 5 5 5'}
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RetryIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" stroke={COLORS.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AIGiftFinderPage({
  favoriteIds,
  onToggleFavorite,
  onOpenGift,
  onAddToCart,
  onBrowseAll,
}: AIGiftFinderPageProps) {
  const [step, setStep] = useState<Step>(0);
  const [answers, setAnswers] = useState<FinderAnswers>(EMPTY_FINDER_ANSWERS);
  const [stepError, setStepError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  // Move focus to the new step's heading so screen readers announce it.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (headingRef.current) headingRef.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const result = useMemo(() => (step === 'results' ? recommendGifts(answers) : null), [step, answers]);
  const giftsInBudget = useMemo(() => countGiftsInBudget(answers), [answers]);

  const update = (changes: Partial<FinderAnswers>) => {
    setAnswers((previous) => ({ ...previous, ...changes }));
    setStepError(null);
  };

  const toggleInterest = (interest: GiftInterest) => {
    const selected = answers.interests.includes(interest);
    if (selected) {
      update({ interests: answers.interests.filter((item) => item !== interest) });
      return;
    }
    if (answers.interests.length >= MAX_INTERESTS) {
      setStepError(`You can pick up to ${MAX_INTERESTS} interests. Remove one to choose another.`);
      return;
    }
    update({ interests: [...answers.interests, interest] });
  };

  const setMinBudget = (value: number) => {
    update({ minBudget: Math.min(value, answers.maxBudget - BUDGET_STEP) });
  };

  const setMaxBudget = (value: number) => {
    update({ maxBudget: Math.max(value, answers.minBudget + BUDGET_STEP) });
  };

  const goNext = () => {
    if (step === 0 && answers.recipient === null) {
      setStepError('Please choose who the gift is for.');
      return;
    }
    if (step === 1 && answers.occasion === null) {
      setStepError('Please choose an occasion.');
      return;
    }
    setStepError(null);
    if (step === 3) {
      setStep('results');
    } else if (step !== 'results') {
      setStep((step + 1) as Step);
    }
  };

  const goBack = () => {
    setStepError(null);
    if (step === 'results') setStep(3);
    else if (step > 0) setStep((step - 1) as Step);
  };

  const restart = () => {
    setAnswers(EMPTY_FINDER_ANSWERS);
    setStepError(null);
    setStep(0);
  };

  // ---------- Results ----------

  if (step === 'results' && result) {
    const summaryChips = [
      answers.recipient ? RECIPIENT_LABELS[answers.recipient] : null,
      answers.ageGroup && answers.recipient !== 'Kids' ? AGE_GROUP_LABELS[answers.ageGroup] : null,
      answers.occasion,
      ...answers.interests.map((interest) => getInterestLabel(interest)),
      `${answers.minBudget} – ${answers.maxBudget} SAR`,
    ].filter((item): item is string => item !== null);

    return (
      <div style={styles.page}>
        <div style={styles.column}>
          <div style={styles.topBar}>
            <BrandHeader />
          </div>
          <h1 id="finder-title" ref={headingRef} tabIndex={-1} style={styles.title}>
            Results ..
          </h1>

          <div style={styles.summaryRow} aria-label="Your answers">
            {summaryChips.map((chip) => (
              <span key={chip} style={styles.summaryChip}>
                {chip}
              </span>
            ))}
            <button type="button" onClick={goBack} style={styles.linkButton}>
              Edit answers
            </button>
          </div>

          {result.relaxedBudget && (
            <p role="status" style={styles.notice}>
              Nothing matched inside your budget, so here are the closest matches. You can widen the budget or
              try different answers.
            </p>
          )}

          <ul style={styles.resultsList}>
            {result.matches.map((match) => {
              const { gift } = match;
              const saved = favoriteIds.includes(gift.id);
              return (
                <li key={gift.id} style={styles.resultCard}>
                  <div style={{ position: 'relative' }}>
                    <GiftImage gift={gift} height={170} borderRadius={14} />
                    <span style={styles.matchBadge}>{match.score}% match</span>
                  </div>
                  <div style={styles.resultHeader}>
                    <h2 style={styles.resultName}>{gift.name}</h2>
                    <span style={styles.resultPrice}>{formatPrice(gift.price)}</span>
                  </div>
                  <p style={styles.resultRating}>
                    <span aria-hidden="true" style={{ color: '#F5B700' }}>
                      ★
                    </span>{' '}
                    {gift.rating.toFixed(1)} ({gift.reviewsCount} reviews)
                  </p>

                  <div style={styles.whyBox}>
                    <h3 style={styles.whyTitle}>Why this gift fits</h3>
                    <ul style={styles.whyList}>
                      {match.reasons.map((reason) => (
                        <li key={reason} style={styles.whyItem}>
                          <span aria-hidden="true" style={{ color: COLORS.success, fontWeight: 700 }}>
                            ✓
                          </span>
                          <span>{reason}</span>
                        </li>
                      ))}
                      {match.caution && (
                        <li style={{ ...styles.whyItem, color: COLORS.errorText, fontWeight: 600 }}>
                          <span aria-hidden="true" style={{ fontWeight: 700 }}>
                            !
                          </span>
                          <span>{match.caution}</span>
                        </li>
                      )}
                    </ul>
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(118, 86, 165, 0.18)' }}>
                      <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}>How your match score is calculated</h4>
                      <div style={{ display: 'grid', gap: 7 }}>
                        {match.breakdown.map((criterion) => (
                          <div key={criterion.label} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
                            <span style={{ fontSize: 12 }}>{criterion.label}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                              {Number(criterion.earned.toFixed(1))} / {criterion.possible} pts
                            </span>
                            <div style={{ gridColumn: '1 / -1', height: 6, borderRadius: 999, background: 'rgba(118, 86, 165, 0.14)', overflow: 'hidden' }}>
                              <div style={{ width: `${(criterion.earned / criterion.possible) * 100}%`, height: '100%', background: COLORS.primary, borderRadius: 999 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p style={{ margin: '8px 0 0', fontSize: 11, color: COLORS.mutedText, lineHeight: 1.4 }}>
                        The percentage is based on the questions you answered. Optional questions you skipped are not counted.
                      </p>
                    </div>
                  </div>

                  <div style={styles.resultActions}>
                    <button type="button" onClick={() => onOpenGift(gift, match)} style={{ ...styles.primaryButton, flex: 1, minHeight: 48 }}>
                      View details
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(gift.id)}
                      aria-pressed={saved}
                      aria-label={saved ? `Remove ${gift.name} from saved` : `Save ${gift.name}`}
                      style={styles.squareButton}
                    >
                      <HeartIcon filled={saved} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToCart(gift)}
                      aria-label={`Add ${gift.name} to cart`}
                      style={{ ...styles.squareButton, backgroundColor: COLORS.accent, borderColor: COLORS.accent }}
                    >
                      <CartIcon />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div style={styles.divider} aria-hidden="true">
            <span style={styles.dividerLine} />
            <span>or</span>
            <span style={styles.dividerLine} />
          </div>
          <p style={{ textAlign: 'center', margin: '0 0 12px', fontSize: 14 }}>Not quite what you’re looking for?</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={restart} style={styles.primaryButton}>
              <RetryIcon />
              <span>Try Again</span>
            </button>
            <button type="button" onClick={onBrowseAll} style={styles.ghostButton}>
              Browse all gifts
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Questions ----------

  const stepIndex = step === 'results' ? TOTAL_STEPS - 1 : step;
  const progressPercent = ((stepIndex + 1) / TOTAL_STEPS) * 100;

  return (
    <div style={styles.page}>
      <div style={styles.column}>
        <div style={styles.topBar}>
          <BrandHeader />
        </div>

        <p id="finder-intro" style={styles.eyebrow}>
          Ai Gift Finder
        </p>
        <h1 id="finder-title" ref={headingRef} tabIndex={-1} style={styles.title}>
          Tell us about the recipient
        </h1>
        <p style={styles.subtitle}>Help us find the perfect gift!</p>

        <div style={{ marginTop: 18 }}>
          <div style={styles.progressLabelRow}>
            <span>
              Step {stepIndex + 1} of {TOTAL_STEPS}
            </span>
            <span>{STEP_TITLES[stepIndex]}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Gift Finder progress"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={stepIndex + 1}
            style={styles.progressTrack}
          >
            <div style={{ ...styles.progressFill, width: `${progressPercent}%` }} />
          </div>
        </div>

        <section aria-labelledby="finder-step-title" style={{ marginTop: 22 }}>
          <h2 id="finder-step-title" style={styles.stepTitle}>
            {STEP_TITLES[stepIndex]}
          </h2>

          {step === 0 && (
            <>
              <div role="group" aria-labelledby="finder-step-title" style={styles.tileGrid3}>
                {GIFT_RECIPIENTS.map((item) => (
                  <ChoiceChip
                    key={item}
                    variant="tile"
                    label={RECIPIENT_LABELS[item]}
                    emoji={RECIPIENT_EMOJI[item]}
                    selected={answers.recipient === item}
                    onClick={() =>
                      update({ recipient: item, ageGroup: item === 'Kids' ? null : answers.ageGroup })
                    }
                  />
                ))}
              </div>

              {answers.recipient !== 'Kids' && (
                <>
                  <h3 id="finder-age-title" style={{ ...styles.stepTitle, fontSize: 16, marginTop: 22 }}>
                    Age <span style={styles.optional}>(optional)</span>
                  </h3>
                  <div role="group" aria-labelledby="finder-age-title" style={styles.wrapRow}>
                    {GIFT_AGE_GROUPS.map((item) => (
                      <ChoiceChip
                        key={item}
                        label={AGE_GROUP_LABELS[item]}
                        selected={answers.ageGroup === item}
                        onClick={() => update({ ageGroup: answers.ageGroup === item ? null : item })}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {step === 1 && (
            <div role="group" aria-labelledby="finder-step-title" style={styles.tileGrid3}>
              {GIFT_OCCASIONS.map((item) => (
                <ChoiceChip
                  key={item}
                  variant="tile"
                  label={item}
                  emoji={OCCASION_EMOJI[item]}
                  selected={answers.occasion === item}
                  onClick={() => update({ occasion: item })}
                />
              ))}
            </div>
          )}

          {step === 2 && (
            <>
              <p style={styles.helper}>
                Pick up to {MAX_INTERESTS} (optional) · {answers.interests.length} of {MAX_INTERESTS} selected
              </p>
              <div role="group" aria-labelledby="finder-step-title" style={styles.tileGrid2}>
                {INTEREST_OPTIONS.map((item) => (
                  <ChoiceChip
                    key={item.id}
                    variant="tile"
                    label={item.label}
                    emoji={item.emoji}
                    selected={answers.interests.includes(item.id)}
                    onClick={() => toggleInterest(item.id)}
                  />
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div style={styles.budgetValueRow}>
                <span style={{ fontWeight: 600 }}>Budget</span>
                <span style={styles.budgetValue}>
                  {answers.minBudget} – {answers.maxBudget} SAR
                </span>
              </div>

              <div role="group" aria-label="Budget presets" style={{ ...styles.wrapRow, marginTop: 12 }}>
                {BUDGET_PRESETS.map((preset) => (
                  <ChoiceChip
                    key={preset.label}
                    label={preset.label}
                    selected={answers.minBudget === preset.min && answers.maxBudget === preset.max}
                    onClick={() => update({ minBudget: preset.min, maxBudget: preset.max })}
                  />
                ))}
              </div>

              <label htmlFor="budget-min" style={styles.sliderLabel}>
                Minimum: {answers.minBudget} SAR
              </label>
              <input
                id="budget-min"
                type="range"
                min={BUDGET_MIN}
                max={BUDGET_MAX}
                step={BUDGET_STEP}
                value={answers.minBudget}
                onChange={(event) => setMinBudget(Number(event.target.value))}
                aria-valuetext={`${answers.minBudget} SAR`}
                style={styles.slider}
              />

              <label htmlFor="budget-max" style={styles.sliderLabel}>
                Maximum: {answers.maxBudget} SAR
              </label>
              <input
                id="budget-max"
                type="range"
                min={BUDGET_MIN}
                max={BUDGET_MAX}
                step={BUDGET_STEP}
                value={answers.maxBudget}
                onChange={(event) => setMaxBudget(Number(event.target.value))}
                aria-valuetext={`${answers.maxBudget} SAR`}
                style={styles.slider}
              />

              <p
                aria-live="polite"
                style={{
                  ...styles.helper,
                  marginTop: 12,
                  color: giftsInBudget === 0 ? COLORS.errorText : COLORS.ink,
                  fontWeight: 600,
                }}
              >
                {giftsInBudget === 0
                  ? 'No gifts fit this budget yet. Try raising the maximum, or we’ll show the closest matches.'
                  : giftsInBudget === 1
                    ? '1 gift fits this budget.'
                    : `${giftsInBudget} gifts fit this budget.`}
              </p>
            </>
          )}

          <div aria-live="assertive">
            {stepError && (
              <p role="alert" style={styles.errorText}>
                <span aria-hidden="true" style={styles.errorDot}>
                  !
                </span>
                {stepError}
              </p>
            )}
          </div>
        </section>

        <div style={styles.navRow}>
          {step !== 0 ? (
            <button type="button" onClick={goBack} style={styles.ghostButton}>
              <ArrowIcon direction="left" color={COLORS.primary} />
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={goNext} style={styles.primaryButton}>
            <span>{step === 3 ? 'View result' : 'Next'}</span>
            <ArrowIcon direction="right" color={COLORS.white} />
          </button>
        </div>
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
    minHeight: 60,
    paddingTop: 8,
  },
  eyebrow: {
    margin: '14px 0 0',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: 700,
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    margin: '6px 0 0',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 800,
    outline: 'none',
  },
  subtitle: {
    margin: '4px 0 0',
    textAlign: 'center',
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: 500,
  },
  progressLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 13,
    fontWeight: 600,
    color: COLORS.mutedText,
    marginBottom: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    boxShadow: 'inset 0 0 0 1px rgba(118, 86, 165, 0.2)',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    transition: 'width 200ms ease',
  },
  stepTitle: {
    margin: '0 0 12px',
    fontSize: 18,
    fontWeight: 700,
  },
  optional: {
    fontSize: 13,
    fontWeight: 500,
    color: COLORS.mutedText,
  },
  tileGrid3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 10,
  },
  tileGrid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 10,
  },
  wrapRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  helper: {
    margin: '0 0 12px',
    fontSize: 14,
    color: COLORS.mutedText,
  },
  budgetValueRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 16,
  },
  budgetValue: {
    padding: '6px 12px',
    borderRadius: 999,
    backgroundColor: COLORS.white,
    fontWeight: 700,
    color: COLORS.primary,
  },
  sliderLabel: {
    display: 'block',
    marginTop: 16,
    fontSize: 14,
    fontWeight: 600,
  },
  slider: {
    width: '100%',
    height: MIN_TOUCH,
    margin: 0,
    accentColor: COLORS.primary,
    cursor: 'pointer',
  },
  errorText: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    margin: '14px 0 0',
    padding: '10px 12px',
    borderRadius: 12,
    backgroundColor: COLORS.white,
    border: `1.5px solid ${COLORS.errorBorder}`,
    color: COLORS.errorText,
    fontSize: 14,
    fontWeight: 600,
  },
  errorDot: {
    width: 20,
    height: 20,
    flexShrink: 0,
    borderRadius: '50%',
    backgroundColor: COLORS.errorBorder,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 28,
  },
  primaryButton: {
    minHeight: 52,
    padding: '0 24px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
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
  ghostButton: {
    minHeight: 52,
    padding: '0 20px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    border: `1.5px solid ${COLORS.primary}`,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  },
  linkButton: {
    minHeight: MIN_TOUCH,
    padding: '0 8px',
    background: 'transparent',
    border: 'none',
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  summaryRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  summaryChip: {
    padding: '6px 12px',
    borderRadius: 999,
    backgroundColor: COLORS.white,
    border: `1px solid rgba(118, 86, 165, 0.35)`,
    fontSize: 13,
    fontWeight: 600,
  },
  notice: {
    margin: '12px 0 0',
    padding: '10px 12px',
    borderRadius: 12,
    backgroundColor: '#FFF8DB',
    border: `1.5px solid ${COLORS.accent}`,
    fontSize: 14,
  },
  resultsList: {
    listStyle: 'none',
    margin: '16px 0 0',
    padding: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 14,
  },
  resultCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    padding: 10,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    boxShadow: '0 3px 10px rgba(75, 35, 101, 0.1)',
  },
  matchBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    padding: '4px 10px',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 700,
  },
  resultHeader: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    padding: '0 4px',
  },
  resultName: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
  },
  resultPrice: {
    fontSize: 16,
    fontWeight: 700,
    color: '#C2185B',
    whiteSpace: 'nowrap',
  },
  resultRating: {
    margin: 0,
    padding: '0 4px',
    fontSize: 13,
    fontWeight: 600,
    color: COLORS.mutedText,
  },
  whyBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.lavenderBg,
    border: `1px solid rgba(118, 86, 165, 0.25)`,
  },
  whyTitle: {
    margin: '0 0 6px',
    fontSize: 14,
    fontWeight: 700,
    color: COLORS.primary,
  },
  whyList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  whyItem: {
    display: 'flex',
    gap: 8,
    fontSize: 13,
    lineHeight: 1.4,
  },
  resultActions: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  squareButton: {
    width: 48,
    height: 48,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    border: `1.5px solid ${COLORS.pink}`,
    backgroundColor: COLORS.white,
    cursor: 'pointer',
    padding: 0,
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    margin: '26px 0 12px',
    fontSize: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.primary,
    opacity: 0.6,
  },
} satisfies Record<string, CSSProperties>;

