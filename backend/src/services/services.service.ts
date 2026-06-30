import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateServiceDto, salonId: string) {
    return this.prisma.service.create({
      data: {
        name: dto.name,
        price: dto.price,
        duration: dto.duration,
        salonId,
      },
    });
  }

  findAll(salonId: string) {
    return this.prisma.service.findMany({
      where: {
        salonId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async remove(id: string, salonId: string) {
    const result = await this.prisma.service.deleteMany({
      where: {
        id,
        salonId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Service not found');
    }

    return { deleted: true };
  }
}
