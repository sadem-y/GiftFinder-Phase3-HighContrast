import { useState } from 'react';

export interface GiftItem {
  id: string;
  name: string;
  price: number;
  rating: number;
  reviewsCount: number;
  category: 'Best Sellers' | 'New Arrivals' | 'Under 100 SAR';
  recipient: 'Female' | 'Male' | 'Kids';
  occasion: 'Graduation' | 'Birthday' | 'Wedding' | 'Other';
  ageGroup: '18-24' | '25-39' | '40 and over';
  description: string;
  reasons: string[];
  badge: string;
}

export const GIFT_CATALOG: GiftItem[] = [
  {
    id: 'luxury-perfume',
    name: 'Luxury Perfume',
    price: 320,
    rating: 4.8,
    reviewsCount: 256,
    category: 'Best Sellers',
    recipient: 'Female',
    occasion: 'Graduation',
    ageGroup: '25-39',
    description: 'An elegant floral-amber fragrance presented in a keepsake gift box.',
    reasons: [
      'Top-rated gift choice across special celebrations',
      'Ready-to-present packaging saves wrapping time',
      'Long-lasting signature scent suitable for all seasons',
    ],
    badge: 'Best Seller',
  },
  {
    id: 'smart-watch',
    name: 'Smart Watch',
    price: 260,
    rating: 4.7,
    reviewsCount: 184,
    category: 'New Arrivals',
    recipient: 'Male',
    occasion: 'Birthday',
    ageGroup: '18-24',
    description: 'Sleek daily fitness and notification companion with interchangeable straps.',
    reasons: [
      'Practical everyday gadget for work and workouts',
      'Clean modern display with multi-day battery life',
      'Great balance of style and utility',
    ],
    badge: 'New Arrival',
  },
  {
    id: 'scented-candle-set',
    name: 'Scented Candle Set',
    price: 85,
    rating: 4.9,
    reviewsCount: 142,
    category: 'Under 100 SAR',
    recipient: 'Female',
    occasion: 'Other',
    ageGroup: '40 and over',
    description: 'Set of three calming soy candles with vanilla, cedarwood, and lavender notes.',
    reasons: [
      'Budget-friendly under 100 SAR without compromising quality',
      'Creates a cozy atmosphere for home relaxation',
      'Safe clean-burn wax blend',
    ],
    badge: 'Under 100 SAR',
  },
  {
    id: 'creative-puzzle-kit',
    name: 'Creative Builder Kit',
    price: 90,
    rating: 4.8,
    reviewsCount: 98,
    category: 'Under 100 SAR',
    recipient: 'Kids',
    occasion: 'Birthday',
    ageGroup: '18-24',
    description: 'Hands-on building set that encourages problem-solving and imaginative play.',
    reasons: [
      'Encourages screen-free creativity and focus',
      'Durable pieces designed for repeated play',
      'Fits comfortably within a friendly budget',
    ],
    badge: 'Under 100 SAR',
  },
];

interface HomeViewProps {
  userName: string;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectProduct: (item: GiftItem) => void;
  onOpenFinder: () => void;
}

