export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-48 rounded-lg bg-border/60" />
        <div className="h-10 w-32 rounded-xl bg-border/60" />
      </div>
      <div className="space-y-3">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-border/40" />
        ))}
      </div>
    </div>
  );
}
