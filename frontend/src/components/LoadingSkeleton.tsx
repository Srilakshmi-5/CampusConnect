export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="cc-card animate-pulse p-5">
          <div className="flex justify-between">
            <div className="h-5 w-24 rounded-full bg-slate-200" />
            <div className="h-6 w-6 rounded-lg bg-slate-200" />
          </div>
          <div className="mt-4 h-5 w-4/5 rounded bg-slate-200" />
          <div className="mt-2 h-4 w-1/2 rounded bg-slate-200" />
          <div className="mt-4 flex gap-2">
            <div className="h-6 w-16 rounded-lg bg-slate-200" />
            <div className="h-6 w-14 rounded-lg bg-slate-200" />
            <div className="h-6 w-16 rounded-lg bg-slate-200" />
          </div>
          <div className="mt-6 flex gap-2">
            <div className="h-9 flex-1 rounded-xl bg-slate-200" />
            <div className="h-9 flex-1 rounded-xl bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
