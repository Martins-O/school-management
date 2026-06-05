'use client';

import { useApi } from './useApi';

interface OverviewData {
  totalInvoiced: number;
  totalCollected: number;
  outstanding: number;
  overdue: number;
  currency: string;
}

export function useFinance() {
  const { data, loading, error, refetch } = useApi<OverviewData>('/api/finance/overview');

  return {
    overview: data,
    loading,
    error,
    refetch,
  };
}
