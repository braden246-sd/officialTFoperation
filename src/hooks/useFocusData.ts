import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

// Loads data from the server every time the screen comes into view, and gives
// back a reload() for pull-to-refresh or after a change.
//
// Same idea as useLatestShift: tabs stay mounted when you switch away, so a
// plain useEffect would show stale data when you come back.
//
// Pass a function that is the same on every render (a module-level function,
// or one wrapped in useCallback), otherwise it reloads in a loop.
export function useFocusData<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0); // ignore an answer if a newer request has started

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const result = await fetcher();
      if (request === latest.current) {
        setData(result);
        setError('');
      }
    } catch (e: any) {
      if (request === latest.current) setError(e.message);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [fetcher]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { data, loading, error, reload, setData };
}
