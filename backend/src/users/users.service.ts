import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { calculateAppointmentRevenue } from '../appointments/appointment-revenue';
import { hashPassword, normalizeEmail } from '../auth/passwords';
import { AppointmentStatus, UserRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateMasterDto } from './dto/create-master.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { UpdateMasterDto } from './dto/update-master.dto';

function cleanOptional(value: string | undefined) {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(currentUser: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: currentUser.userId,
      },
      include: {
        salon: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const stats = await this.getProfileStats(user.salonId);

    return {
      user: this.toPublicUser(user),
      salon: user.salon,
      stats,
    };
  }

  async updateMe(currentUser: AuthenticatedUser, dto: UpdateCurrentUserDto) {
    const user = await this.prisma.user.update({
      where: {
        id: currentUser.userId,
      },
      data: {
        firstName: cleanOptional(dto.firstName),
        lastName: cleanOptional(dto.lastName),
        phone: cleanOptional(dto.phone),
      },
      include: {
        salon: true,
      },
    });

    const stats = await this.getProfileStats(user.salonId);

    return {
      user: this.toPublicUser(user),
      salon: user.salon,
      stats,
    };
  }

  async updateAvatar(currentUser: AuthenticatedUser, avatarUrl: string) {
    const user = await this.prisma.user.update({
      where: {
        id: currentUser.userId,
      },
      data: {
        avatarUrl,
      },
      include: {
        salon: true,
      },
    });

    const stats = await this.getProfileStats(user.salonId);

    return {
      user: this.toPublicUser(user),
      salon: user.salon,
      stats,
    };
  }

  findMasters(currentUser: AuthenticatedUser) {
    return this.prisma.user.findMany({
      where: {
        salonId: currentUser.salonId,
        role: UserRole.MASTER,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        role: true,
      },
      orderBy: [
        {
          firstName: 'asc',
        },
        {
          lastName: 'asc',
        },
      ],
    });
  }

  async createMaster(currentUser: AuthenticatedUser, dto: CreateMasterDto) {
    const email = normalizeEmail(dto.email);

    await this.ensureEmailIsAvailable(email);

    const passwordHash = await hashPassword(dto.password);

    return this.prisma.user.create({
      data: {
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        phone: dto.phone.trim(),
        email,
        passwordHash,
        role: UserRole.MASTER,
        salonId: currentUser.salonId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        role: true,
      },
    });
  }

  async updateMaster(
    currentUser: AuthenticatedUser,
    id: string,
    dto: UpdateMasterDto,
  ) {
    await this.ensureMasterBelongsToSalon(id, currentUser.salonId);

    if (dto.email) {
      await this.ensureEmailIsAvailable(normalizeEmail(dto.email), id);
    }

    return this.prisma.user.update({
      where: {
        id,
      },
      data: {
        firstName: dto.firstName?.trim(),
        lastName: dto.lastName?.trim(),
        phone: dto.phone?.trim(),
        email: dto.email ? normalizeEmail(dto.email) : undefined,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        role: true,
      },
    });
  }

  async removeMaster(currentUser: AuthenticatedUser, id: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id,
        salonId: currentUser.salonId,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Master not found');
    }

    if (user.role === UserRole.OWNER) {
      throw new ForbiddenException('Owner cannot be deleted');
    }

    if (user.role !== UserRole.MASTER) {
      throw new ForbiddenException(
        'Only masters can be deleted from this endpoint',
      );
    }

    await this.prisma.user.delete({
      where: {
        id,
      },
    });

    return { deleted: true };
  }

  private async getProfileStats(salonId: string) {
    const [
      totalClients,
      totalAppointments,
      completedAppointments,
      completedForRevenue,
    ] = await Promise.all([
      this.prisma.client.count({
        where: {
          salonId,
        },
      }),
      this.prisma.appointment.count({
        where: {
          salonId,
        },
      }),
      this.prisma.appointment.count({
        where: {
          salonId,
          status: AppointmentStatus.COMPLETED,
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          salonId,
          status: AppointmentStatus.COMPLETED,
        },
        select: {
          type: true,
          priceMode: true,
          customPrice: true,
          service: {
            select: {
              price: true,
            },
          },
        },
      }),
    ]);

    return {
      totalClients,
      totalAppointments,
      completedAppointments,
      totalRevenue: completedForRevenue.reduce(
        (total, appointment) =>
          total + calculateAppointmentRevenue(appointment),
        0,
      ),
    };
  }

  private toPublicUser(user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
    avatarUrl: string | null;
    role: string;
    salonId: string;
  }) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role,
      salonId: user.salonId,
    };
  }

  private async ensureEmailIsAvailable(email: string, excludedUserId?: string) {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizeEmail(email),
          mode: 'insensitive',
        },
        ...(excludedUserId
          ? {
              NOT: {
                id: excludedUserId,
              },
            }
          : {}),
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }
  }

  private async ensureMasterBelongsToSalon(id: string, salonId: string) {
    const master = await this.prisma.user.findFirst({
      where: {
        id,
        salonId,
        role: UserRole.MASTER,
      },
      select: {
        id: true,
      },
    });

    if (!master) {
      throw new NotFoundException('Master not found');
    }
  }
}
