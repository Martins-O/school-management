'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { EnrollmentTrendPoint } from '@/types/analytics';

interface Props {
  data: EnrollmentTrendPoint[];
  loading?: boolean;
}

export function EnrollmentTrendChart({ data, loading }: Props) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Enrollment Trend</h3>
      {loading ? (
        <div className="h-[300px] bg-background rounded animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-text-muted">No enrollment data</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <Tooltip
              contentStyle={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--color-text-primary)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-text-secondary)' }} />
            <Area type="monotone" dataKey="enrolled" name="New Enrollments" stroke="var(--color-info)" fill="var(--color-info)" fillOpacity={0.3} />
            <Area type="monotone" dataKey="total" name="Total Active" stroke="var(--color-success)" fill="var(--color-success)" fillOpacity={0.1} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
