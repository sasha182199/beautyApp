import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export const inputClass =
  'min-h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-50 dark:placeholder:text-stone-500 dark:focus:ring-rose-950';

export const selectClass = inputClass;

export const textareaClass = `${inputClass} resize-none`;

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto min-w-0 max-w-7xl space-y-5 md:space-y-8', className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[1.5rem] border border-white/70 bg-white/80 p-4 shadow-[0_24px_80px_rgba(68,48,43,0.08)] backdrop-blur md:flex-row md:items-end md:justify-between md:rounded-[2rem] md:p-8">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-rose-500 md:mb-3 md:tracking-[0.22em]">
            {eyebrow}
          </p>
        )}
        <h2 className="text-2xl font-bold tracking-tight text-stone-950 md:text-4xl">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500 md:text-base">{description}</p>
      </div>
      {action && <div className="shrink-0 [&>*]:w-full sm:[&>*]:w-auto">{action}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h3 className="text-lg font-bold tracking-tight text-stone-950 md:text-xl">{title}</h3>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Card({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
}) {
  return (
    <div
      {...props}
      className={cn(
        'rounded-[1.5rem] border border-stone-200/80 bg-white p-4 shadow-[0_18px_60px_rgba(68,48,43,0.08)] dark:border-stone-700 dark:bg-stone-900 dark:shadow-none md:rounded-[1.75rem] md:p-5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'rose',
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'rose' | 'stone' | 'emerald' | 'amber' | 'sky';
}) {
  const tones = {
    rose: 'from-rose-50 to-white text-rose-500',
    stone: 'from-stone-100 to-white text-stone-500',
    emerald: 'from-emerald-50 to-white text-emerald-600',
    amber: 'from-amber-50 to-white text-amber-600',
    sky: 'from-sky-50 to-white text-sky-600',
  };

  return (
    <Card className="overflow-hidden p-0">
      <div className={cn('h-1.5 bg-gradient-to-r', tones[tone])} />
      <div className="p-4 md:p-5">
        <p className="text-xs font-bold leading-5 text-stone-500 md:text-sm md:font-medium">{label}</p>
        <p className="mt-2 break-words text-2xl font-bold tracking-tight text-stone-950 md:mt-3 md:text-3xl">{value}</p>
        {hint && <p className="mt-2 text-xs leading-5 text-stone-400 md:mt-3">{hint}</p>}
      </div>
    </Card>
  );
}

export function MobileAccordionSection({
  title,
  summary,
  children,
  defaultOpen = false,
  className,
}: {
  title: string;
  summary?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <>
      <details
        className={cn('group rounded-[1.5rem] border border-stone-200/80 bg-white shadow-[0_18px_60px_rgba(68,48,43,0.08)] md:hidden', className)}
        {...(defaultOpen ? { open: true } : {})}
      >
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4 focus:outline-none focus:ring-4 focus:ring-rose-100 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block truncate text-sm font-black text-stone-950">{title}</span>
            {summary && <span className="mt-1 block truncate text-xs font-semibold text-stone-500">{summary}</span>}
          </span>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-600 transition group-open:rotate-180">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </summary>
        <div className="border-t border-stone-100 p-4">{children}</div>
      </details>

      <div className={cn('hidden md:block', className)}>{children}</div>
    </>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <Card className="border-dashed bg-white/70 text-center">
      <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-rose-50" />
      <h3 className="text-lg font-bold text-stone-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500">{description}</p>
    </Card>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <Card className="flex items-center gap-3 text-stone-500">
      <span className="h-3 w-3 animate-pulse rounded-full bg-rose-400" />
      {label}
    </Card>
  );
}

export function Alert({
  children,
  tone = 'error',
}: {
  children: ReactNode;
  tone?: 'error' | 'success';
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-4 text-sm shadow-sm',
        tone === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700',
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'danger' | 'info' | 'warning';
}) {
  const tones = {
    neutral: 'border-stone-200 bg-stone-100 text-stone-600',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    danger: 'border-red-200 bg-red-50 text-red-700',
    info: 'border-sky-200 bg-sky-50 text-sky-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-700',
  };

  return (
    <span className={cn('w-fit max-w-full shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold', tones[tone])}>
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  const variants = {
    primary: 'bg-stone-950 text-white hover:bg-stone-800 dark:bg-rose-500 dark:text-stone-950 dark:hover:bg-rose-400',
    secondary: 'border border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-50 dark:hover:bg-stone-700',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
    ghost: 'bg-transparent text-stone-500 hover:bg-stone-100 hover:text-stone-900',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex min-h-11 items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}
