import { useCallback, useState } from 'react';

/** A field becomes "problematic" once it has failed this many times. */
export const PROBLEM_THRESHOLD = 2;

/** Returns an error message, or null when the value is valid. */
export type Validator<V> = (field: keyof V, values: V) => string | null;

type FieldMap<V, T> = Partial<Record<keyof V, T>>;

export function useErrorDetection<V extends Record<string, string>>(
  validate: Validator<V>,
) {
  const [errors, setErrors] = useState<FieldMap<V, string>>({});
  const [errorCounts, setErrorCounts] = useState<FieldMap<V, number>>({});
  const [failedSubmitAttempts, setFailedSubmitAttempts] = useState(0);

  /** Remove a field's message and reset its counter. */
  const clearField = useCallback((field: keyof V) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorCounts((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const recordError = useCallback((field: keyof V, message: string) => {
    setErrors((prev) => ({ ...prev, [field]: message }));
    setErrorCounts((prev) => ({ ...prev, [field]: (prev[field] ?? 0) + 1 }));
  }, []);

  /** Call on blur: an invalid value adds one error to that field. */
  const handleBlur = useCallback(
    (field: keyof V, values: V) => {
      const message = validate(field, values);
      if (message) recordError(field, message);
      else clearField(field);
    },
    [validate, recordError, clearField],
  );

  /**
   * Call on change: clears the error as soon as the value is fixed.
   * Typing never increases the counter.
   */
  const handleChange = useCallback(
    (field: keyof V, values: V) => {
      const message = validate(field, values);
      if (!message) {
        clearField(field);
        return;
      }
      // Keep an already visible message up to date.
      setErrors((prev) =>
        prev[field] ? { ...prev, [field]: message } : prev,
      );
    },
    [validate, clearField],
  );

  /** Call on submit: returns the invalid fields (empty array = success). */
  const handleSubmit = useCallback(
    (values: V): (keyof V)[] => {
      const invalid: (keyof V)[] = [];
      (Object.keys(values) as (keyof V)[]).forEach((field) => {
        const message = validate(field, values);
        if (message) {
          invalid.push(field);
          recordError(field, message);
        } else {
          clearField(field);
        }
      });
      if (invalid.length > 0) setFailedSubmitAttempts((n) => n + 1);
      return invalid;
    },
    [validate, recordError, clearField],
  );

  const isProblematic = useCallback(
    (field: keyof V) => (errorCounts[field] ?? 0) >= PROBLEM_THRESHOLD,
    [errorCounts],
  );

  const problematicFields = (Object.keys(errorCounts) as (keyof V)[]).filter(
    isProblematic,
  );

  return {
    errors,
    errorCounts,
    failedSubmitAttempts,
    problematicFields,
    isProblematic,
    handleBlur,
    handleChange,
    handleSubmit,
  };
}
