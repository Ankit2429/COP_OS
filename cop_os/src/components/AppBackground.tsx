interface AppBackgroundProps {
  className?: string;
}

/**
 * Minimal solid background layer for COP_OS.
 */
export default function AppBackground({ className = '' }: AppBackgroundProps) {
  return (
    <div className={`absolute inset-0 bg-background ${className}`} aria-hidden="true" />
  );
}
