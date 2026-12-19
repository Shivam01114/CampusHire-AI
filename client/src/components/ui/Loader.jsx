/**
 * Accessible loading indicator supporting inline spinner and skeleton variants.
 */
export default function Loader({
  label = 'Loading...',
  variant = 'spinner',
  size = 'md',
  className = '',
}) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-[3px]',
    lg: 'h-10 w-10 border-4',
  };

  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-label={label}
        aria-busy="true"
        className={`animate-pulse space-y-3 ${className}`}
      >
        <span className="sr-only">{label}</span>
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-5/6 rounded bg-slate-200" />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className={`inline-flex items-center justify-center gap-2.5 text-slate-600 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block animate-spin rounded-full border-indigo-600 border-t-transparent ${
          sizeClasses[size] || sizeClasses.md
        }`}
      />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
