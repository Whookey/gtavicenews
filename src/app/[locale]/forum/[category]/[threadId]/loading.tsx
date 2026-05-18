import { ThreadListSkeleton } from '@/components/ui/Skeleton';

export default function ThreadLoading() {
  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex gap-2 mb-6">
          <div className="skeleton h-4 w-12" />
          <div className="skeleton h-4 w-3" />
          <div className="skeleton h-4 w-20" />
          <div className="skeleton h-4 w-3" />
          <div className="skeleton h-4 w-32" />
        </div>
        {/* Thread content */}
        <div className="glass rounded-2xl border border-white/10 p-5 sm:p-7 mb-6">
          <div className="flex gap-2 mb-4">
            <div className="skeleton h-5 w-16 rounded-full" />
            <div className="skeleton h-5 w-20 rounded-full" />
          </div>
          <div className="skeleton h-10 w-4/5 mb-5" />
          <div className="flex items-center gap-3 mb-6 pb-5 border-b border-white/8">
            <div className="skeleton w-10 h-10 rounded-full shrink-0" />
            <div className="space-y-1.5">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-3 w-36" />
            </div>
          </div>
          {[1,2,3,4,5].map(i => (
            <div key={i} className={`skeleton h-4 mb-3 ${i % 3 === 0 ? 'w-2/3' : 'w-full'}`} />
          ))}
        </div>
        {/* Replies */}
        <div className="skeleton h-7 w-28 mb-5 rounded-lg" />
        <ThreadListSkeleton count={3} />
      </div>
    </div>
  );
}
