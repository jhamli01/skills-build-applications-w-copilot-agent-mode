import type { ReactNode } from 'react';
import type { ResourceState } from '../hooks/useApiResource.js';

type Props<T> = {
  state: ResourceState<T>;
  label: string;
  emptyMessage: string;
  isEmpty: (data: T) => boolean;
  children: (data: T) => ReactNode;
};

export function ResourceView<T>({ state, label, emptyMessage, isEmpty, children }: Props<T>) {
  if (state.status === 'loading') return <p role="status">Loading {label}…</p>;
  if (state.status === 'error') return <p role="alert" className="text-danger">Unable to load {label}: {state.message}</p>;
  if (isEmpty(state.data)) return <p>{emptyMessage}</p>;
  return <>{children(state.data)}</>;
}
