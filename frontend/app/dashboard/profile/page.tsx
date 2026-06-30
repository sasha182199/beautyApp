'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  inputClass,
  LoadingState,
  PageHeader,
  PageShell,
  SectionHeader,
  StatCard,
} from '../../components/ui';

type ProfileUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  salonId: string;
};

type ProfileSalon = {
  id: string;
  name: string;
};

type ProfileStats = {
  totalClients: number;
  totalAppointments: number;
  completedAppointments: number;
  totalRevenue: number;
};

type ProfileResponse = {
  user: ProfileUser;
  salon: ProfileSalon;
  stats: ProfileStats;
};

type ProfileForm = {
  firstName: string;
  lastName: string;
  phone: string;
};

const emptyForm: ProfileForm = {
  firstName: '',
  lastName: '',
  phone: '',
};

const allowedAvatarTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxAvatarSize = 2 * 1024 * 1024;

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

function formatMoney(value: number) {
  return new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(value);
}

function displayRole(role: string) {
  if (role === 'OWNER') return 'Власник';
  if (role === 'ADMIN') return 'Адміністратор';
  return 'Майстер';
}

function getAvatarSrc(avatarUrl: string | null) {
  if (!avatarUrl) {
    return '';
  }

  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }

  return `http://localhost:4000${avatarUrl}`;
}

