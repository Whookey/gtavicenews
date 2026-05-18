import { ThreadListSkeleton, CategorySidebarSkeleton } from '@/components/ui/Skeleton';

export default function ForumCategoryLoading() {
  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex gap-6 lg:gap-8">
          {/* Sidebar skeleton */}
          <aside className="hidden lg:flex flex-col gap-3 w-56 xl:w-64 shrink-0">
            <div className="skeleton h-10 rounded-xl" />
            <CategorySidebarSkeleton />
          </aside>
          {/* Main content skeleton */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-5">
              <div className="skeleton w-11 h-11 rounded-xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="skeleton h-7 w-40" />
                <div className="skeleton h-3 w-24" />
              </div>
            </div>
            <div className="flex gap-1.5 mb-4">
              {[1,2,3].map(i => <div key={i} className="skeleton h-7 w-20 rounded-full" />)}
            </div>
            <ThreadListSkeleton count={8} />
          </div>
        </div>
      </div>
    </div>
  );
}
