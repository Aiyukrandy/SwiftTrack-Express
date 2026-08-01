import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark';
  showText?: boolean;
}

// SwiftTrack Express brand logo
export function Logo({ className, variant = 'light', showText = true }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-glow">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-6 w-6 text-white"
          aria-hidden="true"
        >
          <path
            d="M3 7L12 2L21 7L12 12L3 7Z"
            fill="currentColor"
            opacity="0.9"
          />
          <path
            d="M5 12L12 15.5L19 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
          <path
            d="M5 17L12 20.5L19 17"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.5"
          />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'text-lg font-bold tracking-tight',
              variant === 'light' ? 'text-foreground' : 'text-white'
            )}
          >
            SwiftTrack
          </span>
          <span
            className={cn(
              'text-[10px] font-semibold uppercase tracking-[0.2em]',
              variant === 'light' ? 'text-primary' : 'text-primary-foreground/80'
            )}
          >
            Express
          </span>
        </div>
      )}
    </div>
  );
}
