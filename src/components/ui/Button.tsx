import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'neon' | 'ghost' | 'outline' | 'text';
  size?: 'sm' | 'md' | 'lg';
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'neon', size = 'md', children, ...props }, ref) => {
    const base =
      'relative inline-flex items-center justify-center gap-2 font-display tracking-widest uppercase transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none';

    const variants = {
      neon: 'btn-neon',
      ghost: 'btn-ghost',
      outline:
        'border border-white/20 text-ink hover:border-neon-cyan/60 hover:text-neon-yellow rounded-full bg-transparent',
      text: 'text-ink-muted hover:text-neon-yellow bg-transparent',
    };

    const sizes = {
      sm: 'px-4 py-2 text-xs',
      md: 'px-6 py-3 text-sm',
      lg: 'px-8 py-4 text-base',
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

export { Button };
