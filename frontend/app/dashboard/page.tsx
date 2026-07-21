'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  PageShell,
  SectionHeader,
  StatCard,
  cn,
} from '../components/ui';

type StoredUser = {
  firstName?: string;
};

type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
type AppointmentType = 'CLIENT' | 'MODEL' | 'TRAINING';
type PriceMode = 'FULL' | 'HALF' | 'FREE' | 'CUSTOM';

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
  createdAt?: string;
  updatedAt?: string;
};

type Master = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: 'MASTER';
};

type Appointment = {
  id: string;
  clientName: string | null;
  clientPhone: string | null;
  appointmentDate: string;
  notes: string | null;
  status: AppointmentStatus;
  type: AppointmentType;
  priceMode: PriceMode;
  customPrice: number | null;
  trainingTitle: string | null;
  service: Service;
  client: Client | null;
  master?: Master | null;
  assignedMaster?: Master | null;
  user?: Master | null;
  masterName?: string | null;
};

type DashboardStats = {
  monthExpenses: number;
  monthNetProfit: number;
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

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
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
  return master.name || `${master.firstName || ''} ${master.lastName || ''}`.trim() || master.email || 'Майстер';
}

function getAppointmentMaster(appointment: Appointment) {
  const master = appointment.master || appointment.assignedMaster || appointment.user;

  if (master) {
    return {
      id: master.id,
      name: getMasterName(master),
    };
  }

  if (appointment.masterName) {
    return {
      id: appointment.masterName,
      name: appointment.masterName,
    };
  }

  return null;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date) {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(date), mondayOffset);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isInRange(dateValue: string, start: Date, end: Date) {
  const time = new Date(dateValue).getTime();
  return time >= start.getTime() && time < end.getTime();
}

function statusTone(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'success';
  if (status === 'CANCELLED') return 'danger';
  return 'info';
}

function statusLabel(status: AppointmentStatus) {
  if (status === 'COMPLETED') return 'Завершено';
  if (status === 'CANCELLED') return 'Скасовано';
  return 'Заплановано';
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-28 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
            <div className="h-1 animate-pulse bg-stone-100" />
            <div className="space-y-3 p-3">
              <div className="h-3 w-20 animate-pulse rounded-full bg-stone-100" />
              <div className="h-7 w-16 animate-pulse rounded-full bg-stone-100" />
            </div>
          </div>
        ))}
      </div>

      <div className="hidden grid-cols-1 gap-5 sm:grid-cols-2 md:grid xl:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => (
          <Card key={index} className="h-[132px] overflow-hidden p-0">
            <div className="h-1.5 animate-pulse bg-stone-100" />
            <div className="space-y-4 p-5">
              <div className="h-4 w-28 animate-pulse rounded-full bg-stone-100" />
              <div className="h-8 w-20 animate-pulse rounded-full bg-stone-100" />
              <div className="h-3 w-36 animate-pulse rounded-full bg-stone-100" />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-16 animate-pulse rounded-2xl border border-stone-200/80 bg-white shadow-sm" />
        ))}
      </div>

      <div className="hidden grid-cols-1 gap-5 md:grid xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index} className="h-80 space-y-4">
            <div className="h-5 w-44 animate-pulse rounded-full bg-stone-100" />
            <div className="space-y-3">
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function MobileDashboardStatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: 'rose' | 'amber' | 'sky' | 'emerald';
}) {
  const tones = {
    rose: 'border-rose-100 bg-rose-50/70 text-rose-600',
    amber: 'border-amber-100 bg-amber-50/70 text-amber-700',
    sky: 'border-sky-100 bg-sky-50/70 text-sky-700',
    emerald: 'border-emerald-100 bg-emerald-50/70 text-emerald-700',
  };

  return (
    <div className="min-h-28 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
      <div className={cn('h-1', tones[tone])} />
      <div className="flex min-h-[108px] flex-col justify-between p-3">
        <p className="text-[11px] font-black uppercase leading-4 text-stone-500">{label}</p>
        <p className="break-words text-2xl font-black leading-7 tracking-tight text-stone-950">{value}</p>
      </div>
    </div>
  );
}

