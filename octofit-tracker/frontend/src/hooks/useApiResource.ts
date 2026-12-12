import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

export function useApiResource<T>(path: string): ResourceState<T> {
  const [result, setResult] = useState<{ path: string; state: ResourceState<T> }>();

  useEffect(() => {
    let cancelled = false;
    getJson<T>(path)
      .then((data) => !cancelled && setResult({ path, state: { status: 'success', data } }))
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : 'Unknown error';
        setResult({ path, state: { status: 'error', message } });
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  // A result for a previous path is stale, so show loading until the new request settles.
  return result?.path === path ? result.state : { status: 'loading' };
}
