'use client';

import { useApi } from './useApi';

interface Term {
  name: string;
  startDate: string;
  endDate: string;
}

interface AcademicYearConfig {
  currentYear: string;
  terms: Term[];
}

interface SchoolConfigResponse {
  school: {
    academicYearConfig?: AcademicYearConfig;
  };
}

export function useSchoolConfig() {
  const { data, loading, error } = useApi<SchoolConfigResponse>('/api/school');

  const config = data?.school?.academicYearConfig;

  return {
    academicYear: config?.currentYear ?? '',
    terms: config?.terms ?? [],
    loading,
    error,
  };
}
