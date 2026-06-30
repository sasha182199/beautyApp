import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import {
  AppointmentStatus,
  AppointmentType,
  PhotoType,
  PriceMode,
  UserRole,
} from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentPhotoDto } from './dto/update-appointment-photo.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAppointmentDto, salonId: string) {
    const service = await this.prisma.service.findFirst({
      where: {
        id: dto.serviceId,
        salonId,
      },
      select: {
        id: true,
      },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    if (dto.masterId) {
      await this.ensureMasterBelongsToSalon(dto.masterId, salonId);
    }

    const appointmentType = dto.type || AppointmentType.CLIENT;
    const priceMode = this.resolvePriceMode(appointmentType, dto.priceMode);
    const customPrice = this.resolveCustomPrice(
      appointmentType,
      priceMode,
      dto.customPrice,
    );
    const trainingTitle = dto.trainingTitle?.trim() || null;

    if (appointmentType === AppointmentType.TRAINING && !trainingTitle) {
      throw new BadRequestException('Training title is required');
    }

    const client = await this.resolveAppointmentClient(dto, salonId);
    const clientName = client
      ? `${client.firstName} ${client.lastName}`.trim()
      : appointmentType === AppointmentType.TRAINING
        ? trainingTitle
        : dto.clientName?.trim();
    const clientPhone = client ? client.phone : dto.clientPhone?.trim() || null;

    if (
      appointmentType !== AppointmentType.TRAINING &&
      (!clientName || !clientPhone)
    ) {
      throw new BadRequestException('Client name and phone are required');
    }

    return this.prisma.appointment.create({
      data: {
        clientName,
        clientPhone,
        appointmentDate: new Date(dto.appointmentDate),
        notes: dto.notes,
        workNotes: dto.workNotes?.trim() || null,
        serviceId: dto.serviceId,
        clientId: client?.id,
        masterId: dto.masterId,
        type: appointmentType,
        priceMode,
        customPrice,
        trainingTitle,
        salonId,
      },
      include: {
        client: true,
        service: true,
        master: true,
        photos: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  findAll(salonId: string) {
    return this.prisma.appointment.findMany({
      where: {
        salonId,
      },
      include: {
        client: true,
        service: true,
        master: true,
        photos: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        appointmentDate: 'asc',
      },
    });
  }

  findToday(salonId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return this.prisma.appointment.findMany({
      where: {
        salonId,
        appointmentDate: {
          gte: start,
          lt: end,
        },
      },
      include: {
        client: true,
        service: true,
        master: true,
        photos: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        appointmentDate: 'asc',
      },
    });
  }

  async updateStatus(id: string, salonId: string, status: AppointmentStatus) {
    const appointment = await this.prisma.appointment.findFirst({
      where: {
        id,
        salonId,
      },
      select: {
        id: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return this.prisma.appointment.update({
      where: {
        id,
      },
      data: {
        status,
      },
      include: {
        client: true,
        service: true,
        master: true,
        photos: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  async update(id: string, salonId: string, dto: UpdateAppointmentDto) {
    const appointment = await this.prisma.appointment.findFirst({
      where: {
        id,
        salonId,
      },
      select: {
        id: true,
        clientId: true,
        clientName: true,
        clientPhone: true,
        type: true,
        priceMode: true,
        trainingTitle: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (dto.serviceId) {
      const service = await this.prisma.service.findFirst({
        where: {
          id: dto.serviceId,
          salonId,
        },
        select: {
          id: true,
        },
      });

      if (!service) {
        throw new NotFoundException('Service not found');
      }
    }

    if (dto.masterId) {
      await this.ensureMasterBelongsToSalon(dto.masterId, salonId);
    }

    const appointmentType = dto.type || appointment.type;
    const priceMode =
      dto.priceMode === undefined
        ? undefined
        : this.resolvePriceMode(appointmentType, dto.priceMode);
    const customPrice =
      dto.customPrice === undefined
        ? undefined
        : this.resolveCustomPrice(
            appointmentType,
            priceMode || appointment.priceMode,
            dto.customPrice,
          );
    const trainingTitle =
      dto.trainingTitle === undefined
        ? undefined
        : dto.trainingTitle?.trim() || null;

    if (
      appointmentType === AppointmentType.TRAINING &&
      trainingTitle === null
    ) {
      throw new BadRequestException('Training title is required');
    }

    let clientUpdate:
      | {
          clientId?: string | null;
          clientName?: string | null;
          clientPhone?: string | null;
        }
      | undefined;

    if (dto.clientId !== undefined) {
      if (dto.clientId) {
        const client = await this.prisma.client.findFirst({
          where: {
            id: dto.clientId,
            salonId,
          },
        });

        if (!client) {
          throw new NotFoundException('Client not found');
        }

        clientUpdate = {
          clientId: client.id,
          clientName: `${client.firstName} ${client.lastName}`.trim(),
          clientPhone: client.phone,
        };
      } else {
        const clientName = dto.clientName?.trim();
        const clientPhone = dto.clientPhone?.trim() || null;

        if (
          appointmentType !== AppointmentType.TRAINING &&
          (!clientName || !clientPhone)
        ) {
          throw new BadRequestException('Client name and phone are required');
        }

        clientUpdate = {
          clientId: null,
          clientName:
            appointmentType === AppointmentType.TRAINING
              ? trainingTitle || clientName || appointment.clientName
              : clientName,
          clientPhone,
        };
      }
    } else if (
      !appointment.clientId &&
      (dto.clientName !== undefined || dto.clientPhone !== undefined)
    ) {
      const clientName = dto.clientName?.trim() || appointment.clientName;
      const clientPhone = dto.clientPhone?.trim() || appointment.clientPhone;

      if (
        appointmentType !== AppointmentType.TRAINING &&
        (!clientName || !clientPhone)
      ) {
        throw new BadRequestException('Client name and phone are required');
      }

      clientUpdate = {
        clientName,
        clientPhone,
      };
    }

    return this.prisma.appointment.update({
      where: {
        id,
      },
      data: {
        ...clientUpdate,
        appointmentDate: dto.appointmentDate
          ? new Date(dto.appointmentDate)
          : undefined,
        notes: dto.notes === undefined ? undefined : dto.notes?.trim() || null,
        workNotes:
          dto.workNotes === undefined
            ? undefined
            : dto.workNotes?.trim() || null,
        serviceId: dto.serviceId,
        masterId: dto.masterId === undefined ? undefined : dto.masterId,
        type: dto.type,
        priceMode,
        customPrice,
        trainingTitle,
        status: dto.status,
      },
      include: {
        client: true,
        service: true,
        master: true,
        photos: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  async findPhotos(appointmentId: string, salonId: string) {
    await this.ensureAppointmentBelongsToSalon(appointmentId, salonId);

    return this.prisma.appointmentPhoto.findMany({
      where: {
        appointmentId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async createPhoto(
    appointmentId: string,
    salonId: string,
    photo: { imageUrl: string; photoType: PhotoType; description?: string },
  ) {
    await this.ensureAppointmentBelongsToSalon(appointmentId, salonId);

    return this.prisma.appointmentPhoto.create({
      data: {
        appointmentId,
        imageUrl: photo.imageUrl,
        photoType: photo.photoType,
        description: photo.description?.trim() || null,
      },
    });
  }

  async updatePhoto(
    photoId: string,
    salonId: string,
    dto: UpdateAppointmentPhotoDto,
  ) {
    const photo = await this.prisma.appointmentPhoto.findFirst({
      where: {
        id: photoId,
        appointment: {
          salonId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!photo) {
      throw new NotFoundException('Appointment photo not found');
    }

    return this.prisma.appointmentPhoto.update({
      where: {
        id: photo.id,
      },
      data: {
        description:
          dto.description === undefined
            ? undefined
            : dto.description?.trim() || null,
      },
    });
  }

  async removePhoto(photoId: string, salonId: string) {
    const photo = await this.prisma.appointmentPhoto.findFirst({
      where: {
        id: photoId,
        appointment: {
          salonId,
        },
      },
      select: {
        id: true,
        imageUrl: true,
      },
    });

    if (!photo) {
      throw new NotFoundException('Appointment photo not found');
    }

    await this.prisma.appointmentPhoto.delete({
      where: {
        id: photo.id,
      },
    });

    await unlink(
      join(process.cwd(), 'uploads', 'appointments', basename(photo.imageUrl)),
    ).catch(() => undefined);

    return { deleted: true };
  }

  async remove(id: string, salonId: string) {
    const result = await this.prisma.appointment.deleteMany({
      where: {
        id,
        salonId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Appointment not found');
    }

    return { deleted: true };
  }

  private async resolveAppointmentClient(
    dto: CreateAppointmentDto,
    salonId: string,
  ) {
    if (dto.clientId && dto.newClient) {
      throw new BadRequestException(
        'Use either an existing client or a new client, not both',
      );
    }

    if (dto.clientId) {
      const client = await this.prisma.client.findFirst({
        where: {
          id: dto.clientId,
          salonId,
        },
      });

      if (!client) {
        throw new NotFoundException('Client not found');
      }

      return client;
    }

    if (!dto.newClient) {
      return null;
    }

    const existingClient = await this.prisma.client.findFirst({
      where: {
        salonId,
        phone: dto.newClient.phone.trim(),
      },
      select: {
        id: true,
      },
    });

    if (existingClient) {
      throw new ConflictException('Client with this phone already exists');
    }

    return this.prisma.client.create({
      data: {
        firstName: dto.newClient.firstName.trim(),
        lastName: dto.newClient.lastName.trim(),
        phone: dto.newClient.phone.trim(),
        notes: dto.newClient.notes?.trim() || null,
        salonId,
      },
    });
  }

  private async ensureMasterBelongsToSalon(masterId: string, salonId: string) {
    const master = await this.prisma.user.findFirst({
      where: {
        id: masterId,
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

  private async ensureAppointmentBelongsToSalon(
    appointmentId: string,
    salonId: string,
  ) {
    const appointment = await this.prisma.appointment.findFirst({
      where: {
        id: appointmentId,
        salonId,
      },
      select: {
        id: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }
  }

  private resolvePriceMode(type: AppointmentType, priceMode?: PriceMode) {
    if (type === AppointmentType.CLIENT) {
      return PriceMode.FULL;
    }

    if (type === AppointmentType.TRAINING) {
      return priceMode || PriceMode.CUSTOM;
    }

    return priceMode || PriceMode.FULL;
  }

  private resolveCustomPrice(
    type: AppointmentType,
    priceMode: PriceMode,
    customPrice?: number | null,
  ) {
    if (type === AppointmentType.TRAINING) {
      return customPrice ?? null;
    }

    if (priceMode === PriceMode.CUSTOM) {
      if (customPrice === undefined || customPrice === null) {
        throw new BadRequestException('Custom price is required');
      }

      return customPrice;
    }

    return null;
  }
}
