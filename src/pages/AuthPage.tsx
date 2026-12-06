// src/pages/AuthPage.tsx
// Welcome, Log In and Create Account screens from the Gift Finder PDF.
//
// - Validation errors go through useErrorDetection (messages + per-field counters).
// - Repeated mistakes (3+ on a field) reveal a targeted help tip.
// - Email typos ("gmial.con") get a "Did you mean…?" suggestion with Use / Keep,
//   and an Undo after the correction is applied.
// - Every interactive element is at least 44 × 44 px.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { COLORS, FONT_FAMILY, MIN_TOUCH } from '../theme/colors';
import GiftLogo, { BrandHeader } from '../components/GiftLogo';
import { useErrorDetection } from '../hooks/useErrorDetection';
import { EMAIL_PATTERN, suggestEmailCorrection } from '../utils/emailSuggestions';

// ---------- Types ----------

export type AuthMode = 'welcome' | 'login' | 'signup';

export interface AuthUser {
  fullName: string;
  email: string;
}

export interface AuthPageProps {
  /** Which screen to open first. Defaults to 'welcome'. */
  initialMode?: AuthMode;
  /** Called after a successful log in or sign up. */
  onAuthSuccess: (user: AuthUser) => void;
  /** Real login call. Reject with an Error to show its message. Defaults to a demo login. */
  onLogin?: (email: string, password: string) => Promise<AuthUser>;
  /** Real sign-up call. Reject with an Error to show its message. Defaults to a demo sign-up. */
  onSignup?: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  /** Shown as a link after repeated password errors on the login screen. */
  onForgotPassword?: (email: string) => void;
}

type FieldName = 'fullName' | 'email' | 'password';

interface EmailUndoState {
  previous: string;
  corrected: string;
}

// ---------- Constants ----------

const REPEATED_ERROR_THRESHOLD = 3;
const UNDO_VISIBLE_MS = 10000;
const DEMO_DELAY_MS = 600;

const FIELD_LABELS: Record<FieldName, string> = {
  fullName: 'Full Name',
  email: 'Email address',
  password: 'Password',
};

// ---------- Demo auth (replace with your API) ----------

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function demoLogin(email: string, _password: string): Promise<AuthUser> {
  await wait(DEMO_DELAY_MS);
  return { fullName: 'Sara Ahmed', email };
}

async function demoSignup(fullName: string, email: string, _password: string): Promise<AuthUser> {
  await wait(DEMO_DELAY_MS);
  return { fullName, email };
}

// ---------- Validation ----------

function validateFullName(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter your full name.';
  if (trimmed.length < 2) return 'Your name must be at least 2 characters.';
  if (/\d/.test(trimmed)) return 'Your name can’t contain numbers.';
  return undefined;
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Please enter your email address.';
  if (/\s/.test(trimmed)) return 'Email addresses can’t contain spaces.';
  if (!trimmed.includes('@')) return 'Your email is missing the “@” symbol.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email, like name@example.com.';
  return undefined;
}

