import { LeaderboardSkeleton } from '@/components/ui/Skeleton';

export default function LeaderboardLoading() {
  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="pb-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="skeleton h-3 w-24 mb-3" />
          <div className="skeleton h-14 w-52 mb-2" />
          <div className="skeleton h-4 w-72" />
        </div>
      </div>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex gap-1.5 mb-8">
          {[1,2,3].map(i => <div key={i} className="skeleton h-8 w-28 rounded-full" />)}
        </div>
        {/* Podium */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[1,2,3].map(i => (
            <div key={i} className="glass rounded-xl border border-white/6 p-4 flex flex-col items-center gap-2">
              <div className="skeleton h-6 w-6 rounded-full" />
              <div className="skeleton w-10 h-10 sm:w-14 sm:h-14 rounded-full" />
              <div className="skeleton h-4 w-16" />
              <div className="skeleton h-5 w-12" />
            </div>
          ))}
        </div>
        <LeaderboardSkeleton count={10} />
      </div>
    </div>
  );
}
