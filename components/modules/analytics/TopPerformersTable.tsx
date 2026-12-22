'use client';

import { Card } from '@/components/ui/Card';
import type { TopPerformer } from '@/types/analytics';

interface Props {
  data: TopPerformer[];
  loading?: boolean;
}

export function TopPerformersTable({ data, loading }: Props) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Top Performers</h3>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 bg-background rounded animate-pulse" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-text-muted py-8">No grade data</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">#</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Student</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Class</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((student, i) => (
                <tr key={student.studentId} className="hover:bg-background/50 transition-colors">
                  <td className="px-3 py-2 text-sm text-text-muted">{i + 1}</td>
                  <td className="px-3 py-2 text-sm font-medium text-text-primary">{student.firstName} {student.lastName}</td>
                  <td className="px-3 py-2 text-sm text-text-secondary">{student.className}</td>
                  <td className="px-3 py-2 text-sm text-right font-semibold" style={{ color: student.averageScore >= 70 ? 'var(--color-success)' : student.averageScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                    {student.averageScore}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
