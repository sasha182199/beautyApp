import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

type SmtpOptions = {
  host: string;
  port: number;
  user?: string;
  password?: string;
  from: string;
};

type ResetEmailOptions = {
  to: string;
  firstName?: string | null;
  resetUrl: string;
};

const smtpConnectionTimeoutMs = 10_000;
const smtpGreetingTimeoutMs = 10_000;
const smtpSocketTimeoutMs = 15_000;
const smtpSendTimeoutMs = 15_000;

@Injectable()
export class MailService {
  constructor(private readonly configService: ConfigService) {}

  async sendPasswordResetEmail(options: ResetEmailOptions) {
    const subject = 'Відновлення пароля Beauty Manager';
    const greeting = options.firstName?.trim()
      ? `Вітаємо, ${options.firstName.trim()}!`
      : 'Вітаємо!';
    const text = [
      greeting,
      '',
      'Ми отримали запит на відновлення пароля. Перейдіть за посиланням нижче, щоб створити новий пароль.',
      'Посилання діє обмежений час. Якщо ви не надсилали цей запит, просто проігноруйте лист.',
      '',
      options.resetUrl,
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; color: #1c1917; line-height: 1.6;">
        <h1 style="font-size: 22px;">Відновлення пароля Beauty Manager</h1>
        <p>${escapeHtml(greeting)}</p>
        <p>Ми отримали запит на відновлення пароля. Натисніть кнопку або перейдіть за посиланням нижче, щоб створити новий пароль.</p>
        <p>Посилання діє обмежений час. Якщо ви не надсилали цей запит, просто проігноруйте лист.</p>
        <p>
          <a href="${escapeHtml(options.resetUrl)}" style="display: inline-block; border-radius: 14px; background: #1c1917; color: #ffffff; padding: 12px 18px; text-decoration: none; font-weight: 700;">
            Створити новий пароль
          </a>
        </p>
        <p style="font-size: 13px; color: #78716c;">${escapeHtml(options.resetUrl)}</p>
      </div>
    `;

    await this.sendMail({
      to: options.to,
      subject,
      text,
      html,
    });
  }

  private async sendMail(message: MailMessage) {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const from = this.configService.get<string>('SMTP_FROM')?.trim();

    if (!host || !from) {
      if (this.configService.get<string>('NODE_ENV') !== 'production') {
        console.info(
          '[password-reset:development] SMTP is not configured; password reset email was not sent.',
        );
      } else {
        console.warn(
          '[password-reset] SMTP is not configured; password reset email was not sent.',
        );
      }

      return;
    }

    const port = Number(this.configService.get<string>('SMTP_PORT') || '587');
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const password = this.configService.get<string>('SMTP_PASSWORD');

    await sendSmtpMailWithTimeout(
      {
        host,
        port,
        user,
        password,
        from,
      },
      message,
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function sendSmtpMailWithTimeout(
  options: SmtpOptions,
  message: MailMessage,
) {
  const transporter = nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: options.port === 465,
    auth:
      options.user && options.password
        ? {
            user: options.user,
            pass: options.password,
          }
        : undefined,
    connectionTimeout: smtpConnectionTimeoutMs,
    greetingTimeout: smtpGreetingTimeoutMs,
    socketTimeout: smtpSocketTimeoutMs,
  });

  try {
    await withTimeout(
      transporter.sendMail({
        from: options.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      smtpSendTimeoutMs,
      'SMTP send timeout',
    );
  } finally {
    transporter.close();
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });
}
