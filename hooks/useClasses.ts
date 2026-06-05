'use client';

import { useApi } from './useApi';

interface ClassInfo {
  _id: string;
  name: string;
  level: string;
  academicYear: string;
  teacherId?: string;
  studentIds: string[];
}

interface ClassesResponse {
  classes: ClassInfo[];
}

export function useClasses(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '?limit=200';
  const url = `/api/classes${qs}`;
  const { data, loading, error, refetch } = useApi<ClassesResponse>(url);

  return {
    classes: data?.classes ?? [],
    loading,
    error,
    refetch,
  };
}
