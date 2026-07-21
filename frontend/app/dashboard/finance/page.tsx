'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  SectionHeader,
  selectClass,
  StatCard,
  textareaClass,
} from '../../components/ui';

type ExpenseCategory = 'MATERIALS' | 'RENT' | 'ADVERTISING' | 'EDUCATION' | 'EQUIPMENT' | 'TAXES' | 'OTHER';

type FinanceStats = {
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  monthExpenses: number;
  monthNetProfit: number;
  todayAppointmentsCount: number;
  weekAppointmentsCount: number;
  monthAppointmentsCount: number;
  scheduledAppointmentsCount: number;
  completedAppointmentsCount: number;
  cancelledAppointmentsCount: number;
  totalAppointmentsCount: number;
  servicesCount: number;
  monthModelAppointmentsCount: number;
  monthTrainingAppointmentsCount: number;
};

type Expense = {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  expenseDate: string;
  notes: string | null;
};

type ExpenseForm = {
  title: string;
  amount: string;
  category: ExpenseCategory;
  expenseDate: string;
  notes: string;
};

const expenseCategoryLabels: Record<ExpenseCategory, string> = {
  MATERIALS: 'Матеріали',
  RENT: 'Оренда',
  ADVERTISING: 'Реклама',
  EDUCATION: 'Навчання',
  EQUIPMENT: 'Обладнання',
  TAXES: 'Податки',
  OTHER: 'Інше',
};

const expenseCategories = Object.keys(expenseCategoryLabels) as ExpenseCategory[];

const emptyStats: FinanceStats = {
  todayRevenue: 0,
  weekRevenue: 0,
  monthRevenue: 0,
  monthExpenses: 0,
  monthNetProfit: 0,
  todayAppointmentsCount: 0,
  weekAppointmentsCount: 0,
  monthAppointmentsCount: 0,
  scheduledAppointmentsCount: 0,
  completedAppointmentsCount: 0,
  cancelledAppointmentsCount: 0,
  totalAppointmentsCount: 0,
  servicesCount: 0,
  monthModelAppointmentsCount: 0,
  monthTrainingAppointmentsCount: 0,
};

const emptyForm: ExpenseForm = {
  title: '',
  amount: '',
  category: 'MATERIALS',
  expenseDate: '',
  notes: '',
};

function getToken() {
  return localStorage.getItem('accessToken');
}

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
  return `${new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(value)} грн`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthRange(monthValue: string) {
  const [yearValue, monthPart] = monthValue.split('-').map(Number);
  const start = new Date(yearValue, monthPart - 1, 1);
  const end = new Date(yearValue, monthPart, 1);

  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
}

