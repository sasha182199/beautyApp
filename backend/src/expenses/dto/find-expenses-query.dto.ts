import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { ExpenseCategory } from '../../generated/prisma/enums';

export class FindExpensesQueryDto {
  @IsDateString()
  @IsOptional()
  from?: string;

  @IsDateString()
  @IsOptional()
  to?: string;

  @IsEnum(ExpenseCategory)
  @IsOptional()
  category?: ExpenseCategory;
}
