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
  invalidPhoneMessage,
  isValidEmail,
  isValidPhone,
  passwordMismatchMessage,
  postAuth,
  requiredMessage,
  shortPasswordMessage,
} from '../auth-utils';

type AuthResponse = {
  accessToken: string;
  user: unknown;
  salon: unknown;
};

type RegisterForm = {
  firstName: string;
  salonName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
};

type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<RegisterForm>({
    firstName: '',
    salonName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

      const data = await postAuth<AuthResponse>('register', {
        firstName: form.firstName,
        salonName: form.salonName,
        email: form.email,
        phone: form.phone || undefined,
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
    const nextErrors: RegisterErrors = {};

    if (!form.firstName.trim()) {
      nextErrors.firstName = requiredMessage;
    }

    if (!form.salonName.trim()) {
      nextErrors.salonName = requiredMessage;
    }

    if (!form.email.trim()) {
      nextErrors.email = requiredMessage;
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = invalidEmailMessage;
    }

    if (!isValidPhone(form.phone)) {
      nextErrors.phone = invalidPhoneMessage;
    }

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

  function updateField(key: keyof RegisterForm, value: string) {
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
      title="Створення акаунта"
      subtitle="Зареєструйтеся, щоб розпочати роботу з Beauty Manager"
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <Field
          htmlFor="firstName"
          label="Ваше ім’я"
          error={errors.firstName}
          required
        >
          <TextInput
            id="firstName"
            name="firstName"
            type="text"
            autoComplete="given-name"
            placeholder="Олена"
            value={form.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
            aria-invalid={Boolean(errors.firstName)}
            disabled={loading}
            required
          />
        </Field>

        <Field
          htmlFor="salonName"
          label="Назва салону"
          error={errors.salonName}
          required
        >
          <TextInput
            id="salonName"
            name="salonName"
            type="text"
            autoComplete="organization"
            placeholder="Studio Glow"
            value={form.salonName}
            onChange={(e) => updateField('salonName', e.target.value)}
            aria-invalid={Boolean(errors.salonName)}
            disabled={loading}
            required
          />
        </Field>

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
            aria-invalid={Boolean(errors.email)}
            disabled={loading}
            required
          />
        </Field>

        <Field htmlFor="phone" label="Номер телефону" error={errors.phone}>
          <TextInput
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+380 67 123 45 67"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            disabled={loading}
          />
        </Field>

        <Field
          htmlFor="password"
          label="Пароль"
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

        <SubmitButton
          loading={loading}
          loadingLabel="Створення акаунта..."
        >
          Створити акаунт
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm font-medium text-stone-500">
        Вже маєте акаунт? <AuthLink href="/login">Увійти</AuthLink>
      </p>
    </AuthShell>
  );
}
