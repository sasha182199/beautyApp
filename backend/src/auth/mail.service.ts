import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Socket, connect as netConnect } from 'node:net';
import { TLSSocket, connect as tlsConnect } from 'node:tls';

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
          `[password-reset:development] SMTP is not configured. Reset URL for ${message.to}: ${extractResetUrl(
            message.text,
          )}`,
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

    await sendSmtpMail(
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

function extractResetUrl(text: string) {
  return text.split('\n').find((line) => line.startsWith('http')) ?? '';
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAddress(value: string) {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] ?? value).trim();
}

function encodeHeader(value: string) {
  if (/^[\x20-\x7e]*$/.test(value)) {
    return value;
  }

  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

function normalizeLines(value: string) {
  return value.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
}

async function sendSmtpMail(options: SmtpOptions, message: MailMessage) {
  let socket: Socket | TLSSocket =
    options.port === 465
      ? tlsConnect(options.port, options.host, { servername: options.host })
      : netConnect(options.port, options.host);

  await waitForReady(socket);
  await readResponse(socket);
  await sendCommand(socket, `EHLO ${options.host}`);

  if (options.port !== 465) {
    await sendCommand(socket, 'STARTTLS');
    socket = tlsConnect({ socket, servername: options.host });
    await waitForReady(socket);
    await sendCommand(socket, `EHLO ${options.host}`);
  }

  if (options.user && options.password) {
    const credentials = Buffer.from(
      `\u0000${options.user}\u0000${options.password}`,
    ).toString('base64');
    await sendCommand(socket, `AUTH PLAIN ${credentials}`);
  }

  await sendCommand(socket, `MAIL FROM:<${getAddress(options.from)}>`);
  await sendCommand(socket, `RCPT TO:<${message.to}>`);
  await sendCommand(socket, 'DATA', 354);

  const boundary = `beauty-manager-${Date.now().toString(36)}`;
  const payload = [
    `From: ${encodeHeader(options.from)}`,
    `To: ${message.to}`,
    `Subject: ${encodeHeader(message.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizeLines(message.text),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizeLines(message.html),
    `--${boundary}--`,
    '.',
  ].join('\r\n');

  await sendRaw(socket, payload);
  await readResponse(socket);
  await sendCommand(socket, 'QUIT');
  socket.end();
}

function waitForReady(socket: Socket | TLSSocket) {
  return new Promise<void>((resolve, reject) => {
    if (!socket.connecting && socket.readyState === 'open') {
      resolve();
      return;
    }

    socket.once('connect', resolve);
    socket.once('secureConnect', resolve);
    socket.once('error', reject);
  });
}

function readResponse(socket: Socket | TLSSocket) {
  return new Promise<string>((resolve, reject) => {
    let response = '';

    function cleanup() {
      socket.off('data', onData);
      socket.off('error', onError);
    }

    function onError(error: Error) {
      cleanup();
      reject(error);
    }

    function onData(chunk: Buffer) {
      response += chunk.toString('utf8');
      const lines = response.split(/\r?\n/).filter(Boolean);
      const lastLine = lines.at(-1);

      if (lastLine && /^\d{3} /.test(lastLine)) {
        cleanup();

        const status = Number(lastLine.slice(0, 3));
        if (status >= 400) {
          reject(new Error(`SMTP command failed with status ${status}`));
          return;
        }

        resolve(response);
      }
    }

    socket.on('data', onData);
    socket.once('error', onError);
  });
}

async function sendCommand(
  socket: Socket | TLSSocket,
  command: string,
  expectedStatus?: number,
) {
  await sendRaw(socket, `${command}\r\n`);
  const response = await readResponse(socket);
  const status = Number(response.trim().slice(0, 3));

  if (expectedStatus && !response.startsWith(String(expectedStatus))) {
    throw new Error(`SMTP command failed with status ${status}`);
  }

  return response;
}

function sendRaw(socket: Socket | TLSSocket, value: string) {
  return new Promise<void>((resolve, reject) => {
    socket.write(value, (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}
