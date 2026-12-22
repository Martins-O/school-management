import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export default function DashboardLoading() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
            <div className="skeleton h-3 w-20 mb-3" />
            <div className="skeleton h-8 w-28" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="skeleton h-5 w-32 mb-4" />
          <LoadingSkeleton lines={4} />
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="skeleton h-5 w-32 mb-4" />
          <LoadingSkeleton lines={4} />
        </div>
      </div>
    </div>
  );
}
