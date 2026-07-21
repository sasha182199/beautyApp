'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { cn } from './ui';

export const authInputClass =
  'w-full rounded-2xl border border-stone-200 bg-white px-4 py-3.5 text-sm font-medium text-stone-950 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-400';

const previewAppointments = [
  {
    time: '09:30',
    client: 'Олена Коваль',
    service: 'Корекція брів',
    tone: 'bg-rose-50 text-rose-700',
  },
  {
    time: '12:00',
    client: 'Марія Бондар',
    service: 'Ламінування вій',
    tone: 'bg-amber-50 text-amber-700',
  },
  {
    time: '15:45',
    client: 'Анна Мельник',
    service: 'Консультація',
    tone: 'bg-emerald-50 text-emerald-700',
  },
];

const benefits = ['Записи', 'Клієнти', 'Послуги', 'Фінанси'];

export function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top_left,#fff7ed_0,#f7f1ee_35%,#f3e8e3_100%)] px-3 py-4 text-stone-950 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100svh-2rem)] w-full max-w-7xl grid-cols-1 items-center gap-6 lg:min-h-[calc(100vh-3rem)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <section className="hidden min-w-0 rounded-[2rem] border border-white/70 bg-white/65 p-6 shadow-[0_24px_80px_rgba(68,48,43,0.10)] backdrop-blur lg:block lg:p-8">
          <BrandMark />

          <div className="mt-10 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
              Beauty Manager
            </p>
            <h1 className="mt-4 text-4xl font-black tracking-tight text-stone-950 xl:text-5xl">
              Керування салоном без зайвого шуму
            </h1>
            <p className="mt-5 text-base leading-7 text-stone-600">
              Записи, клієнти, послуги та фінанси в одному спокійному робочому просторі.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-[0.95fr_1.05fr] gap-4">
            <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-stone-500">Сьогодні</p>
                  <p className="mt-2 text-3xl font-black text-stone-950">8</p>
                </div>
                <div className="rounded-2xl bg-rose-50 px-3 py-2 text-xs font-black text-rose-600">
                  +24%
                </div>
              </div>
              <div className="mt-5 space-y-3">
                <div className="h-2 rounded-full bg-stone-100">
                  <div className="h-2 w-3/4 rounded-full bg-rose-300" />
                </div>
                <div className="h-2 rounded-full bg-stone-100">
                  <div className="h-2 w-1/2 rounded-full bg-amber-300" />
                </div>
                <div className="h-2 rounded-full bg-stone-100">
                  <div className="h-2 w-5/6 rounded-full bg-emerald-300" />
                </div>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-stone-500">Дохід за місяць</p>
                  <p className="mt-2 text-3xl font-black text-stone-950">42 тис.</p>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-stone-950 text-sm font-black text-white">
                  грн
                </div>
              </div>
              <div className="mt-5 grid h-24 grid-cols-7 items-end gap-2">
                {[32, 54, 42, 76, 58, 88, 64].map((height, index) => (
                  <div
                    key={index}
                    className="rounded-t-xl bg-gradient-to-t from-rose-300 to-amber-200"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-black text-stone-950">Найближчі записи</p>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-500">
                Сьогодні
              </span>
            </div>
            <div className="space-y-3">
              {previewAppointments.map((appointment) => (
                <div
                  key={`${appointment.time}-${appointment.client}`}
                  className="grid grid-cols-[4rem_1fr_auto] items-center gap-3 rounded-2xl bg-stone-50 p-3"
                >
                  <span className="text-sm font-black text-stone-950">
                    {appointment.time}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black text-stone-950">
                      {appointment.client}
                    </span>
                    <span className="block truncate text-xs font-medium text-stone-500">
                      {appointment.service}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold',
                      appointment.tone,
                    )}
                  >
                    Готово
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {benefits.map((benefit) => (
              <span
                key={benefit}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-600 shadow-sm"
              >
                {benefit}
              </span>
            ))}
          </div>
        </section>

        <section className="min-w-0">
          <div className="mx-auto w-full max-w-[520px] rounded-[1.5rem] border border-white/80 bg-white/95 p-4 shadow-[0_24px_80px_rgba(68,48,43,0.12)] sm:rounded-[2rem] sm:p-8">
            <div className="mb-5 lg:hidden">
              <BrandMark />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
                Beauty Manager
              </p>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-stone-500">
                {subtitle}
              </p>
            </div>

            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-stone-950 text-sm font-black text-white shadow-lg shadow-stone-300/70">
        BM
      </div>
      <div>
        <p className="text-sm font-black text-stone-950">Beauty Manager</p>
        <p className="text-xs font-medium text-stone-500">Робочий простір салону</p>
      </div>
    </div>
  );
}

export function Field({
  children,
  error,
  htmlFor,
  label,
  required,
}: {
  children: ReactNode;
  error?: string;
  htmlFor: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-2 block text-sm font-bold text-stone-700"
      >
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
      {error && (
        <p
          id={`${htmlFor}-error`}
          className="mt-2 text-sm font-semibold text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(authInputClass, props.className)} />;
}

export function PasswordInput({
  hiddenLabel,
  shownLabel,
  shown,
  onToggle,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  hiddenLabel: string;
  shownLabel: string;
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <input
        {...props}
        type={shown ? 'text' : 'password'}
        className={cn(authInputClass, 'pr-12', props.className)}
      />
      <button
        type="button"
        aria-label={shown ? hiddenLabel : shownLabel}
        onClick={onToggle}
        className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-stone-500 transition hover:bg-stone-100 hover:text-stone-950 focus:outline-none focus:ring-4 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={props.disabled}
      >
        <EyeIcon hidden={shown} />
      </button>
    </div>
  );
}

export function SubmitButton({
  children,
  loading,
  loadingLabel,
}: {
  children: ReactNode;
  loading: boolean;
  loadingLabel: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-950 px-4 py-3.5 text-sm font-black text-white shadow-lg shadow-stone-300/70 transition hover:bg-stone-800 focus:outline-none focus:ring-4 focus:ring-stone-200 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      )}
      {loading ? loadingLabel : children}
    </button>
  );
}

export function FormAlert({
  children,
  tone = 'error',
}: {
  children: ReactNode;
  tone?: 'error' | 'success';
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border px-4 py-3 text-sm font-medium',
        tone === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-red-200 bg-red-50 text-red-700',
      )}
      role={tone === 'success' ? 'status' : 'alert'}
    >
      {children}
    </div>
  );
}

export function AuthLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="font-bold text-rose-600 transition hover:text-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-100"
    >
      {children}
    </Link>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {hidden ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5 0 8.7 3.1 10 8a11.8 11.8 0 0 1-2.5 4.4" />
          <path d="M6.6 6.6A11.5 11.5 0 0 0 2 12c1.3 4.9 5 8 10 8 1.7 0 3.2-.3 4.5-1" />
        </>
      ) : (
        <>
          <path d="M2 12c1.3-4.9 5-8 10-8s8.7 3.1 10 8c-1.3 4.9-5 8-10 8s-8.7-3.1-10-8Z" />
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        </>
      )}
    </svg>
  );
}
