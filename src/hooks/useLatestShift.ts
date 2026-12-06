import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getLatestShift, type Shift } from '../constants/api';

// Asks the server for this supervisor's latest shift every time the screen
// comes into view.
//
// Tabs stay mounted when you switch away, so a plain useEffect would only run
//once  start a shift on the Shift tab, come back to Report, and it would
// still think there was no shift. useFocusEffect re-runs on every visit.
export function useLatestShift() {
  const [shift, setShift] = useState<Shift | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let cancelled = false; // ignore a slow answer if you've already left

      getLatestShift()
        .then(({ shift: latest }) => {
          if (!cancelled) {
            setShift(latest);
            setError('');
          }
        })
        .catch((e: any) => {
          if (!cancelled) setError(e.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  const running = shift !== null && shift.ended_at === null;
  const ended = shift !== null && shift.ended_at !== null;

  return { shift, running, ended, loading, error };
}
