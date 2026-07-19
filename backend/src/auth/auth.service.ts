import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  hashPassword,
  normalizeEmail,
  verifyStoredPassword,
} from './passwords';

const invalidCredentialsMessage = 'Invalid email or password';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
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
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password);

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
}
