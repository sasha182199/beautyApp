import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export const inputClass =
  'w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-rose-300 focus:ring-4 focus:ring-rose-100';

export const selectClass = inputClass;

export const textareaClass = `${inputClass} resize-none`;

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto min-w-0 max-w-7xl space-y-8', className)}>{children}</div>;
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
    <div className="flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_24px_80px_rgba(68,48,43,0.08)] backdrop-blur md:flex-row md:items-end md:justify-between md:p-8">
      <div>
        {eyebrow && (
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
            {eyebrow}
          </p>
        )}
        <h2 className="text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500 md:text-base">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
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
        <h3 className="text-xl font-bold tracking-tight text-stone-950">{title}</h3>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-[1.75rem] border border-stone-200/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)]',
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
      <div className="p-5">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <p className="mt-3 text-3xl font-bold tracking-tight text-stone-950">{value}</p>
        {hint && <p className="mt-3 text-xs leading-5 text-stone-400">{hint}</p>}
      </div>
    </Card>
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
    primary: 'bg-stone-950 text-white hover:bg-stone-800',
    secondary: 'border border-stone-200 bg-white text-stone-800 hover:bg-stone-50',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
    ghost: 'bg-transparent text-stone-500 hover:bg-stone-100 hover:text-stone-900',
  };

  return (
    <button
      {...props}
      className={cn(
        'rounded-2xl px-4 py-3 text-sm font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}
