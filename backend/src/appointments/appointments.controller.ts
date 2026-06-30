import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { CreateAppointmentPhotoDto } from './dto/create-appointment-photo.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { UpdateAppointmentPhotoDto } from './dto/update-appointment-photo.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

const appointmentUploadDirectory = join(
  process.cwd(),
  'uploads',
  'appointments',
);
const allowedAppointmentPhotoMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const appointmentPhotoExtensionByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

type AppointmentPhotoFile = {
  originalname: string;
  mimetype: string;
  filename: string;
};
type DestinationCallback = (error: Error | null, destination: string) => void;
type FilenameCallback = (error: Error | null, filename: string) => void;
type FileFilterCallback = (error: Error | null, acceptFile: boolean) => void;

@Controller('appointments')
@UseGuards(JwtAuthGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  create(
    @Body() dto: CreateAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.create(dto, user.salonId);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.appointmentsService.findAll(user.salonId);
  }

  @Get('today')
  findToday(@CurrentUser() user: AuthenticatedUser) {
    return this.appointmentsService.findToday(user.salonId);
  }

  @Get(':id/photos')
  findPhotos(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.appointmentsService.findPhotos(id, user.salonId);
  }

  @Post(':id/photos')
  @UseInterceptors(
    FileInterceptor('photo', {
      // multer's diskStorage type is unavailable without @types/multer in this project.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
      storage: diskStorage({
        destination: (
          _request: Request,
          _file: AppointmentPhotoFile,
          callback: DestinationCallback,
        ) => {
          if (!existsSync(appointmentUploadDirectory)) {
            mkdirSync(appointmentUploadDirectory, { recursive: true });
          }

          callback(null, appointmentUploadDirectory);
        },
        filename: (
          _request: Request,
          file: AppointmentPhotoFile,
          callback: FilenameCallback,
        ) => {
          const fallbackExtension = extname(file.originalname).toLowerCase();
          const extension =
            appointmentPhotoExtensionByMimeType[file.mimetype] ||
            fallbackExtension;
          callback(null, `${randomUUID()}${extension}`);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
      fileFilter: (
        _request: Request,
        file: AppointmentPhotoFile,
        callback: FileFilterCallback,
      ) => {
        if (!allowedAppointmentPhotoMimeTypes.has(file.mimetype)) {
          callback(
            new BadRequestException(
              'Only JPEG, PNG, and WebP images are allowed',
            ),
            false,
          );
          return;
        }

        callback(null, true);
      },
    }),
  )
  uploadPhoto(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAppointmentPhotoDto,
    @UploadedFile() file?: AppointmentPhotoFile,
  ) {
    if (!file) {
      throw new BadRequestException('Appointment photo is required');
    }

    return this.appointmentsService.createPhoto(id, user.salonId, {
      imageUrl: `/uploads/appointments/${file.filename}`,
      photoType: dto.photoType,
      description: dto.description,
    });
  }

  @Patch('photos/:photoId')
  updatePhoto(
    @Param('photoId') photoId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAppointmentPhotoDto,
  ) {
    return this.appointmentsService.updatePhoto(photoId, user.salonId, dto);
  }

  @Delete('photos/:photoId')
  removePhoto(
    @Param('photoId') photoId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.removePhoto(photoId, user.salonId);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.updateStatus(id, user.salonId, dto.status);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.update(id, user.salonId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.appointmentsService.remove(id, user.salonId);
  }
}
