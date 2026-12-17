
// src/App.tsx
// App shell: AuthPage until sign-in, then the tabbed app (Home, Gift Finder,
// Saved & Cart). Product Details, Checkout and Order Confirmation open on top
// of the tabs. Favorites, cart, orders, last delivery address and the
// signed-in user are kept in localStorage so a refresh doesn't lose them.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AuthPage } from './pages/AuthPage';
import type { AuthUser } from './pages/AuthPage';
import HomeView from './pages/HomeView';
import AIGiftFinderPage from './pages/AIGiftFinderPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import SavedCartPage from './pages/SavedCartPage';
import type { SavedCartSection } from './pages/SavedCartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import BottomNav from './components/BottomNav';
import type { AppTab } from './components/BottomNav';
import Toast from './components/Toast';
import type { ToastMessage } from './components/Toast';
import { COLORS, FONT_FAMILY } from './theme/colors';
import { getGiftById } from './data/giftCatalog';
import type { Gift } from './data/giftCatalog';
import type { GiftMatch } from './utils/giftMatching';
import {
  addGiftToCart,
  findCartItem,
  getCartCount,
  insertCartItemAt,
  isCartItemArray,
  removeCartItem,
  updateCartItem,
  upsertCartItem,
} from './utils/cart';
import type { CartItem } from './utils/cart';
import { createOrder, isDeliveryDetails, isOrderArray } from './utils/orders';
import type { DeliveryDetails, Order, PaymentSummary } from './utils/orders';
import { isStringArray, loadFromStorage, saveToStorage } from './utils/storage';

const STORAGE_KEYS = {
  user: 'giftfinder.user',
  favorites: 'giftfinder.favorites',
  cart: 'giftfinder.cart',
  orders: 'giftfinder.orders',
  lastDelivery: 'giftfinder.lastDelivery',
  highContrast: 'giftfinder.highContrast',
} as const;

const MAX_STORED_ORDERS = 20;
const AUTO_CONTRAST_ERROR_THRESHOLD = 2;
const HIGH_CONTRAST_STYLE_ID = 'giftfinder-high-contrast-runtime-styles';

const PAGE_TITLE_IDS: Record<AppTab, string> = {
  home: 'home-title',
  finder: 'finder-title',
  saved: 'saved-title',
};

interface DetailState {
  giftId: string;
  match?: GiftMatch;
}

interface HistoryDetailState {
  giftFinderDetail: string;
}

interface HistoryCheckoutState {
  giftFinderCheckout: true;
}

interface HistoryConfirmationState {
  giftFinderConfirmation: string;
}

function isStoredUser(value: unknown): value is AuthUser | null {
  if (value === null) return true;
  return (
    typeof value === 'object' &&
    typeof (value as AuthUser).fullName === 'string' &&
    typeof (value as AuthUser).email === 'string'
  );
}

function isStoredBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function readHistoryGiftId(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && typeof (state as HistoryDetailState).giftFinderDetail === 'string') {
    return (state as HistoryDetailState).giftFinderDetail;
  }
  return null;
}

function isHistoryCheckout(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as HistoryCheckoutState).giftFinderCheckout === true;
}

function readHistoryOrderNumber(state: unknown): string | null {
  if (
    typeof state === 'object' &&
    state !== null &&
    typeof (state as HistoryConfirmationState).giftFinderConfirmation === 'string'
  ) {
    return (state as HistoryConfirmationState).giftFinderConfirmation;
  }
  return null;
}

function findStoredOrder(orderNumber: string | null): Order | null {
  if (!orderNumber) return null;
  const stored = loadFromStorage(STORAGE_KEYS.orders, [], isOrderArray);
  return stored.find((order) => order.orderNumber === orderNumber) ?? null;
}

// High Contrast colors are based on the original Gift Finder palette.

