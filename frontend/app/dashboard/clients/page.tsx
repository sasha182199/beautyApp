'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  inputClass,
  LoadingState,
  PageHeader,
  PageShell,
  SectionHeader,
  textareaClass,
} from '../../components/ui';

type Client = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

type ClientForm = {
  firstName: string;
  lastName: string;
  phone: string;
  notes: string;
};

const emptyForm: ClientForm = {
  firstName: '',
  lastName: '',
  phone: '',
  notes: '',
};

function handleUnauthorized() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  localStorage.removeItem('salon');
  window.location.replace('/login');
}

async function getErrorMessage(response: Response, fallback: string) {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
}

function getClientName(client: Client) {
  return `${client.firstName} ${client.lastName}`.trim();
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const apiFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return null;
    }

    return fetch(`/api${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  }, []);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await apiFetch('/clients');

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити клієнтів'));
      }

      const data = (await response.json()) as Client[];
      setClients(data);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити клієнтів');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const filteredClients = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return clients;
    }

    return clients.filter((client) => {
      const name = getClientName(client).toLowerCase();
      return name.includes(value) || client.phone.toLowerCase().includes(value);
    });
  }, [clients, search]);

  function updateField(key: keyof ClientForm, value: string) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function startEditing(client: Client) {
    setEditingClientId(client.id);
    setForm({
      firstName: client.firstName,
      lastName: client.lastName,
      phone: client.phone,
      notes: client.notes || '',
    });
    setMessage('');
  }

  function resetForm() {
    setEditingClientId(null);
    setForm(emptyForm);
  }

  async function saveClient(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await apiFetch(editingClientId ? `/clients/${editingClientId}` : '/clients', {
        method: editingClientId ? 'PATCH' : 'POST',
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          notes: form.notes.trim() || undefined,
        }),
      });

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти клієнта'));
      }

      resetForm();
      await loadClients();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти клієнта');
    } finally {
      setSaving(false);
    }
  }

  async function deleteClient(id: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/clients/${id}`, {
        method: 'DELETE',
      });

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити клієнта'));
      }

      setClients((current) => current.filter((client) => client.id !== id));

      if (editingClientId === id) {
        resetForm();
      }
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити клієнта');
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadClients();
    });
  }, [loadClients]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Клієнтська база"
        title="Клієнти"
        description="Зберігайте контакти, нотатки та історію взаємодії з клієнтами в одному охайному просторі."
      />

      {message && <Alert>{message}</Alert>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[400px_1fr]">
        <form
          onSubmit={saveClient}
          className="space-y-4 rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)]"
        >
          <div>
            <h3 className="text-xl font-bold tracking-tight text-stone-950">
              {editingClientId ? 'Редагувати клієнта' : 'Новий клієнт'}
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              Телефон має бути унікальним у межах одного салону.
            </p>
          </div>

          <input
            value={form.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
            placeholder="Ім'я"
            className={inputClass}
            required
          />

          <input
            value={form.lastName}
            onChange={(e) => updateField('lastName', e.target.value)}
            placeholder="Прізвище"
            className={inputClass}
            required
          />

          <input
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            placeholder="Телефон"
            type="tel"
            className={inputClass}
            required
          />

          <textarea
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            placeholder="Нотатки"
            rows={4}
            className={textareaClass}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button disabled={saving} className="min-h-12 whitespace-normal px-5 leading-5">
              {saving ? 'Збереження...' : editingClientId ? 'Зберегти' : 'Додати клієнта'}
            </Button>

            <Button
              type="button"
              onClick={resetForm}
              variant="secondary"
              className="min-h-12 whitespace-nowrap px-5"
            >
              Скасувати
            </Button>
          </div>
        </form>

        <section className="min-w-0 space-y-4">
          <Card>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <SectionHeader
                title="Список клієнтів"
                description={`Усього: ${clients.length}, показано: ${filteredClients.length}`}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Пошук за ім'ям або телефоном"
                className={`${inputClass} md:max-w-sm`}
              />
            </div>
          </Card>

          {loading ? (
            <LoadingState label="Завантаження клієнтів..." />
          ) : clients.length === 0 ? (
            <EmptyState
              title="Клієнтів ще немає"
              description="Додайте першого клієнта та почніть формувати клієнтську базу."
            />
          ) : filteredClients.length === 0 ? (
            <EmptyState
              title="Клієнтів не знайдено"
              description="Спробуйте інше ім'я або номер телефону."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {filteredClients.map((client) => (
                <article
                  key={client.id}
                  className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)]"
                >
                  <div className="flex h-full flex-col gap-5">
                    <div className="min-w-0">
                      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-sm font-black text-rose-600">
                        {client.firstName[0]}
                        {client.lastName[0]}
                      </div>
                      <h3 className="break-words text-xl font-bold tracking-tight text-stone-950">
                        {getClientName(client)}
                      </h3>
                      <a href={`tel:${client.phone}`} className="mt-1 inline-flex text-sm font-medium text-stone-500 hover:text-rose-600">
                        {client.phone}
                      </a>
                      {client.notes && <p className="mt-4 text-sm leading-6 text-stone-500">{client.notes}</p>}
                    </div>

                    <div className="mt-auto flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <Link
                        href={`/dashboard/clients/${client.id}`}
                        className="inline-flex min-h-11 flex-1 items-center justify-center rounded-2xl bg-stone-950 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-stone-800 sm:min-w-28"
                      >
                        Деталі
                      </Link>
                      <button
                        onClick={() => startEditing(client)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-2xl border border-stone-200 bg-white px-5 py-3 text-sm font-bold text-stone-700 transition hover:bg-stone-50 sm:min-w-36"
                      >
                        Редагувати
                      </button>
                      <button
                        onClick={() => deleteClient(client.id)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-2xl bg-red-50 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100 sm:min-w-28"
                      >
                        Видалити
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
