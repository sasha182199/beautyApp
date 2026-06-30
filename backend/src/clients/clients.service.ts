import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { calculateAppointmentRevenue } from '../appointments/appointment-revenue';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(salonId: string) {
    return this.prisma.client.findMany({
      where: {
        salonId,
      },
      orderBy: [
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string, salonId: string) {
    const client = await this.prisma.client.findFirst({
      where: {
        id,
        salonId,
      },
      include: {
        appointments: {
          include: {
            service: true,
            master: true,
            photos: {
              orderBy: {
                createdAt: 'desc',
              },
            },
          },
          orderBy: {
            appointmentDate: 'desc',
          },
        },
      },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    const completedAppointments = client.appointments.filter(
      (appointment) => appointment.status === 'COMPLETED',
    );
    const appointmentDates = client.appointments.map(
      (appointment) => appointment.appointmentDate,
    );
    const totalSpent = completedAppointments.reduce(
      (total, appointment) => total + calculateAppointmentRevenue(appointment),
      0,
    );

    return {
      ...client,
      totalVisits: client.appointments.length,
      totalCompletedVisits: completedAppointments.length,
      totalSpent,
      totalRevenue: totalSpent,
      firstVisitDate:
        appointmentDates.length > 0
          ? new Date(
              Math.min(...appointmentDates.map((date) => date.getTime())),
            )
          : null,
      lastVisitDate:
        appointmentDates.length > 0
          ? new Date(
              Math.max(...appointmentDates.map((date) => date.getTime())),
            )
          : null,
    };
  }

  async create(dto: CreateClientDto, salonId: string) {
    await this.ensurePhoneIsAvailable(dto.phone, salonId);

    return this.prisma.client.create({
      data: {
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        phone: dto.phone.trim(),
        notes: dto.notes?.trim() || null,
        salonId,
      },
    });
  }

  async update(id: string, dto: UpdateClientDto, salonId: string) {
    await this.findOne(id, salonId);

    if (dto.phone) {
      await this.ensurePhoneIsAvailable(dto.phone, salonId, id);
    }

    return this.prisma.client.update({
      where: {
        id,
      },
      data: {
        firstName: dto.firstName?.trim(),
        lastName: dto.lastName?.trim(),
        phone: dto.phone?.trim(),
        notes: dto.notes === undefined ? undefined : dto.notes.trim() || null,
      },
    });
  }

  async remove(id: string, salonId: string) {
    const result = await this.prisma.client.deleteMany({
      where: {
        id,
        salonId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Client not found');
    }

    return { deleted: true };
  }

  private async ensurePhoneIsAvailable(
    phone: string,
    salonId: string,
    excludedClientId?: string,
  ) {
    const existingClient = await this.prisma.client.findFirst({
      where: {
        salonId,
        phone: phone.trim(),
        ...(excludedClientId
          ? {
              NOT: {
                id: excludedClientId,
              },
            }
          : {}),
      },
      select: {
        id: true,
      },
    });

    if (existingClient) {
      throw new ConflictException('Client with this phone already exists');
    }
  }
}