function ensureHighContrastStyles(): void {
  if (typeof document === 'undefined') return;

  const existingStyle = document.getElementById(HIGH_CONTRAST_STYLE_ID);
  if (existingStyle) existingStyle.remove();

  const styleEl = document.createElement('style');
  styleEl.id = HIGH_CONTRAST_STYLE_ID;

  styleEl.textContent = `
    /* =================================
       1. Main page background
    ================================= */
    html.high-contrast-mode,
    html.high-contrast-mode body,
    html.high-contrast-mode #root {
      background-color: #241824 !important;
      color: #FFF7FA !important;
    }

    /* App main surfaces */
    html.high-contrast-mode main {
      background-color: #2D2030 !important;
      color: #FFF7FA !important;
    }

    /* =================================
       2. Text readability
    ================================= */
    html.high-contrast-mode h1,
    html.high-contrast-mode h2,
    html.high-contrast-mode h3,
    html.high-contrast-mode h4,
    html.high-contrast-mode p,
    html.high-contrast-mode label,
    html.high-contrast-mode li,
    html.high-contrast-mode span {
      color: #FFF7FA;
    }

    html.high-contrast-mode h1,
    html.high-contrast-mode h2,
    html.high-contrast-mode h3,
    html.high-contrast-mode h4 {
      color: #FFE0E8 !important;
    }

    /* =================================
       3. Login and search input fields
    ================================= */
    html.high-contrast-mode input,
    html.high-contrast-mode select,
    html.high-contrast-mode textarea {
      background-color: #4B3653 !important;
      color: #FFFFFF !important;
      border: 2px solid #B99AD8 !important;
      border-radius: 12px;
    }

    html.high-contrast-mode input::placeholder,
    html.high-contrast-mode textarea::placeholder {
      color: #E0D2E8 !important;
      opacity: 1 !important;
    }

    html.high-contrast-mode input:focus,
    html.high-contrast-mode select:focus,
    html.high-contrast-mode textarea:focus {
      border-color: #FFDE66 !important;
      outline: 2px solid rgba(255, 222, 102, 0.25) !important;
    }

    /* =================================
       4. Cards and gift boxes
    ================================= */
    html.high-contrast-mode
    ul[style*="grid-template-columns"] > li {
      background-color: #38283D !important;
      border: 1px solid #7656A5 !important;
      border-radius: 18px !important;
    }

    /* White and lavender content boxes only */
    html.high-contrast-mode
    div[style*="background-color: rgb(255, 255, 255)"],
    html.high-contrast-mode
    div[style*="background-color: rgb(248, 243, 252)"] {
      background-color: #38283D !important;
      color: #FFF7FA !important;
      border-color: #7656A5 !important;
    }

    /* Gift card text */
    html.high-contrast-mode li h2,
    html.high-contrast-mode li h3 {
      color: #FFE0E8 !important;
    }

    /* =================================
       5. Gift Finder progress bar
    ================================= */
    html.high-contrast-mode [role="progressbar"] {
      background-color: #51445A !important;
      border: 1px solid #B99AD8 !important;
      border-radius: 999px !important;
      overflow: hidden;
    }

    html.high-contrast-mode [role="progressbar"] > div {
      background-color: #FFDE66 !important;
      border-radius: 999px !important;
      transition: width 200ms ease;
    }

    /* =================================
       6. Buttons
    ================================= */
    html.high-contrast-mode
    button:not(.contrast-toggle-btn) {
      background-color: #7656A5 !important;
      color: #FFFFFF !important;
      border: 2px solid #B99AD8 !important;
    }

    /* Keep yellow buttons yellow */
    html.high-contrast-mode
    button[style*="background-color: rgb(255, 222, 102)"] {
      background-color: #FFDE66 !important;
      color: #241824 !important;
      border-color: #FFDE66 !important;
    }

    html.high-contrast-mode
    button:not(.contrast-toggle-btn):hover {
      background-color: #FFDE66 !important;
      color: #241824 !important;
    }

    /* =================================
       7. Links
    ================================= */
    html.high-contrast-mode a {
      color: #FF9AAF !important;
    }

    /* =================================
       8. Preserve special colors
    ================================= */
    html.high-contrast-mode [style*="color: rgb(101, 191, 166)"] {
      color: #65BFA6 !important;
    }

    html.high-contrast-mode [style*="color: rgb(180, 35, 58)"] {
      color: #FF8A9B !important;
    }

    /* =================================
       9. Disabled controls
    ================================= */
    html.high-contrast-mode button:disabled,
    html.high-contrast-mode input:disabled {
      background-color: #51445A !important;
      color: #D8C5DE !important;
      border-color: #82718D !important;
    }

    /* =================================
       10. High Contrast toggle
    ================================= */
    html.high-contrast-mode .contrast-toggle-btn {
      background-color: #FF6881 !important;
      color: #241824 !important;
      border: 2px solid #FFFFFF !important;
      font-weight: 700 !important;
    }
  `;

  document.head.appendChild(styleEl);
}


