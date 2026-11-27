import { useEffect, useState } from 'react';

/**
 * Runs an async `loader` on mount and returns { status, data, error }
 * where status is 'loading' | 'success' | 'error'.
 * `loader` must be a stable reference (define it outside the component).
 */
export default function useAsyncData(loader, refreshKey = 0) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  useEffect(() => {
    let cancelled = false;

    loader()
      .then((data) => {
        if (!cancelled) setState({ status: 'success', data, error: null });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', data: null, error });
      });

    return () => {
      cancelled = true;
    };
  }, [loader, refreshKey]);

  return state;
}
