import { ArticleCardSkeleton } from '@/components/ui/Skeleton';

export default function GuidesLoading() {
  return (
    <div className="pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row gap-8">
          <main className="flex-1">
            <div className="skeleton h-12 w-56 mb-2 mx-auto sm:mx-0" />
            <div className="skeleton h-4 w-32 mb-8 mx-auto sm:mx-0" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {Array.from({ length: 6 }).map((_, i) => <ArticleCardSkeleton key={i} />)}
            </div>
          </main>
          <aside className="lg:w-64 xl:w-72 shrink-0">
            <div className="glass rounded-xl border border-white/8 overflow-hidden">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3.5 border-b border-white/5 last:border-0">
                  <div className="skeleton w-9 h-9 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="skeleton h-3 w-24" />
                    <div className="skeleton h-2 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
