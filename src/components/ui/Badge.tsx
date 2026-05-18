import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'yellow' | 'pink' | 'cyan' | 'ghost';
  className?: string;
}

export function Badge({ children, variant = 'yellow', className }: BadgeProps) {
  const variants = {
    yellow:
      'bg-neon-yellow/10 text-neon-yellow border border-neon-yellow/30 shadow-[0_0_8px_rgba(255,211,122,0.18)]',
    pink: 'bg-neon-pink/10 text-neon-pink border border-neon-pink/30 shadow-[0_0_8px_rgba(255,125,102,0.18)]',
    cyan: 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30 shadow-[0_0_8px_rgba(93,242,255,0.18)]',
    ghost: 'bg-white/5 text-ink-muted border border-white/10',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[0.65rem] tracking-widest uppercase',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
