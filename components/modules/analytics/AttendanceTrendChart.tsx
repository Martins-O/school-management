'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { AttendanceTrendPoint } from '@/types/analytics';

interface Props {
  data: AttendanceTrendPoint[];
  loading?: boolean;
}

export function AttendanceTrendChart({ data, loading }: Props) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Attendance Trend</h3>
      {loading ? (
        <div className="h-[300px] bg-background rounded animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-text-muted">No attendance data</div>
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
            <Area type="monotone" dataKey="present" name="Present" stackId="1" stroke="var(--color-success)" fill="var(--color-success)" fillOpacity={0.3} />
            <Area type="monotone" dataKey="absent" name="Absent" stackId="1" stroke="var(--color-danger)" fill="var(--color-danger)" fillOpacity={0.3} />
            <Area type="monotone" dataKey="late" name="Late" stackId="1" stroke="var(--color-warning)" fill="var(--color-warning)" fillOpacity={0.3} />
            <Area type="monotone" dataKey="excused" name="Excused" stackId="1" stroke="var(--color-info)" fill="var(--color-info)" fillOpacity={0.3} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
