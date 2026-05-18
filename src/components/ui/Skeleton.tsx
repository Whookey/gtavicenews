import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
}

// Base shimmer skeleton block
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn('skeleton rounded-xl', className)}
      aria-hidden
    />
  );
}

// Thread card skeleton
export function ThreadCardSkeleton({ compact }: { compact?: boolean }) {
  return (
    <div className={cn('glass rounded-xl border border-white/6', compact ? 'p-3' : 'p-4 sm:p-5')}>
      <div className="flex items-center gap-2 mb-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-12" />
      </div>
      <Skeleton className={cn('mb-2', compact ? 'h-4 w-4/5' : 'h-6 w-3/4')} />
      {!compact && <Skeleton className="h-4 w-1/2 mb-3" />}
      <div className="flex gap-3">
        <Skeleton className="h-3 w-8" />
        <Skeleton className="h-3 w-8" />
        <Skeleton className="h-3 w-8" />
      </div>
    </div>
  );
}

// Thread list skeleton
export function ThreadListSkeleton({ count = 5, compact }: { count?: number; compact?: boolean }) {
  return (
    <div className="space-y-2.5" aria-label="Loading threads...">
      {Array.from({ length: count }).map((_, i) => (
        <ThreadCardSkeleton key={i} compact={compact} />
      ))}
    </div>
  );
}

// Category list skeleton (sidebar)
export function CategorySidebarSkeleton() {
  return (
    <div className="glass rounded-xl border border-white/8 overflow-hidden">
      <div className="px-3 py-2.5 border-b border-white/6">
        <Skeleton className="h-3 w-20" />
      </div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-2.5 px-3 py-2.5 border-b border-white/4 last:border-0">
          <Skeleton className="w-7 h-7 rounded-lg shrink-0" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-4 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// Article card skeleton
export function ArticleCardSkeleton() {
  return (
    <div className="glass rounded-2xl border border-white/6 overflow-hidden">
      <Skeleton className="h-44 w-full rounded-none" />
      <div className="p-5 space-y-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="flex gap-3 pt-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}

// Theory card skeleton
export function TheoryCardSkeleton() {
  return (
    <div className="glass rounded-xl border border-white/6 overflow-hidden">
      <Skeleton className="h-32 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex justify-between">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}

// Profile header skeleton
export function ProfileHeaderSkeleton() {
  return (
    <div>
      <Skeleton className="h-36 sm:h-52 w-full rounded-none" />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end gap-4 -mt-12 mb-8">
          <Skeleton className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2 pb-2">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-52" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Leaderboard row skeleton
export function LeaderboardSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass rounded-xl border border-white/6 p-3 sm:p-4 flex items-center gap-3">
          <Skeleton className="w-7 h-4 shrink-0" />
          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="w-12 h-4 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// Generic page hero skeleton
export function PageHeroSkeleton() {
  return (
    <div className="pt-20 pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-24 mb-3" />
        <Skeleton className="h-12 sm:h-14 w-64 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>
    </div>
  );
}
