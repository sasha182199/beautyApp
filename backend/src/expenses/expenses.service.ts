import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { FindExpensesQueryDto } from './dto/find-expenses-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(salonId: string, query: FindExpensesQueryDto) {
    return this.prisma.expense.findMany({
      where: {
        salonId,
        category: query.category,
        expenseDate: {
          gte: query.from ? new Date(query.from) : undefined,
          lte: query.to ? new Date(query.to) : undefined,
        },
      },
      orderBy: {
        expenseDate: 'desc',
      },
    });
  }

  create(salonId: string, dto: CreateExpenseDto) {
    return this.prisma.expense.create({
      data: {
        title: dto.title.trim(),
        amount: dto.amount,
        category: dto.category,
        expenseDate: new Date(dto.expenseDate),
        notes: dto.notes?.trim() || null,
        salonId,
      },
    });
  }

  async update(id: string, salonId: string, dto: UpdateExpenseDto) {
    await this.ensureExpenseBelongsToSalon(id, salonId);

    return this.prisma.expense.update({
      where: {
        id,
      },
      data: {
        title: dto.title?.trim(),
        amount: dto.amount,
        category: dto.category,
        expenseDate: dto.expenseDate ? new Date(dto.expenseDate) : undefined,
        notes: dto.notes === undefined ? undefined : dto.notes?.trim() || null,
      },
    });
  }

  async remove(id: string, salonId: string) {
    const result = await this.prisma.expense.deleteMany({
      where: {
        id,
        salonId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Expense not found');
    }

    return { deleted: true };
  }

  private async ensureExpenseBelongsToSalon(id: string, salonId: string) {
    const expense = await this.prisma.expense.findFirst({
      where: {
        id,
        salonId,
      },
      select: {
        id: true,
      },
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
  }
}