function toDateInputValue(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function FinancePage() {
  const [stats, setStats] = useState<FinanceStats>(emptyStats);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [month, setMonth] = useState(getCurrentMonthValue);
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [form, setForm] = useState<ExpenseForm>({
    ...emptyForm,
    expenseDate: toDateInputValue(new Date()),
  });
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const apiFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const token = getToken();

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

  const loadFinanceData = useCallback(async () => {
    const range = getMonthRange(month);
    const expenseParams = new URLSearchParams({
      from: range.from,
      to: range.to,
    });
    const statsParams = new URLSearchParams({
      from: range.from,
      to: range.to,
    });

    if (categoryFilter !== 'ALL') {
      expenseParams.set('category', categoryFilter);
    }

    setLoading(true);
    setMessage('');

    try {
      const [statsResponse, expensesResponse] = await Promise.all([
        apiFetch(`/dashboard/stats?${statsParams.toString()}`),
        apiFetch(`/expenses?${expenseParams.toString()}`),
      ]);

      if (!statsResponse || !expensesResponse) {
        return;
      }

      if (statsResponse.status === 401 || expensesResponse.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!statsResponse.ok || !expensesResponse.ok) {
        const errorResponse = !statsResponse.ok ? statsResponse : expensesResponse;
        throw new Error(await getErrorMessage(errorResponse, 'Не вдалося завантажити фінансові дані'));
      }

      const [statsData, expensesData] = await Promise.all([
        statsResponse.json() as Promise<FinanceStats>,
        expensesResponse.json() as Promise<Expense[]>,
      ]);

      setStats(statsData);
      setExpenses(expensesData);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося завантажити фінансові дані');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, categoryFilter, month]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadFinanceData();
    });
  }, [loadFinanceData]);

  const filteredExpensesTotal = useMemo(
    () => expenses.reduce((total, expense) => total + expense.amount, 0),
    [expenses],
  );

  const hasAnyFinanceData =
    stats.monthRevenue > 0 ||
    stats.monthExpenses > 0 ||
    stats.totalAppointmentsCount > 0 ||
    expenses.length > 0;

  function updateFormField(key: keyof ExpenseForm, value: string) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function openCreateForm() {
    setEditingExpense(null);
    setForm({
      ...emptyForm,
      expenseDate: toDateInputValue(new Date()),
    });
    setIsFormOpen(true);
    setMessage('');
  }

  function openEditForm(expense: Expense) {
    setEditingExpense(expense);
    setForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      expenseDate: toDateInputValue(expense.expenseDate),
      notes: expense.notes || '',
    });
    setIsFormOpen(true);
    setMessage('');
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingExpense(null);
    setForm({
      ...emptyForm,
      expenseDate: toDateInputValue(new Date()),
    });
  }

  async function saveExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const body = {
      title: form.title.trim(),
      amount: Number(form.amount),
      category: form.category,
      expenseDate: new Date(form.expenseDate).toISOString(),
      notes: form.notes.trim() || undefined,
    };

    try {
      const response = await apiFetch(editingExpense ? `/expenses/${editingExpense.id}` : '/expenses', {
        method: editingExpense ? 'PATCH' : 'POST',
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
        throw new Error(await getErrorMessage(response, 'Не вдалося зберегти витрату'));
      }

      closeForm();
      await loadFinanceData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося зберегти витрату');
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(id: string) {
    setMessage('');

    try {
      const response = await apiFetch(`/expenses/${id}`, {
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
        throw new Error(await getErrorMessage(response, 'Не вдалося видалити витрату'));
      }

      await loadFinanceData();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося видалити витрату');
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Фінансова аналітика"
        title="Фінанси"
        description="Відстежуйте дохід, витрати та чистий прибуток за обраний місяць."
        action={<Button onClick={openCreateForm}>Додати витрату</Button>}
      />

      {message && <Alert>{message}</Alert>}

      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
          <input value={month} onChange={(e) => setMonth(e.target.value)} type="month" className={inputClass} />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'ALL')}
            className={selectClass}
          >
            <option value="ALL">Усі категорії</option>
            {expenseCategories.map((category) => (
              <option key={category} value={category}>
                {expenseCategoryLabels[category]}
              </option>
            ))}
          </select>
          <Button type="button" variant="secondary" onClick={() => setMonth(getCurrentMonthValue())}>
            Поточний місяць
          </Button>
        </div>
      </Card>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-stone-950/30 px-3 pb-[env(safe-area-inset-bottom)] pt-6 backdrop-blur-sm sm:items-center sm:justify-center sm:px-4 sm:py-6">
          <Card className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-b-none sm:rounded-[1.75rem]" role="dialog" aria-modal="true">
            <form onSubmit={saveExpense} className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-stone-950">
                    {editingExpense ? 'Редагувати витрату' : 'Додати витрату'}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-stone-500">
                    Запишіть матеріали, оренду, рекламу або інші бізнес-витрати.
                  </p>
                </div>
                <Button type="button" variant="secondary" onClick={closeForm} className="w-full sm:w-auto">
                  Скасувати
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  value={form.title}
                  onChange={(e) => updateFormField('title', e.target.value)}
                  placeholder="Назва"
                  className={inputClass}
                  required
                />
                <input
                  value={form.amount}
                  onChange={(e) => updateFormField('amount', e.target.value)}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="Сума"
                  className={inputClass}
                  required
                />
                <select
                  value={form.category}
                  onChange={(e) => updateFormField('category', e.target.value as ExpenseCategory)}
                  className={selectClass}
                  required
                >
                  {expenseCategories.map((category) => (
                    <option key={category} value={category}>
                      {expenseCategoryLabels[category]}
                    </option>
                  ))}
                </select>
                <input
                  value={form.expenseDate}
                  onChange={(e) => updateFormField('expenseDate', e.target.value)}
                  type="date"
                  className={inputClass}
                  required
                />
                <textarea
                  value={form.notes}
                  onChange={(e) => updateFormField('notes', e.target.value)}
                  placeholder="Нотатки"
                  rows={4}
                  className={`${textareaClass} sm:col-span-2`}
                />
              </div>

              <Button disabled={saving} className="w-full whitespace-nowrap sm:w-auto">
                {saving ? 'Збереження...' : 'Зберегти'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {loading ? (
        <LoadingState label="Завантаження фінансів..." />
      ) : (
        <>
          {!hasAnyFinanceData && (
            <EmptyState
              title="Фінансових даних ще немає"
              description="Завершуйте записи та додавайте витрати, щоб бачити реальний прибуток."
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-3">
            <StatCard label="Доходи" value={formatMoney(stats.monthRevenue)} tone="emerald" />
            <StatCard label="Витрати" value={formatMoney(stats.monthExpenses)} tone="rose" />
            <StatCard label="Чистий прибуток" value={formatMoney(stats.monthNetProfit)} tone="amber" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
            <StatCard label="Дохід сьогодні" value={formatMoney(stats.todayRevenue)} tone="rose" />
            <StatCard label="Дохід за тиждень" value={formatMoney(stats.weekRevenue)} tone="amber" />
            <StatCard label="Завершені записи" value={stats.completedAppointmentsCount} tone="emerald" />
            <StatCard label="Усі записи" value={stats.totalAppointmentsCount} tone="stone" />
            <StatCard label="Моделі" value={stats.monthModelAppointmentsCount} tone="rose" />
            <StatCard label="Навчання" value={stats.monthTrainingAppointmentsCount} tone="amber" />
            <StatCard label="Послуги" value={stats.servicesCount} tone="sky" />
            <StatCard label="Витрати у списку" value={formatMoney(filteredExpensesTotal)} tone="stone" />
          </div>

          <Card>
            <SectionHeader
              title="Витрати"
              description="Список витрат за обраний місяць. Фільтр категорії впливає на список, а підсумок прибутку рахується за всіма витратами місяця."
            />

            {expenses.length === 0 ? (
              <EmptyState title="Витрат поки немає" description="Додайте першу витрату, щоб бачити чистий прибуток." />
            ) : (
              <div className="mt-6 space-y-3">
                {expenses.map((expense) => (
                  <article
                    key={expense.id}
                    className="min-w-0 overflow-hidden rounded-[1.5rem] border border-stone-100 bg-stone-50 p-4"
                  >
                    <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="min-w-0 break-words text-lg font-black tracking-tight text-stone-950">
                            {expense.title}
                          </h3>
                          <Badge tone="info">{expenseCategoryLabels[expense.category]}</Badge>
                        </div>
                        <p className="mt-2 text-sm font-medium text-stone-500">{formatDate(expense.expenseDate)}</p>
                        {expense.notes && <p className="mt-3 break-words text-sm leading-6 text-stone-600">{expense.notes}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
                        <p className="text-xl font-black text-stone-950">{formatMoney(expense.amount)}</p>
                        <Button type="button" variant="secondary" onClick={() => openEditForm(expense)} className="whitespace-nowrap">
                          Редагувати
                        </Button>
                        <Button type="button" variant="danger" onClick={() => deleteExpense(expense.id)} className="whitespace-nowrap">
                          Видалити
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionHeader title="Фінансова деталізація" description="Як BeautyManager рахує фінансовий результат." />
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm font-bold text-stone-950">Доходи</p>
                <p className="mt-2 text-sm leading-6 text-stone-500">
                  Дохід враховує лише завершені записи з правилами цін для клієнтів, моделей і навчання.
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-stone-950">Витрати</p>
                <p className="mt-2 text-sm leading-6 text-stone-500">
                  Витрати рахуються за датою витрати та завжди обмежені поточним робочим простором.
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-stone-950">Чистий прибуток</p>
                <p className="mt-2 text-sm leading-6 text-stone-500">
                  Чистий прибуток = дохід із завершених записів мінус витрати за місяць.
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </PageShell>
  );
}
