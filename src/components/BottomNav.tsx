// src/components/BottomNav.tsx
// Fixed bottom tab bar for the signed-in app: Home, Gift Finder, Saved & Cart.

import type { CSSProperties, ReactNode } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';

export type AppTab = 'home' | 'finder' | 'saved';

export interface BottomNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  cartCount: number;
}

const BOTTOM_NAV_HEIGHT = 72;

function HomeIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1v-8.5Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function FinderIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="10" width="16" height="10" rx="2" stroke={color} strokeWidth="2" />
      <path d="M3 7.5h18v3H3z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 7.5V20" stroke={color} strokeWidth="2" />
      <path d="M12 7.5c-1.5-3-5-3.5-5-1.5S10 7.5 12 7.5Zm0 0c1.5-3 5-3.5 5-1.5S14 7.5 12 7.5Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function BagIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 8h14l-1 12H6L5 8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M12 17.2s-2.6-1.6-2.6-3.2c0-.9.7-1.5 1.4-1.5.6 0 1 .3 1.2.8.2-.5.6-.8 1.2-.8.7 0 1.4.6 1.4 1.5 0 1.6-2.6 3.2-2.6 3.2Z" fill={color} />
    </svg>
  );
}

interface TabDefinition {
  id: AppTab;
  label: string;
  icon: (color: string) => ReactNode;
}

const TABS: TabDefinition[] = [
  { id: 'home', label: 'Home', icon: (color) => <HomeIcon color={color} /> },
  { id: 'finder', label: 'Gift Finder', icon: (color) => <FinderIcon color={color} /> },
  { id: 'saved', label: 'Saved & Cart', icon: (color) => <BagIcon color={color} /> },
];

export default function BottomNav({ activeTab, onTabChange, cartCount }: BottomNavProps) {
  return (
    <nav aria-label="Main" style={styles.wrap}>
      <ul style={styles.list}>
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          const color = active ? COLORS.pink : COLORS.ink;
          const showBadge = tab.id === 'saved' && cartCount > 0;
          return (
            <li key={tab.id} style={{ flex: 1, display: 'flex' }}>
              <button
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={showBadge ? `${tab.label}, ${cartCount} in cart` : tab.label}
                style={{
                  ...styles.tab,
                  backgroundColor: active ? COLORS.pinkBg : 'transparent',
                  color,
                }}
              >
                <span style={{ position: 'relative', display: 'flex' }}>
                  {tab.icon(color)}
                  {showBadge && (
                    <span aria-hidden="true" style={styles.badge}>
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span aria-hidden="true" style={{ fontSize: 12, fontWeight: active ? 700 : 600 }}>
                  {tab.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const styles = {
  wrap: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    display: 'flex',
    justifyContent: 'center',
    padding: '0 12px calc(10px + env(safe-area-inset-bottom))',
    pointerEvents: 'none',
  },
  list: {
    pointerEvents: 'auto',
    listStyle: 'none',
    margin: 0,
    padding: 6,
    width: '100%',
    maxWidth: 480,
    minHeight: BOTTOM_NAV_HEIGHT - 10,
    boxSizing: 'border-box',
    display: 'flex',
    gap: 4,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    boxShadow: '0 4px 18px rgba(75, 35, 101, 0.18)',
  },
  tab: {
    flex: 1,
    minHeight: 52,
    minWidth: MIN_TOUCH,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    border: 'none',
    borderRadius: 12,
    fontFamily: FONT_FAMILY,
    cursor: 'pointer',
    padding: '4px 2px',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -12,
    minWidth: 18,
    height: 18,
    padding: '0 5px',
    boxSizing: 'border-box',
    borderRadius: 999,
    backgroundColor: COLORS.errorBorder,
    color: COLORS.white,
    fontSize: 11,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: `2px solid ${COLORS.white}`,
  },
} satisfies Record<string, CSSProperties>;

