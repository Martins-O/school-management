'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { ClassPerformance } from '@/types/analytics';

interface Props {
  data: ClassPerformance[];
  loading?: boolean;
}

export function ClassPerformanceChart({ data, loading }: Props) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Class Performance</h3>
      {loading ? (
        <div className="h-[300px] bg-background rounded animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-text-muted">No grade data</div>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(300, data.length * 50)}>
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <YAxis type="category" dataKey="className" width={120} tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <Tooltip
              formatter={(value, _name, props) => {
                const d = props.payload as ClassPerformance;
                return [`${value}%`, `${d.className} (${d.studentCount} students)`];
              }}
              contentStyle={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--color-text-primary)',
              }}
            />
            <Bar dataKey="averageScore" name="Avg Score" radius={[0, 4, 4, 0]}>
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.averageScore >= 70 ? 'var(--color-success)' : entry.averageScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
