export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-44 rounded-lg bg-border/60" />
        <div className="h-10 w-36 rounded-xl bg-border/60" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-48 rounded-xl bg-border/40" />
        <div className="h-10 w-40 rounded-xl bg-border/40" />
      </div>
      <div className="h-96 rounded-2xl bg-border/40" />
    </div>
  );
}
