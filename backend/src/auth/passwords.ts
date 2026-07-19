import { timingSafeEqual } from 'crypto';
import * as bcrypt from 'bcrypt';

const BCRYPT_SALT_ROUNDS = 10;
const BCRYPT_HASH_PATTERN =
  /^\$2[aby]\$(0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$/;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

function isBcryptHash(value: string) {
  return BCRYPT_HASH_PATTERN.test(value);
}

function looksLikeHash(value: string) {
  return value.startsWith('$');
}

function safeEquals(first: string, second: string) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);

  if (firstBuffer.length !== secondBuffer.length) {
    timingSafeEqual(firstBuffer, firstBuffer);
    return false;
  }

  return timingSafeEqual(firstBuffer, secondBuffer);
}

export async function verifyStoredPassword(
  submittedPassword: string,
  storedPassword: string,
) {
  if (isBcryptHash(storedPassword)) {
    return {
      isValid: await bcrypt.compare(submittedPassword, storedPassword),
      needsHashUpgrade: false,
    };
  }

  if (looksLikeHash(storedPassword)) {
    return {
      isValid: false,
      needsHashUpgrade: false,
    };
  }

  // Temporary compatibility for legacy rows that stored plain-text passwords.
  return {
    isValid: safeEquals(submittedPassword, storedPassword),
    needsHashUpgrade: true,
  };
}
