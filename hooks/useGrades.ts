'use client';

import { useMemo } from 'react';
import { useApi } from './useApi';
import type { PaginationInfo } from './useApi';

interface GradeRecord {
  _id: string;
  studentId: { _id: string; firstName: string; lastName: string };
  subjectId: { _id: string; name: string; code: string };
  score: number;
  maxScore: number;
  term: string;
  academicYear: string;
}

interface GradesResponse {
  grades: GradeRecord[];
  pagination: PaginationInfo;
}

export function useGrades(params: Record<string, string | undefined>) {
  const qs = useMemo(() => {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
    if (entries.length === 0) return '';
    return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`).join('&');
  }, [params]);

  const url = `/api/academic/grades${qs}`;
  const { data, loading, error, refetch } = useApi<GradesResponse>(url);

  return {
    grades: data?.grades ?? [],
    pagination: data?.pagination ?? null,
    loading,
    error,
    refetch,
  };
}
