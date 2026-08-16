'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { BarChart3 } from 'lucide-react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { AnalyticsFilterBar } from '@/components/modules/analytics/AnalyticsFilterBar';
import { AttendanceTrendChart } from '@/components/modules/analytics/AttendanceTrendChart';
import { GradeDistributionChart } from '@/components/modules/analytics/GradeDistributionChart';
import { FeeCollectionTrendChart } from '@/components/modules/analytics/FeeCollectionTrendChart';
import { EnrollmentTrendChart } from '@/components/modules/analytics/EnrollmentTrendChart';
import { ClassPerformanceChart } from '@/components/modules/analytics/ClassPerformanceChart';
import { TopPerformersTable } from '@/components/modules/analytics/TopPerformersTable';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';
import type { AnalyticsData } from '@/types/analytics';

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [filters, setFilters] = useState({
    academicYear: '',
    term: '',
    classId: '',
    subjectId: '',
  });

  useEffect(() => {
    if (configYear && !filters.academicYear) {
      setFilters((prev) => ({
        ...prev,
        academicYear: configYear,
        term: prev.term || (terms.length > 0 ? terms[terms.length - 1].name : ''),
      }));
    }
  }, [configYear, terms, filters.academicYear, filters.term]);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.academicYear) params.set('academicYear', filters.academicYear);
      if (filters.term) params.set('term', filters.term);
      if (filters.classId) params.set('classId', filters.classId);
      if (filters.subjectId) params.set('subjectId', filters.subjectId);

      const res = await fetch(`/api/analytics?${params}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || 'Failed to load analytics');
      }
    } catch {
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="pb-6 border-b border-border/80">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1
              className="text-3xl font-extrabold text-text-primary tracking-tight"
              style={{ fontFamily: 'var(--font-dm-serif-display)' }}
            >
              Analytics
            </h1>
            <p className="text-sm text-text-secondary mt-0.5">
              View attendance trends, grade distribution, fee collection, and more.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      <AnalyticsFilterBar
        values={filters}
        onChange={setFilters}
        onRefresh={fetchAnalytics}
        academicYears={configYear ? [configYear] : []}
        terms={terms}
      />

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-surface border border-border/80 rounded-2xl p-5">
              <LoadingSkeleton lines={6} />
            </div>
          ))}
        </div>
      ) : !data ? (
        <EmptyState
          icon={BarChart3}
          title="No Data"
          description="Could not load analytics data."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AttendanceTrendChart data={data.attendanceTrend} />
          <GradeDistributionChart data={data.gradeDistribution} />
          <EnrollmentTrendChart data={data.enrollmentTrend} />
          <ClassPerformanceChart data={data.classPerformance} />
          {isAdmin && (
            <FeeCollectionTrendChart data={data.feeCollectionTrend} currency={data.currency} />
          )}
          <TopPerformersTable data={data.topPerformers} />
        </div>
      )}
    </div>
  );
}
