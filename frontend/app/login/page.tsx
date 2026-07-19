'use client';

import { useState } from 'react';

const inputClass =
    'w-full rounded-2xl border border-stone-200 bg-white px-4 py-3.5 text-sm font-medium text-stone-950 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-400';

const previewAppointments = [
    {
        time: '09:30',
        client: 'Mia Carter',
        service: 'Brow shaping',
        tone: 'bg-rose-50 text-rose-700',
    },
    {
        time: '12:00',
        client: 'Emma Stone',
        service: 'Lash lift',
        tone: 'bg-amber-50 text-amber-700',
    },
    {
        time: '15:45',
        client: 'Nora Blake',
        service: 'Consultation',
        tone: 'bg-emerald-50 text-emerald-700',
    },
];

const benefits = ['Appointments', 'Clients', 'Services', 'Finances'];

export default function LoginPage() {
    const [form, setForm] = useState({
        email: '',
        password: '',
    });

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [forgotMessage, setForgotMessage] = useState('');

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setResult('');

        try {
            setLoading(true);

            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(form),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }

            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('salon', JSON.stringify(data.salon));

            window.location.href = '/dashboard';
        } catch (error: unknown) {
            setResult(error instanceof Error ? error.message : 'Login failed');
        } finally {
            setLoading(false);
        }
    }

    function updateField(key: keyof typeof form, value: string) {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));
    }

    function handleForgotPassword() {
        setForgotMessage('Password recovery will be available soon.');
    }

    return (
        <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top_left,#fff7ed_0,#f7f1ee_34%,#efe7e3_100%)] px-4 py-6 text-stone-950 sm:px-6 lg:px-8">
            <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-7xl grid-cols-1 items-center gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
                <section className="order-2 hidden min-w-0 rounded-[2rem] border border-white/70 bg-white/60 p-6 shadow-[0_24px_80px_rgba(68,48,43,0.10)] lg:block lg:p-8">
                    <div className="flex items-center gap-3">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-stone-950 text-sm font-black text-white shadow-lg shadow-stone-300/70">
                            BM
                        </div>
                        <div>
                            <p className="text-sm font-black text-stone-950">Beauty Manager</p>
                            <p className="text-xs font-medium text-stone-500">Salon workspace</p>
                        </div>
                    </div>

                    <div className="mt-10 max-w-xl">
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
                            Calm daily control
                        </p>
                        <h1 className="mt-4 text-4xl font-black tracking-tight text-stone-950 xl:text-5xl">
                            Manage your beauty business with confidence
                        </h1>
                        <p className="mt-5 text-base leading-7 text-stone-600">
                            Appointments, clients, services, finances, and your daily schedule - all in one simple workspace.
                        </p>
                    </div>

                    <div className="mt-10 grid grid-cols-[0.95fr_1.05fr] gap-4">
                        <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-bold text-stone-500">Today</p>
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
                                    <p className="text-sm font-bold text-stone-500">Month revenue</p>
                                    <p className="mt-2 text-3xl font-black text-stone-950">42k</p>
                                </div>
                                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-stone-950 text-sm font-black text-white">
                                    UAH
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
                            <p className="text-sm font-black text-stone-950">Upcoming appointments</p>
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-500">
                                Live preview
                            </span>
                        </div>
                        <div className="space-y-3">
                            {previewAppointments.map((appointment) => (
                                <div
                                    key={`${appointment.time}-${appointment.client}`}
                                    className="grid grid-cols-[4rem_1fr_auto] items-center gap-3 rounded-2xl bg-stone-50 p-3"
                                >
                                    <span className="text-sm font-black text-stone-950">{appointment.time}</span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-black text-stone-950">
                                            {appointment.client}
                                        </span>
                                        <span className="block truncate text-xs font-medium text-stone-500">
                                            {appointment.service}
                                        </span>
                                    </span>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${appointment.tone}`}>
                                        Ready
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

                <section className="order-1 min-w-0">
                    <div className="mx-auto w-full max-w-md rounded-[2rem] border border-white/80 bg-white/90 p-5 shadow-[0_24px_80px_rgba(68,48,43,0.12)] sm:p-8">
                        <div className="mb-7 flex items-center gap-3 lg:hidden">
                            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-stone-950 text-xs font-black text-white shadow-lg shadow-stone-300/70">
                                BM
                            </div>
                            <div>
                                <p className="text-sm font-black text-stone-950">Beauty Manager</p>
                                <p className="text-xs font-medium text-stone-500">Salon workspace</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
                                Secure sign in
                            </p>
                            <h2 className="mt-3 text-3xl font-black tracking-tight text-stone-950">
                                Welcome back
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-stone-500">
                                Sign in to continue managing your appointments and clients.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-2 block text-sm font-bold text-stone-700"
                                >
                                    Email address
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={(e) => updateField('email', e.target.value)}
                                    className={inputClass}
                                    aria-describedby={result ? 'login-error' : undefined}
                                    aria-invalid={Boolean(result)}
                                    disabled={loading}
                                    required
                                />
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between gap-3">
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-bold text-stone-700"
                                    >
                                        Password
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleForgotPassword}
                                        className="rounded-full px-2 py-1 text-sm font-bold text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-100"
                                    >
                                        Forgot password?
                                    </button>
                                </div>

                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        placeholder="Enter your password"
                                        value={form.password}
                                        onChange={(e) => updateField('password', e.target.value)}
                                        className={`${inputClass} pr-12`}
                                        aria-describedby={result ? 'login-error' : undefined}
                                        aria-invalid={Boolean(result)}
                                        disabled={loading}
                                        required
                                    />
                                    <button
                                        type="button"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        onClick={() => setShowPassword((current) => !current)}
                                        className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-stone-500 transition hover:bg-stone-100 hover:text-stone-950 focus:outline-none focus:ring-4 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                                        disabled={loading}
                                    >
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
                                            {showPassword ? (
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
                                    </button>
                                </div>
                            </div>

                            {forgotMessage && (
                                <p
                                    className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
                                    role="status"
                                >
                                    {forgotMessage}
                                </p>
                            )}

                            {result && (
                                <div
                                    id="login-error"
                                    className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                                    role="alert"
                                >
                                    {result}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                aria-busy={loading}
                                className="flex w-full items-center justify-center rounded-2xl bg-stone-950 px-4 py-3.5 text-sm font-black text-white shadow-lg shadow-stone-300/70 transition hover:bg-stone-800 focus:outline-none focus:ring-4 focus:ring-stone-200 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? 'Signing in...' : 'Sign in'}
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm font-medium text-stone-500">
                            Don&apos;t have an account?{' '}
                            <a
                                href="/register"
                                className="font-bold text-rose-600 transition hover:text-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-100"
                            >
                                Register
                            </a>
                        </p>
                    </div>
                </section>
            </div>
        </main>
    );
}
