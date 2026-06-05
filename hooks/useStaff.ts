'use client';

import { useMemo } from 'react';
import { useApi } from './useApi';
import type { PaginationInfo } from './useApi';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  isActive: boolean;
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  createdAt: string;
}

export interface StaffCounts {
  active: number;
  teachers: number;
  admins: number;
}

interface StaffResponse {
  staff: StaffMember[];
  pagination: PaginationInfo;
  counts?: StaffCounts;
}

export function useStaff(params: Record<string, string | undefined>) {
  const qs = useMemo(() => {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
    if (entries.length === 0) return '';
    return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`).join('&');
  }, [params]);

  const url = `/api/staff${qs}`;
  const { data, loading, error, refetch } = useApi<StaffResponse>(url);

  return {
    staff: data?.staff ?? [],
    pagination: data?.pagination ?? null,
    counts: data?.counts ?? null,
    loading,
    error,
    refetch,
  };
}
