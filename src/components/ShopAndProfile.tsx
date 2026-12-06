import { useState } from 'react';
import type { GiftItem } from './HomeAndFinder';

export interface CartEntry {
  item: GiftItem;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  date: string;
  total: number;
  itemsCount: number;
  status: string;
}

interface ProductDetailsViewProps {
  product: GiftItem;
  onAddToCart: (item: GiftItem) => void;
  onGoToCart: () => void;
  onBack: () => void;
}

export function ProductDetailsView({
  product,
  onAddToCart,
  onGoToCart,
  onBack,
}: ProductDetailsViewProps) {
  const [addedBanner, setAddedBanner] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <button
        type="button"
        onClick={onBack}
        style={{ alignSelf: 'flex-start', minHeight: '44px', padding: '0 10px', background: 'transparent', border: 'none', color: '#7656A5', fontWeight: 600, cursor: 'pointer' }}
      >
        ← Back
      </button>

      <div style={{ background: '#F8F3FC', borderRadius: '20px', padding: '18px' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: '#7656A5' }}>{product.badge}</span>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '24px', margin: '6px 0' }}>{product.name}</h1>
        <p style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 6px' }}>{product.price} SAR</p>
        <p style={{ fontSize: '13px', color: '#64437A', margin: '0 0 14px' }}>
          ★ {product.rating} ({product.reviewsCount} reviews)
        </p>
        <p style={{ fontSize: '14px', lineHeight: 1.5, margin: '0 0 16px' }}>{product.description}</p>

        <h3 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '15px', margin: '0 0 8px' }}>
          Why is it a great gift?
        </h3>
        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px' }}>
          {product.reasons.map((r, idx) => (
            <li key={idx}>{r}</li>
          ))}
        </ul>
      </div>

      {addedBanner && (
        <div style={{ background: '#E7F8F3', border: '1px solid #65BFA6', color: '#1E5E4B', borderRadius: '12px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: '14px' }}>✓ Added to Cart</span>
          <button
            type="button"
            onClick={onGoToCart}
            style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: 'none', background: '#65BFA6', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
          >
            View Cart
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          onAddToCart(product);
          setAddedBanner(true);
        }}
        style={{ minHeight: '48px', borderRadius: '14px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 700, fontSize: '15px', cursor: 'pointer' }}
      >
        Add to Cart
      </button>
    </div>
  );
}

interface CartViewProps {
  cart: CartEntry[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  lastRemoved: CartEntry | null;
  onUndoRemove: () => void;
  onProceedToCheckout: (totalAmount: number) => void;
}

export function CartView({
  cart,
  onUpdateQty,
  onRemoveItem,
  lastRemoved,
  onUndoRemove,
  onProceedToCheckout,
}: CartViewProps) {
  const deliveryFee = cart.length > 0 ? 15 : 0;
  const subtotal = cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const total = subtotal + deliveryFee;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '22px', margin: 0 }}>Your Cart</h1>

      {lastRemoved && (
        <div style={{ background: '#FFF8E1', border: '1px solid #FFDE66', borderRadius: '12px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px' }}>Removed &ldquo;{lastRemoved.item.name}&rdquo;</span>
          <button
            type="button"
            onClick={onUndoRemove}
            style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
          >
            Undo
          </button>
        </div>
      )}

      {cart.length === 0 ? (
        <div style={{ background: '#F8F3FC', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
          <p style={{ margin: 0, color: '#64437A' }}>Your cart is currently empty.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {cart.map(({ item, quantity }) => (
              <div key={item.id} style={{ background: '#F8F3FC', borderRadius: '16px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '15px' }}>{item.name}</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64437A' }}>{item.price} SAR each</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => onUpdateQty(item.id, -1)}
                    style={{ minWidth: '44px', minHeight: '44px', borderRadius: '10px', border: '1px solid #D8C8EC', background: '#FFFFFF', color: '#4B2365', fontWeight: 700, cursor: 'pointer' }}
                  >
                    -
                  </button>
                  <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 700 }}>{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => onUpdateQty(item.id, 1)}
                    style={{ minWidth: '44px', minHeight: '44px', borderRadius: '10px', border: '1px solid #D8C8EC', background: '#FFFFFF', color: '#4B2365', fontWeight: 700, cursor: 'pointer' }}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemoveItem(item.id)}
                    style={{ minWidth: '44px', minHeight: '44px', borderRadius: '10px', border: 'none', background: '#FDECEF', color: '#B4233A', fontWeight: 700, cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: '#F8F3FC', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <span>Subtotal</span>
              <span>{subtotal} SAR</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <span>Delivery</span>
              <span>{deliveryFee} SAR</span>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #E5D9F2', width: '100%', margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '17px', fontWeight: 700 }}>
              <span>Total</span>
              <span>{total} SAR</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onProceedToCheckout(total)}
            style={{ minHeight: '48px', borderRadius: '14px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 700, fontSize: '15px', cursor: 'pointer' }}
          >
            Proceed to Checkout ({total} SAR) →
          </button>
        </>
      )}
    </div>
  );
}

interface OrderConfirmationViewProps {
  order: OrderRecord | null;
  onBackHome: () => void;
}

export function OrderConfirmationView({ order, onBackHome }: OrderConfirmationViewProps) {
  return (
    <div style={{ background: '#F8F3FC', borderRadius: '20px', padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ fontSize: '36px' }}>🎉</div>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '22px', margin: 0 }}>Order Placed Successfully!</h1>
      {order && (
        <p style={{ margin: 0, fontSize: '14px', color: '#64437A' }}>
          Order <strong>{order.id}</strong> • Total: <strong>{order.total} SAR</strong> ({order.itemsCount} items)
        </p>
      )}
      <button
        type="button"
        onClick={onBackHome}
        style={{ minHeight: '48px', borderRadius: '14px', border: 'none', background: '#7656A5', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', marginTop: '8px' }}
      >
        Back to Home
      </button>
    </div>
  );
}

interface ProfileViewProps {
  userName: string;
  userEmail: string;
  favoritesCount: number;
  orders: OrderRecord[];
  onLogout: () => void;
}

export function ProfileView({
  userName,
  userEmail,
  favoritesCount,
  orders,
  onLogout,
}: ProfileViewProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ background: '#F8F3FC', borderRadius: '18px', padding: '18px' }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '22px', margin: '0 0 4px' }}>{userName}</h1>
        <p style={{ margin: '0 0 10px', fontSize: '14px', color: '#64437A' }}>{userEmail}</p>
        <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#7656A5' }}>
          Saved Favorites: {favoritesCount} • Orders: {orders.length}
        </p>
      </div>

      <div style={{ background: '#F8F3FC', borderRadius: '18px', padding: '16px' }}>
        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontSize: '16px', margin: '0 0 10px' }}>Order History</h2>
        {orders.length === 0 ? (
          <p style={{ margin: 0, fontSize: '13px', color: '#64437A' }}>No orders placed yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {orders.map((ord) => (
              <div key={ord.id} style={{ background: '#FFFFFF', borderRadius: '12px', padding: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <div>
                  <strong>{ord.id}</strong> • {ord.date}
                </div>
                <div style={{ fontWeight: 700 }}>{ord.total} SAR</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onLogout}
        style={{ minHeight: '46px', borderRadius: '14px', border: '2px solid #E53950', background: '#FFFFFF', color: '#B4233A', fontWeight: 700, cursor: 'pointer' }}
      >
        Log Out
      </button>
    </div>
  );
}