function MobileQuickAction({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center gap-2 rounded-2xl border border-stone-200/80 bg-white px-3 py-2 text-xs font-black leading-4 text-stone-900 shadow-sm"
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-stone-950 text-white">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
          <path d={icon} />
        </svg>
      </span>
      <span className="min-w-0">{label}</span>
    </Link>
  );
}

function MobileDashboardAccordion({
  title,
  summary,
  children,
  defaultOpen = false,
}: {
  title: string;
  summary: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const panelId = `dashboard-section-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <section className="rounded-2xl border border-stone-200/80 bg-white shadow-sm md:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((current) => !current)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-black text-stone-950">{title}</span>
          <span className="mt-1 block truncate text-xs font-semibold text-stone-500">{summary}</span>
        </span>
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-600 transition', isOpen && 'rotate-180')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {isOpen && (
        <div id={panelId} className="border-t border-stone-100 p-3">
          {children}
        </div>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    monthExpenses: 0,
    monthNetProfit: 0,
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const apiFetch = useCallback(async (path: string) => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      window.location.replace('/login');
      return null;
    }

    return fetch(`/api${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setMessage('');

    try {
      const [appointmentsResponse, clientsResponse, servicesResponse, mastersResponse, statsResponse] = await Promise.all([
        apiFetch('/appointments'),
        apiFetch('/clients'),
        apiFetch('/services'),
        apiFetch('/users/masters'),
        apiFetch('/dashboard/stats'),
      ]);

      if (!appointmentsResponse || !clientsResponse || !servicesResponse || !mastersResponse || !statsResponse) {
        return;
      }

      if (
        appointmentsResponse.status === 401 ||
        clientsResponse.status === 401 ||
        servicesResponse.status === 401 ||
        mastersResponse.status === 401 ||
        statsResponse.status === 401
      ) {
        handleUnauthorized();
        return;
      }

      if (
        !appointmentsResponse.ok ||
        !clientsResponse.ok ||
        !servicesResponse.ok ||
        !mastersResponse.ok ||
        !statsResponse.ok
      ) {
        const errorResponse = !appointmentsResponse.ok
          ? appointmentsResponse
          : !clientsResponse.ok
            ? clientsResponse
            : !servicesResponse.ok
              ? servicesResponse
              : !mastersResponse.ok
                ? mastersResponse
                : statsResponse;
        throw new Error(await getErrorMessage(errorResponse, 'Не вдалося завантажити дані панелі'));
      }

      const [appointmentsData, clientsData, servicesData, mastersData, statsData] = await Promise.all([
        appointmentsResponse.json() as Promise<Appointment[]>,
        clientsResponse.json() as Promise<Client[]>,
        servicesResponse.json() as Promise<Service[]>,
        mastersResponse.json() as Promise<Master[]>,
        statsResponse.json() as Promise<DashboardStats>,
      ]);

      setAppointments(appointmentsData);
      setClients(clientsData);
      setServices(servicesData);
      setMasters(mastersData);
      setStats(statsData);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити дані панелі');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    queueMicrotask(() => {
      const savedUser = localStorage.getItem('user');

      if (savedUser) {
        setUser(JSON.parse(savedUser) as StoredUser);
      }

      void loadDashboardData();
    });
  }, [loadDashboardData]);

  const dashboardData = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const tomorrowStart = addDays(todayStart, 1);
    const weekStart = startOfWeek(now);
    const nextWeekStart = addDays(weekStart, 7);
    const monthStart = startOfMonth(now);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const completedAppointments = appointments.filter((appointment) => appointment.status === 'COMPLETED');
    const scheduledAppointments = appointments.filter((appointment) => appointment.status === 'SCHEDULED');

    const revenueForRange = (start: Date, end: Date) =>
      completedAppointments
        .filter((appointment) => isInRange(appointment.appointmentDate, start, end))
        .reduce((sum, appointment) => sum + calculateAppointmentRevenue(appointment), 0);

    const lastSevenDaysRevenue = Array.from({ length: 7 }, (_, index) => {
      const dayStart = addDays(todayStart, index - 6);
      const dayEnd = addDays(dayStart, 1);

      return {
        key: getDateKey(dayStart),
        label: new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(dayStart),
        revenue: revenueForRange(dayStart, dayEnd),
      };
    });

    const maxDailyRevenue = Math.max(...lastSevenDaysRevenue.map((day) => day.revenue), 1);

    const serviceUsage = services
      .map((service) => ({
        service,
        count: appointments.filter((appointment) => appointment.service.id === service.id).length,
        completedRevenue: completedAppointments
          .filter((appointment) => appointment.service.id === service.id)
          .reduce((sum, appointment) => sum + calculateAppointmentRevenue(appointment), 0),
      }))
      .sort((first, second) => second.count - first.count || second.completedRevenue - first.completedRevenue)
      .slice(0, 5);

    const upcomingAppointments = scheduledAppointments
      .filter((appointment) => new Date(appointment.appointmentDate).getTime() >= now.getTime())
      .sort((first, second) => new Date(first.appointmentDate).getTime() - new Date(second.appointmentDate).getTime());
    const todayAppointments = appointments
      .filter((appointment) => isInRange(appointment.appointmentDate, todayStart, tomorrowStart))
      .sort((first, second) => new Date(first.appointmentDate).getTime() - new Date(second.appointmentDate).getTime());

    const monthCompletedAppointments = completedAppointments.filter((appointment) =>
      isInRange(appointment.appointmentDate, monthStart, nextMonthStart),
    );

    const topClientMap = new Map<string, { name: string; visits: number; revenue: number }>();

    monthCompletedAppointments.forEach((appointment) => {
      const key = appointment.client?.id || `guest:${appointment.clientName || ''}:${appointment.clientPhone || ''}`;
      const current = topClientMap.get(key) || {
        name: getAppointmentClientName(appointment),
        visits: 0,
        revenue: 0,
      };

      topClientMap.set(key, {
        ...current,
        visits: current.visits + 1,
        revenue: current.revenue + calculateAppointmentRevenue(appointment),
      });
    });

    const topClientOfMonth =
      [...topClientMap.values()].sort((first, second) => second.revenue - first.revenue || second.visits - first.visits)[0] || null;

    const masterWorkloadMap = new Map<string, { name: string; count: number }>();

    appointments.forEach((appointment) => {
      const master = getAppointmentMaster(appointment);

      if (!master) {
        return;
      }

      const current = masterWorkloadMap.get(master.id) || { name: master.name, count: 0 };
      masterWorkloadMap.set(master.id, { ...current, count: current.count + 1 });
    });

    return {
      todayAppointments,
      todayAppointmentsCount: todayAppointments.length,
      upcomingAppointmentsCount: upcomingAppointments.length,
      completedAppointmentsCount: completedAppointments.length,
      servicesCount: services.length,
      clientsCount: clients.length,
      mastersCount: masters.length,
      todayRevenue: revenueForRange(todayStart, tomorrowStart),
      weekRevenue: revenueForRange(weekStart, nextWeekStart),
      monthRevenue: revenueForRange(monthStart, nextMonthStart),
      monthModelAppointmentsCount: appointments.filter(
        (appointment) => appointment.type === 'MODEL' && isInRange(appointment.appointmentDate, monthStart, nextMonthStart),
      ).length,
      monthTrainingAppointmentsCount: appointments.filter(
        (appointment) => appointment.type === 'TRAINING' && isInRange(appointment.appointmentDate, monthStart, nextMonthStart),
      ).length,
      monthCompletedAppointmentsCount: monthCompletedAppointments.length,
      upcomingAppointments: upcomingAppointments.slice(0, 5),
      nearestUpcomingAppointment: upcomingAppointments[0] || null,
      recentClients: [...clients]
        .sort((first, second) => {
          const firstDate = new Date(first.createdAt || first.updatedAt || 0).getTime();
          const secondDate = new Date(second.createdAt || second.updatedAt || 0).getTime();
          return secondDate - firstDate;
        })
        .slice(0, 5),
      topServices: serviceUsage,
      lastSevenDaysRevenue,
      maxDailyRevenue,
      topClientOfMonth,
      masterWorkload: [...masterWorkloadMap.values()].sort((first, second) => second.count - first.count),
      hasAppointments: appointments.length > 0,
      hasClients: clients.length > 0,
      hasServices: services.length > 0,
    };
  }, [appointments, clients, masters, services]);

  const hasAnyActivity =
    dashboardData.hasAppointments ||
    dashboardData.hasClients ||
    dashboardData.hasServices ||
    dashboardData.mastersCount > 0 ||
    stats.monthExpenses > 0 ||
    dashboardData.monthRevenue > 0;

  return (
    <PageShell>
      <div className="md:hidden">
        <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-rose-500">Огляд салону</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-stone-950">
            Вітаємо{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
        </div>
      </div>

      <div className="hidden md:block">
        <PageHeader
          eyebrow="Огляд салону"
          title={`Вітаємо${user?.firstName ? `, ${user.firstName}` : ''}`}
          description="Охайний огляд доходів, записів, клієнтів і послуг вашого салону."
        />
      </div>

      {message && <Alert>{message}</Alert>}

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 min-[360px]:gap-3 md:hidden">
            <MobileDashboardStatCard label="Дохід за тиждень" value={`${formatMoney(dashboardData.weekRevenue)} грн`} tone="amber" />
            <MobileDashboardStatCard label="Дохід за місяць" value={`${formatMoney(dashboardData.monthRevenue)} грн`} tone="emerald" />
            <MobileDashboardStatCard label="Записи сьогодні" value={dashboardData.todayAppointmentsCount} tone="sky" />
            <MobileDashboardStatCard label="Майбутні записи" value={dashboardData.upcomingAppointmentsCount} tone="rose" />
          </div>

          <nav className="grid grid-cols-2 gap-2 md:hidden" aria-label="Швидкі дії">
            <MobileQuickAction href="/dashboard/appointments" label="Додати запис" icon="M12 5v14M5 12h14" />
            <MobileQuickAction href="/dashboard/clients" label="Додати клієнта" icon="M16 14c2.2 0 4 1.3 4 3v1H4v-1c0-1.7 1.8-3 4-3m8 0H8m8 0a4 4 0 1 0-8 0" />
            <MobileQuickAction href="/dashboard/finance" label="Додати витрату" icon="M12 3v18M17 8H9.5a2.5 2.5 0 0 0 0 5H14a2.5 2.5 0 0 1 0 5H6" />
            <MobileQuickAction href="/dashboard/calendar" label="Відкрити календар" icon="M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          </nav>

          {!hasAnyActivity && (
            <div className="md:hidden">
              <EmptyState
                title="Панель готова до роботи"
                description="Створіть послуги, клієнтів і записи, щоб наповнити цю панель реальними даними бізнесу."
              />
            </div>
          )}

          {!hasAnyActivity && (
            <div className="hidden md:block">
              <EmptyState
                title="Панель готова до роботи"
                description="Створіть послуги, клієнтів і записи, щоб наповнити цю панель реальними даними бізнесу."
              />
            </div>
          )}

          <div className="hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Дохід сьогодні" value={`${formatMoney(dashboardData.todayRevenue)} грн`} tone="rose" />
            <StatCard label="Дохід за тиждень" value={`${formatMoney(dashboardData.weekRevenue)} грн`} tone="amber" />
            <StatCard label="Дохід за місяць" value={`${formatMoney(dashboardData.monthRevenue)} грн`} tone="emerald" />
            <StatCard label="Записи сьогодні" value={dashboardData.todayAppointmentsCount} tone="sky" />
            <StatCard label="Майбутні записи" value={dashboardData.upcomingAppointmentsCount} tone="rose" />
            <StatCard label="Завершені записи" value={dashboardData.completedAppointmentsCount} tone="emerald" />
            <StatCard label="Клієнти" value={dashboardData.clientsCount} tone="stone" />
            <StatCard label="Послуги" value={dashboardData.servicesCount} tone="amber" />
            <StatCard label="Майстри" value={dashboardData.mastersCount} tone="sky" />
            <StatCard label="Моделі" value={dashboardData.monthModelAppointmentsCount} tone="rose" />
            <StatCard label="Навчання" value={dashboardData.monthTrainingAppointmentsCount} tone="amber" />
            <StatCard label="Витрати за місяць" value={`${formatMoney(stats.monthExpenses)} грн`} tone="rose" />
            <StatCard label="Чистий прибуток за місяць" value={`${formatMoney(stats.monthNetProfit)} грн`} tone="emerald" />
          </div>

          <div className="hidden grid-cols-1 gap-5 md:grid xl:grid-cols-[1.2fr_0.8fr]">
            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader title="Дохід за останні 7 днів" description="Тільки завершені записи за ціною послуги." />
              <div className="grid h-64 grid-cols-7 items-end gap-3 rounded-[1.5rem] bg-stone-50 p-4">
                {dashboardData.lastSevenDaysRevenue.map((day) => (
                  <div key={day.key} className="flex h-full min-w-0 flex-col items-center justify-end gap-2">
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="w-full max-w-12 rounded-t-2xl bg-gradient-to-t from-rose-400 to-amber-200 shadow-sm"
                        style={{ height: `${Math.max((day.revenue / dashboardData.maxDailyRevenue) * 100, day.revenue > 0 ? 12 : 2)}%` }}
                      />
                    </div>
                    <p className="w-full truncate text-center text-xs font-bold text-stone-500">{day.label}</p>
                    <p className="w-full truncate text-center text-xs font-black text-stone-950">{formatMoney(day.revenue)}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader title="Найближчий запис" description="Найближчий майбутній запланований візит." />
              {dashboardData.nearestUpcomingAppointment ? (
                <div className="rounded-[1.5rem] border border-rose-100 bg-rose-50/60 p-5">
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-2xl font-black tracking-tight text-stone-950">
                        {getAppointmentClientName(dashboardData.nearestUpcomingAppointment)}
                      </p>
                      <p className="mt-2 truncate text-sm font-medium text-stone-500">
                        {formatDateTime(dashboardData.nearestUpcomingAppointment.appointmentDate)}
                      </p>
                    </div>
                    <Badge tone={statusTone(dashboardData.nearestUpcomingAppointment.status)}>
                      {statusLabel(dashboardData.nearestUpcomingAppointment.status)}
                    </Badge>
                  </div>
                  <div className="mt-5 rounded-[1.25rem] bg-white/80 p-4">
                    <p className="truncate text-sm font-black text-stone-950">{dashboardData.nearestUpcomingAppointment.service.name}</p>
                    <p className="mt-2 text-sm font-medium text-stone-500">
                      {dashboardData.nearestUpcomingAppointment.service.duration} хв · {formatMoney(calculateAppointmentRevenue(dashboardData.nearestUpcomingAppointment))} грн · {formatTime(dashboardData.nearestUpcomingAppointment.appointmentDate)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Найближчих записів немає
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-3 md:hidden">
            <MobileDashboardAccordion
              title="Сьогоднішні записи"
              summary={`${dashboardData.todayAppointmentsCount} на сьогодні`}
              defaultOpen
            >
              {dashboardData.todayAppointments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-200 bg-stone-50 p-3 text-sm font-medium text-stone-400">
                  На сьогодні записів немає
                </p>
              ) : (
                <div className="space-y-2">
                  {dashboardData.todayAppointments.slice(0, 4).map((appointment) => (
                    <Link
                      key={appointment.id}
                      href="/dashboard/appointments"
                      className="block rounded-xl border border-stone-100 bg-stone-50 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-stone-950">{getAppointmentClientName(appointment)}</p>
                          <p className="mt-1 truncate text-xs font-semibold text-stone-500">
                            {formatTime(appointment.appointmentDate)} · {appointment.service.name}
                          </p>
                        </div>
                        <Badge tone={statusTone(appointment.status)}>{statusLabel(appointment.status)}</Badge>
                      </div>
                    </Link>
                  ))}
                  {dashboardData.todayAppointments.length > 4 && (
                    <Link href="/dashboard/appointments" className="block rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-black text-rose-600">
                      Ще {dashboardData.todayAppointments.length - 4}
                    </Link>
                  )}
                </div>
              )}
            </MobileDashboardAccordion>

            <MobileDashboardAccordion
              title="Найближчі записи"
              summary={`${dashboardData.upcomingAppointments.length} із ${dashboardData.upcomingAppointmentsCount} майбутніх`}
            >
              {dashboardData.upcomingAppointments.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Найближчих запланованих записів немає
                </p>
              ) : (
                <div className="space-y-3">
                  {dashboardData.upcomingAppointments.map((appointment) => (
                    <Link
                      key={appointment.id}
                      href="/dashboard/appointments"
                      className="block rounded-2xl border border-stone-100 bg-stone-50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-stone-950">{getAppointmentClientName(appointment)}</p>
                          <p className="mt-1 truncate text-xs font-semibold text-stone-500">{formatDateTime(appointment.appointmentDate)}</p>
                        </div>
                        <Badge tone={statusTone(appointment.status)}>{statusLabel(appointment.status)}</Badge>
                      </div>
                      <p className="mt-3 truncate text-sm font-bold text-stone-700">{appointment.service.name}</p>
                    </Link>
                  ))}
                </div>
              )}
            </MobileDashboardAccordion>

            <MobileDashboardAccordion
              title="Доходи"
              summary={`${formatMoney(dashboardData.weekRevenue)} грн за тиждень · ${formatMoney(dashboardData.monthRevenue)} грн за місяць`}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-7 items-end gap-2 rounded-xl bg-stone-50 p-3">
                  {dashboardData.lastSevenDaysRevenue.map((day) => (
                    <div key={day.key} className="flex h-28 min-w-0 flex-col items-center justify-end gap-2">
                      <div className="flex h-full w-full items-end justify-center">
                        <div
                          className="w-full max-w-7 rounded-t-lg bg-gradient-to-t from-rose-400 to-amber-200"
                          style={{ height: `${Math.max((day.revenue / dashboardData.maxDailyRevenue) * 100, day.revenue > 0 ? 10 : 2)}%` }}
                        />
                      </div>
                      <p className="w-full truncate text-center text-[10px] font-bold text-stone-500">{day.label}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Витрати</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{formatMoney(stats.monthExpenses)} грн</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Прибуток</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{formatMoney(stats.monthNetProfit)} грн</p>
                  </div>
                </div>
              </div>
            </MobileDashboardAccordion>

            <MobileDashboardAccordion
              title="Останні клієнти"
              summary={`${dashboardData.recentClients.length} нових контактів`}
            >
              {dashboardData.recentClients.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Клієнтів ще немає
                </p>
              ) : (
                <div className="space-y-3">
                  {dashboardData.recentClients.map((client) => (
                    <Link
                      key={client.id}
                      href={`/dashboard/clients/${client.id}`}
                      className="flex min-w-0 items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50 p-4"
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white text-xs font-black text-rose-600 shadow-sm">
                        {client.firstName[0]}
                        {client.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-stone-950">{getClientName(client)}</p>
                        <p className="mt-1 truncate text-xs font-medium text-stone-500">{client.phone}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </MobileDashboardAccordion>

            <MobileDashboardAccordion
              title="Популярні послуги"
              summary={`${dashboardData.topServices.length} у рейтингу`}
            >
              {dashboardData.topServices.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Послуг ще немає
                </p>
              ) : (
                <div className="space-y-3">
                  {dashboardData.topServices.map(({ service, count, completedRevenue }, index) => (
                    <div key={service.id} className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-stone-950">{service.name}</p>
                          <p className="mt-1 truncate text-xs font-semibold text-stone-500">
                            {service.duration} хв · {formatMoney(service.price)} грн
                          </p>
                        </div>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-xs font-black text-stone-600">
                          {index + 1}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-stone-600">
                        <span className="rounded-full bg-white px-3 py-1 shadow-sm">{count} записів</span>
                        <span className="rounded-full bg-white px-3 py-1 shadow-sm">{formatMoney(completedRevenue)} грн</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </MobileDashboardAccordion>

            <MobileDashboardAccordion
              title="Інша аналітика"
              summary={`${dashboardData.clientsCount} клієнтів · ${dashboardData.servicesCount} послуг`}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Завершені</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{dashboardData.completedAppointmentsCount}</p>
                  </div>
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Майстри</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{dashboardData.mastersCount}</p>
                  </div>
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Моделі</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{dashboardData.monthModelAppointmentsCount}</p>
                  </div>
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                    <p className="text-xs font-bold text-stone-500">Навчання</p>
                    <p className="mt-1 text-lg font-black text-stone-950">{dashboardData.monthTrainingAppointmentsCount}</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Топ-клієнт</p>
                  <p className="mt-2 truncate text-lg font-black text-stone-950">
                    {dashboardData.topClientOfMonth?.name || 'Немає даних'}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Завантаження майстрів</p>
                  <p className="mt-2 text-lg font-black text-stone-950">{dashboardData.masterWorkload.length}</p>
                </div>
              </div>
            </MobileDashboardAccordion>
          </div>

          <div className="hidden grid-cols-1 gap-5 md:grid xl:grid-cols-3">
            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader
                title="Найближчі записи"
                description="Наступні 5 запланованих візитів."
                action={
                  <Link href="/dashboard/appointments" className="whitespace-nowrap text-sm font-bold text-rose-500 hover:text-rose-600">
                    Усі записи
                  </Link>
                }
              />

              {!dashboardData.hasAppointments ? (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Записів ще немає
                </div>
              ) : dashboardData.upcomingAppointments.length === 0 ? (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Найближчих запланованих записів немає
                </div>
              ) : (
                <div className="space-y-3">
                  {dashboardData.upcomingAppointments.map((appointment) => (
                    <div key={appointment.id} className="min-w-0 overflow-hidden rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4">
                      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-stone-950">{getAppointmentClientName(appointment)}</p>
                          <p className="mt-1 truncate text-xs font-medium text-stone-500">{formatDateTime(appointment.appointmentDate)}</p>
                        </div>
                        <Badge tone={statusTone(appointment.status)}>{statusLabel(appointment.status)}</Badge>
                      </div>
                      <p className="mt-3 truncate text-sm font-bold text-stone-700">{appointment.service.name}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader
                title="Останні клієнти"
                description="Нещодавно додані контакти."
                action={
                  <Link href="/dashboard/clients" className="whitespace-nowrap text-sm font-bold text-rose-500 hover:text-rose-600">
                    Усі клієнти
                  </Link>
                }
              />

              {!dashboardData.hasClients ? (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Клієнтів ще немає
                </div>
              ) : (
                <div className="space-y-3">
                  {dashboardData.recentClients.map((client) => (
                    <Link
                      key={client.id}
                      href={`/dashboard/clients/${client.id}`}
                      className="flex min-w-0 items-center gap-3 rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4 transition hover:bg-rose-50/60"
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white text-xs font-black text-rose-600 shadow-sm">
                        {client.firstName[0]}
                        {client.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-stone-950">{getClientName(client)}</p>
                        <p className="mt-1 truncate text-xs font-medium text-stone-500">{client.phone}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader
                title="Популярні послуги"
                description="Топ послуг за кількістю записів."
                action={
                  <Link href="/dashboard/services" className="whitespace-nowrap text-sm font-bold text-rose-500 hover:text-rose-600">
                    Усі послуги
                  </Link>
                }
              />

              {!dashboardData.hasServices ? (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Послуг ще немає
                </div>
              ) : (
                <div className="space-y-3">
                  {dashboardData.topServices.map(({ service, count, completedRevenue }, index) => (
                    <div key={service.id} className="min-w-0 overflow-hidden rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4">
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-stone-950">{service.name}</p>
                          <p className="mt-1 truncate text-xs font-medium text-stone-500">
                            {service.duration} хв · {formatMoney(service.price)} грн
                          </p>
                        </div>
                        <span
                          className={cn(
                            'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-black',
                            index === 0 ? 'bg-rose-100 text-rose-600' : 'bg-white text-stone-500',
                          )}
                        >
                          {index + 1}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-stone-600">
                        <span className="whitespace-nowrap rounded-full bg-white px-3 py-1 shadow-sm">{count} записів</span>
                        <span className="whitespace-nowrap rounded-full bg-white px-3 py-1 shadow-sm">{formatMoney(completedRevenue)} грн</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="hidden grid-cols-1 gap-5 md:grid xl:grid-cols-2">
            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader title="Топ-клієнт місяця" description="За доходом із завершених записів цього місяця." />
              {dashboardData.topClientOfMonth ? (
                <div className="rounded-[1.5rem] bg-stone-50 p-5">
                  <p className="truncate text-2xl font-black tracking-tight text-stone-950">{dashboardData.topClientOfMonth.name}</p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-[1.25rem] bg-white p-4 shadow-sm">
                      <p className="text-sm font-medium text-stone-500">Візити</p>
                      <p className="mt-2 text-3xl font-black text-stone-950">{dashboardData.topClientOfMonth.visits}</p>
                    </div>
                    <div className="rounded-[1.25rem] bg-white p-4 shadow-sm">
                      <p className="text-sm font-medium text-stone-500">Дохід</p>
                      <p className="mt-2 text-3xl font-black text-stone-950">{formatMoney(dashboardData.topClientOfMonth.revenue)} грн</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Завершених записів цього місяця ще немає
                </div>
              )}
            </Card>

            <Card className="min-w-0 space-y-5 overflow-hidden">
              <SectionHeader title="Завантаження майстрів" description="Кількість записів за майстром, якщо призначення доступне в API." />
              {dashboardData.masterWorkload.length > 0 ? (
                <div className="space-y-3">
                  {dashboardData.masterWorkload.map((master) => (
                    <div key={master.name} className="rounded-[1.25rem] border border-stone-100 bg-stone-50 p-4">
                      <div className="flex min-w-0 items-center justify-between gap-3">
                        <p className="truncate text-sm font-black text-stone-950">{master.name}</p>
                        <Badge tone="info">{master.count} записів</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-[1.25rem] border border-dashed border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-400">
                  Майстри ще не налаштовані
                </div>
              )}
            </Card>
          </div>

          <Card className="hidden min-w-0 gap-6 overflow-hidden p-0 md:grid lg:grid-cols-[1.2fr_0.8fr]">
            <div className="min-w-0 p-6 md:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-500">Операції</p>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-stone-950">
                Спокійний центр керування салонним днем.
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-500">
                Дані на панелі рахуються з реальних записів, клієнтів і послуг. Дохід враховує тільки завершені записи за ціною пов’язаної послуги.
              </p>
            </div>
            <div className="bg-gradient-to-br from-rose-100 via-white to-amber-50 p-6 md:p-8">
              <div className="rounded-[1.5rem] bg-white/70 p-5 shadow-sm">
                <p className="text-sm font-bold text-stone-950">Дохід за місяць</p>
                <p className="mt-2 text-4xl font-black text-stone-950">{formatMoney(dashboardData.monthRevenue)} грн</p>
                <p className="mt-2 text-sm text-stone-500">
                  Завершені записи цього місяця: {dashboardData.monthCompletedAppointmentsCount}
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </PageShell>
  );
}
