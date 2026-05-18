import { ProfileHeaderSkeleton } from '@/components/ui/Skeleton';

export default function ProfileLoading() {
  return (
    <div className="min-h-screen">
      <ProfileHeaderSkeleton />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Stats strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass rounded-xl border border-white/8 p-3 text-center">
              <div className="skeleton h-7 w-10 mx-auto mb-1" />
              <div className="skeleton h-2 w-12 mx-auto" />
            </div>
          ))}
        </div>
        {/* XP bar */}
        <div className="glass rounded-xl border border-white/8 p-4 mb-8">
          <div className="flex justify-between mb-2">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-4 w-24" />
          </div>
          <div className="skeleton h-2.5 w-full rounded-full" />
        </div>
        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-white/8 pb-0">
          {[1,2,3].map(i => <div key={i} className="skeleton h-9 w-28 rounded-t-lg" />)}
        </div>
        {/* Content */}
        <div className="space-y-3 pb-20">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass rounded-xl border border-white/8 p-4">
              <div className="skeleton h-4 w-3/4 mb-2" />
              <div className="flex gap-3">
                <div className="skeleton h-3 w-8" />
                <div className="skeleton h-3 w-8" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
