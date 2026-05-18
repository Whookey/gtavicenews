import { TheoryCardSkeleton } from '@/components/ui/Skeleton';

export default function TheoriesLoading() {
  return (
    <div className="pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="skeleton h-3 w-32 mb-3" />
          <div className="skeleton h-12 w-44 mb-2" />
          <div className="skeleton h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <TheoryCardSkeleton key={i} />)}
          </div>
          <div className="space-y-4">
            <div className="glass rounded-xl border border-white/8 p-5 space-y-3">
              <div className="skeleton h-5 w-28 mb-2" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="skeleton w-5 h-3 shrink-0" />
                  <div className="skeleton w-8 h-8 rounded-full shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="skeleton h-3 w-24" />
                    <div className="skeleton h-2 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
