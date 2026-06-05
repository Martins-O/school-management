'use client';

import { useMemo } from 'react';
import { useApi } from './useApi';

interface AttendanceRecord {
  _id: string;
  studentId: string;
  classId: string;
  date: string;
  status: string;
}

interface AttendanceResponse {
  attendance: AttendanceRecord[];
}

export function useAttendance(params: Record<string, string | undefined>) {
  const qs = useMemo(() => {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
    if (entries.length === 0) return '';
    return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`).join('&');
  }, [params]);

  const url = `/api/attendance${qs}`;
  const { data, loading, error, refetch } = useApi<AttendanceResponse>(url);

  return {
    records: data?.attendance ?? [],
    loading,
    error,
    refetch,
  };
}
