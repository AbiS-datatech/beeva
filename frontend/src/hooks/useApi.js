import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data with `loader()` whenever `deps` change and returns { status, data, error, reload, setData }.
 * status: 'loading' | 'success' | 'error'. `loader` may be an inline function.
 */
export default function useApi(loader, deps = []) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(loader)
      .then((data) => !cancelled && setState({ status: 'success', data, error: null }))
      .catch((error) => !cancelled && setState({ status: 'error', data: null, error }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback((data) => setState({ status: 'success', data, error: null }), []);
  return { ...state, reload, setData };
}
