import {
  ConflictException,
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { UserRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from './mail.service';
import {
  hashPassword,
  normalizeEmail,
  verifyStoredPassword,
} from './passwords';

const invalidCredentialsMessage = 'Неправильна електронна пошта або пароль.';
const duplicateEmailMessage =
  'Користувач із такою електронною поштою вже існує.';
const passwordResetSuccessMessage =
  'Якщо акаунт із такою електронною поштою існує, ми надіслали інструкції для відновлення пароля.';
const invalidResetTokenMessage =
  'Посилання для відновлення пароля недійсне або застаріле.';
const passwordResetTokenLifetimeMs = 60 * 60 * 1000;
const forgotPasswordThrottleMs = 60 * 1000;

@Injectable()
export class AuthService {
  private readonly forgotPasswordAttempts = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = normalizeEmail(dto.email);
    const existingUser = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });

    if (existingUser) {
      throw new ConflictException(duplicateEmailMessage);
    }

    const passwordHash = await hashPassword(dto.password);
    const phone = dto.phone?.trim() || null;

    const result = await this.prisma.$transaction(async (tx) => {
      const salon = await tx.salon.create({
        data: {
          name: dto.salonName.trim(),
        },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          phone,
          role: UserRole.OWNER,
          salonId: salon.id,
        },
      });

      return {
        salon,
        user,
      };
    });

    const token = await this.jwtService.signAsync({
      sub: result.user.id,
      email: result.user.email,
      role: result.user.role,
      salonId: result.user.salonId,
    });

    return {
      accessToken: token,
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        phone: result.user.phone,
        avatarUrl: result.user.avatarUrl,
        role: result.user.role,
        salonId: result.user.salonId,
      },
      salon: result.salon,
    };
  }
  async login(dto: LoginDto) {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
      include: {
        salon: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(invalidCredentialsMessage);
    }

    const passwordVerification = await verifyStoredPassword(
      dto.password,
      user.passwordHash,
    );

    if (!passwordVerification.isValid) {
      throw new UnauthorizedException(invalidCredentialsMessage);
    }

    if (passwordVerification.needsHashUpgrade) {
      await this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          passwordHash: await hashPassword(dto.password),
        },
      });
    }

    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      salonId: user.salonId,
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role,
        salonId: user.salonId,
      },
      salon: user.salon,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = normalizeEmail(dto.email);

    if (!this.canProcessForgotPassword(email)) {
      return {
        message: passwordResetSuccessMessage,
      };
    }

    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
      },
    });

    if (!user) {
      return {
        message: passwordResetSuccessMessage,
      };
    }

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = hashResetToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + passwordResetTokenLifetimeMs);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    const resetUrl = this.buildPasswordResetUrl(rawToken);

    try {
      await this.mailService.sendPasswordResetEmail({
        to: user.email,
        firstName: user.firstName,
        resetUrl,
      });
    } catch (error) {
      console.error(
        '[password-reset] Failed to send reset email:',
        error instanceof Error ? error.message : 'Unknown SMTP error',
      );
    }

    return {
      message: passwordResetSuccessMessage,
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = hashResetToken(dto.token);
    const now = new Date();
    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!resetToken) {
      throw new BadRequestException(invalidResetTokenMessage);
    }

    const passwordHash = await hashPassword(dto.password);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: resetToken.userId,
        },
        data: {
          passwordHash,
        },
      });

      await tx.passwordResetToken.update({
        where: {
          id: resetToken.id,
        },
        data: {
          usedAt: now,
        },
      });

      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
          id: {
            not: resetToken.id,
          },
        },
        data: {
          usedAt: now,
        },
      });
    });

    return {
      message: 'Пароль успішно змінено. Тепер ви можете увійти до акаунта.',
    };
  }

  private canProcessForgotPassword(email: string) {
    const now = Date.now();
    const previousAttempt = this.forgotPasswordAttempts.get(email);

    for (const [key, timestamp] of this.forgotPasswordAttempts) {
      if (now - timestamp > forgotPasswordThrottleMs) {
        this.forgotPasswordAttempts.delete(key);
      }
    }

    if (previousAttempt && now - previousAttempt < forgotPasswordThrottleMs) {
      return false;
    }

    this.forgotPasswordAttempts.set(email, now);
    return true;
  }

  private buildPasswordResetUrl(rawToken: string) {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL')?.trim() ||
      'http://localhost:3000';
    const url = new URL('/reset-password', frontendUrl);
    url.searchParams.set('token', rawToken);

    return url.toString();
  }
}

function hashResetToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
