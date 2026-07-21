'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AuthLink,
  AuthShell,
  Field,
  FormAlert,
  PasswordInput,
  SubmitButton,
} from '../components/auth-ui';
import {
  passwordMismatchMessage,
  postAuth,
  requiredMessage,
  shortPasswordMessage,
} from '../auth-utils';

const invalidTokenMessage =
  'Посилання для відновлення пароля недійсне або застаріле.';
const successMessage =
  'Пароль успішно змінено. Тепер ви можете увійти до акаунта.';

type ResetErrors = Partial<Record<'password' | 'confirmPassword', string>>;
type ResetPasswordResponse = {
  message: string;
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordFallback() {
  return (
    <AuthShell
      title="Створення нового пароля"
      subtitle="Введіть новий пароль для вашого акаунта."
    >
      <div className="mt-8">
        <FormAlert tone="success">Завантаження...</FormAlert>
      </div>
    </AuthShell>
  );
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [form, setForm] = useState({
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<ResetErrors>({});
  const [result, setResult] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult('');

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || !token) {
      return;
    }

    try {
      setLoading(true);
      const data = await postAuth<ResetPasswordResponse>('reset-password', {
        token,
        password: form.password,
      });
      setSuccess(true);
      setResult(data.message || successMessage);
    } catch (error: unknown) {
      setResult(error instanceof Error ? error.message : invalidTokenMessage);
    } finally {
      setLoading(false);
    }
  }

  function validateForm() {
    const nextErrors: ResetErrors = {};

    if (!form.password) {
      nextErrors.password = requiredMessage;
    } else if (form.password.length < 8) {
      nextErrors.password = shortPasswordMessage;
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = requiredMessage;
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = passwordMismatchMessage;
    }

    return nextErrors;
  }

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
    }));
    setResult('');
  }

  if (!token) {
    return (
      <AuthShell
        title="Створення нового пароля"
        subtitle="Введіть новий пароль для вашого акаунта."
      >
        <div className="mt-8 space-y-5">
          <FormAlert>{invalidTokenMessage}</FormAlert>
          <p className="text-center text-sm font-medium text-stone-500">
            <AuthLink href="/forgot-password">Запросити нове посилання</AuthLink>
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Створення нового пароля"
      subtitle="Введіть новий пароль для вашого акаунта."
    >
      {success ? (
        <div className="mt-8 space-y-5">
          <FormAlert tone="success">{result || successMessage}</FormAlert>
          <p className="text-center text-sm font-medium text-stone-500">
            <AuthLink href="/login">Перейти до входу</AuthLink>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <Field
            htmlFor="password"
            label="Новий пароль"
            error={errors.password}
            required
          >
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="Щонайменше 8 символів"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              aria-invalid={Boolean(errors.password)}
              disabled={loading}
              required
              shown={showPassword}
              shownLabel="Показати пароль"
              hiddenLabel="Приховати пароль"
              onToggle={() => setShowPassword((current) => !current)}
            />
          </Field>

          <Field
            htmlFor="confirmPassword"
            label="Підтвердження пароля"
            error={errors.confirmPassword}
            required
          >
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Повторіть пароль"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              aria-invalid={Boolean(errors.confirmPassword)}
              disabled={loading}
              required
              shown={showConfirmPassword}
              shownLabel="Показати пароль"
              hiddenLabel="Приховати пароль"
              onToggle={() => setShowConfirmPassword((current) => !current)}
            />
          </Field>

          {result && <FormAlert>{result}</FormAlert>}

          <SubmitButton loading={loading} loadingLabel="Збереження...">
            Зберегти новий пароль
          </SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
