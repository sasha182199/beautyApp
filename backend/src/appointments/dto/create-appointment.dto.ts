import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { AppointmentType, PriceMode } from '../../generated/prisma/enums';
import { CreateAppointmentClientDto } from './create-appointment-client.dto';

export class CreateAppointmentDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  clientName?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  clientPhone?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  clientId?: string;

  @ValidateNested()
  @Type(() => CreateAppointmentClientDto)
  @IsOptional()
  newClient?: CreateAppointmentClientDto;

  @IsDateString()
  appointmentDate: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  workNotes?: string;

  @IsString()
  @IsNotEmpty()
  serviceId: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  masterId?: string;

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
  customPrice?: number;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  trainingTitle?: string;
}
