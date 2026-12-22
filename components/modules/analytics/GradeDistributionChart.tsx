'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { GradeDistribution } from '@/types/analytics';

interface Props {
  data: GradeDistribution[];
  loading?: boolean;
}

const gradeColors: Record<string, string> = {
  A: 'var(--color-success)',
  B: 'var(--color-info)',
  C: 'var(--color-warning)',
  D: 'var(--color-accent)',
  F: 'var(--color-danger)',
};

export function GradeDistributionChart({ data, loading }: Props) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Grade Distribution</h3>
      {loading ? (
        <div className="h-[300px] bg-background rounded animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-text-muted">No grade data</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <Tooltip
              formatter={(value, _name, props) => {
                const d = props.payload as GradeDistribution;
                return [`${value} (${d.percentage}%)`];
              }}
              contentStyle={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--color-text-primary)',
              }}
            />
            <Bar dataKey="count" name="Students" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={gradeColors[entry.label] || 'var(--color-text-muted)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