function validatePassword(value: string, mode: AuthMode): string | undefined {
  if (value.length === 0) return 'Please enter your password.';
  if (mode === 'login') {
    if (value.length < 6) return 'Password must be at least 6 characters.';
    return undefined;
  }
  if (value.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.';
  return undefined;
}

function repeatedErrorTip(field: FieldName, mode: AuthMode, canResetPassword: boolean): string {
  if (field === 'email') return 'Tip: your email should look like name@example.com, with no spaces.';
  if (field === 'fullName') return 'Tip: enter your first and last name, for example “Sara Ahmed”.';
  if (mode === 'login') {
    return canResetPassword
      ? 'Tip: check that Caps Lock is off, or reset your password below.'
      : 'Tip: check that Caps Lock is off and try again.';
  }
  return 'Tip: try a short phrase with a number, like “giftlover2026”.';
}

// ---------- Icons ----------

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
        stroke={COLORS.primary}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill={COLORS.primary} />
      {!open && <path d="M4 20 20 4" stroke={COLORS.primary} strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx="12" cy="12" r="11" fill={COLORS.errorBorder} />
      <rect x="11" y="6" width="2" height="8" rx="1" fill={COLORS.white} />
      <circle cx="12" cy="17.5" r="1.3" fill={COLORS.white} />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="11" fill={COLORS.success} />
      <path d="m7 12.5 3.2 3.2L17 9" stroke={COLORS.white} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoginIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" stroke={COLORS.white} strokeWidth="2" strokeLinecap="round" />
      <path d="M4 12h11m0 0-4-4m4 4-4 4" stroke={COLORS.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5 8 12l7 7" stroke={COLORS.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Sparkle() {
  return (
    <svg width="26" height="22" viewBox="0 0 26 22" aria-hidden="true" style={{ position: 'absolute', left: -22, top: -10 }}>
      <path d="M4 2 9 9" stroke={COLORS.accent} strokeWidth="3" strokeLinecap="round" />
      <path d="M1 12h8" stroke={COLORS.accent} strokeWidth="3" strokeLinecap="round" />
      <path d="M14 1v7" stroke={COLORS.accent} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ---------- Text field ----------

interface TextFieldProps {
  id: FieldName;
  label: string;
  type: 'text' | 'email' | 'password';
  value: string;
  placeholder: string;
  autoComplete: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  error?: string;
  tip?: string;
  focused: boolean;
  inputRef: React.RefObject<HTMLInputElement>;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onKeyUp?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}

function TextField({
  id,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  inputMode,
  error,
  tip,
  focused,
  inputRef,
  onChange,
  onFocus,
  onBlur,
  onKeyUp,
  rightSlot,
  children,
}: TextFieldProps) {
  const errorId = `${id}-error`;
  const tipId = `${id}-tip`;
  const describedBy = [error ? errorId : null, tip ? tipId : null].filter(Boolean).join(' ') || undefined;

  const borderColor = error ? COLORS.errorBorder : COLORS.inputBorder;
  const focusRing = focused
    ? `0 0 0 3px ${error ? 'rgba(229, 57, 80, 0.25)' : 'rgba(118, 86, 165, 0.25)'}`
    : 'none';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={styles.label}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoCapitalize={type === 'text' ? 'words' : 'none'}
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyUp={onKeyUp}
          style={{
            ...styles.input,
            paddingRight: rightSlot ? 56 : 16,
            borderColor,
            backgroundColor: error ? '#FFF7F8' : COLORS.white,
            boxShadow: focusRing,
          }}
        />
        {rightSlot && (
          <div style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)' }}>{rightSlot}</div>
        )}
      </div>
      <div aria-live="polite">
        {error && (
          <p id={errorId} style={styles.errorText}>
            <AlertIcon />
            <span>{error}</span>
          </p>
        )}
      </div>
      {tip && (
        <p id={tipId} style={styles.tipText}>
          {tip}
        </p>
      )}
      {children}
    </div>
  );
}

// ---------- Main component ----------

export function AuthPage({
  initialMode = 'welcome',
  onAuthSuccess,
  onLogin = demoLogin,
  onSignup = demoSignup,
  onForgotPassword,
}: AuthPageProps) {
  const errorState = useErrorDetection(
    (() => null) as unknown as Parameters<typeof useErrorDetection>[0],
  ) as unknown as {
    errors: Partial<Record<FieldName, string>>;
    errorCounts: Partial<Record<FieldName, number>>;
    totalErrorCount?: number;
    recordError?: (field: FieldName | 'form', message?: string) => void;
    clearError?: (field: FieldName | 'form') => void;
    resetErrors?: () => void;
  };
  const errors = errorState.errors ?? {};
  const errorCounts = errorState.errorCounts ?? {};
  const totalErrorCount =
    errorState.totalErrorCount ??
    Object.values(errorCounts).reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const recordError =
    errorState.recordError ?? ((_field: FieldName, _message?: string) => {});
  const clearError = errorState.clearError ?? ((_field: FieldName) => {});
  const resetErrors = errorState.resetErrors ?? (() => {});

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [dismissedSuggestionFor, setDismissedSuggestionFor] = useState<string | null>(null);
  const [emailUndo, setEmailUndo] = useState<EmailUndoState | null>(null);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const suggestionButtonRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const refs: Record<FieldName, React.RefObject<HTMLInputElement | null>> = {
    fullName: fullNameRef,
    email: emailRef,
    password: passwordRef,
  };

  // Hide the Undo banner after a while.
  useEffect(() => {
    if (!emailUndo) return undefined;
    const timer = setTimeout(() => setEmailUndo(null), UNDO_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [emailUndo]);

  // Move focus to the heading when switching screens (screen-reader friendly),
  // but not on the very first render.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, [mode]);

  const validateField = useCallback(
    (field: FieldName, value: string): string | undefined => {
      if (field === 'fullName') return validateFullName(value);
      if (field === 'email') return validateEmail(value);
      return validatePassword(value, mode);
    },
    [mode],
  );

  const checkEmailSuggestion = useCallback(
    (value: string) => {
      const suggestion = suggestEmailCorrection(value);
      if (suggestion && value.trim().toLowerCase() !== dismissedSuggestionFor) {
        setEmailSuggestion(suggestion);
        return suggestion;
      }
      setEmailSuggestion(null);
      return null;
    },
    [dismissedSuggestionFor],
  );

  // ----- Change / blur handlers -----

  const handleChange = (field: FieldName, value: string) => {
    if (field === 'fullName') setFullName(value);
    if (field === 'email') {
      setEmail(value);
      setEmailSuggestion(null);
      setEmailUndo(null);
    }
    if (field === 'password') setPassword(value);
    setSummary(null);
    clearError('form' as any);

    // If the field is already showing an error, clear it as soon as it's fixed
    // (live feedback without counting each keystroke as a new error).
    if (errors[field] && validateField(field, value) === undefined) {
      clearError(field);
    }
  };

  const handleBlur = (field: FieldName, value: string) => {
    setFocusedField(null);
    // Don't flag empty fields just because the user tabbed past them.
    if (value.length === 0) return;
    const message = validateField(field, value);
    if (message) {
      recordError(field, message);
    } else {
      clearError(field);
      if (field === 'email') checkEmailSuggestion(value);
    }
  };

  const handlePasswordKeyUp = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'));
    }
  };

  // ----- Email suggestion actions -----

  const acceptSuggestion = () => {
    if (!emailSuggestion) return;
    setEmailUndo({ previous: email, corrected: emailSuggestion });
    setEmail(emailSuggestion);
    setEmailSuggestion(null);
    setSummary(null);
    clearError('email');
    if (emailRef.current) emailRef.current.focus();
  };

  const keepOriginalEmail = () => {
    setDismissedSuggestionFor(email.trim().toLowerCase());
    setEmailSuggestion(null);
    setSummary(null);
    if (emailRef.current) emailRef.current.focus();
  };

  const undoEmailCorrection = () => {
    if (!emailUndo) return;
    setEmail(emailUndo.previous);
    setDismissedSuggestionFor(emailUndo.previous.trim().toLowerCase());
    setEmailUndo(null);
    if (emailRef.current) emailRef.current.focus();
  };

  // ----- Mode switching -----

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setPassword('');
    setShowPassword(false);
    setCapsLockOn(false);
    setSummary(null);
    setEmailSuggestion(null);
    setEmailUndo(null);
    setDismissedSuggestionFor(null);
    resetErrors();
  };

  // ----- Submit -----

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const fields: FieldName[] = mode === 'signup' ? ['fullName', 'email', 'password'] : ['email', 'password'];
    const values: Record<FieldName, string> = { fullName, email, password };

    const invalid: FieldName[] = [];
    fields.forEach((field) => {
      const message = validateField(field, values[field]);
      if (message) {
        recordError(field, message);
        invalid.push(field);
      } else {
        clearError(field);
      }
    });

    if (invalid.length > 0) {
      setSummary(
        invalid.length === 1
          ? `Please fix the ${FIELD_LABELS[invalid[0]].toLowerCase()} field.`
          : `Please fix ${invalid.length} fields: ${invalid.map((f) => FIELD_LABELS[f]).join(', ')}.`,
      );
      const firstRef = refs[invalid[0]];
      if (firstRef.current) firstRef.current.focus();
      return;
    }

    // Email looks valid, but may contain a domain typo: ask once before submitting.
    const suggestion = checkEmailSuggestion(email);
    if (suggestion) {
      setSummary('Please confirm your email address before continuing.');
      // Wait for the suggestion box to render, then move focus to it.
      setTimeout(() => {
        if (suggestionButtonRef.current) suggestionButtonRef.current.focus();
      }, 0);
      return;
    }

    setSummary(null);
    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const user =
        mode === 'signup'
          ? await onSignup(fullName.trim(), cleanEmail, password)
          : await onLogin(cleanEmail, password);
      onAuthSuccess(user);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : mode === 'signup'
            ? 'We couldn’t create your account. Please try again.'
            : 'Email or password is incorrect. Please try again.';
      recordError('form' as any, message);
      setSummary(message);
    } finally {
      setSubmitting(false);
    }
  };

  // ----- Pieces -----

  // Show a targeted tip only while the field is still wrong after repeated attempts.
  const tipFor = (field: FieldName): string | undefined =>
    errors[field] && (errorCounts[field] ?? 0) >= REPEATED_ERROR_THRESHOLD
      ? repeatedErrorTip(field, mode, Boolean(onForgotPassword))
      : undefined;

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((previous) => !previous)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
      aria-controls="password"
      style={styles.iconButton}
    >
      <EyeIcon open={!showPassword} />
    </button>
  );

  const emailExtras = (
    <>
      {emailSuggestion && (
        <div role="status" style={styles.suggestionBox}>
          <p style={{ margin: 0, color: COLORS.ink, fontSize: 14 }}>
            Did you mean <strong style={{ wordBreak: 'break-all' }}>{emailSuggestion}</strong>?
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button ref={suggestionButtonRef} type="button" onClick={acceptSuggestion} style={styles.smallPrimaryButton}>
              Use this email
            </button>
            <button type="button" onClick={keepOriginalEmail} style={styles.smallGhostButton}>
              Keep mine
            </button>
          </div>
        </div>
      )}
      {emailUndo && (
        <div role="status" style={styles.undoBox}>
          <CheckIcon />
          <p style={{ margin: 0, flex: 1, fontSize: 14, color: COLORS.ink }}>
            Changed to <strong style={{ wordBreak: 'break-all' }}>{emailUndo.corrected}</strong>
          </p>
          <button type="button" onClick={undoEmailCorrection} style={styles.undoButton}>
            Undo
          </button>
        </div>
      )}
    </>
  );

  const passwordExtras = (
    <>
      {capsLockOn && focusedField === 'password' && (
        <p role="status" style={styles.tipText}>
          Caps Lock is on.
        </p>
      )}
      {mode === 'login' && onForgotPassword && (errorCounts.password ?? 0) >= REPEATED_ERROR_THRESHOLD && (
        <button type="button" onClick={() => onForgotPassword(email.trim())} style={styles.textLinkButton}>
          Forgot your password?
        </button>
      )}
    </>
  );

  const errorSummary = summary && (
    <div role="alert" style={styles.summaryBox}>
      <AlertIcon />
      <div>
        <p style={{ margin: 0 }}>{summary}</p>
        {totalErrorCount >= REPEATED_ERROR_THRESHOLD * 2 && (
          <p style={{ margin: '4px 0 0', fontWeight: 400 }}>
            Still stuck? Check each field’s tip below.
          </p>
        )}
      </div>
    </div>
  );

  // ---------- Welcome screen ----------

  if (mode === 'welcome') {
    return (
      <main style={styles.page}>
        <div style={{ ...styles.column, justifyContent: 'center', minHeight: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, marginBottom: 48 }}>
            <GiftLogo size={170} title="Gift Finder welcome gift" />
            <h1 ref={headingRef} tabIndex={-1} style={{ ...styles.title, fontSize: 30, outline: 'none' }}>
              Gift Finder
            </h1>
            <p style={styles.subtitle}>Find the perfect gift for every occasion</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <button type="button" onClick={() => switchMode('login')} style={styles.primaryButton}>
              <LoginIcon />
              <span>Log In</span>
            </button>
            <button type="button" onClick={() => switchMode('signup')} style={styles.secondaryButton}>
              Create Account
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---------- Log In / Create Account ----------

  const isLogin = mode === 'login';

  return (
    <main style={styles.page}>
      <div style={styles.column}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: -10 }}>
          <button type="button" onClick={() => switchMode('welcome')} aria-label="Back to welcome" style={styles.iconButton}>
            <BackIcon />
          </button>
          <BrandHeader />
        </header>

        <div style={{ textAlign: 'center', marginTop: 56, marginBottom: 28 }}>
          <h1 ref={headingRef} tabIndex={-1} style={{ ...styles.title, position: 'relative', display: 'inline-block', outline: 'none' }}>
            {isLogin && <Sparkle />}
            {isLogin ? 'Welcome back!' : 'Create Your Account'}
          </h1>
          <p style={styles.subtitle}>Find the perfect gift for every occasion</p>
        </div>

        <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {errorSummary}

          {!isLogin && (
            <TextField
              id="fullName"
              label="Full Name"
              type="text"
              value={fullName}
              placeholder="e.g. Sara Ahmed"
              autoComplete="name"
              error={errors.fullName}
              tip={tipFor('fullName')}
              focused={focusedField === 'fullName'}
              inputRef={fullNameRef as any}
              onChange={(value) => handleChange('fullName', value)}
              onFocus={() => setFocusedField('fullName')}
              onBlur={() => handleBlur('fullName', fullName)}
            />
          )}

          <TextField
            id="email"
            label="Email address"
            type="email"
            value={email}
            placeholder="name@example.com"
            autoComplete="email"
            inputMode="email"
            error={errors.email}
            tip={tipFor('email')}
            focused={focusedField === 'email'}
            inputRef={emailRef as any}
            onChange={(value) => handleChange('email', value)}
            onFocus={() => setFocusedField('email')}
            onBlur={() => handleBlur('email', email)}
          >
            {emailExtras}
          </TextField>

          <TextField
            id="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            placeholder={isLogin ? 'Your password' : 'At least 8 characters, with a number'}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            error={errors.password}
            tip={tipFor('password')}
            focused={focusedField === 'password'}
            inputRef={passwordRef as any}
            onChange={(value) => handleChange('password', value)}
            onFocus={() => setFocusedField('password')}
            onBlur={() => handleBlur('password', password)}
            onKeyUp={handlePasswordKeyUp}
            rightSlot={passwordToggle}
          >
            {passwordExtras}
          </TextField>

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            style={{
              ...styles.primaryButton,
              marginTop: 8,
              backgroundColor: submitting ? COLORS.disabled : COLORS.primary,
              cursor: submitting ? 'wait' : 'pointer',
            }}
          >
            {isLogin && !submitting && <LoginIcon />}
            <span>
              {submitting ? (isLogin ? 'Logging in…' : 'Creating account…') : isLogin ? 'Log In' : 'Sign Up'}
            </span>
          </button>
        </form>

        {isLogin ? (
          <>
            <div style={styles.divider} aria-hidden="true">
              <span style={styles.dividerLine} />
              <span style={{ color: COLORS.ink, fontSize: 14 }}>or</span>
              <span style={styles.dividerLine} />
            </div>
            <button type="button" onClick={() => switchMode('signup')} style={styles.secondaryButton}>
              Create Account
            </button>
          </>
        ) : (
          <p style={{ textAlign: 'center', color: COLORS.ink, fontSize: 14, margin: '16px 0 0' }}>
            Already have an account?{' '}
            <button type="button" onClick={() => switchMode('login')} style={styles.textLinkButton}>
              Log in
            </button>
          </p>
        )}
      </div>
    </main>
  );
}

