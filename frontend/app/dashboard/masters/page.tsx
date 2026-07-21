'use client';

import { useCallback, useEffect, useState } from 'react';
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

type Master = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string;
  role: 'MASTER';
};

type MasterForm = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
};

const emptyForm: MasterForm = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  password: '',
};

function getToken() {
  return localStorage.getItem('accessToken');
}

function redirectToLogin() {
  window.location.replace('/login');
}

function handleUnauthorized() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  localStorage.removeItem('salon');
  redirectToLogin();
}

async function getErrorMessage(response: Response, fallback: string) {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
}

function getMasterName(master: Master) {
  return `${master.firstName || ''} ${master.lastName || ''}`.trim() || master.email;
}

function getInitials(master: Master) {
  const first = master.firstName?.trim()[0];
  const last = master.lastName?.trim()[0];
  return `${first || ''}${last || ''}` || master.email[0]?.toUpperCase() || 'М';
}

export default function MastersPage() {
  const [masters, setMasters] = useState<Master[]>([]);
  const [form, setForm] = useState<MasterForm>(emptyForm);
  const [editingMaster, setEditingMaster] = useState<Master | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const apiFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const token = getToken();

    if (!token) {
      redirectToLogin();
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

  const loadMasters = useCallback(async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await apiFetch('/users/masters');

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити майстрів'));
      }

      setMasters((await response.json()) as Master[]);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити майстрів');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadMasters();
    });
  }, [loadMasters]);

  function updateField(key: keyof MasterForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setForm(emptyForm);
    setEditingMaster(null);
    setMessage('');
    setIsCreateOpen(true);
  }

  function openEdit(master: Master) {
    setForm({
      firstName: master.firstName || '',
      lastName: master.lastName || '',
      phone: master.phone || '',
      email: master.email,
      password: '',
    });
    setEditingMaster(master);
    setMessage('');
    setIsCreateOpen(false);
  }

  function closeForm() {
    setIsCreateOpen(false);
    setEditingMaster(null);
    setForm(emptyForm);
  }

  async function saveMaster(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const isEditing = Boolean(editingMaster);
    const body = isEditing
      ? {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
        }
      : {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          password: form.password,
        };

    try {
      const response = await apiFetch(isEditing ? `/users/masters/${editingMaster?.id}` : '/users/masters', {
        method: isEditing ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти майстра'));
      }

      closeForm();
      await loadMasters();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти майстра');
    } finally {
      setSaving(false);
    }
  }

  async function deleteMaster(id: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/users/masters/${id}`, {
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
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити майстра'));
      }

      setMasters((current) => current.filter((master) => master.id !== id));
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити майстра');
    }
  }

  const isFormOpen = isCreateOpen || Boolean(editingMaster);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Команда салону"
        title="Майстри"
        description="Керуйте майстрами салону та призначайте їх на записи."
        action={<Button onClick={openCreate}>Додати майстра</Button>}
      />

      {message && <Alert>{message}</Alert>}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-stone-950/30 px-3 pb-[env(safe-area-inset-bottom)] pt-6 backdrop-blur-sm sm:items-center sm:justify-center sm:px-4 sm:py-6">
          <Card className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-b-none sm:rounded-[1.75rem]" role="dialog" aria-modal="true">
            <form onSubmit={saveMaster} className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-stone-950">
                    {editingMaster ? 'Редагувати майстра' : 'Додати майстра'}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-stone-500">
                    {editingMaster ? 'Оновіть контактні дані майстра.' : 'Створіть обліковий запис майстра у вашому салоні.'}
                  </p>
                </div>
                <Button type="button" variant="secondary" onClick={closeForm} className="w-full whitespace-nowrap sm:w-auto">
                  Скасувати
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  type="tel"
                  placeholder="Телефон"
                  className={inputClass}
                  required
                />
                <input
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  type="email"
                  placeholder="Email"
                  className={inputClass}
                  required
                />
                {!editingMaster && (
                  <input
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    type="password"
                    placeholder="Пароль"
                    className={`${inputClass} sm:col-span-2`}
                    minLength={6}
                    required
                  />
                )}
              </div>

              <Button disabled={saving} className="w-full whitespace-nowrap sm:w-auto">
                {saving ? 'Збереження...' : 'Зберегти'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {loading ? (
        <LoadingState label="Завантаження майстрів..." />
      ) : masters.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            title="У вас ще немає майстрів"
            description="Додайте першого майстра, щоб призначати записи на конкретного спеціаліста."
          />
          <div className="flex justify-center">
            <Button onClick={openCreate}>Додати майстра</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {masters.map((master) => (
            <Card key={master.id} className="min-w-0 overflow-hidden">
              <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-rose-100 text-sm font-black text-rose-600">
                    {getInitials(master)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-xl font-black tracking-tight text-stone-950">{getMasterName(master)}</h3>
                    <p className="mt-1 truncate text-sm font-medium text-stone-500">{master.email}</p>
                    <p className="mt-1 truncate text-sm font-medium text-stone-500">{master.phone || 'Телефон не вказано'}</p>
                  </div>
                </div>
                <Badge tone="info">{master.role}</Badge>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2 border-t border-stone-100 pt-4 sm:grid-cols-2">
                <Button type="button" variant="secondary" onClick={() => openEdit(master)} className="w-full whitespace-nowrap">
                  Редагувати
                </Button>
                <Button type="button" variant="danger" onClick={() => deleteMaster(master.id)} className="w-full whitespace-nowrap">
                  Видалити
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
