'use client';

import { useMemo } from 'react';
import { useApi } from './useApi';
import type { PaginationInfo } from './useApi';

interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

interface Student {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  level: string;
  classId: string;
  status: string;
  guardians: Guardian[];
}

export interface StudentCounts {
  active: number;
  primary: number;
  secondary: number;
  total: number;
}

interface StudentsResponse {
  students: Student[];
  pagination: PaginationInfo;
  counts?: StudentCounts;
}

export function useStudents(params: Record<string, string | undefined>) {
  const qs = useMemo(() => {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
    if (entries.length === 0) return '';
    return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`).join('&');
  }, [params]);

  const url = `/api/students${qs}`;
  const { data, loading, error, refetch } = useApi<StudentsResponse>(url);

  return {
    students: data?.students ?? [],
    pagination: data?.pagination ?? null,
    counts: data?.counts ?? null,
    loading,
    error,
    refetch,
  };
}
