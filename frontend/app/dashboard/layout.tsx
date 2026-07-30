'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '../components/ui';
import { ThemeToggle } from '../components/theme-toggle';

type StoredSalon = {
    name?: string;
};

type StoredUser = {
    email?: string;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
};

function getAvatarSrc(avatarUrl?: string | null) {
    if (!avatarUrl) {
        return '';
    }

    if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
        return avatarUrl;
    }

    return `/api${avatarUrl}`;
}

function getInitials(user: StoredUser | null) {
    const first = user?.firstName?.trim()[0];
    const last = user?.lastName?.trim()[0];
    const email = user?.email?.trim()[0];
    return `${first || ''}${last || ''}` || email?.toUpperCase() || 'BM';
}

export default function DashboardLayout({
                                            children,
                                        }: {
    children: React.ReactNode;
}) {
    const [salon, setSalon] = useState<StoredSalon | null>(null);
    const [user, setUser] = useState<StoredUser | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const pathname = usePathname();

    const navigation = useMemo(() => [
        { href: '/dashboard', label: 'Панель керування', icon: 'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm8 0h8v-9h-8v9Zm0-16v5h8V4h-8Z' },
        { href: '/dashboard/appointments', label: 'Записи', icon: 'M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z' },
        { href: '/dashboard/calendar', label: 'Розклад', icon: 'M4 6h16M4 12h16M4 18h10' },
        { href: '/dashboard/clients', label: 'Клієнти', icon: 'M16 14c2.2 0 4 1.3 4 3v1H4v-1c0-1.7 1.8-3 4-3m8 0H8m8 0a4 4 0 1 0-8 0' },
        { href: '/dashboard/masters', label: 'Майстри', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 8a7 7 0 0 0-14 0M17 11l2 2 4-4' },
        { href: '/dashboard/services', label: 'Послуги', icon: 'M5 7h14M5 12h14M5 17h10' },
        { href: '/dashboard/finance', label: 'Фінанси', icon: 'M4 18V8m5 10V4m5 14v-7m5 7V6' },
        { href: '/dashboard/profile', label: 'Профіль', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 8a7 7 0 0 0-14 0' },
    ], []);
    const primaryMobileNavigation = navigation.slice(0, 4);

    useEffect(() => {
        function loadStoredProfile() {
            const savedSalon = localStorage.getItem('salon');
            const savedUser = localStorage.getItem('user');

            if (savedSalon) {
                setSalon(JSON.parse(savedSalon) as StoredSalon);
            }

            if (savedUser) {
                setUser(JSON.parse(savedUser) as StoredUser);
            }
        }

        queueMicrotask(() => {
            const token = localStorage.getItem('accessToken');

            if (!token) {
                window.location.replace('/login');
                return;
            }

            loadStoredProfile();

            setIsReady(true);
        });

        window.addEventListener('beauty:user-updated', loadStoredProfile);

        return () => {
            window.removeEventListener('beauty:user-updated', loadStoredProfile);
        };
    }, []);

    useEffect(() => {
        if (!isMenuOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsMenuOpen(false);
            }
        }

        window.addEventListener('keydown', closeOnEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', closeOnEscape);
        };
    }, [isMenuOpen]);

    function logout() {
        localStorage.clear();
        window.location.replace('/login');
    }

    if (!isReady) {
        return null;
    }

    return (
        <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top_left,#fff7ed_0,#f7f1ee_34%,#efe7e3_100%)] text-stone-950 dark:bg-[radial-gradient(circle_at_top_left,#2c2221_0,#171412_52%,#12100f_100%)] dark:text-stone-50">
            <div className="flex min-h-screen min-w-0">
                {isMenuOpen && (
                    <button
                        aria-label="Закрити навігацію"
                        className="fixed inset-0 z-30 bg-stone-950/30 backdrop-blur-sm md:hidden"
                        onClick={() => setIsMenuOpen(false)}
                    />
                )}

                <aside
                    className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/70 bg-white/85 p-5 shadow-2xl shadow-stone-300/40 backdrop-blur-xl transition-transform md:sticky md:top-0 md:z-auto md:h-screen md:w-72 md:translate-x-0 ${
                        isMenuOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                    <div className="mb-6 flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 rounded-[1.5rem] border border-stone-200 bg-white/80 p-3 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white bg-rose-50 shadow-md">
                                    {getAvatarSrc(user?.avatarUrl) ? (
                                        <div
                                            aria-label="Аватар користувача"
                                            className="h-full w-full bg-cover bg-center"
                                            role="img"
                                            style={{ backgroundImage: `url(${getAvatarSrc(user?.avatarUrl)})` }}
                                        />
                                    ) : (
                                        <div className="grid h-full w-full place-items-center text-sm font-black text-rose-700">
                                            {getInitials(user)}
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-black text-stone-950">
                                        {[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Майстер'}
                                    </p>
                                    <p className="truncate text-xs font-medium text-stone-500">{salon?.name || 'Ваш салон'}</p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setIsMenuOpen(false)}
                            className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-bold text-stone-500 md:hidden"
                        >
                            Закрити
                        </button>
                    </div>

                    <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                        {navigation.map((item) => {
                            const isActive =
                                item.href === '/dashboard'
                                    ? pathname === item.href
                                    : pathname.startsWith(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setIsMenuOpen(false)}
                                    className={cn(
                                        'group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition',
                                        isActive
                                            ? 'bg-stone-950 text-white shadow-lg shadow-stone-300/70'
                                            : 'text-stone-500 hover:bg-white hover:text-stone-950 hover:shadow-sm',
                                    )}
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        className="h-5 w-5"
                                    >
                                        <path d={item.icon} />
                                    </svg>
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="pt-6">
                        <div className="mb-4">
                            <ThemeToggle />
                        </div>
                        <div className="mb-4 hidden rounded-[1.5rem] border border-rose-100 bg-rose-50/70 p-4 lg:block">
                            <p className="text-sm font-bold text-stone-900">Фокус на сьогодні</p>
                            <p className="mt-1 text-xs leading-5 text-stone-500">
                                Тримайте свій розклад у порядку та оновлюйте нотатки клієнтів.
                            </p>
                        </div>
                        <button
                            onClick={logout}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-bold text-stone-700 shadow-sm transition hover:bg-stone-50"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                                className="h-5 w-5 shrink-0"
                            >
                                <path d="M10 17l-5-5 5-5M5 12h12M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
                            </svg>
                            <span>Вийти</span>
                        </button>
                    </div>
                </aside>

                <section className="min-w-0 flex-1">
                    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/70 bg-white/85 px-4 py-3 shadow-sm backdrop-blur md:hidden">
                        <div>
                            <p className="text-sm font-black">BeautyManager</p>
                            <p className="text-xs text-stone-500">{salon?.name || 'Ваш салон'}</p>
                        </div>

                        <button
                            onClick={() => setIsMenuOpen(true)}
                            className="rounded-2xl border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-800 shadow-sm"
                        >
                            Меню
                        </button>
                    </header>

                    <div className="min-w-0 p-4 pb-28 sm:p-6 sm:pb-28 md:pb-6 lg:p-8 xl:p-10">
                        {children}
                    </div>
                </section>
            </div>

            <nav
                className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-white/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pt-2 shadow-[0_-14px_40px_rgba(68,48,43,0.10)] backdrop-blur md:hidden"
                aria-label="Головна мобільна навігація"
            >
                <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
                    {primaryMobileNavigation.map((item) => {
                        const isActive =
                            item.href === '/dashboard'
                                ? pathname === item.href
                                : pathname.startsWith(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-black transition',
                                    isActive ? 'bg-stone-950 text-white' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-950',
                                )}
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
                                    <path d={item.icon} />
                                </svg>
                                <span className="max-w-full truncate">
                                    {item.href === '/dashboard' ? 'Панель' : item.label}
                                </span>
                            </Link>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(true)}
                        className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-black text-stone-500 transition hover:bg-stone-100 hover:text-stone-950"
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
                            <path d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                        <span>Ще</span>
                    </button>
                </div>
            </nav>
        </main>
    );
}
