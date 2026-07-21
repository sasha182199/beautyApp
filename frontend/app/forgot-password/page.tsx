'use client';

import { useState } from 'react';
import {
  AuthLink,
  AuthShell,
  Field,
  FormAlert,
  SubmitButton,
  TextInput,
} from '../components/auth-ui';
import {
  invalidEmailMessage,
  isValidEmail,
  postAuth,
  requiredMessage,
} from '../auth-utils';

const neutralSuccessMessage =
  'Якщо акаунт із такою електронною поштою існує, ми надіслали інструкції для відновлення пароля.';

type ForgotPasswordResponse = {
  message: string;
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setResult('');

    if (!email.trim()) {
      setError(requiredMessage);
      return;
    }

    if (!isValidEmail(email)) {
      setError(invalidEmailMessage);
      return;
    }

    try {
      setLoading(true);
      const data = await postAuth<ForgotPasswordResponse>('forgot-password', {
        email,
      });
      setResult(data.message || neutralSuccessMessage);
    } catch {
      setResult(neutralSuccessMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Відновлення пароля"
      subtitle="Вкажіть електронну пошту, яку ви використовували під час реєстрації. Ми надішлемо посилання для створення нового пароля."
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <Field
          htmlFor="email"
          label="Електронна пошта"
          error={error}
          required
        >
          <TextInput
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
              setResult('');
            }}
            aria-invalid={Boolean(error)}
            disabled={loading}
            required
          />
        </Field>

        {result && <FormAlert tone="success">{result}</FormAlert>}

        <SubmitButton loading={loading} loadingLabel="Надсилання...">
          Надіслати посилання
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm font-medium text-stone-500">
        <AuthLink href="/login">Повернутися до входу</AuthLink>
      </p>
    </AuthShell>
  );
}
