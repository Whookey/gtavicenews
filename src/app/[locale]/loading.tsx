import { ThreadListSkeleton, PageHeroSkeleton } from '@/components/ui/Skeleton';

export default function LocaleLoading() {
  return (
    <div className="min-h-screen">
      <PageHeroSkeleton />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass rounded-xl border border-white/6 p-5 space-y-3">
              <div className="skeleton w-11 h-11 rounded-xl" />
              <div className="skeleton h-5 w-3/4 rounded-lg" />
              <div className="skeleton h-3 w-full rounded-lg" />
              <div className="skeleton h-3 w-4/5 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
