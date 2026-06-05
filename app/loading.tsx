import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export default function RootLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-8">
      <div className="w-full max-w-md">
        <LoadingSkeleton lines={6} />
      </div>
    </div>
  );
}
