'use client';

import { useState } from 'react';

export default function LoginPage() {
    const [form, setForm] = useState({
        email: '',
        password: '',
    });

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState('');

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        try {
            setLoading(true);

            const response = await fetch('http://localhost:4000/auth/login', {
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

    function updateField(key: string, value: string) {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));
    }

    return (
        <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6">
            <div className="w-full max-w-md bg-zinc-900 rounded-2xl p-8 border border-zinc-800">
                <h1 className="text-3xl font-bold mb-2">Welcome back</h1>

                <p className="text-zinc-400 mb-8">
                    Login to your Beauty Manager account
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 outline-none"
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 outline-none"
                    />

                    <button
                        disabled={loading}
                        className="w-full bg-pink-500 hover:bg-pink-600 transition rounded-xl py-3 font-semibold"
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>

                {result && (
                    <div className="mt-6 text-sm text-red-300">
                        {result}
                    </div>
                )}

                <a
                    href="/register"
                    className="block mt-6 text-sm text-zinc-400 hover:text-white"
                >
                    Don&apos;t have an account? Register
                </a>
            </div>
        </main>
    );
}
