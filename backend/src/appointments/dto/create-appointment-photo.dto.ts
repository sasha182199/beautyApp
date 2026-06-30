import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PhotoType } from '../../generated/prisma/enums';

export class CreateAppointmentPhotoDto {
  @IsEnum(PhotoType)
  photoType: PhotoType;

  @IsString()
  @IsOptional()
  description?: string;
}
