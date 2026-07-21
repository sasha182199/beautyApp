'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  inputClass,
  LoadingState,
  PageHeader,
  PageShell,
} from '../../components/ui';

type Service = {
  id: string;
  name: string;
  price: number;
  duration: number;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    name: '',
    price: '',
    duration: '',
  });

  async function loadServices(token: string) {
    try {
      const response = await fetch('/api/services', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('salon');
        window.location.replace('/login');
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        setMessage(errorText || 'Не вдалося завантажити послуги');
        setLoading(false);
        return;
      }

      const data = await response.json();

      setServices(data);
      setMessage('');
      setLoading(false);
    } catch {
      setMessage('Не вдалося підключитися до API');
      setLoading(false);
    }
  }

  async function createService(e: React.FormEvent) {
    e.preventDefault();

    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    const response = await fetch('/api/services', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: form.name.trim(),
        price: Number(form.price),
        duration: Number(form.duration),
      }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('salon');
        window.location.replace('/login');
        return;
      }

      const errorText = await response.text();
      setMessage(errorText || 'Не вдалося створити послугу');
      return;
    }

    setMessage('');

    setForm({
      name: '',
      price: '',
      duration: '',
    });

    await loadServices(token);
  }

  useEffect(() => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    queueMicrotask(() => {
      void loadServices(token);
    });
  }, []);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Меню послуг"
        title="Послуги"
        description="Формуйте преміальне меню салону з чіткими цінами, тривалістю та зручними діями."
      />

      {message && <Alert>{message}</Alert>}

      <form
        onSubmit={createService}
        className="grid grid-cols-1 gap-4 rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)] lg:grid-cols-[1.4fr_0.8fr_0.8fr_auto]"
      >
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Назва послуги"
          className={inputClass}
          required
        />

        <input
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="Ціна"
          type="number"
          inputMode="decimal"
          className={inputClass}
          required
        />

        <input
          value={form.duration}
          onChange={(e) => setForm({ ...form, duration: e.target.value })}
          placeholder="Тривалість, хв"
          type="number"
          inputMode="numeric"
          className={inputClass}
          required
        />

        <Button className="min-h-12 w-full whitespace-nowrap px-6 lg:w-auto">
          Створити послугу
        </Button>
      </form>

      {loading ? (
        <LoadingState label="Завантаження послуг..." />
      ) : services.length === 0 ? (
        <EmptyState
          title="Послуг ще немає"
          description="Додайте першу послугу, щоб почати створювати записи."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id} className="group overflow-hidden p-0">
              <div className="h-2 bg-gradient-to-r from-rose-200 via-amber-100 to-white" />
              <div className="flex h-full flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">
                      Послуга
                    </p>
                    <h3 className="mt-3 break-words text-2xl font-black tracking-tight text-stone-950">
                      {service.name}
                    </h3>
                  </div>
                  <Badge tone="warning">Активна</Badge>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.25rem] border border-rose-100 bg-rose-50/70 p-4">
                    <p className="text-sm font-semibold text-stone-500">Ціна</p>
                    <p className="mt-2 text-3xl font-black tracking-tight text-stone-950">
                      {formatMoney(service.price)}
                    </p>
                  </div>

                  <div className="rounded-[1.25rem] border border-amber-100 bg-amber-50/70 p-4">
                    <p className="text-sm font-semibold text-stone-500">Тривалість</p>
                    <p className="mt-2 text-3xl font-black tracking-tight text-stone-950">
                      {service.duration} хв
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-stone-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-6 text-stone-500">
                    Використовується для розрахунку доходу із завершених записів.
                  </p>
                  <Link
                    href="/dashboard/appointments"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-stone-950 px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-stone-800"
                  >
                    Створити запис
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
