'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AuthLink,
  AuthShell,
  Field,
  FormAlert,
  PasswordInput,
  SubmitButton,
  TextInput,
} from '../components/auth-ui';
import {
  genericErrorMessage,
  invalidEmailMessage,
  isValidEmail,
  postAuth,
  requiredMessage,
} from '../auth-utils';

type AuthResponse = {
  accessToken: string;
  user: unknown;
  salon: unknown;
};

type LoginErrors = Partial<Record<'email' | 'password', string>>;

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult('');

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      const data = await postAuth<AuthResponse>('login', {
        email: form.email,
        password: form.password,
      });

      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('salon', JSON.stringify(data.salon));

      router.push('/dashboard');
    } catch (error: unknown) {
      setResult(error instanceof Error ? error.message : genericErrorMessage);
    } finally {
      setLoading(false);
    }
  }

  function validateForm() {
    const nextErrors: LoginErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = requiredMessage;
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = invalidEmailMessage;
    }

    if (!form.password) {
      nextErrors.password = requiredMessage;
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

  return (
    <AuthShell
      title="Вхід до акаунта"
      subtitle="Увійдіть, щоб керувати записами, клієнтами та фінансами"
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <Field
          htmlFor="email"
          label="Електронна пошта"
          error={errors.email}
          required
        >
          <TextInput
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            aria-invalid={Boolean(errors.email)}
            disabled={loading}
            required
          />
        </Field>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="password" className="block text-sm font-bold text-stone-700">
              Пароль <span className="text-rose-500">*</span>
            </label>
            <AuthLink href="/forgot-password">Забули пароль?</AuthLink>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Введіть пароль"
            value={form.password}
            onChange={(e) => updateField('password', e.target.value)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            aria-invalid={Boolean(errors.password)}
            disabled={loading}
            required
            shown={showPassword}
            shownLabel="Показати пароль"
            hiddenLabel="Приховати пароль"
            onToggle={() => setShowPassword((current) => !current)}
          />
          {errors.password && (
            <p id="password-error" className="mt-2 text-sm font-semibold text-red-600">
              {errors.password}
            </p>
          )}
        </div>

        {result && <FormAlert>{result}</FormAlert>}

        <SubmitButton loading={loading} loadingLabel="Вхід...">
          Увійти
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm font-medium text-stone-500">
        Ще не маєте акаунта? <AuthLink href="/register">Зареєструватися</AuthLink>
      </p>
    </AuthShell>
  );
}
