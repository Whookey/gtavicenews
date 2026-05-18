import { ArticleCardSkeleton } from '@/components/ui/Skeleton';

export default function NewsLoading() {
  return (
    <div className="pt-20 pb-20">
      <div className="relative overflow-hidden mb-12">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 text-center">
          <div className="skeleton h-3 w-20 mx-auto mb-3" />
          <div className="skeleton h-14 w-48 mx-auto mb-3" />
          <div className="skeleton h-4 w-64 mx-auto" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => <ArticleCardSkeleton key={i} />)}
        </div>
      </div>
    </div>
  );
}
