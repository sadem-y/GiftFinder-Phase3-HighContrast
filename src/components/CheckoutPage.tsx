import { useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, FormEvent, MouseEvent } from 'react';
import { useErrorDetection } from '../hooks/useErrorDetection';

/* ---------- Design System ---------- */
const C = {
  primary: '#7656A5',
  secondary: '#FFDE66',
  accent: '#FF6881',
  surface: '#F8F3FC',
  background: '#FFF0F3',
  text: '#4B2365',
  success: '#65BFA6',
  error: '#E53950',
  errorText: '#B4233A', // darker shade of Error so small text stays readable
  white: '#FFFFFF',
};
const HEADING = "'Poppins', sans-serif";
const BODY = "'Inter', sans-serif";

/* ---------- Data ---------- */
type FormValues = {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
};
type Field = keyof FormValues;

const EMPTY: FormValues = {
  fullName: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
};

// Sample codes for the prototype. The real code depends on the district.
const CITY_POSTAL_CODES: Record<string, string> = {
  Riyadh: '12211',
  Jeddah: '23214',
  Makkah: '24231',
  Madinah: '42311',
  Dammam: '32241',
  Khobar: '34423',
  Taif: '26521',
  Tabuk: '47311',
  Abha: '62521',
};

const PAYMENT_METHODS = [
  'Credit / Debit Card',
  'Apple Pay',
  'Cash on Delivery',
];
const SUBTOTAL = 320;
const DELIVERY = 15;

/* ---------- Validation and corrections ---------- */
function validate(field: Field, values: FormValues): string | null {
  const value = values[field].trim();
  switch (field) {
    case 'fullName':
      if (!value) return 'Enter your full name.';
      return value.split(/\s+/).length < 2
        ? 'Enter both first and last name.'
        : null;
    case 'phone':
      if (!value) return 'Phone number is required.';
      return /^05\d{8}$/.test(value)
        ? null
        : 'Use the format 05XXXXXXXX (10 digits).';
    case 'address':
      if (!value) return 'Address is required.';
      return value.length < 8 ? 'Add the street and district.' : null;
    case 'city':
      return value ? null : 'Choose your city.';
    case 'postalCode':
      if (!value) return 'Postal code is required.';
      return /^\d{5}$/.test(value) ? null : 'Postal code must be 5 digits.';
  }
}

/** Converts Arabic-Indic digits (٠-٩) to 0-9. */
const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/** +9665…, 009665…, 9665…, 5… or "05x xxx xxxx" -> 05XXXXXXXX, else null. */
function normalizeSaudiPhone(raw: string): string | null {
  const compact = toLatinDigits(raw).replace(/[\s\-().]/g, '');
  const match = compact.match(/^(?:\+966|00966|966)?0?(5\d{8})$/);
  return match ? `0${match[1]}` : null;
}

type Fix = { value: string; label: string };

/** A one-click correction, only when we can offer a valid value. */
function getFix(field: Field, values: FormValues): Fix | null {
  if (field === 'phone') {
    const phone = normalizeSaudiPhone(values.phone);
    return phone && phone !== values.phone
      ? { value: phone, label: `Convert to ${phone}` }
      : null;
  }
  if (field === 'postalCode') {
    const code = CITY_POSTAL_CODES[values.city];
    return code
      ? { value: code, label: `Use ${code} (sample for ${values.city})` }
      : null;
  }
  return null;
}

const HINTS: Record<Field, string> = {
  fullName: 'Example: Sara Ahmed',
  phone: 'Saudi mobile numbers start with 05, e.g. 0501234567.',
  address: 'Example: King Fahd Rd, Al Olaya',
  city: 'Pick the delivery city from the list.',
  postalCode: 'Choose a city to get a suggested code, or type your 5 digits.',
};

const INPUTS: {
  name: Field;
  label: string;
  placeholder: string;
  type?: string;
  inputMode?: 'tel' | 'numeric';
  autoComplete: string;
}[] = [
  {
    name: 'fullName',
    label: 'Full Name',
    placeholder: 'Sara Ahmed',
    autoComplete: 'name',
  },
  {
    name: 'phone',
    label: 'Phone Number',
    placeholder: '05XXXXXXXX',
    type: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel',
  },
  {
    name: 'address',
    label: 'Address',
    placeholder: 'Street, district',
    autoComplete: 'street-address',
  },
  {
    name: 'city',
    label: 'City',
    placeholder: 'Select a city',
    autoComplete: 'address-level2',
  },
  {
    name: 'postalCode',
    label: 'Postal Code',
    placeholder: '5 digits',
    inputMode: 'numeric',
    autoComplete: 'postal-code',
  },
];

// Keeps focus in the current input, so clicking a button is not counted twice.
const keepFocus = (e: MouseEvent) => e.preventDefault();

