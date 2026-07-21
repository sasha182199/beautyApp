'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  selectClass,
  textareaClass,
} from '../../components/ui';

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

type Client = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
};

type Master = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string;
  role: 'MASTER';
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
  client: Client | null;
  master: Master | null;
  photos: AppointmentPhoto[];
};

type AppointmentForm = {
  type: AppointmentType;
  clientMode: 'existing' | 'new' | 'guest';
  clientName: string;
  clientPhone: string;
  clientId: string;
  newClientFirstName: string;
  newClientLastName: string;
  newClientPhone: string;
  newClientNotes: string;
  serviceId: string;
  masterId: string;
  priceMode: PriceMode;
  customPrice: string;
  trainingTitle: string;
  appointmentDate: string;
  notes: string;
  workNotes: string;
};

type EditAppointmentForm = {
  type: AppointmentType;
  clientMode: 'existing' | 'guest';
  clientId: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  masterId: string;
  priceMode: PriceMode;
  customPrice: string;
  trainingTitle: string;
  appointmentDate: string;
  status: AppointmentStatus;
  notes: string;
  workNotes: string;
};

const emptyForm: AppointmentForm = {
  type: 'CLIENT',
  clientMode: 'guest',
  clientName: '',
  clientPhone: '',
  clientId: '',
  newClientFirstName: '',
  newClientLastName: '',
  newClientPhone: '',
  newClientNotes: '',
  serviceId: '',
  masterId: '',
  priceMode: 'FULL',
  customPrice: '',
  trainingTitle: '',
  appointmentDate: '',
  notes: '',
  workNotes: '',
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

function formatAppointmentDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getDateKey(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getTodayKey() {
  return getDateKey(new Date());
}

function getClientName(client: Client) {
  return `${client.firstName} ${client.lastName}`.trim();
}

function getAppointmentClientName(appointment: Appointment) {
  if (appointment.type === 'TRAINING') {
    return appointment.trainingTitle || appointment.clientName || 'Навчання';
  }

  return appointment.client ? getClientName(appointment.client) : appointment.clientName || 'Гостьовий клієнт';
}

function getAppointmentClientPhone(appointment: Appointment) {
  return appointment.client?.phone || appointment.clientPhone || 'Телефон не вказано';
}

function appointmentTypeLabel(type: AppointmentType) {
  if (type === 'MODEL') return 'Модель';
  if (type === 'TRAINING') return 'Навчання';
  return 'Клієнт';
}

function priceModeLabel(priceMode: PriceMode) {
  if (priceMode === 'HALF') return '50%';
  if (priceMode === 'FREE') return 'Безкоштовно';
  if (priceMode === 'CUSTOM') return 'Власна ціна';
  return 'Повна ціна';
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

function getMasterName(master: Master) {
  return `${master.firstName || ''} ${master.lastName || ''}`.trim() || master.email;
}

function statusTone(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'success';
  if (status === 'CANCELLED') return 'danger';
  return 'info';
}

function statusLabel(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'завершено';
  if (status === 'CANCELLED') return 'скасовано';
  return 'заплановано';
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

  return `/api${imageUrl}`;
}

function ActionIcon({ type }: { type: 'edit' | 'done' | 'cancel' | 'delete' }) {
  const paths = {
    edit: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Zm11-12 3 3',
    done: 'M20 6 9 17l-5-5',
    cancel: 'M6 6l12 12M18 6 6 18',
    delete: 'M5 7h14M10 11v6M14 11v6M9 7l1-3h4l1 3M7 7l1 13h8l1-13',
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      className="h-4 w-4 shrink-0"
    >
      <path d={paths[type]} />
    </svg>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [form, setForm] = useState<AppointmentForm>(emptyForm);
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditAppointmentForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<string | null>(null);
  const [photoDescriptions, setPhotoDescriptions] = useState<Record<string, string>>({});
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editingPhotoDescription, setEditingPhotoDescription] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<AppointmentType | 'ALL'>('ALL');

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const matchesDate = !dateFilter || getDateKey(appointment.appointmentDate) === dateFilter;
      const matchesType = typeFilter === 'ALL' || appointment.type === typeFilter;

      return matchesDate && matchesType;
    });
  }, [appointments, dateFilter, typeFilter]);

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage('');

    try {
      const [appointmentsResponse, servicesResponse, clientsResponse, mastersResponse] = await Promise.all([
        apiFetch('/appointments'),
        apiFetch('/services'),
        apiFetch('/clients'),
        apiFetch('/users/masters'),
      ]);

      if (!appointmentsResponse || !servicesResponse || !clientsResponse || !mastersResponse) {
        return;
      }

      if (
        appointmentsResponse.status === 401 ||
        servicesResponse.status === 401 ||
        clientsResponse.status === 401 ||
        mastersResponse.status === 401
      ) {
        handleUnauthorized();
        return;
      }

      if (!appointmentsResponse.ok || !servicesResponse.ok || !clientsResponse.ok || !mastersResponse.ok) {
        const errorResponse = !appointmentsResponse.ok
          ? appointmentsResponse
          : !servicesResponse.ok
            ? servicesResponse
            : !clientsResponse.ok
              ? clientsResponse
              : mastersResponse;
        throw new Error(await getErrorMessage(errorResponse, 'Не вдалося завантажити записи'));
      }

      const appointmentsData = (await appointmentsResponse.json()) as Appointment[];
      const servicesData = (await servicesResponse.json()) as Service[];
      const clientsData = (await clientsResponse.json()) as Client[];
      const mastersData = (await mastersResponse.json()) as Master[];

      setAppointments(appointmentsData);
      setServices(servicesData);
      setClients(clientsData);
      setMasters(mastersData);
      setForm((current) => ({
        ...current,
        serviceId: current.serviceId || servicesData[0]?.id || '',
        clientId: current.clientId || clientsData[0]?.id || '',
      }));
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити записи');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  async function createAppointment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const body: Record<string, unknown> = {
        serviceId: form.serviceId,
        masterId: form.masterId || undefined,
        type: form.type,
        priceMode: form.type === 'MODEL' ? form.priceMode : undefined,
        customPrice:
          (form.type === 'MODEL' && form.priceMode === 'CUSTOM') || form.type === 'TRAINING'
            ? Number(form.customPrice || 0)
            : undefined,
        trainingTitle: form.type === 'TRAINING' ? form.trainingTitle.trim() : undefined,
        appointmentDate: new Date(form.appointmentDate).toISOString(),
        notes: form.notes.trim() || undefined,
        workNotes: form.workNotes.trim() || undefined,
      };

      if (form.clientMode === 'existing' && form.clientId) {
        body.clientId = form.clientId;
      }

      if (form.type !== 'TRAINING' && form.clientMode === 'new') {
        body.newClient = {
          firstName: form.newClientFirstName.trim(),
          lastName: form.newClientLastName.trim(),
          phone: form.newClientPhone.trim(),
          notes: form.newClientNotes.trim() || undefined,
        };
      }

      if (form.type !== 'TRAINING' && form.clientMode === 'guest') {
        body.clientName = form.clientName.trim();
        body.clientPhone = form.clientPhone.trim();
      }

      const response = await apiFetch('/appointments', {
        method: 'POST',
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
        throw new Error(await getErrorMessage(response, 'Не вдалося створити запис'));
      }

      setForm({
        ...emptyForm,
        serviceId: services[0]?.id || '',
        clientId: clients[0]?.id || '',
        type: form.type,
      });
      await loadData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося створити запис');
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: AppointmentStatus) {
    setMessage('');

    try {
      const response = await apiFetch(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });

      if (!response) {
        return;
      }

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося оновити запис'));
      }

      await loadData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося оновити запис');
    }
  }

  async function saveEditedAppointment(e: React.FormEvent) {
    e.preventDefault();

    if (!editingAppointmentId || !editForm) {
      return;
    }

    setSavingEdit(true);
    setMessage('');

    try {
      const body: Record<string, unknown> = {
        appointmentDate: new Date(editForm.appointmentDate).toISOString(),
        serviceId: editForm.serviceId,
        masterId: editForm.masterId || null,
        type: editForm.type,
        priceMode: editForm.type === 'MODEL' ? editForm.priceMode : editForm.type === 'TRAINING' ? 'CUSTOM' : undefined,
        customPrice:
          (editForm.type === 'MODEL' && editForm.priceMode === 'CUSTOM') || editForm.type === 'TRAINING'
            ? Number(editForm.customPrice || 0)
            : null,
        trainingTitle: editForm.type === 'TRAINING' ? editForm.trainingTitle.trim() : null,
        status: editForm.status,
        notes: editForm.notes.trim() || null,
        workNotes: editForm.workNotes.trim() || null,
      };

      if (editForm.clientMode === 'existing' && editForm.clientId) {
        body.clientId = editForm.clientId;
      } else if (editForm.type === 'TRAINING') {
        body.clientId = null;
      } else {
        body.clientId = null;
        body.clientName = editForm.clientName.trim();
        body.clientPhone = editForm.clientPhone.trim();
      }

      const response = await apiFetch(`/appointments/${editingAppointmentId}`, {
        method: 'PATCH',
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
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти зміни запису'));
      }

      closeEdit();
      await loadData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти зміни запису');
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteAppointment(id: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/appointments/${id}`, {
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
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити запис'));
      }

      setAppointments((current) => current.filter((appointment) => appointment.id !== id));
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити запис');
    }
  }

  async function uploadAppointmentPhoto(
    appointmentId: string,
    photoType: PhotoType,
    file: File,
    description: string,
  ) {
    setMessage('');
    setUploadingPhoto(`${appointmentId}:${photoType}`);

    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Оберіть фото у форматі JPG, PNG або WebP');
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Фото має бути не більше 10 МБ');
      }

      const token = getToken();

      if (!token) {
        redirectToLogin();
        return;
      }

      const formData = new FormData();
      formData.append('photo', file);
      formData.append('photoType', photoType);
      if (description.trim()) {
        formData.append('description', description.trim());
      }

      const response = await fetch(
        `/api/appointments/${appointmentId}/photos`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        },
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Не вдалося завантажити фото'));
      }

      await loadData();
      setPhotoDescriptions((current) => ({
        ...current,
        [`${appointmentId}:${photoType}`]: '',
      }));
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити фото');
    } finally {
      setUploadingPhoto(null);
    }
  }

  async function deleteAppointmentPhoto(photoId: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/appointments/photos/${photoId}`, {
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
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити фото'));
      }

      await loadData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити фото');
    }
  }

  async function savePhotoDescription(photoId: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/appointments/photos/${photoId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          description: editingPhotoDescription.trim() || null,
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
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти опис фото'));
      }

      const updatedPhoto = (await response.json()) as AppointmentPhoto;

      setAppointments((currentAppointments) =>
        currentAppointments.map((appointment) => ({
          ...appointment,
          photos: appointment.photos.map((photo) =>
            photo.id === updatedPhoto.id ? updatedPhoto : photo,
          ),
        })),
      );
      setEditingPhotoId(null);
      setEditingPhotoDescription('');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти опис фото');
    }
  }

  function startEditingPhotoDescription(photo: AppointmentPhoto) {
    setEditingPhotoId(photo.id);
    setEditingPhotoDescription(photo.description || '');
  }

  function updateField(key: keyof AppointmentForm, value: string) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateEditField(key: keyof EditAppointmentForm, value: string) {
    setEditForm((current) => current ? { ...current, [key]: value } : current);
  }

  function startEditing(appointment: Appointment) {
    setEditingAppointmentId(appointment.id);
    setEditForm({
      type: appointment.type,
      clientMode: appointment.client ? 'existing' : 'guest',
      clientId: appointment.client?.id || clients[0]?.id || '',
      clientName: appointment.clientName || '',
      clientPhone: appointment.clientPhone || '',
      serviceId: appointment.service.id,
      masterId: appointment.master?.id || '',
      priceMode: appointment.priceMode,
      customPrice: appointment.customPrice?.toString() || '',
      trainingTitle: appointment.trainingTitle || '',
      appointmentDate: toDateTimeLocal(appointment.appointmentDate),
      status: appointment.status,
      notes: appointment.notes || '',
      workNotes: appointment.workNotes || '',
    });
    setMessage('');
  }

  function closeEdit() {
    setEditingAppointmentId(null);
    setEditForm(null);
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, [loadData]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Календар записів"
        title="Записи"
        description="Створюйте візити, редагуйте деталі та підтримуйте день салону впорядкованим."
      />

      {message && <Alert>{message}</Alert>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
        <form
          onSubmit={createAppointment}
          className="space-y-4 rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-[0_18px_60px_rgba(68,48,43,0.08)]"
        >
          <div>
            <h3 className="text-xl font-bold tracking-tight text-stone-950">Новий запис</h3>
            <p className="mt-1 text-sm text-stone-500">Оберіть клієнта, послугу, дату й час.</p>
          </div>

          <select
            value={form.type}
            onChange={(e) => updateField('type', e.target.value as AppointmentType)}
            className={selectClass}
          >
            <option value="CLIENT">Клієнт</option>
            <option value="MODEL">Модель</option>
            <option value="TRAINING">Навчання</option>
          </select>

          {form.type === 'TRAINING' && (
            <>
              <input
                value={form.trainingTitle}
                onChange={(e) => updateField('trainingTitle', e.target.value)}
                placeholder="Назва навчання"
                className={inputClass}
                required
              />
              <input
                value={form.customPrice}
                onChange={(e) => updateField('customPrice', e.target.value)}
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="Вартість"
                className={inputClass}
              />
            </>
          )}

          {form.type === 'MODEL' && (
            <>
              <select
                value={form.priceMode}
                onChange={(e) => updateField('priceMode', e.target.value as PriceMode)}
                className={selectClass}
              >
                <option value="FULL">Повна ціна</option>
                <option value="HALF">50%</option>
                <option value="FREE">Безкоштовно</option>
                <option value="CUSTOM">Власна ціна</option>
              </select>
              {form.priceMode === 'CUSTOM' && (
                <input
                  value={form.customPrice}
                  onChange={(e) => updateField('customPrice', e.target.value)}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  placeholder="Вартість"
                  className={inputClass}
                  required
                />
              )}
            </>
          )}

          <select
            value={form.clientMode}
            onChange={(e) => updateField('clientMode', e.target.value as AppointmentForm['clientMode'])}
            className={selectClass}
          >
            <option value="guest">{form.type === 'TRAINING' ? 'Без клієнта' : 'Гостьовий клієнт'}</option>
            <option value="existing">Існуючий клієнт</option>
            {form.type !== 'TRAINING' && <option value="new">Створити клієнта</option>}
          </select>

          {form.clientMode === 'existing' && (
            <select
              value={form.clientId}
              onChange={(e) => updateField('clientId', e.target.value)}
              className={selectClass}
              required
            >
              {clients.length === 0 ? (
                <option value="">Збережених клієнтів ще немає</option>
              ) : (
                clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {getClientName(client)} - {client.phone}
                  </option>
                ))
              )}
            </select>
          )}

          {form.type !== 'TRAINING' && form.clientMode === 'new' && (
            <>
              <input
                value={form.newClientFirstName}
                onChange={(e) => updateField('newClientFirstName', e.target.value)}
                placeholder="Ім'я клієнта"
                className={inputClass}
                required
              />
              <input
                value={form.newClientLastName}
                onChange={(e) => updateField('newClientLastName', e.target.value)}
                placeholder="Прізвище клієнта"
                className={inputClass}
                required
              />
              <input
                value={form.newClientPhone}
                onChange={(e) => updateField('newClientPhone', e.target.value)}
                placeholder="Телефон клієнта"
                type="tel"
                className={inputClass}
                required
              />
              <textarea
                value={form.newClientNotes}
                onChange={(e) => updateField('newClientNotes', e.target.value)}
                placeholder="Нотатки про клієнта"
                rows={3}
                className={textareaClass}
              />
            </>
          )}

          {form.type !== 'TRAINING' && form.clientMode === 'guest' && (
            <>
              <input
                value={form.clientName}
                onChange={(e) => updateField('clientName', e.target.value)}
                placeholder="Ім'я клієнта"
                className={inputClass}
                required
              />
              <input
                value={form.clientPhone}
                onChange={(e) => updateField('clientPhone', e.target.value)}
                placeholder="Телефон"
                type="tel"
                className={inputClass}
                required
              />
            </>
          )}

          <select
            value={form.serviceId}
            onChange={(e) => updateField('serviceId', e.target.value)}
            className={selectClass}
            required
          >
            {services.length === 0 ? (
              <option value="">Спочатку створіть послугу</option>
            ) : (
              services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} - {service.duration} хв - {service.price}
                </option>
              ))
            )}
          </select>

          <select
            value={form.masterId}
            onChange={(e) => updateField('masterId', e.target.value)}
            className={selectClass}
          >
            <option value="">Без майстра</option>
            {masters.map((master) => (
              <option key={master.id} value={master.id}>
                {getMasterName(master)}
              </option>
            ))}
          </select>

          <input
            value={form.appointmentDate}
            onChange={(e) => updateField('appointmentDate', e.target.value)}
            type="datetime-local"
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

          <textarea
            value={form.workNotes}
            onChange={(e) => updateField('workNotes', e.target.value)}
            placeholder="Нотатки про роботу"
            rows={4}
            className={textareaClass}
          />

          <Button disabled={saving || services.length === 0} className="w-full">
            {saving ? 'Створення...' : 'Створити запис'}
          </Button>
        </form>

        <section className="min-w-0 space-y-4">
          {editForm && (
            <Card className="border-rose-200 bg-rose-50/40">
              <form onSubmit={saveEditedAppointment} className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="text-xl font-bold tracking-tight text-stone-950">Редагувати запис</h3>
                    <p className="mt-1 text-sm text-stone-500">
                      Оновіть дату, клієнта, послугу, статус або нотатки.
                    </p>
                  </div>
                  <Button type="button" variant="secondary" onClick={closeEdit} className="whitespace-nowrap">
                    Скасувати
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <select
                    value={editForm.type}
                    onChange={(e) => updateEditField('type', e.target.value as AppointmentType)}
                    className={selectClass}
                  >
                    <option value="CLIENT">Клієнт</option>
                    <option value="MODEL">Модель</option>
                    <option value="TRAINING">Навчання</option>
                  </select>

                  {editForm.type === 'TRAINING' && (
                    <>
                      <input
                        value={editForm.trainingTitle}
                        onChange={(e) => updateEditField('trainingTitle', e.target.value)}
                        placeholder="Назва навчання"
                        className={inputClass}
                        required
                      />
                      <input
                        value={editForm.customPrice}
                        onChange={(e) => updateEditField('customPrice', e.target.value)}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        placeholder="Вартість"
                        className={inputClass}
                      />
                    </>
                  )}

                  {editForm.type === 'MODEL' && (
                    <>
                      <select
                        value={editForm.priceMode}
                        onChange={(e) => updateEditField('priceMode', e.target.value as PriceMode)}
                        className={selectClass}
                      >
                        <option value="FULL">Повна ціна</option>
                        <option value="HALF">50%</option>
                        <option value="FREE">Безкоштовно</option>
                        <option value="CUSTOM">Власна ціна</option>
                      </select>
                      {editForm.priceMode === 'CUSTOM' && (
                        <input
                          value={editForm.customPrice}
                          onChange={(e) => updateEditField('customPrice', e.target.value)}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          placeholder="Вартість"
                          className={inputClass}
                          required
                        />
                      )}
                    </>
                  )}

                  <select
                    value={editForm.clientMode}
                    onChange={(e) => updateEditField('clientMode', e.target.value)}
                    className={selectClass}
                  >
                    <option value="guest">{editForm.type === 'TRAINING' ? 'Без клієнта' : 'Гостьовий клієнт'}</option>
                    <option value="existing">Існуючий клієнт</option>
                  </select>

                  {editForm.clientMode === 'existing' ? (
                    <select
                      value={editForm.clientId}
                      onChange={(e) => updateEditField('clientId', e.target.value)}
                      className={selectClass}
                      required
                    >
                      {clients.length === 0 ? (
                        <option value="">Збережених клієнтів ще немає</option>
                      ) : (
                        clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {getClientName(client)} - {client.phone}
                          </option>
                        ))
                      )}
                    </select>
                  ) : editForm.type !== 'TRAINING' ? (
                    <>
                      <input
                        value={editForm.clientName}
                        onChange={(e) => updateEditField('clientName', e.target.value)}
                        placeholder="Ім'я клієнта"
                        className={inputClass}
                        required
                      />
                      <input
                        value={editForm.clientPhone}
                        onChange={(e) => updateEditField('clientPhone', e.target.value)}
                        placeholder="Телефон"
                        type="tel"
                        className={inputClass}
                        required
                      />
                    </>
                  ) : null}

                  <select
                    value={editForm.serviceId}
                    onChange={(e) => updateEditField('serviceId', e.target.value)}
                    className={selectClass}
                    required
                  >
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} - {service.duration} хв - {service.price}
                      </option>
                    ))}
                  </select>

                  <select
                    value={editForm.masterId}
                    onChange={(e) => updateEditField('masterId', e.target.value)}
                    className={selectClass}
                  >
                    <option value="">Без майстра</option>
                    {masters.map((master) => (
                      <option key={master.id} value={master.id}>
                        {getMasterName(master)}
                      </option>
                    ))}
                  </select>

                  <input
                    value={editForm.appointmentDate}
                    onChange={(e) => updateEditField('appointmentDate', e.target.value)}
                    type="datetime-local"
                    className={inputClass}
                    required
                  />

                  <select
                    value={editForm.status}
                    onChange={(e) => updateEditField('status', e.target.value)}
                    className={selectClass}
                  >
                    <option value="SCHEDULED">Заплановано</option>
                    <option value="COMPLETED">Завершено</option>
                    <option value="CANCELLED">Скасовано</option>
                  </select>

                  <textarea
                    value={editForm.notes}
                    onChange={(e) => updateEditField('notes', e.target.value)}
                    placeholder="Нотатки"
                    rows={4}
                    className={`${textareaClass} md:col-span-2`}
                  />

                  <textarea
                    value={editForm.workNotes}
                    onChange={(e) => updateEditField('workNotes', e.target.value)}
                    placeholder="Нотатки про роботу"
                    rows={4}
                    className={`${textareaClass} md:col-span-2`}
                  />
                </div>

                <Button disabled={savingEdit} className="w-full whitespace-nowrap px-6 sm:w-auto">
                  {savingEdit ? 'Збереження...' : 'Зберегти зміни'}
                </Button>
              </form>
            </Card>
          )}

          <Card>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight text-stone-950">Список записів</h3>
                <p className="mt-1 text-sm text-stone-500">
                  Усього: {appointments.length}, показано: {filteredAppointments.length}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                <input
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  type="date"
                  className={inputClass}
                />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as AppointmentType | 'ALL')}
                  className={selectClass}
                >
                  <option value="ALL">Усі</option>
                  <option value="CLIENT">Клієнти</option>
                  <option value="MODEL">Моделі</option>
                  <option value="TRAINING">Навчання</option>
                </select>
                <Button onClick={() => setDateFilter(getTodayKey())} variant="secondary">
                  Сьогодні
                </Button>
                <Button onClick={() => setDateFilter('')} variant="secondary">
                  Усі
                </Button>
              </div>
            </div>
          </Card>

          {loading ? (
            <LoadingState label="Завантаження записів..." />
          ) : appointments.length === 0 ? (
            <EmptyState
              title="Записів ще немає"
              description="Створіть перший запис, щоб почати наповнювати календар салону."
            />
          ) : filteredAppointments.length === 0 ? (
            <EmptyState
              title="На цю дату записів немає"
              description="Оберіть інший день або очистьте фільтр дати."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {filteredAppointments.map((appointment) => (
                <Card key={appointment.id} className="overflow-hidden p-0">
                  <div className="flex flex-col gap-5 p-5">
                    <div className="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-500">
                          Дата та час
                        </p>
                        <p className="mt-2 text-base font-bold text-stone-950">
                          {formatAppointmentDate(appointment.appointmentDate)}
                        </p>
                      </div>
                      <Badge tone={statusTone(appointment.status) as 'success' | 'danger' | 'info'}>
                        {statusLabel(appointment.status)}
                      </Badge>
                      <Badge tone={appointment.type === 'TRAINING' ? 'warning' : appointment.type === 'MODEL' ? 'danger' : 'info'}>
                        {appointmentTypeLabel(appointment.type)}
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-stone-400">
                        Клієнт
                      </p>
                      <h3 className="break-words text-2xl font-black tracking-tight text-stone-950">
                        {appointment.client ? (
                          <Link
                            href={`/dashboard/clients/${appointment.client.id}`}
                            className="hover:text-rose-500"
                          >
                            {getAppointmentClientName(appointment)}
                          </Link>
                        ) : (
                          getAppointmentClientName(appointment)
                        )}
                      </h3>
                      <p className="text-sm font-medium text-stone-500">
                        {getAppointmentClientPhone(appointment)}
                      </p>
                    </div>

                    <div className="rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-stone-400">
                        Послуга
                      </p>
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="break-words text-lg font-bold text-stone-950">
                          {appointment.service.name}
                        </p>
                        <div className="flex flex-wrap gap-2 text-sm font-bold text-stone-600">
                          <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                            {appointment.service.duration} хв
                          </span>
                          <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                            {calculateAppointmentRevenue(appointment)} ₴
                          </span>
                          {appointment.type === 'MODEL' && (
                            <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                              {priceModeLabel(appointment.priceMode)}
                            </span>
                          )}
                          {appointment.type === 'TRAINING' && (
                            <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                              Навчання
                            </span>
                          )}
                          <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                            послуга {appointment.service.price}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[1.25rem] border border-stone-100 bg-white p-4">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-stone-400">
                        Майстер
                      </p>
                      <p className="mt-2 truncate text-sm font-bold text-stone-950">
                        {appointment.master ? getMasterName(appointment.master) : 'Не призначено'}
                      </p>
                    </div>

                    {appointment.notes && (
                      <p className="rounded-[1.25rem] bg-rose-50/60 p-4 text-sm leading-6 text-stone-600">
                        {appointment.notes}
                      </p>
                    )}

                    {appointment.workNotes && (
                      <div className="rounded-[1.25rem] border border-rose-100 bg-rose-50/60 p-4">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-500">
                          Нотатки про роботу
                        </p>
                        <p className="mt-2 text-sm leading-6 text-stone-600">
                          {appointment.workNotes}
                        </p>
                      </div>
                    )}

                    <div className="rounded-[1.25rem] border border-stone-100 bg-white p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.18em] text-stone-400">
                            Фото роботи
                          </p>
                          <p className="mt-1 text-sm text-stone-500">
                            Додавайте фото до, після або процес роботи.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {(['BEFORE', 'AFTER', 'WORK'] as PhotoType[]).map((photoType) => (
                            <div key={photoType} className="space-y-2">
                              <input
                                value={photoDescriptions[`${appointment.id}:${photoType}`] || ''}
                                onChange={(event) =>
                                  setPhotoDescriptions((current) => ({
                                    ...current,
                                    [`${appointment.id}:${photoType}`]: event.target.value,
                                  }))
                                }
                                placeholder="Опис фото"
                                className="w-full rounded-2xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
                              />
                              <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-2xl border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm transition hover:bg-stone-50">
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="sr-only"
                                  disabled={uploadingPhoto === `${appointment.id}:${photoType}`}
                                  onChange={(event) => {
                                    const file = event.currentTarget.files?.[0];
                                    event.currentTarget.value = '';

                                    if (file) {
                                      void uploadAppointmentPhoto(
                                        appointment.id,
                                        photoType,
                                        file,
                                        photoDescriptions[`${appointment.id}:${photoType}`] || '',
                                      );
                                    }
                                  }}
                                />
                                {uploadingPhoto === `${appointment.id}:${photoType}`
                                  ? 'Завантаження...'
                                  : photoType === 'BEFORE'
                                    ? 'Додати фото до'
                                    : photoType === 'AFTER'
                                      ? 'Додати фото після'
                                      : 'Додати фото роботи'}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {appointment.photos?.length > 0 ? (
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {appointment.photos.map((photo) => (
                            <div
                              key={photo.id}
                              className="group overflow-hidden rounded-2xl border border-stone-100 bg-stone-50"
                            >
                              <button
                                type="button"
                                onClick={() => setLightboxImage(getImageSrc(photo.imageUrl))}
                                className="block aspect-square w-full overflow-hidden"
                              >
                                <img
                                  src={getImageSrc(photo.imageUrl)}
                                  alt={photoTypeLabel(photo.photoType)}
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />
                              </button>
                              <div className="space-y-2 p-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate text-xs font-bold text-stone-600">
                                    {photoTypeLabel(photo.photoType)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void deleteAppointmentPhoto(photo.id)}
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
                                        onClick={() => {
                                          setEditingPhotoId(null);
                                          setEditingPhotoDescription('');
                                        }}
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
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">
                          Фото для цього запису ще не додано.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 border-t border-stone-100 pt-4 sm:grid-cols-2 xl:flex xl:flex-wrap">
                      <Button
                        type="button"
                        onClick={() => startEditing(appointment)}
                        className="min-h-11 w-full justify-center gap-2 whitespace-nowrap px-5 xl:w-auto"
                      >
                        <ActionIcon type="edit" />
                        <span>Редагувати</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => updateStatus(appointment.id, 'COMPLETED')}
                        disabled={appointment.status === 'COMPLETED'}
                        variant="secondary"
                        className="min-h-11 w-full justify-center gap-2 whitespace-nowrap px-5 xl:w-auto"
                      >
                        <ActionIcon type="done" />
                        <span>Завершити</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => updateStatus(appointment.id, 'CANCELLED')}
                        disabled={appointment.status === 'CANCELLED'}
                        variant="secondary"
                        className="min-h-11 w-full justify-center gap-2 whitespace-nowrap px-5 xl:w-auto"
                      >
                        <ActionIcon type="cancel" />
                        <span>Скасувати</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => deleteAppointment(appointment.id)}
                        variant="danger"
                        className="min-h-11 w-full justify-center gap-2 whitespace-nowrap px-5 xl:w-auto"
                      >
                        <ActionIcon type="delete" />
                        <span>Видалити</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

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
