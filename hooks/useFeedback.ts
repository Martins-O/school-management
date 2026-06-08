'use client';

import { useMemo } from 'react';
import { useApi } from './useApi';
import type { PaginationInfo } from './useApi';
import type { IFeedback } from '@/types/feedback';

interface FeedbackResponse {
  feedbacks: IFeedback[];
  pagination: PaginationInfo;
}

export function useFeedback(params: Record<string, string | undefined>) {
  const qs = useMemo(() => {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
    if (entries.length === 0) return '';
    return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`).join('&');
  }, [params]);

  const url = `/api/feedback${qs}`;
  const { data, loading, error, refetch } = useApi<FeedbackResponse>(url);

  return {
    feedbacks: data?.feedbacks ?? [],
    pagination: data?.pagination ?? null,
    loading,
    error,
    refetch,
  };
}
