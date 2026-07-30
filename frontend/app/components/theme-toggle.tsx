'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

const labels: Record<Theme, string> = {
  light: 'Світла тема',
  dark: 'Темна тема',
  system: 'Системна тема',
};

function applyTheme(theme: Theme) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && prefersDark));
  document.documentElement.style.colorScheme = theme === 'dark' || (theme === 'system' && prefersDark) ? 'dark' : 'light';
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'system';
    const saved = localStorage.getItem('beauty-theme');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });

  useEffect(() => {
    applyTheme(theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = () => theme === 'system' && applyTheme('system');
    media.addEventListener('change', updateSystemTheme);
    return () => media.removeEventListener('change', updateSystemTheme);
  }, [theme]);

  function choose(next: Theme) {
    setTheme(next);
    localStorage.setItem('beauty-theme', next);
    applyTheme(next);
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-700 dark:bg-stone-800" role="group" aria-label="Вибір теми">
      <div className="grid grid-cols-3 gap-1">
        {(['light', 'dark', 'system'] as Theme[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => choose(item)}
            aria-label={labels[item]}
            aria-pressed={theme === item}
            title={labels[item]}
            className={`grid h-9 place-items-center rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-rose-400 ${theme === item ? 'bg-white text-stone-950 shadow-sm dark:bg-stone-700 dark:text-stone-50' : 'text-stone-500 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white'}`}
          >
            {item === 'light' ? '☀' : item === 'dark' ? '☾' : '◉'}
          </button>
        ))}
      </div>
    </div>
  );
}