// ---------- Styles ----------

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: COLORS.pinkBg,
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    display: 'flex',
    justifyContent: 'center',
    boxSizing: 'border-box',
    padding: '20px 24px 40px',
  },
  column: {
    width: '100%',
    maxWidth: 420,
    display: 'flex',
    flexDirection: 'column',
  },
  title: {
    margin: 0,
    fontSize: 28,
    fontWeight: 800,
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  subtitle: {
    margin: '8px 0 0',
    fontSize: 14,
    color: COLORS.mutedText,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: 600,
    color: COLORS.ink,
  },
  input: {
    width: '100%',
    minHeight: 52,
    boxSizing: 'border-box',
    padding: '12px 16px',
    fontSize: 16, // 16px prevents iOS zoom on focus
    fontFamily: FONT_FAMILY,
    color: COLORS.ink,
    border: '1.5px solid',
    borderRadius: 12,
    outline: 'none',
    transition: 'box-shadow 120ms ease, border-color 120ms ease',
  },
  errorText: {
    display: 'flex',
    gap: 6,
    margin: 0,
    fontSize: 13,
    fontWeight: 500,
    color: COLORS.errorText,
    lineHeight: 1.4,
  },
  tipText: {
    margin: 0,
    padding: '8px 12px',
    fontSize: 13,
    color: COLORS.ink,
    backgroundColor: COLORS.lavenderBg,
    borderRadius: 10,
    lineHeight: 1.4,
  },
  primaryButton: {
    minHeight: 52,
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(118, 86, 165, 0.3)',
  },
  secondaryButton: {
    minHeight: 52,
    width: '100%',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.accent,
    color: COLORS.ink,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(255, 222, 102, 0.45)',
  },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    padding: 0,
  },
  textLinkButton: {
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
    alignSelf: 'flex-start',
  },
  suggestionBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    border: `1.5px dashed ${COLORS.primary}`,
  },
  smallPrimaryButton: {
    minHeight: MIN_TOUCH,
    padding: '0 16px',
    border: 'none',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  smallGhostButton: {
    minHeight: MIN_TOUCH,
    padding: '0 16px',
    border: `1.5px solid ${COLORS.primary}`,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  undoBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '4px 4px 4px 12px',
    borderRadius: 12,
    backgroundColor: COLORS.white,
    border: `1.5px solid ${COLORS.success}`,
  },
  undoButton: {
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    padding: '0 14px',
    border: 'none',
    borderRadius: 10,
    backgroundColor: COLORS.lavenderBg,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  summaryBox: {
    display: 'flex',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    border: `1.5px solid ${COLORS.errorBorder}`,
    color: COLORS.errorText,
    fontSize: 14,
    fontWeight: 600,
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    margin: '20px 0',
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.primary,
    opacity: 0.6,
  },
};

export default AuthPage;
