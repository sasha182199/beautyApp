'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PageShell,
  SectionHeader,
  StatCard,
} from '../../../components/ui';

type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
type AppointmentType = 'CLIENT' | 'MODEL' | 'TRAINING';
type PriceMode = 'FULL' | 'HALF' | 'FREE' | 'CUSTOM';
type PhotoType = 'BEFORE' | 'AFTER' | 'WORK';

type Service = {
  id: string;
  name: string;
  price: number;
  duration: number;
};

type Master = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
};

type AppointmentPhoto = {
  id: string;
  imageUrl: string;
  photoType: PhotoType;
  description: string | null;
  createdAt: string;
};

type Appointment = {
  id: string;
  clientName: string | null;
  clientPhone: string | null;
  appointmentDate: string;
  notes: string | null;
  workNotes: string | null;
  status: AppointmentStatus;
  type: AppointmentType;
  priceMode: PriceMode;
  customPrice: number | null;
  trainingTitle: string | null;
  service: Service;
  master: Master | null;
  photos: AppointmentPhoto[];
};

type ClientDetails = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  appointments: Appointment[];
  totalVisits: number;
  totalCompletedVisits: number;
  totalSpent: number;
  totalRevenue: number;
  firstVisitDate: string | null;
  lastVisitDate: string | null;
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

