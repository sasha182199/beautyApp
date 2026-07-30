'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
type CalendarView = 'day' | 'week' | 'month';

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

type Appointment = {
  id: string;
  clientName: string | null;
  clientPhone: string | null;
  appointmentDate?: string | null;
  date?: string | null;
  time?: string | null;
  startTime?: string | null;
  notes: string | null;
  status: AppointmentStatus;
  type: AppointmentType;
  priceMode: PriceMode;
  customPrice: number | null;
  trainingTitle: string | null;
  service: Service;
  client: Client | null;
  master: Master | null;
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
};

type NewAppointmentForm = {
  clientMode: 'existing' | 'guest';
  clientId: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  masterId: string;
  appointmentDate: string;
  notes: string;
};

const statusLabels: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Заплановано',
  COMPLETED: 'Завершено',
  CANCELLED: 'Скасовано',
};

const viewLabels: Record<CalendarView, string> = {
  day: 'День',
  week: 'Тиждень',
  month: 'Місяць',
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

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date) {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(date), mondayOffset);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function getDateKey(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getAppointmentDateValue(appointment: Appointment) {
  if (appointment.appointmentDate) {
    return appointment.appointmentDate;
  }

  if (appointment.startTime) {
    return appointment.startTime;
  }

  if (appointment.date) {
    return appointment.time ? `${appointment.date}T${appointment.time}` : appointment.date;
  }

  return '';
}

function getAppointmentDate(appointment: Appointment) {
  const value = getAppointmentDateValue(appointment);
  const date = value ? new Date(value) : new Date(NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getAppointmentDateKey(appointment: Appointment) {
  if (appointment.date && /^\d{4}-\d{2}-\d{2}/.test(appointment.date)) {
    return appointment.date.slice(0, 10);
  }

  const date = getAppointmentDate(appointment);
  return date ? getDateKey(date) : '';
}

function getAppointmentTimestamp(appointment: Appointment) {
  return getAppointmentDate(appointment)?.getTime() ?? 0;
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

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(value);
}

function formatCompactDate(value: Date) {
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'short',
  }).format(value);
}

function formatMonth(value: Date) {
  return new Intl.DateTimeFormat('uk-UA', {
    month: 'long',
    year: 'numeric',
  }).format(value);
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatAppointmentTime(appointment: Appointment) {
  if (appointment.time) {
    return appointment.time.slice(0, 5);
  }

  const value = getAppointmentDateValue(appointment);
  return value ? formatTime(value) : 'Без часу';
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

function getMasterName(master: Master) {
  return `${master.firstName || ''} ${master.lastName || ''}`.trim() || master.email;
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

function statusTone(status: AppointmentStatus): 'success' | 'danger' | 'info' {
  if (status === 'COMPLETED') return 'success';
  if (status === 'CANCELLED') return 'danger';
  return 'info';
}

function compactStatusClass(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (status === 'CANCELLED') return 'border-red-200 bg-red-50 text-red-700';
  return 'border-sky-200 bg-sky-50 text-sky-700';
}

function getMonthGrid(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const gridStart = startOfWeek(firstDay);
  const gridEnd = addDays(startOfWeek(lastDay), 6);
  const days: Date[] = [];

  for (let day = gridStart; day <= gridEnd; day = addDays(day, 1)) {
    days.push(day);
  }

  return days;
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

function AppointmentCard({
  appointment,
  onEdit,
  onStatusChange,
  onDelete,
}: {
  appointment: Appointment;
  onEdit: (appointment: Appointment) => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="min-w-0 overflow-hidden space-y-5">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-sm font-black text-stone-950">{formatAppointmentTime(appointment)}</p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-rose-500">Час запису</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Badge tone={statusTone(appointment.status)}>{statusLabels[appointment.status]}</Badge>
          <Badge tone={appointmentTypeTone(appointment.type)}>{appointmentTypeLabel(appointment.type)}</Badge>
        </div>
      </div>

      <div className="min-w-0 space-y-1">
        <h3 className="break-words text-2xl font-black tracking-tight text-stone-950">
          {getAppointmentClientName(appointment)}
        </h3>
        <p className="break-words text-sm font-medium text-stone-500">{getAppointmentClientPhone(appointment)}</p>
      </div>

      <div className="min-w-0 overflow-hidden rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4">
        <p className="break-words text-sm font-bold text-stone-950">{appointment.service.name}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-stone-600">
          <span className="whitespace-nowrap rounded-full bg-white px-3 py-1 shadow-sm">{appointment.service.duration} хв</span>
          <span className="whitespace-nowrap rounded-full bg-white px-3 py-1 shadow-sm">{calculateAppointmentRevenue(appointment)} ₴</span>
        </div>
      </div>

      {appointment.notes && (
        <p className="rounded-[1.25rem] bg-rose-50/60 p-4 text-sm leading-6 text-stone-600">{appointment.notes}</p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex xl:flex-wrap">
        <Button
          type="button"
          onClick={() => onEdit(appointment)}
          className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-4 xl:w-auto"
        >
          <ActionIcon type="edit" />
          <span>Редагувати</span>
        </Button>
        <Button
          type="button"
          onClick={() => onStatusChange(appointment.id, 'COMPLETED')}
          disabled={appointment.status === 'COMPLETED'}
          variant="secondary"
          className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-4 xl:w-auto"
        >
          <ActionIcon type="done" />
          <span>Завершити</span>
        </Button>
        <Button
          type="button"
          onClick={() => onStatusChange(appointment.id, 'CANCELLED')}
          disabled={appointment.status === 'CANCELLED'}
          variant="secondary"
          className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-4 xl:w-auto"
        >
          <ActionIcon type="cancel" />
          <span>Скасувати</span>
        </Button>
        <Button type="button" onClick={() => onDelete(appointment.id)} variant="danger" className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-4 xl:w-auto" aria-label="Видалити запис">
          <ActionIcon type="delete" /><span>Видалити</span>
        </Button>
      </div>
    </Card>
  );
}

function WeekAppointmentCard({
  appointment,
  onEdit,
  onStatusChange,
}: {
  appointment: Appointment;
  onEdit: (appointment: Appointment) => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
}) {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-900">{formatAppointmentTime(appointment)}</p>
          <p className="mt-2 truncate text-lg font-bold text-stone-950">{getAppointmentClientName(appointment)}</p>
          <p className="truncate text-sm text-stone-500">{getAppointmentClientPhone(appointment)}</p>
        </div>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${compactStatusClass(appointment.status)}`}
        >
          {statusLabels[appointment.status]}
        </span>
      </div>

      <div className="mt-4 rounded-2xl bg-stone-50 p-3">
        <p className="truncate font-semibold text-stone-950">{appointment.service.name}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm text-stone-600">
          <span className="whitespace-nowrap rounded-full bg-white px-3 py-2 shadow-sm">{appointment.service.duration} хв</span>
          <span className="whitespace-nowrap rounded-full bg-white px-3 py-2 shadow-sm">{calculateAppointmentRevenue(appointment)} ₴</span>
          <span className="whitespace-nowrap rounded-full bg-white px-3 py-2 shadow-sm">{appointmentTypeLabel(appointment.type)}</span>
        </div>
      </div>

      <div className="mt-4 grid gap-2">
        <Button type="button" onClick={() => onEdit(appointment)} className="w-full rounded-2xl">
          Редагувати
        </Button>
        <Button
          type="button"
          onClick={() => onStatusChange(appointment.id, 'COMPLETED')}
          disabled={appointment.status === 'COMPLETED'}
          variant="secondary"
          className="w-full rounded-2xl"
        >
          Завершити
        </Button>
        <Button
          type="button"
          onClick={() => onStatusChange(appointment.id, 'CANCELLED')}
          disabled={appointment.status === 'CANCELLED'}
          variant="secondary"
          className="w-full rounded-2xl"
        >
          Скасувати
        </Button>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>('month');
  const [selectedMasterId, setSelectedMasterId] = useState('');
  const [selectedType, setSelectedType] = useState<AppointmentType | 'ALL'>('ALL');
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditAppointmentForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [message, setMessage] = useState('');
  const [newForm, setNewForm] = useState<NewAppointmentForm | null>(null);
  const [savingNew, setSavingNew] = useState(false);
  const [isDayPanelOpen, setIsDayPanelOpen] = useState(false);
  const didFocusInitialAppointment = useRef(false);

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
        throw new Error(await getErrorMessage(errorResponse, 'Не вдалося завантажити розклад'));
      }

      const appointmentsData = (await appointmentsResponse.json()) as Appointment[];
      const servicesData = (await servicesResponse.json()) as Service[];
      const clientsData = (await clientsResponse.json()) as Client[];
      const mastersData = (await mastersResponse.json()) as Master[];

      const sortedAppointments = [...appointmentsData].sort(
        (first, second) => getAppointmentTimestamp(first) - getAppointmentTimestamp(second),
      );

      setAppointments(sortedAppointments);
      setServices(servicesData);
      setClients(clientsData);
      setMasters(mastersData);

      if (!didFocusInitialAppointment.current && sortedAppointments.length > 0) {
        didFocusInitialAppointment.current = true;

        setSelectedDate((currentDate) => {
          const currentKey = getDateKey(currentDate);
          const currentPeriodHasAppointments = sortedAppointments.some(
            (appointment) => getAppointmentDateKey(appointment) === currentKey,
          );
          const firstAppointmentDate = getAppointmentDate(sortedAppointments[0]);

          return currentPeriodHasAppointments || !firstAppointmentDate ? currentDate : startOfDay(firstAppointmentDate);
        });
      }
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити розклад');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const visibleAppointments = useMemo(() => {
    if (!selectedMasterId) {
      return appointments;
    }

    return appointments.filter((appointment) => appointment.master?.id === selectedMasterId);
  }, [appointments, selectedMasterId]);

  const filteredAppointments = useMemo(() => {
    if (selectedType === 'ALL') {
      return visibleAppointments;
    }

    return visibleAppointments.filter((appointment) => appointment.type === selectedType);
  }, [selectedType, visibleAppointments]);

  const appointmentsByDate = useMemo(() => {
    return filteredAppointments.reduce<Record<string, Appointment[]>>((groups, appointment) => {
      const key = getAppointmentDateKey(appointment);
      if (!key) {
        return groups;
      }

      groups[key] = [...(groups[key] || []), appointment];
      return groups;
    }, {});
  }, [filteredAppointments]);

  const dayAppointments = appointmentsByDate[getDateKey(selectedDate)] || [];
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(selectedDate), index)), [selectedDate]);
  const monthDays = useMemo(() => getMonthGrid(selectedDate), [selectedDate]);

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
    if (!window.confirm('Видалити цей запис?')) return;
    setMessage('');
    try {
      const response = await apiFetch(`/appointments/${id}`, { method: 'DELETE' });
      if (!response) return;
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) throw new Error(await getErrorMessage(response, 'Не вдалося видалити запис'));
      setAppointments((current) => current.filter((appointment) => appointment.id !== id));
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити запис');
    }
  }

  async function createAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!newForm) return;
    setSavingNew(true);
    setMessage('');
    try {
      const body: Record<string, unknown> = {
        type: 'CLIENT',
        serviceId: newForm.serviceId,
        masterId: newForm.masterId || undefined,
        appointmentDate: new Date(newForm.appointmentDate).toISOString(),
        notes: newForm.notes.trim() || undefined,
      };
      if (newForm.clientMode === 'existing') body.clientId = newForm.clientId;
      else {
        body.clientName = newForm.clientName.trim();
        body.clientPhone = newForm.clientPhone.trim();
      }
      const response = await apiFetch('/appointments', { method: 'POST', body: JSON.stringify(body) });
      if (!response) return;
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) throw new Error(await getErrorMessage(response, 'Не вдалося створити запис'));
      setNewForm(null);
      await loadData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося створити запис');
    } finally {
      setSavingNew(false);
    }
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
      appointmentDate: toDateTimeLocal(getAppointmentDateValue(appointment)),
      status: appointment.status,
      notes: appointment.notes || '',
    });
    setMessage('');
  }

  function closeEdit() {
    setEditingAppointmentId(null);
    setEditForm(null);
  }

  function openCreate(date = selectedDate) {
    const atTen = new Date(date);
    atTen.setHours(10, 0, 0, 0);
    setNewForm({
      clientMode: clients.length ? 'existing' : 'guest',
      clientId: clients[0]?.id || '',
      clientName: '',
      clientPhone: '',
      serviceId: services[0]?.id || '',
      masterId: masters[0]?.id || '',
      appointmentDate: toDateTimeLocal(atTen.toISOString()),
      notes: '',
    });
    setMessage('');
  }

  function updateEditField<Key extends keyof EditAppointmentForm>(key: Key, value: EditAppointmentForm[Key]) {
    setEditForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function movePeriod(direction: -1 | 1) {
    if (view === 'day') {
      setSelectedDate((current) => addDays(current, direction));
      return;
    }

    if (view === 'week') {
      setSelectedDate((current) => addDays(current, direction * 7));
      return;
    }

    setSelectedDate((current) => addMonths(current, direction));
  }

  function openDay(date: Date) {
    setSelectedDate(date);
    setIsDayPanelOpen(true);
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
        title="Розклад"
        description="Переглядайте день, тиждень або місяць і швидко керуйте записами без переходу між сторінками."
      />

      {message && <Alert>{message}</Alert>}

      <div className="flex justify-end">
        <Button type="button" onClick={() => openCreate()} aria-label="Створити запис">+ Створити запис</Button>
      </div>

      {isDayPanelOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-stone-950/30 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label="Записи на день">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl dark:bg-stone-900 sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4 dark:border-stone-800">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-rose-500">Записи на день</p><h3 className="mt-1 text-xl font-black text-stone-950">{formatDate(selectedDate)}</h3><p className="mt-1 text-sm text-stone-500">Усього записів: {dayAppointments.length}</p></div>
              <Button type="button" variant="ghost" onClick={() => setIsDayPanelOpen(false)} aria-label="Закрити записи на день">Закрити</Button>
            </div>
            <div className="mt-4"><Button type="button" className="w-full" onClick={() => openCreate(selectedDate)}>+ Створити запис на цю дату</Button></div>
            {dayAppointments.length === 0 ? <div className="mt-5 rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-5 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800">Записів немає. Оберіть «Створити запис», щоб додати перший.</div> : <div className="mt-5 space-y-3">{dayAppointments.map((appointment) => <button key={appointment.id} type="button" onClick={() => { setIsDayPanelOpen(false); startEditing(appointment); }} className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:border-rose-300 hover:bg-rose-50/40 focus:outline-none focus:ring-4 focus:ring-rose-100 dark:border-stone-700 dark:bg-stone-800 dark:hover:bg-stone-700"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-black text-stone-950">{formatAppointmentTime(appointment)} · {getAppointmentClientName(appointment)}</p><p className="mt-1 truncate text-sm text-stone-500">{appointment.service.name} · {getAppointmentClientPhone(appointment)}</p><p className="mt-1 text-xs text-stone-500">{appointment.master ? getMasterName(appointment.master) : 'Майстра не вказано'} · {calculateAppointmentRevenue(appointment)} ₴</p></div><Badge tone={statusTone(appointment.status)}>{statusLabels[appointment.status]}</Badge></div></button>)}</div>}
          </div>
        </div>
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-500">Обраний період</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-stone-950">
              {view === 'month' ? formatMonth(selectedDate) : formatDate(selectedDate)}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex xl:flex-wrap xl:justify-end">
            <Button type="button" variant="secondary" onClick={() => setSelectedDate(new Date())} aria-label="Повернутися до сьогодні" className="whitespace-nowrap">
              Сьогодні
            </Button>
            <Button type="button" variant="secondary" onClick={() => movePeriod(-1)} aria-label="Попередній період" className="whitespace-nowrap">
              Попередній період
            </Button>
            <Button type="button" variant="secondary" onClick={() => movePeriod(1)} aria-label="Наступний період" className="whitespace-nowrap">
              Наступний період
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-[1.5rem] bg-stone-100 p-2">
          {(Object.keys(viewLabels) as CalendarView[]).map((item) => (
            <Button
              key={item}
              type="button"
              variant={view === item ? 'primary' : 'ghost'}
              onClick={() => setView(item)}
              className="w-full whitespace-nowrap"
            >
              {viewLabels[item]}
            </Button>
          ))}
        </div>

        <select
          value={selectedMasterId}
          onChange={(e) => setSelectedMasterId(e.target.value)}
          className={selectClass}
        >
          <option value="">Всі майстри</option>
          {masters.map((master) => (
            <option key={master.id} value={master.id}>
              {getMasterName(master)}
            </option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as AppointmentType | 'ALL')}
          className={selectClass}
        >
          <option value="ALL">Усі</option>
          <option value="CLIENT">Клієнти</option>
          <option value="MODEL">Моделі</option>
          <option value="TRAINING">Навчання</option>
        </select>
      </Card>

      <div className="md:hidden">
        <div className="overflow-x-auto pb-2">
          <div className="flex w-max gap-2">
            {weekDays.map((day) => {
              const key = getDateKey(day);
              const isSelected = key === getDateKey(selectedDate);
              const items = appointmentsByDate[key] || [];

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => openDay(day)}
                  className={`min-h-16 w-20 shrink-0 rounded-2xl border px-3 py-2 text-center shadow-sm transition ${
                    isSelected
                      ? 'border-stone-950 bg-stone-950 text-white'
                      : 'border-stone-200 bg-white text-stone-700'
                  }`}
                >
                  <span className="block text-xs font-bold uppercase">
                    {new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(day)}
                  </span>
                  <span className="mt-1 block text-lg font-black">{day.getDate()}</span>
                  <span className={`mt-1 block text-[11px] font-bold ${isSelected ? 'text-white/75' : 'text-stone-400'}`}>
                    {items.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {newForm && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-stone-950/40 p-0 backdrop-blur-sm sm:place-items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Створити запис">
          <form onSubmit={createAppointment} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[2rem] bg-white p-5 shadow-2xl dark:bg-stone-900 sm:max-w-xl sm:rounded-[2rem] sm:p-6">
            <div className="flex items-start justify-between gap-4"><div><h3 className="text-xl font-black text-stone-950">Створити запис</h3><p className="mt-1 text-sm text-stone-500">Дата вже вибрана у календарі.</p></div><Button type="button" variant="ghost" onClick={() => setNewForm(null)} aria-label="Закрити форму">Закрити</Button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <select value={newForm.clientMode} onChange={(e) => setNewForm({ ...newForm, clientMode: e.target.value as NewAppointmentForm['clientMode'] })} className={selectClass}><option value="existing">Існуючий клієнт</option><option value="guest">Гостьовий клієнт</option></select>
              {newForm.clientMode === 'existing' ? <select value={newForm.clientId} onChange={(e) => setNewForm({ ...newForm, clientId: e.target.value })} className={selectClass} required><option value="">Оберіть клієнта</option>{clients.map((client) => <option key={client.id} value={client.id}>{getClientName(client)} · {client.phone}</option>)}</select> : <><input value={newForm.clientName} onChange={(e) => setNewForm({ ...newForm, clientName: e.target.value })} className={inputClass} placeholder="Ім’я клієнта" required /><input value={newForm.clientPhone} onChange={(e) => setNewForm({ ...newForm, clientPhone: e.target.value })} className={inputClass} placeholder="Телефон" inputMode="tel" required /></>}
              <select value={newForm.serviceId} onChange={(e) => setNewForm({ ...newForm, serviceId: e.target.value })} className={selectClass} required><option value="">Оберіть послугу</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.duration} хв</option>)}</select>
              <select value={newForm.masterId} onChange={(e) => setNewForm({ ...newForm, masterId: e.target.value })} className={selectClass}><option value="">Без майстра</option>{masters.map((master) => <option key={master.id} value={master.id}>{getMasterName(master)}</option>)}</select>
              <input type="datetime-local" value={newForm.appointmentDate} onChange={(e) => setNewForm({ ...newForm, appointmentDate: e.target.value })} className={inputClass} required />
              <textarea value={newForm.notes} onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })} className={`${textareaClass} sm:col-span-2`} placeholder="Нотатки" rows={3} />
            </div>
            <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setNewForm(null)}>Скасувати</Button><Button disabled={savingNew}>{savingNew ? 'Збереження…' : 'Створити запис'}</Button></div>
          </form>
        </div>
      )}

      {editForm && (
        <Card className="border-rose-200 bg-rose-50/40">
          <form onSubmit={saveEditedAppointment} className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight text-stone-950">Редагувати запис</h3>
                <p className="mt-1 text-sm text-stone-500">Оновіть дату, клієнта, послугу, статус або нотатки.</p>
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
                onChange={(e) => updateEditField('clientMode', e.target.value as EditAppointmentForm['clientMode'])}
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
                    {service.name} - {service.duration} хв - {service.price} ₴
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
                onChange={(e) => updateEditField('status', e.target.value as AppointmentStatus)}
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
            </div>

            <Button disabled={savingEdit} className="w-full whitespace-nowrap px-6 sm:w-auto">
              {savingEdit ? 'Збереження...' : 'Зберегти зміни'}
            </Button>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Завантаження розкладу..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="Записів ще немає"
          description="Створіть перший запис на сторінці записів, щоб наповнити календар салону."
        />
      ) : view === 'day' ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-xl font-bold tracking-tight text-stone-950">{formatDate(selectedDate)}</h3>
              <p className="mt-1 text-sm text-stone-500">Записів за день: {dayAppointments.length}</p>
            </div>
          </div>

          {dayAppointments.length === 0 ? (
            <EmptyState title="На цей день записів немає" description="Оберіть іншу дату або поверніться до сьогоднішнього дня." />
          ) : (
            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {dayAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  onEdit={startEditing}
                  onStatusChange={updateStatus}
                  onDelete={deleteAppointment}
                />
              ))}
            </div>
          )}
        </section>
      ) : view === 'week' ? (
        <section className="w-full min-w-0 overflow-hidden">
          <div className="w-full overflow-x-auto pb-4">
            <div className="flex w-max gap-4">
              {weekDays.map((day) => {
                const items = appointmentsByDate[getDateKey(day)] || [];
                return (
                  <div
                    key={getDateKey(day)}
                    className="w-[280px] shrink-0 rounded-[1.75rem] border border-stone-200/80 bg-white p-4 shadow-[0_18px_60px_rgba(68,48,43,0.08)]"
                  >
                    <button type="button" onClick={() => openDay(day)} className="w-full text-left">
                      <p className="truncate text-sm font-black text-stone-950">{formatCompactDate(day)}</p>
                      <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-stone-400">
                        {new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(day)}
                      </p>
                    </button>

                    {items.length === 0 ? (
                      <div className="mt-4 rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                        Записів немає
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {items.map((appointment) => (
                          <WeekAppointmentCard
                            key={appointment.id}
                            appointment={appointment}
                            onEdit={startEditing}
                            onStatusChange={updateStatus}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-7">
          {monthDays.map((day) => {
            const key = getDateKey(day);
            const items = appointmentsByDate[key] || [];
            const isCurrentMonth = day.getMonth() === selectedDate.getMonth();
            const isToday = key === getDateKey(new Date());
            const isSelected = key === getDateKey(selectedDate);

            return (
              <button
                key={key}
                type="button"
                onClick={() => openDay(day)}
                className={`min-h-36 rounded-[1.5rem] border bg-white p-4 text-left shadow-[0_18px_60px_rgba(68,48,43,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_70px_rgba(68,48,43,0.10)] ${
                  isSelected
                    ? 'border-rose-400 ring-2 ring-rose-100 dark:ring-rose-950'
                    : isToday
                      ? 'border-rose-300 bg-rose-50/30 dark:bg-rose-950/20'
                      : isCurrentMonth ? 'border-stone-200/80' : 'border-stone-100 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-black text-stone-950">{day.getDate()}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-stone-400">
                      {new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(day)}
                    </p>
                  </div>
                  <Badge tone={items.length > 0 ? 'info' : 'neutral'}>{items.length} записів</Badge>
                </div>

                {items.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {items.slice(0, 2).map((appointment) => (
                      <div key={appointment.id} className="rounded-2xl bg-stone-50 px-3 py-2">
                        <p className="truncate text-xs font-black text-stone-950">
                          {formatAppointmentTime(appointment)} - {getAppointmentClientName(appointment)}
                        </p>
                        <p className="mt-1 truncate text-xs font-medium text-stone-500">{appointment.service.name}</p>
                      </div>
                    ))}
                    {items.length > 2 && <p className="text-xs font-bold text-rose-500">Ще {items.length - 2}</p>}
                  </div>
                ) : (
                  <p className="mt-4 rounded-2xl border border-dashed border-stone-200 bg-stone-50 px-3 py-3 text-xs font-medium text-stone-400">
                    Вільний день
                  </p>
                )}
              </button>
            );
          })}
        </section>
      )}
    </PageShell>
  );
}
