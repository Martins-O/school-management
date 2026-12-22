'use client';

import type { LucideIcon } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
import type { PaginationProps } from './Pagination';

interface EmptyStateConfig {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
  width?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (item: T) => void;
  loading?: boolean;
  emptyMessage?: string;
  emptyState?: EmptyStateConfig;
  page?: PaginationProps['page'];
  pageSize?: PaginationProps['pageSize'];
  total?: PaginationProps['total'];
  onPageChange?: PaginationProps['onChange'];
}

function SkeletonRow({ columns }: { columns: number }) {
  return (
    <tr>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-5 py-4">
          <div className="skeleton h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}

export function Table<T>({
  columns,
  data,
  onRowClick,
  loading = false,
  emptyMessage = 'No data found.',
  emptyState,
  page,
  pageSize,
  total,
  onPageChange,
}: TableProps<T>) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-background/70">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted ${col.className ?? ''}`}
                  style={col.width ? { width: col.width } : undefined}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} columns={columns.length} />
              ))
            ) : data.length === 0 && emptyState ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-8">
                  <EmptyState
                    icon={emptyState.icon}
                    title={emptyState.title}
                    description={emptyState.description}
                    action={emptyState.action}
                  />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-14 text-center text-sm text-text-muted"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((item, i) => (
                <tr
                  key={((item as Record<string, unknown>)._id as string) ?? i}
                  onClick={onRowClick ? () => onRowClick(item) : undefined}
                  className={`h-14 transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-primary-light/40' : 'hover:bg-background/40'
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`whitespace-nowrap px-5 py-3.5 text-sm text-text-primary ${col.className ?? ''}`}
                      style={col.width ? { width: col.width } : undefined}
                    >
                      {col.render(item)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {page !== undefined && pageSize !== undefined && total !== undefined && onPageChange && (
        <Pagination page={page} pageSize={pageSize} total={total} onChange={onPageChange} />
      )}
    </div>
  );
}
