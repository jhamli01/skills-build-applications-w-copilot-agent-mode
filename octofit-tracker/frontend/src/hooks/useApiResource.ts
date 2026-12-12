import { useEffect, useState } from 'react';

export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

// `load` must be referentially stable (module-level or memoized); a new function starts a new request.
export function useApiResource<T>(load: () => Promise<T>): ResourceState<T> {
  const [result, setResult] = useState<{ load: () => Promise<T>; state: ResourceState<T> }>();

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setResult({ load, state: { status: 'success', data } }))
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : 'Unknown error';
        setResult({ load, state: { status: 'error', message } });
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  // A result for a previous loader is stale, so show loading until the new request settles.
  return result?.load === load ? result.state : { status: 'loading' };
}
