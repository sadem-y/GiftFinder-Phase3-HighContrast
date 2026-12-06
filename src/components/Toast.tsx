// src/components/Toast.tsx
// Short confirmation message ("Added to cart") with an optional action
// such as "View cart" or "Undo". Auto-hides after a few seconds.

import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastProps {
  message: ToastMessage | null;
  onDismiss: () => void;
  bottomOffset?: number;
  durationMs?: number;
}

export default function Toast({ message, onDismiss, bottomOffset = 88, durationMs = 5000 }: ToastProps) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss, durationMs]);

  return (
    <div aria-live="polite" role="status" style={{ ...styles.region, bottom: bottomOffset }}>
      {message && (
        <div key={message.id} style={styles.toast}>
          <span style={{ flex: 1 }}>{message.text}</span>
          {message.actionLabel && message.onAction && (
            <button
              type="button"
              onClick={() => {
                if (message.onAction) message.onAction();
                onDismiss();
              }}
              style={styles.action}
            >
              {message.actionLabel}
            </button>
          )}
          <button type="button" onClick={onDismiss} aria-label="Dismiss message" style={styles.close}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  region: {
    position: 'fixed',
    left: 0,
    right: 0,
    zIndex: 30,
    display: 'flex',
    justifyContent: 'center',
    padding: '0 16px',
    pointerEvents: 'none',
  },
  toast: {
    pointerEvents: 'auto',
    width: '100%',
    maxWidth: 448,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 4px 4px 16px',
    borderRadius: 14,
    backgroundColor: COLORS.ink,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 500,
    boxShadow: '0 6px 20px rgba(75, 35, 101, 0.35)',
  },
  action: {
    minHeight: MIN_TOUCH,
    padding: '0 14px',
    border: 'none',
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  close: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    border: 'none',
    borderRadius: 10,
    background: 'transparent',
    color: COLORS.white,
    fontSize: 22,
    lineHeight: 1,
    cursor: 'pointer',
  },
} satisfies Record<string, CSSProperties>;