export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadFromStorage(STORAGE_KEYS.user, null, isStoredUser));
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.favorites, [], isStringArray),
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadFromStorage(STORAGE_KEYS.cart, [], isCartItemArray));
  const [orders, setOrders] = useState<Order[]>(() => loadFromStorage(STORAGE_KEYS.orders, [], isOrderArray));
  const [lastDelivery, setLastDelivery] = useState<DeliveryDetails | null>(() =>
    loadFromStorage(STORAGE_KEYS.lastDelivery, null, isDeliveryDetails),
  );
  const [highContrast, setHighContrast] = useState<boolean>(() =>
    loadFromStorage(STORAGE_KEYS.highContrast, false, isStoredBoolean),
  );
  const [tab, setTab] = useState<AppTab>('home');
  const [savedSection, setSavedSection] = useState<SavedCartSection>('cart');
  const [detail, setDetail] = useState<DetailState | null>(() => {
    const giftId = readHistoryGiftId(window.history.state);
    return giftId && getGiftById(giftId) ? { giftId } : null;
  });
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(() => isHistoryCheckout(window.history.state));
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(() =>
    findStoredOrder(readHistoryOrderNumber(window.history.state)),
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const returnScrollY = useRef<number | null>(null);
  const hasMounted = useRef(false);
  const errorCountRef = useRef(0);
  const autoEnabledRef = useRef(false);

  // ----- Persistence & High Contrast -----

  useEffect(() => saveToStorage(STORAGE_KEYS.user, user), [user]);
  useEffect(() => saveToStorage(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cart, cart.length > 0 ? cart : null), [cart]);
  useEffect(() => saveToStorage(STORAGE_KEYS.orders, orders.length > 0 ? orders : null), [orders]);
  useEffect(() => saveToStorage(STORAGE_KEYS.lastDelivery, lastDelivery), [lastDelivery]);
  useEffect(() => saveToStorage(STORAGE_KEYS.highContrast, highContrast), [highContrast]);

  useEffect(() => {
    ensureHighContrastStyles();
    const root = document.documentElement;
    const body = document.body;
    if (highContrast) {
      root.classList.add('high-contrast-mode');
      body.classList.add('high-contrast-mode');
    } else {
      root.classList.remove('high-contrast-mode');
      body.classList.remove('high-contrast-mode');
    }
  }, [highContrast]);

  // ----- Toasts -----

  const dismissToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((text: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, actionLabel, onAction });
  }, []);

  // ----- Auto-enable High Contrast on repeated errors / friction -----

  useEffect(() => {
    const registerError = () => {
      errorCountRef.current += 1;
      if (!highContrast && !autoEnabledRef.current && errorCountRef.current >= AUTO_CONTRAST_ERROR_THRESHOLD) {
        autoEnabledRef.current = true;
        setHighContrast(true);
        showToast('High Contrast enabled automatically after repeated errors.');
      }
    };

    const handleInvalid = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        registerError();
      }
    };

    const handleWindowError = () => {
      registerError();
    };

    const handleUnhandledRejection = () => {
      registerError();
    };

    document.addEventListener('invalid', handleInvalid, true);
    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      document.removeEventListener('invalid', handleInvalid, true);
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [highContrast, showToast]);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      showToast(next ? 'High Contrast mode enabled' : 'High Contrast mode disabled');
      return next;
    });
  }, [showToast]);

  // ----- Browser back/forward -----

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const giftId = readHistoryGiftId(event.state);
      setDetail(giftId && getGiftById(giftId) ? { giftId } : null);
      setCheckoutOpen(isHistoryCheckout(event.state));
      setConfirmedOrder(findStoredOrder(readHistoryOrderNumber(event.state)));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // ----- Scroll + focus when the screen changes -----

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    const overlayOpen = confirmedOrder !== null || checkoutOpen || detail !== null;
    if (overlayOpen) {
      window.scrollTo({ top: 0 });
    } else if (returnScrollY.current !== null) {
      window.scrollTo({ top: returnScrollY.current });
      returnScrollY.current = null;
    } else {
      window.scrollTo({ top: 0 });
    }
    let headingId = PAGE_TITLE_IDS[tab];
    if (confirmedOrder) headingId = 'confirmation-title';
    else if (checkoutOpen) headingId = 'checkout-title';
    else if (detail) headingId = 'details-title';
    const heading = document.getElementById(headingId);
    if (heading) heading.focus({ preventScroll: true });
  }, [tab, detail, checkoutOpen, confirmedOrder]);

  // ----- Navigation -----

  const closeDetails = useCallback(() => {
    if (readHistoryGiftId(window.history.state)) {
      window.history.back();
    } else {
      setDetail(null);
    }
  }, []);

  const openGift = useCallback((gift: Gift, match?: GiftMatch) => {
    returnScrollY.current = window.scrollY;
    setDetail({ giftId: gift.id, match });
    const state: HistoryDetailState = { giftFinderDetail: gift.id };
    window.history.pushState(state, '');
  }, []);

  const changeTab = useCallback(
    (next: AppTab) => {
      returnScrollY.current = null;
      setTab(next);
      closeDetails();
    },
    [closeDetails],
  );

  const goToCart = useCallback(() => {
    setSavedSection('cart');
    changeTab('saved');
  }, [changeTab]);

  // ----- Auth -----

  const handleAuthSuccess = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    setTab('home');
    setDetail(null);
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
    setDetail(null);
    setCheckoutOpen(false);
    setConfirmedOrder(null);
    setTab('home');
    setToast(null);
  }, []);

  // ----- Favorites -----

  const toggleFavorite = useCallback((giftId: string) => {
    setFavorites((previous) =>
      previous.includes(giftId) ? previous.filter((id) => id !== giftId) : [...previous, giftId],
    );
  }, []);

  // ----- Cart -----

  const quickAddToCart = useCallback(
    (gift: Gift) => {
      setCart((previous) => addGiftToCart(previous, gift.id));
      showToast(`${gift.name} added to cart`, 'View cart', goToCart);
    },
    [showToast, goToCart],
  );

  const saveCartLine = useCallback(
    (item: CartItem) => {
      const gift = getGiftById(item.giftId);
      const existed = findCartItem(cart, item.giftId) !== undefined;
      setCart((previous) => upsertCartItem(previous, item));
      if (gift) showToast(existed ? `${gift.name} updated in your cart` : `${gift.name} added to cart`);
    },
    [cart, showToast],
  );

  const changeCartItem = useCallback((giftId: string, changes: Partial<Omit<CartItem, 'giftId'>>) => {
    setCart((previous) => updateCartItem(previous, giftId, changes));
  }, []);

  const removeFromCart = useCallback(
    (giftId: string) => {
      const index = cart.findIndex((item) => item.giftId === giftId);
      if (index === -1) return;
      const removed = cart[index];
      const gift = getGiftById(giftId);
      setCart((previous) => removeCartItem(previous, giftId));
      showToast(`${gift ? gift.name : 'Item'} removed from cart`, 'Undo', () => {
        setCart((previous) => insertCartItemAt(previous, removed, index));
      });
    },
    [cart, showToast],
  );

  // ----- Checkout -----

  const openCheckout = useCallback(() => {
    if (cart.length === 0) {
      showToast('Your cart is empty. Add a gift first.');
      return;
    }
    setToast(null);
    returnScrollY.current = null;
    setCheckoutOpen(true);
    const state: HistoryCheckoutState = { giftFinderCheckout: true };
    window.history.pushState(state, '');
  }, [cart.length, showToast]);

  const closeCheckout = useCallback(() => {
    if (isHistoryCheckout(window.history.state)) {
      window.history.back();
    } else {
      setCheckoutOpen(false);
    }
  }, []);

  const placeOrder = useCallback(
    (delivery: DeliveryDetails, payment: PaymentSummary) => {
      const order = createOrder(cart, delivery, payment, {
        existingNumbers: orders.map((item) => item.orderNumber),
      });
      setOrders((previous) => [order, ...previous].slice(0, MAX_STORED_ORDERS));
      setLastDelivery(delivery);
      setCart([]);
      setSavedSection('cart');
      setConfirmedOrder(order);
      setCheckoutOpen(false);
      const state: HistoryConfirmationState = { giftFinderConfirmation: order.orderNumber };
      window.history.replaceState(state, '');
    },
    [cart, orders],
  );

  const leaveConfirmation = useCallback(() => {
    setConfirmedOrder(null);
    setTab('home');
    window.history.replaceState(null, '');
  }, []);

  const renderContrastButton = () => (
    <button
      type="button"
      onClick={toggleHighContrast}
      aria-pressed={highContrast}
      aria-label="Toggle High Contrast mode"
      className="contrast-toggle-btn"
      style={{
        ...styles.contrastBtn,
        backgroundColor: highContrast ? '#FF6881' : '#ffffff',
        color: highContrast ? '#241824' : COLORS.ink,
        borderColor: highContrast ? '#ffffff' : COLORS.ink,
      }}
    >
      {highContrast ? 'High Contrast: ON' : 'High Contrast: OFF'}
    </button>
  );

  // ----- Render -----

  if (!user) {
    return (
      <>
        {renderContrastButton()}
        <AuthPage onAuthSuccess={handleAuthSuccess} />
        <Toast message={toast} onDismiss={dismissToast} bottomOffset={32} />
      </>
    );
  }

  const detailGift = detail ? getGiftById(detail.giftId) : undefined;
  const overlayOpen = confirmedOrder !== null || checkoutOpen || detailGift !== undefined;
  const cartCount = getCartCount(cart);

  let overlay: ReactNode = null;
  if (confirmedOrder) {
    overlay = <OrderConfirmationPage order={confirmedOrder} onBackToHome={leaveConfirmation} />;
  } else if (checkoutOpen) {
    overlay = (
      <CheckoutPage cart={cart} savedDelivery={lastDelivery} onBack={closeCheckout} onPlaceOrder={placeOrder} />
    );
  } else if (detail && detailGift) {
    overlay = (
      <ProductDetailsPage
        key={detailGift.id}
        gift={detailGift}
        match={detail.match}
        isFavorite={favorites.includes(detailGift.id)}
        onToggleFavorite={toggleFavorite}
        cartItem={findCartItem(cart, detailGift.id)}
        onSaveToCart={saveCartLine}
        onGoToCart={goToCart}
        onBack={closeDetails}
      />
    );
  }

  return (
    <div style={styles.shell}>
      {renderContrastButton()}

      <main>
        {overlay}

        <div hidden={overlayOpen || tab !== 'home'}>
          <HomeView
            userName={user.fullName}
            favoriteIds={favorites}
            onToggleFavorite={toggleFavorite}
            onOpenGift={(gift) => openGift(gift)}
            onAddToCart={quickAddToCart}
            onOpenFinder={() => changeTab('finder')}
          />
        </div>

        <div hidden={overlayOpen || tab !== 'finder'}>
          <AIGiftFinderPage
            favoriteIds={favorites}
            onToggleFavorite={toggleFavorite}
            onOpenGift={openGift}
            onAddToCart={quickAddToCart}
            onBrowseAll={() => changeTab('home')}
          />
        </div>

        <div hidden={overlayOpen || tab !== 'saved'}>
          <SavedCartPage
            userName={user.fullName}
            userEmail={user.email}
            section={savedSection}
            onSectionChange={setSavedSection}
            cart={cart}
            favoriteIds={favorites}
            onOpenGift={(gift) => openGift(gift)}
            onToggleFavorite={toggleFavorite}
            onAddToCart={quickAddToCart}
            onUpdateCartItem={changeCartItem}
            onRemoveFromCart={removeFromCart}
            onCheckout={openCheckout}
            onBrowse={() => changeTab('home')}
            onLogout={handleLogout}
          />
        </div>
      </main>

      {!overlayOpen && <BottomNav activeTab={tab} onTabChange={changeTab} cartCount={cartCount} />}

      <Toast message={toast} onDismiss={dismissToast} bottomOffset={overlayOpen ? 104 : 92} />
    </div>
  );
}

const styles = {
  shell: {
    minHeight: '100vh',
    backgroundColor: COLORS.pinkBg,
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
  },
  contrastBtn: {
    position: 'fixed',
    top: '12px',
    right: '12px',
    zIndex: 9999,
    padding: '8px 12px',
    borderRadius: '999px',
    border: '2px solid',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)',
  },
} satisfies Record<string, CSSProperties>;