export function HomeView({
  userName,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onOpenFinder,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories: Array<'Best Sellers' | 'New Arrivals' | 'Under 100 SAR'> = [
    'Best Sellers',
    'New Arrivals',
    'Under 100 SAR',
  ];

  const filteredGifts = GIFT_CATALOG.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ margin: 0, fontSize: '13px', color: '#7656A5', fontWeight: 600 }}>Gift Finder</p>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '22px', margin: '2px 0 0', color: '#4B2365' }}>
            Hi, {userName}
          </h1>
        </div>
      </div>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search gifts (e.g., Perfume, Watch, Candle)..."
        aria-label="Search gifts"
        style={{ width: '100%', minHeight: '46px', padding: '10px 14px', borderRadius: '14px', border: '1.5px solid #D8C8EC', background: '#FFFFFF', color: '#4B2365', boxSizing: 'border-box' }}
      />

      {/* AI Gift Finder Banner */}
      <div style={{ background: '#7656A5', color: '#FFFFFF', borderRadius: '20px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={{ alignSelf: 'flex-start', background: '#FFDE66', color: '#4B2365', fontWeight: 700, fontSize: '11px', padding: '4px 10px', borderRadius: '999px' }}>
          AI Gift Finder
        </span>
        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '18px', margin: 0 }}>
          Not sure what to gift? Find The Perfect Gift
        </h2>
        <button
          type="button"
          onClick={onOpenFinder}
          style={{ alignSelf: 'flex-start', minHeight: '44px', padding: '0 16px', borderRadius: '12px', border: 'none', background: '#FFDE66', color: '#4B2365', fontWeight: 700, cursor: 'pointer' }}
        >
          Find Gift +
        </button>
      </div>

      {/* Uniform Category Cards */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '16px', margin: 0 }}>Categories</h3>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              style={{ minHeight: '44px', padding: '0 8px', background: 'transparent', border: 'none', color: '#7656A5', fontWeight: 600, cursor: 'pointer' }}
            >
              Show All
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? 'All' : cat)}
                style={{
                  minHeight: '56px',
                  padding: '8px',
                  borderRadius: '14px',
                  border: active ? '2px solid #7656A5' : '1px solid #E5D9F2',
                  background: active ? '#FFDE66' : '#F8F3FC',
                  color: '#4B2365',
                  fontWeight: 600,
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gift Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '16px', margin: 0 }}>Recommended Gifts</h3>
        {filteredGifts.length === 0 ? (
          <div style={{ background: '#F8F3FC', padding: '16px', borderRadius: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 10px' }}>No gifts matched your search.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              style={{ minHeight: '44px', padding: '0 14px', borderRadius: '10px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 600, cursor: 'pointer' }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredGifts.map((item) => {
            const isFav = favorites.includes(item.id);
            return (
              <div
                key={item.id}
                style={{ background: '#F8F3FC', borderRadius: '16px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
              >
                <div onClick={() => onSelectProduct(item)} style={{ cursor: 'pointer', flex: 1 }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#7656A5' }}>{item.badge}</span>
                  <h4 style={{ margin: '4px 0', fontSize: '16px', fontFamily: "'Poppins', sans-serif" }}>{item.name}</h4>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64437A' }}>
                    {item.price} SAR • ★ {item.rating} ({item.reviewsCount})
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={isFav ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`}
                  onClick={() => onToggleFavorite(item.id)}
                  style={{ minWidth: '44px', minHeight: '44px', borderRadius: '12px', border: '1px solid #D8C8EC', background: isFav ? '#FF6881' : '#FFFFFF', color: isFav ? '#FFFFFF' : '#4B2365', fontWeight: 700, cursor: 'pointer' }}
                >
                  {isFav ? '♥' : '♡'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface GiftFinderViewProps {
  onSelectProduct: (item: GiftItem) => void;
}

export function GiftFinderView({ onSelectProduct }: GiftFinderViewProps) {
  const [recipient, setRecipient] = useState<'Female' | 'Male' | 'Kids'>('Female');
  const [occasion, setOccasion] = useState<'Graduation' | 'Birthday' | 'Wedding' | 'Other'>('Graduation');
  const [ageGroup, setAgeGroup] = useState<'18-24' | '25-39' | '40 and over'>('25-39');
  const [budget, setBudget] = useState<number>(400);
  const [showResults, setShowResults] = useState(false);

  const recipients: Array<'Female' | 'Male' | 'Kids'> = ['Female', 'Male', 'Kids'];
  const occasions: Array<'Graduation' | 'Birthday' | 'Wedding' | 'Other'> = [
    'Graduation',
    'Birthday',
    'Wedding',
    'Other',
  ];
  const ages: Array<'18-24' | '25-39' | '40 and over'> = ['18-24', '25-39', '40 and over'];

  const matchingGifts = GIFT_CATALOG.filter((g) => g.price <= budget);
  const displayResults = matchingGifts.length > 0 ? matchingGifts : [GIFT_CATALOG[2]];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '22px', margin: 0 }}>AI Gift Finder</h1>

      <div>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px' }}>Who is the gift for?</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {recipients.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRecipient(r)}
              style={{ minHeight: '44px', padding: '0 14px', borderRadius: '12px', border: 'none', background: recipient === r ? '#7656A5' : '#F8F3FC', color: recipient === r ? '#FFFFFF' : '#4B2365', fontWeight: 600, cursor: 'pointer' }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px' }}>Occasion</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {occasions.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              style={{ minHeight: '44px', padding: '0 14px', borderRadius: '12px', border: 'none', background: occasion === occ ? '#7656A5' : '#F8F3FC', color: occasion === occ ? '#FFFFFF' : '#4B2365', fontWeight: 600, cursor: 'pointer' }}
            >
              {occ}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px' }}>Age Group</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {ages.map((age) => (
            <button
              key={age}
              type="button"
              onClick={() => setAgeGroup(age)}
              style={{ minHeight: '44px', padding: '0 14px', borderRadius: '12px', border: 'none', background: ageGroup === age ? '#7656A5' : '#F8F3FC', color: ageGroup === age ? '#FFFFFF' : '#4B2365', fontWeight: 600, cursor: 'pointer' }}
            >
              {age}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: '#F8F3FC', padding: '14px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{ fontWeight: 600 }}>Max Budget</span>
          <span style={{ fontWeight: 700, color: '#7656A5' }}>{budget} SAR</span>
        </div>
        <input
          type="range"
          min={50}
          max={1000}
          step={25}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          style={{ width: '100%' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64437A' }}>
          <span>0 SAR</span>
          <span>1000 SAR</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowResults(true)}
        style={{ minHeight: '48px', borderRadius: '14px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 700, fontSize: '15px', cursor: 'pointer' }}
      >
        View result →
      </button>

      {showResults && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '6px' }}>
          <p style={{ margin: 0, fontSize: '13px', color: '#64437A' }}>
            Matches for <strong>{recipient}</strong> • <strong>{occasion}</strong> • <strong>{ageGroup}</strong> (up to {budget} SAR):
          </p>
          {displayResults.map((gift) => (
            <div key={gift.id} style={{ background: '#F8F3FC', borderRadius: '16px', padding: '14px' }}>
              <h3 style={{ margin: '0 0 4px', fontFamily: "'Poppins', sans-serif" }}>{gift.name} — {gift.price} SAR</h3>
              <p style={{ margin: '0 0 8px', fontSize: '13px' }}>
                <strong>Why is it a great gift?</strong> {gift.reasons[0]}
              </p>
              <button
                type="button"
                onClick={() => onSelectProduct(gift)}
                style={{ minHeight: '44px', padding: '0 14px', borderRadius: '10px', border: 'none', background: '#FFDE66', color: '#4B2365', fontWeight: 700, cursor: 'pointer' }}
              >
                View Details
              </button>
            </div>
          ))}

          <div style={{ background: '#FFF8E1', border: '1px solid #FFDE66', borderRadius: '14px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '13px' }}>Not quite what you&apos;re looking for?</span>
            <button
              type="button"
              onClick={() => {
                setShowResults(false);
                setBudget(500);
              }}
              style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid #4B2365', background: '#FFFFFF', color: '#4B2365', fontWeight: 600, cursor: 'pointer' }}
            >
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}