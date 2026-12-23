'use client';

import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { FeeCollectionTrendPoint } from '@/types/analytics';

interface Props {
  data: FeeCollectionTrendPoint[];
  currency: string;
  loading?: boolean;
}

export function FeeCollectionTrendChart({ data, currency, loading }: Props) {
  const currencyFormatter = (value: number) => `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Fee Collection Trend</h3>
      {loading ? (
        <div className="h-[300px] bg-background rounded animate-pulse" />
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-text-muted">No fee data</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} tickFormatter={(v) => `${currency}${Number(v) >= 1000 ? `${(Number(v) / 1000).toFixed(0)}k` : v}`} />
            <Tooltip
              formatter={(value) => [currencyFormatter(Number(value)), undefined]}
              contentStyle={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--color-text-primary)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-text-secondary)' }} />
            <Bar dataKey="invoiced" name="Invoiced" fill="var(--color-border-strong)" radius={[4, 4, 0, 0]} />
            <Line type="monotone" dataKey="collected" name="Collected" stroke="var(--color-success)" strokeWidth={2} />
            <Line type="monotone" dataKey="outstanding" name="Outstanding" stroke="var(--color-danger)" strokeWidth={2} strokeDasharray="5 5" />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
