import { useRef, useState } from 'react';

const HESITATION_TIME_MS = 10000;
const ERROR_THRESHOLD = 2;

export interface FrictionEvent {
  field: string;
  reason: 'hesitation' | 'repeated-error';
  timeSpent: number;
}

export function useFrictionMonitor() {
  const startTimes = useRef<Record<string, number>>({});
  const [, setErrorCounts] = useState<Record<string, number>>({});
  const [frictionLog, setFrictionLog] = useState<FrictionEvent[]>([]);
  const [focusMode, setFocusMode] = useState(false);

  const startField = (field: string) => {
    startTimes.current[field] = Date.now();
  };

  const endField = (field: string) => {
    const start = startTimes.current[field];
    if (!start) return;

    const duration = Date.now() - start;

    if (duration >= HESITATION_TIME_MS) {
      setFrictionLog((prev) => [
        ...prev,
        {
          field,
          reason: 'hesitation',
          timeSpent: Math.round(duration / 1000),
        },
      ]);

      setFocusMode(true);
    }

    delete startTimes.current[field];
  };

  const recordFieldError = (field: string) => {
    setErrorCounts((prev) => {
      const newCount = (prev[field] ?? 0) + 1;

      if (newCount === ERROR_THRESHOLD) {
        setFrictionLog((logs) => [
          ...logs,
          {
            field,
            reason: 'repeated-error',
            timeSpent: 0,
          },
        ]);

        setFocusMode(true);
      }

      return {
        ...prev,
        [field]: newCount,
      };
    });
  };

  return {
    frictionLog,
    focusMode,
    startField,
    endField,
    recordFieldError,
  };
}