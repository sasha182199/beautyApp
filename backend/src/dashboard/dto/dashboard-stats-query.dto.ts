import { IsDateString, IsOptional } from 'class-validator';

export class DashboardStatsQueryDto {
  @IsDateString()
  @IsOptional()
  from?: string;

  @IsDateString()
  @IsOptional()
  to?: string;
}
