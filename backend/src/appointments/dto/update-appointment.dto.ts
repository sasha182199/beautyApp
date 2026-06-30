import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AppointmentStatus,
  AppointmentType,
  PriceMode,
} from '../../generated/prisma/enums';

export class UpdateAppointmentDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  clientName?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  clientPhone?: string;

  @IsString()
  @IsOptional()
  clientId?: string | null;

  @IsDateString()
  @IsOptional()
  appointmentDate?: string;

  @IsString()
  @IsOptional()
  notes?: string | null;

  @IsString()
  @IsOptional()
  workNotes?: string | null;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  serviceId?: string;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus;

  @IsString()
  @IsOptional()
  masterId?: string | null;

  @IsEnum(AppointmentType)
  @IsOptional()
  type?: AppointmentType;

  @IsEnum(PriceMode)
  @IsOptional()
  priceMode?: PriceMode;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  customPrice?: number | null;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  trainingTitle?: string | null;
}
