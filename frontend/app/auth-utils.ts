'use client';

export const requiredMessage = 'Заповніть це поле.';
export const invalidEmailMessage = 'Введіть коректну електронну пошту.';
export const shortPasswordMessage =
  'Пароль має містити щонайменше 8 символів.';
export const passwordMismatchMessage = 'Паролі не збігаються.';
export const invalidPhoneMessage = 'Введіть коректний номер телефону.';
export const networkErrorMessage =
  'Не вдалося підключитися до сервера. Спробуйте ще раз.';
export const genericErrorMessage = 'Сталася помилка. Спробуйте ще раз.';

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPhone(value: string) {
  return !value.trim() || /^[+()\d\s-]{7,20}$/.test(value.trim());
}

export async function postAuth<T>(
  path: string,
  body: Record<string, unknown>,
) {
  let response: Response;

  try {
    response = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(networkErrorMessage);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(getErrorMessage(data));
  }

  return data as T;
}

export function getErrorMessage(data: unknown) {
  if (!data || typeof data !== 'object') {
    return genericErrorMessage;
  }

  const message = (data as { message?: unknown }).message;
  const source = Array.isArray(message) ? message[0] : message;

  if (typeof source !== 'string') {
    return genericErrorMessage;
  }

  const mappedMessages: Record<string, string> = {
    'Invalid email or password':
      'Неправильна електронна пошта або пароль.',
    'User with this email already exists':
      'Користувач із такою електронною поштою вже існує.',
    'Unauthorized': 'Неправильна електронна пошта або пароль.',
    'Bad Request': genericErrorMessage,
  };

  return mappedMessages[source] ?? source;
}
