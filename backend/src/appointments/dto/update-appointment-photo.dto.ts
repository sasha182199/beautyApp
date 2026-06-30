import { IsOptional, IsString } from 'class-validator';

export class UpdateAppointmentPhotoDto {
  @IsString()
  @IsOptional()
  description?: string | null;
}
