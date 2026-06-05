'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiResult<T> extends UseApiState<T> {
  refetch: () => Promise<void>;
}

export function useApi<T>(url: string | null): UseApiResult<T> {
  const [state, setState] = useState<UseApiState<T>>({ data: null, loading: !!url, error: null });
  const abortRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async () => {
    if (!url) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const res = await fetch(url, { signal: controller.signal });
      const json = await res.json();

      if (!json.success) {
        setState({ data: null, loading: false, error: json.error ?? 'Request failed' });
        return;
      }

      setState({ data: json.data as T, loading: false, error: null });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setState({ data: null, loading: false, error: err instanceof Error ? err.message : 'Request failed' });
    }
  }, [url]);

  useEffect(() => {
    fetchData();
    return () => abortRef.current?.abort();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