export default function CheckoutPage({ onSuccess }: { onSuccess?: () => void }) {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [payment, setPayment] = useState(PAYMENT_METHODS[0]);
  const [completed, setCompleted] = useState(false);
  const [undo, setUndo] = useState<{ field: Field; previous: string } | null>(
    null
  );
  const skipBlur = useRef(false);
  // Field we focused ourselves: leaving it untouched is not a new error.
  const autoFocused = useRef<Field | null>(null);

  const {
    errors,
    errorCounts,
    failedSubmitAttempts,
    problematicFields,
    isProblematic,
    handleBlur,
    handleChange,
    handleSubmit,
  } = useErrorDetection<FormValues>(validate);

  const update = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    setCompleted(false);
    setUndo(null);
    autoFocused.current = null;
    handleChange(field, next);
  };

  const onBlur = (field: Field, e: FocusEvent) => {
    // Tabbing to Submit or a fix button must not add an extra error.
    const target = e.relatedTarget as HTMLElement | null;
    if (skipBlur.current || target?.dataset.noCount) return;
    if (autoFocused.current === field) {
      autoFocused.current = null;
      return;
    }
    handleBlur(field, values);
  };

  /** Moves focus without counting the blur it causes. */
  const focusQuietly = (field: Field) => {
    skipBlur.current = true;
    document.getElementById(field)?.focus();
    skipBlur.current = false;
  };

  const applyFix = (field: Field, fix: Fix) => {
    const previous = values[field];
    update(field, fix.value);
    setUndo({ field, previous });
    focusQuietly(field);
  };

  const undoFix = () => {
    if (!undo) return;
    update(undo.field, undo.previous);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const invalid = handleSubmit(values);
    setCompleted(invalid.length === 0);
    setUndo(null);
    if (invalid.length > 0) {
      const first = invalid[0] as Field;
      focusQuietly(first);
      autoFocused.current = first;
    } else {
      onSuccess?.();
    }
  };

  const renderField = ({
    name,
    label,
    placeholder,
    type,
    inputMode,
    autoComplete,
  }: (typeof INPUTS)[number]) => {
    const error = errors[name];
    const problem = isProblematic(name);
    const fix = problem ? getFix(name, values) : null;

    const control: CSSProperties = {
      ...styles.input,
      borderColor: problem ? C.error : error ? C.accent : '#CDBBE3',
      borderWidth: problem ? 2 : 1,
      background: problem ? '#FDECEE' : C.white,
    };
    const common = {
      id: name,
      name,
      value: values[name],
      autoComplete,
      style: control,
      'aria-invalid': Boolean(error),
      'aria-describedby': error ? `${name}-msg` : undefined,
      onBlur: (e: FocusEvent) => onBlur(name, e),
    };

    return (
      <div key={name} style={styles.field}>
        <div style={styles.labelRow}>
          <label
            htmlFor={name}
            style={{ ...styles.label, color: problem ? C.errorText : C.text }}
          >
            {label}
          </label>
          {problem && (
            <span style={styles.badge}>{errorCounts[name]} errors</span>
          )}
        </div>

        {name === 'city' ? (
          <select {...common} onChange={(e) => update(name, e.target.value)}>
            <option value="">{placeholder}</option>
            {Object.keys(CITY_POSTAL_CODES).map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={type ?? 'text'}
            inputMode={inputMode}
            placeholder={placeholder}
            onChange={(e) => update(name, e.target.value)}
          />
        )}

        {error && (
          <div
            id={`${name}-msg`}
            style={{ ...styles.message, color: problem ? C.errorText : C.text }}
          >
            <span aria-hidden="true">⚠ </span>
            {error}
            {problem && !fix && <div style={styles.hint}>{HINTS[name]}</div>}
          </div>
        )}

        {fix && (
          <button
            type="button"
            data-no-count="true"
            onMouseDown={keepFocus}
            onClick={() => applyFix(name, fix)}
            style={styles.fixButton}
          >
            ✨ {fix.label}
          </button>
        )}

        {undo?.field === name && (
          <div role="status" style={styles.fixed}>
            <span>
              ✓ Corrected.
              {name === 'postalCode' && ' Check that it matches your district.'}
            </span>
            <button type="button" onClick={undoFix} style={styles.undo}>
              Undo
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <main style={styles.page}>
      <style>{globalCss}</style>
      <div style={styles.container}>
        <header>
          <p style={styles.brand}>🎁 Gift Finder</p>
          <h1 style={styles.h1}>Checkout</h1>
          <p style={styles.subtitle}>Complete your purchase</p>
        </header>

        <form onSubmit={onSubmit} noValidate>
          <div role="alert">
            {failedSubmitAttempts > 0 && Object.keys(errors).length > 0 && (
              <div style={styles.banner}>
                <strong>Please fix the highlighted fields.</strong>
                <span style={styles.badge}>Attempt {failedSubmitAttempts}</span>
                {problematicFields.length > 0 && (
                  <div style={{ width: '100%' }}>
                    Needs attention:{' '}
                    {INPUTS.filter((f) => problematicFields.includes(f.name))
                      .map((f) => f.label)
                      .join(', ')}
                  </div>
                )}
              </div>
            )}
          </div>

          <section style={styles.card}>
            <h2 style={styles.h2}>Shipping Information</h2>
            {INPUTS.map(renderField)}
          </section>

          <fieldset style={{ ...styles.card, border: 'none' }}>
            <legend style={styles.srOnly}>Payment Method</legend>
            <h2 style={styles.h2} aria-hidden="true">
              Payment Method
            </h2>
            {PAYMENT_METHODS.map((method) => (
              <label key={method} style={styles.radioRow}>
                <input
                  type="radio"
                  name="payment"
                  checked={payment === method}
                  onChange={() => setPayment(method)}
                  style={{ accentColor: C.primary, width: 20, height: 20 }}
                />
                {method}
              </label>
            ))}
          </fieldset>

          <section style={styles.card}>
            <h2 style={styles.h2}>Order Summary</h2>
            <div style={styles.summaryRow}>
              <span>Subtotal</span>
              <span>{SUBTOTAL} SAR</span>
            </div>
            <div style={styles.summaryRow}>
              <span>Delivery</span>
              <span>{DELIVERY} SAR</span>
            </div>
            <div style={{ ...styles.summaryRow, ...styles.total }}>
              <span>Total</span>
              <span>{SUBTOTAL + DELIVERY} SAR</span>
            </div>
          </section>

          <div role="status">
            {completed && (
              <div style={styles.success}>
                ✓ Shipping details complete. Paying by {payment}.
              </div>
            )}
          </div>

          <button
            type="submit"
            data-no-count="true"
            onMouseDown={keepFocus}
            style={styles.submit}
          >
            Continue to Review →
          </button>
        </form>
      </div>
    </main>
  );
}

/* ---------- Styles ---------- */
const globalCss = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@600;700&display=swap');
body { margin: 0; background: ${C.background}; }
*, *::before, *::after { box-sizing: border-box; }
input:focus-visible, select:focus-visible, button:focus-visible {
  outline: 3px solid ${C.primary};
  outline-offset: 2px;
}
button[type="submit"]:hover { filter: brightness(1.1); }
button[type="submit"]:active { filter: brightness(0.85); }
`;

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: C.background,
    color: C.text,
    fontFamily: BODY,
    fontSize: 16,
    textAlign: 'left',
    padding: 16,
  },
  container: { maxWidth: 440, margin: '0 auto' },
  brand: { margin: 0, fontFamily: HEADING, fontWeight: 700, color: C.primary },
  h1: {
    margin: '8px 0 0',
    fontFamily: HEADING,
    fontWeight: 700,
    fontSize: 28,
    color: C.text,
  },
  subtitle: { margin: '0 0 16px' },
  h2: {
    margin: '0 0 12px',
    fontFamily: HEADING,
    fontWeight: 600,
    fontSize: 20,
    color: C.text,
  },
  card: {
    background: C.surface,
    borderRadius: 16,
    padding: 16,
    margin: '0 0 16px',
  },
  field: { marginBottom: 14 },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: { fontSize: 14, fontWeight: 600 },
  input: {
    width: '100%',
    minHeight: 44,
    padding: '10px 12px',
    borderStyle: 'solid',
    borderRadius: 10,
    fontFamily: BODY,
    fontSize: 16,
    color: C.text,
  },
  badge: {
    background: C.errorText,
    color: C.white,
    borderRadius: 999,
    padding: '3px 10px',
    fontSize: 14,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  message: { marginTop: 4, fontSize: 14 },
  hint: { marginTop: 2, color: C.text, fontSize: 12 },
  fixButton: {
    marginTop: 8,
    minHeight: 44,
    width: '100%',
    background: C.secondary,
    color: C.text,
    border: 'none',
    borderRadius: 10,
    fontFamily: BODY,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  fixed: {
    marginTop: 8,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: '4px 4px 4px 12px',
    borderRadius: 10,
    border: `2px solid ${C.success}`,
    background: C.white,
    fontSize: 14,
  },
  undo: {
    minHeight: 44,
    minWidth: 64,
    background: 'transparent',
    border: 'none',
    color: C.primary,
    fontWeight: 600,
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  banner: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 16,
    borderRadius: 12,
    border: `2px solid ${C.error}`,
    background: C.white,
    fontSize: 14,
  },
  radioRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    cursor: 'pointer',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '4px 0',
  },
  total: {
    borderTop: `2px solid ${C.accent}`,
    marginTop: 8,
    paddingTop: 10,
    fontFamily: HEADING,
    fontWeight: 700,
    fontSize: 20,
  },
  success: {
    background: C.success,
    color: C.text,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontWeight: 600,
  },
  submit: {
    width: '100%',
    minHeight: 48,
    background: C.primary,
    color: C.white,
    border: 'none',
    borderRadius: 999,
    fontFamily: HEADING,
    fontWeight: 600,
    fontSize: 16,
    cursor: 'pointer',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clipPath: 'inset(50%)',
  },
};