function formatMoney(value: number) {
  return new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatAppointmentDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatShortDate(value: string | null) {
  if (!value) return 'Немає даних';

  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function getClientName(client: ClientDetails) {
  return `${client.firstName} ${client.lastName}`.trim();
}

function getMasterName(master: Master) {
  return `${master.firstName || ''} ${master.lastName || ''}`.trim() || master.email;
}

function statusClasses(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'success';
  if (status === 'CANCELLED') return 'danger';
  return 'info';
}

function statusLabel(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'Завершено';
  if (status === 'CANCELLED') return 'Скасовано';
  return 'Заплановано';
}

function appointmentTypeLabel(type: AppointmentType) {
  if (type === 'MODEL') return 'Модель';
  if (type === 'TRAINING') return 'Навчання';
  return 'Клієнт';
}

function appointmentTypeTone(type: AppointmentType): 'info' | 'danger' | 'warning' {
  if (type === 'MODEL') return 'danger';
  if (type === 'TRAINING') return 'warning';
  return 'info';
}

function photoTypeLabel(type: PhotoType) {
  if (type === 'BEFORE') return 'До';
  if (type === 'AFTER') return 'Після';
  return 'Робота';
}

function getImageSrc(imageUrl: string) {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  return `http://localhost:4000${imageUrl}`;
}

function calculateAppointmentRevenue(appointment: Appointment) {
  if (appointment.type === 'TRAINING') {
    return appointment.customPrice || 0;
  }

  if (appointment.type === 'MODEL') {
    if (appointment.priceMode === 'HALF') return appointment.service.price / 2;
    if (appointment.priceMode === 'FREE') return 0;
    if (appointment.priceMode === 'CUSTOM') return appointment.customPrice || 0;
  }

  return appointment.service.price;
}

export default function ClientDetailsPage() {
  const params = useParams<{ id?: string | string[] }>();
  const clientId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [client, setClient] = useState<ClientDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editingPhotoDescription, setEditingPhotoDescription] = useState('');

  const loadClient = useCallback(async () => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    if (!clientId) {
      setClient(null);
      setLoading(false);
      setMessage('Не вдалося визначити клієнта зі сторінки.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`http://localhost:4000/clients/${clientId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити клієнта'));
      }

      const data = (await response.json()) as ClientDetails;
      setClient(data);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити клієнта');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  const totalPhotos = useMemo(() => {
    return client?.appointments.reduce(
      (total, appointment) => total + (appointment.photos?.length || 0),
      0,
    ) ?? 0;
  }, [client]);

  async function savePhotoDescription(photoId: string) {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    setMessage('');

    try {
      const response = await fetch(`http://localhost:4000/appointments/photos/${photoId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          description: editingPhotoDescription.trim() || null,
        }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти опис фото'));
      }

      const updatedPhoto = (await response.json()) as AppointmentPhoto;

      setClient((current) =>
        current
          ? {
              ...current,
              appointments: current.appointments.map((appointment) => ({
                ...appointment,
                photos: appointment.photos.map((photo) =>
                  photo.id === updatedPhoto.id ? updatedPhoto : photo,
                ),
              })),
            }
          : current,
      );
      setEditingPhotoId(null);
      setEditingPhotoDescription('');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти опис фото');
    }
  }

  async function deletePhoto(photoId: string) {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return;
    }

    setMessage('');

    try {
      const response = await fetch(`http://localhost:4000/appointments/photos/${photoId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити фото'));
      }

      setClient((current) =>
        current
          ? {
              ...current,
              appointments: current.appointments.map((appointment) => ({
                ...appointment,
                photos: appointment.photos.filter((photo) => photo.id !== photoId),
              })),
            }
          : current,
      );

      if (editingPhotoId === photoId) {
        setEditingPhotoId(null);
        setEditingPhotoDescription('');
      }
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити фото');
    }
  }

  function startEditingPhotoDescription(photo: AppointmentPhoto) {
    setEditingPhotoId(photo.id);
    setEditingPhotoDescription(photo.description || '');
  }

  function cancelEditingPhotoDescription() {
    setEditingPhotoId(null);
    setEditingPhotoDescription('');
  }

  function renderPhotoCard(
    photo: AppointmentPhoto,
    imageClassName: string,
    labelClassName: string,
  ) {
    return (
      <div
        key={photo.id}
        className="overflow-hidden rounded-2xl border border-stone-100 bg-stone-50 text-left"
      >
        <button
          type="button"
          onClick={() => setLightboxImage(getImageSrc(photo.imageUrl))}
          className="block w-full overflow-hidden"
        >
          <img
            src={getImageSrc(photo.imageUrl)}
            alt={photoTypeLabel(photo.photoType)}
            className={imageClassName}
          />
        </button>

        <div className="space-y-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className={labelClassName}>{photoTypeLabel(photo.photoType)}</span>
            <button
              type="button"
              onClick={() => void deletePhoto(photo.id)}
              className="shrink-0 rounded-full px-2 py-1 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
            >
              Видалити
            </button>
          </div>

          {editingPhotoId === photo.id ? (
            <div className="space-y-2">
              <input
                value={editingPhotoDescription}
                onChange={(event) => setEditingPhotoDescription(event.target.value)}
                placeholder="Опис фото"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900 outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void savePhotoDescription(photo.id)}
                  className="rounded-xl bg-stone-950 px-3 py-2 text-xs font-bold text-white"
                >
                  Зберегти
                </button>
                <button
                  type="button"
                  onClick={cancelEditingPhotoDescription}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700"
                >
                  Скасувати
                </button>
              </div>
            </div>
          ) : (
            <>
              {photo.description && (
                <p className="break-words text-xs leading-5 text-stone-500">
                  {photo.description}
                </p>
              )}
              <button
                type="button"
                onClick={() => startEditingPhotoDescription(photo)}
                className="text-xs font-bold text-stone-500 transition hover:text-stone-900"
              >
                Редагувати опис
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadClient();
    });
  }, [loadClient]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Профіль клієнта"
        title="Деталі клієнта"
        description="Переглядайте нотатки, історію візитів, фото робіт і дохід із завершених послуг."
        action={
          <Link
            href="/dashboard/clients"
            className="inline-flex rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-bold text-stone-700 shadow-sm transition hover:bg-stone-50"
          >
            До клієнтів
          </Link>
        }
      />

      {message && <Alert>{message}</Alert>}

      {loading ? (
        <LoadingState label="Завантаження клієнта..." />
      ) : !client ? (
        <EmptyState
          title="Клієнта не знайдено"
          description="Можливо, цього клієнта видалено або він недоступний."
        />
      ) : (
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-white via-white to-rose-50">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <div className="grid h-16 w-16 place-items-center rounded-3xl bg-rose-100 text-xl font-black text-rose-700">
                  {client.firstName[0]}
                  {client.lastName[0]}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-3xl font-black tracking-tight text-stone-950">
                    {getClientName(client)}
                  </h3>
                  <p className="mt-1 truncate text-sm font-semibold text-stone-500">
                    {client.phone}
                  </p>
                </div>
              </div>
              {client.notes && (
                <p className="max-w-xl rounded-2xl bg-white/70 p-4 text-sm leading-6 text-stone-500 shadow-sm">
                  {client.notes}
                </p>
              )}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-6">
            <StatCard label="Усі візити" value={client.totalVisits ?? client.appointments.length} tone="amber" />
            <StatCard label="Завершені візити" value={client.totalCompletedVisits} tone="emerald" />
            <StatCard label="Загальні витрати" value={formatMoney(client.totalSpent ?? client.totalRevenue)} tone="rose" />
            <StatCard label="Перша дата" value={formatShortDate(client.firstVisitDate)} tone="sky" />
            <StatCard label="Остання дата" value={formatShortDate(client.lastVisitDate)} tone="stone" />
            <StatCard label="Фото робіт" value={totalPhotos} tone="stone" />
          </div>

          <section className="space-y-4">
            <SectionHeader
              title="Історія робіт"
              description="Усі візити клієнта з послугами, майстрами, статусами та фотографіями робіт."
            />

            {client.appointments.length === 0 ? (
              <EmptyState
                title="Пов'язаних записів немає"
                description="Майбутні бронювання, пов'язані з цим клієнтом, з'являться тут."
              />
            ) : (
              client.appointments.map((appointment) => {
                const beforePhoto = appointment.photos?.find((photo) => photo.photoType === 'BEFORE');
                const afterPhoto = appointment.photos?.find((photo) => photo.photoType === 'AFTER');
                const workPhotos = appointment.photos?.filter(
                  (photo) => photo.photoType === 'WORK' || (photo !== beforePhoto && photo !== afterPhoto),
                ) ?? [];

                return (
                  <article
                    key={appointment.id}
                    className="rounded-[1.75rem] border border-stone-200/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)]"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-500">
                          {formatAppointmentDate(appointment.appointmentDate)}
                        </p>
                        <h4 className="mt-2 truncate text-xl font-bold tracking-tight text-stone-950">
                          {appointment.service.name}
                        </h4>
                        <p className="mt-1 text-sm text-stone-500">
                          {appointment.service.duration} хв - {formatMoney(calculateAppointmentRevenue(appointment))} грн
                        </p>
                        <p className="mt-1 text-sm text-stone-500">
                          Майстер: {appointment.master ? getMasterName(appointment.master) : 'Не призначено'}
                        </p>
                        {appointment.notes && (
                          <p className="mt-3 text-sm leading-6 text-stone-500">{appointment.notes}</p>
                        )}
                        {appointment.workNotes && (
                          <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-500">
                              Нотатки про роботу
                            </p>
                            <p className="mt-2 text-sm leading-6 text-stone-600">
                              {appointment.workNotes}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge tone={statusClasses(appointment.status) as 'success' | 'danger' | 'info'}>
                          {statusLabel(appointment.status)}
                        </Badge>
                        <Badge tone={appointmentTypeTone(appointment.type)}>
                          {appointmentTypeLabel(appointment.type)}
                        </Badge>
                      </div>
                    </div>

                    {beforePhoto && afterPhoto && (
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[beforePhoto, afterPhoto].map((photo) =>
                          renderPhotoCard(
                            photo,
                            'aspect-[4/3] w-full object-cover',
                            'truncate text-sm font-bold text-stone-700',
                          ),
                        )}
                      </div>
                    )}

                    {workPhotos.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {workPhotos.map((photo) =>
                          renderPhotoCard(
                            photo,
                            'aspect-square w-full object-cover',
                            'truncate text-xs font-bold text-stone-600',
                          ),
                        )}
                      </div>
                    )}

                    {(!appointment.photos || appointment.photos.length === 0) && (
                      <p className="mt-4 rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">
                        Для цього візиту ще немає фото робіт.
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {lightboxImage && (
        <button
          type="button"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 p-4"
          aria-label="Закрити фото"
        >
          <img
            src={lightboxImage}
            alt="Фото роботи"
            className="max-h-full max-w-full rounded-3xl object-contain shadow-2xl"
          />
        </button>
      )}
    </PageShell>
  );
}