function initialsFor(user: ProfileUser | null) {
  const first = user?.firstName?.trim()[0];
  const last = user?.lastName?.trim()[0];
  const email = user?.email?.trim()[0];
  return `${first || ''}${last || ''}` || email?.toUpperCase() || 'BM';
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');
  const avatarPreviewUrlRef = useRef('');

  const fullName = useMemo(() => {
    const name = [profile?.user.firstName, profile?.user.lastName].filter(Boolean).join(' ');
    return name || profile?.user.email || 'Профіль майстра';
  }, [profile]);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:4000/users/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити профіль'));
      }

      const data = (await response.json()) as ProfileResponse;
      setProfile(data);
      setForm({
        firstName: data.user.firstName || '',
        lastName: data.user.lastName || '',
        phone: data.user.phone || '',
      });
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити профіль');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadProfile();
    });
  }, [loadProfile]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrlRef.current) {
        URL.revokeObjectURL(avatarPreviewUrlRef.current);
      }
    };
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    setSaving(true);
    setMessage('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:4000/users/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти профіль'));
      }

      const data = (await response.json()) as ProfileResponse;
      setProfile(data);
      setForm({
        firstName: data.user.firstName || '',
        lastName: data.user.lastName || '',
        phone: data.user.phone || '',
      });
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('salon', JSON.stringify(data.salon));
      window.dispatchEvent(new Event('beauty:user-updated'));
      setSuccess('Профіль оновлено');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти профіль');
    } finally {
      setSaving(false);
    }
  }

  function selectAvatar(file: File | null) {
    setMessage('');
    setSuccess('');

    if (avatarPreviewUrlRef.current) {
      URL.revokeObjectURL(avatarPreviewUrlRef.current);
      avatarPreviewUrlRef.current = '';
    }

    if (!file) {
      setSelectedAvatarFile(null);
      setAvatarPreviewUrl('');
      return;
    }

    if (!allowedAvatarTypes.includes(file.type)) {
      setSelectedAvatarFile(null);
      setAvatarPreviewUrl('');
      setMessage('Оберіть зображення JPEG, PNG або WebP.');
      return;
    }

    if (file.size > maxAvatarSize) {
      setSelectedAvatarFile(null);
      setAvatarPreviewUrl('');
      setMessage('Зображення аватара має бути не більше 2 МБ.');
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    avatarPreviewUrlRef.current = nextPreviewUrl;
    setSelectedAvatarFile(file);
    setAvatarPreviewUrl(nextPreviewUrl);
  }

  async function uploadAvatar() {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    if (!selectedAvatarFile) {
      setMessage('Оберіть зображення перед завантаженням.');
      return;
    }

    const body = new FormData();
    body.append('avatar', selectedAvatarFile);

    setUploadingAvatar(true);
    setMessage('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:4000/users/me/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити аватар'));
      }

      const data = (await response.json()) as ProfileResponse;
      setProfile(data);
      setSelectedAvatarFile(null);
      if (avatarPreviewUrlRef.current) {
        URL.revokeObjectURL(avatarPreviewUrlRef.current);
        avatarPreviewUrlRef.current = '';
      }
      setAvatarPreviewUrl('');
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('salon', JSON.stringify(data.salon));
      window.dispatchEvent(new Event('beauty:user-updated'));
      setSuccess('Аватар оновлено');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити аватар');
    } finally {
      setUploadingAvatar(false);
    }
  }

  if (loading) {
    return (
      <PageShell>
        <LoadingState label="Завантаження профілю..." />
      </PageShell>
    );
  }

  if (!profile) {
    return (
      <PageShell>
        <Card>
          Профіль зараз недоступний.
        </Card>
      </PageShell>
    );
  }

  const avatarSrc = avatarPreviewUrl || getAvatarSrc(profile.user.avatarUrl);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Профіль майстра"
        title="Профіль"
        description="Преміальний простір для вашої інформації, ролі в салоні та огляду результатів."
      />

      {message && <Alert>{message}</Alert>}

      {success && <Alert tone="success">{success}</Alert>}

      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-[0_24px_80px_rgba(68,48,43,0.10)]">
        <div className="bg-gradient-to-br from-rose-100 via-white to-amber-50 px-5 py-8 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="h-36 w-36 shrink-0 overflow-hidden rounded-full border-4 border-white bg-stone-100 shadow-2xl shadow-rose-200/50">
              {avatarSrc ? (
                <div
                  aria-label={fullName}
                  className="h-full w-full bg-cover bg-center"
                  role="img"
                  style={{
                    backgroundImage: `url(${avatarSrc})`,
                  }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-4xl font-black text-stone-800">
                  {initialsFor(profile.user)}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="break-words text-4xl font-black tracking-tight text-stone-950">{fullName}</h3>
                  <p className="mt-2 text-sm font-semibold text-stone-600">
                    {displayRole(profile.user.role)} у {profile.salon.name}
                  </p>
                </div>

                <Badge tone="warning">{displayRole(profile.user.role)}</Badge>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Ел. пошта</p>
                  <p className="mt-2 break-words font-semibold text-stone-900">{profile.user.email}</p>
                </div>
                <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Телефон</p>
                  <p className="mt-2 font-semibold text-stone-900">{profile.user.phone || 'Не вказано'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={saveProfile} className="grid grid-cols-1 gap-4 p-5 sm:p-8 md:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-stone-600">Ім&apos;я</span>
            <input
              value={form.firstName}
              onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))}
              className={`mt-2 ${inputClass}`}
              placeholder="Ім'я"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-stone-600">Прізвище</span>
            <input
              value={form.lastName}
              onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))}
              className={`mt-2 ${inputClass}`}
              placeholder="Прізвище"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-stone-600">Номер телефону</span>
            <input
              value={form.phone}
              onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              className={`mt-2 ${inputClass}`}
              placeholder="+380..."
            />
          </label>

          <div className="rounded-[1.5rem] border border-stone-200 bg-stone-50 p-4 md:col-span-2">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <label className="block flex-1">
                <span className="text-sm font-semibold text-stone-600">Фото профілю</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => selectAvatar(event.target.files?.[0] || null)}
                  className="mt-2 block w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-500 shadow-sm file:mr-4 file:rounded-xl file:border-0 file:bg-stone-950 file:px-3 file:py-2 file:text-sm file:font-bold file:text-white"
                />
                <p className="mt-2 text-xs text-stone-500">JPEG, PNG або WebP. Максимальний розмір 2 МБ.</p>
              </label>

              <Button
                type="button"
                disabled={!selectedAvatarFile || uploadingAvatar}
                onClick={uploadAvatar}
                variant="secondary"
              >
                {uploadingAvatar ? 'Завантаження...' : 'Завантажити аватар'}
              </Button>
            </div>
          </div>

          <div className="md:col-span-2">
            <Button
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving ? 'Збереження...' : 'Зберегти профіль'}
            </Button>
          </div>
        </form>
      </section>

      <section>
        <SectionHeader
          title="Статистика профілю"
          description="Дохід рахується із завершених записів за цінами послуг цього салону."
        />

        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Усього клієнтів" value={profile.stats.totalClients} tone="rose" />
          <StatCard label="Усього записів" value={profile.stats.totalAppointments} tone="amber" />
          <StatCard label="Завершені записи" value={profile.stats.completedAppointments} tone="emerald" />
          <StatCard
            label="Загальний дохід"
            value={formatMoney(profile.stats.totalRevenue)}
            hint="Лише завершені записи"
            tone="sky"
          />
        </div>
      </section>
    </PageShell>
  );
}
