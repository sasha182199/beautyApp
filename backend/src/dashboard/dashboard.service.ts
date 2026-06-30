import { Injectable } from '@nestjs/common';
import { calculateAppointmentRevenue } from '../appointments/appointment-revenue';
import { AppointmentStatus, AppointmentType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardStatsQueryDto } from './dto/dashboard-stats-query.dto';

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfTomorrow() {
  const date = startOfToday();
  date.setDate(date.getDate() + 1);
  return date;
}

function startOfCurrentWeek() {
  const date = startOfToday();
  const day = date.getDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  return date;
}

function startOfNextWeek() {
  const date = startOfCurrentWeek();
  date.setDate(date.getDate() + 7);
  return date;
}

function startOfCurrentMonth() {
  const date = startOfToday();
  date.setDate(1);
  return date;
}

function startOfNextMonth() {
  const date = startOfCurrentMonth();
  date.setMonth(date.getMonth() + 1);
  return date;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(salonId: string, query: DashboardStatsQueryDto = {}) {
    const todayStart = startOfToday();
    const tomorrowStart = startOfTomorrow();
    const weekStart = startOfCurrentWeek();
    const nextWeekStart = startOfNextWeek();
    const monthStart = query.from
      ? new Date(query.from)
      : startOfCurrentMonth();
    const nextMonthStart = query.to ? new Date(query.to) : startOfNextMonth();
    const queryStart = weekStart < monthStart ? weekStart : monthStart;

    const [appointments, monthExpenses, statusCounts, servicesCount] =
      await Promise.all([
        this.prisma.appointment.findMany({
          where: {
            salonId,
            appointmentDate: {
              gte: queryStart,
              lt: nextMonthStart,
            },
          },
          select: {
            appointmentDate: true,
            status: true,
            type: true,
            priceMode: true,
            customPrice: true,
            service: {
              select: {
                price: true,
              },
            },
          },
        }),
        this.prisma.expense.findMany({
          where: {
            salonId,
            expenseDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          select: {
            amount: true,
          },
        }),
        this.prisma.appointment.groupBy({
          by: ['status'],
          where: {
            salonId,
          },
          _count: {
            _all: true,
          },
        }),
        this.prisma.service.count({
          where: {
            salonId,
          },
        }),
      ]);

    const isInRange = (date: Date, start: Date, end: Date) =>
      date >= start && date < end;
    const isCompleted = (status: AppointmentStatus) =>
      status === AppointmentStatus.COMPLETED;
    const revenueFor = (start: Date, end: Date) =>
      appointments
        .filter(
          (appointment) =>
            isCompleted(appointment.status) &&
            isInRange(appointment.appointmentDate, start, end),
        )
        .reduce(
          (total, appointment) =>
            total + calculateAppointmentRevenue(appointment),
          0,
        );
    const countByStatus = (status: AppointmentStatus) =>
      statusCounts.find((item) => item.status === status)?._count._all || 0;
    const monthAppointments = appointments.filter((appointment) =>
      isInRange(appointment.appointmentDate, monthStart, nextMonthStart),
    );
    const scheduledAppointmentsCount = countByStatus(
      AppointmentStatus.SCHEDULED,
    );
    const completedAppointmentsCount = countByStatus(
      AppointmentStatus.COMPLETED,
    );
    const cancelledAppointmentsCount = countByStatus(
      AppointmentStatus.CANCELLED,
    );
    const monthRevenue = revenueFor(monthStart, nextMonthStart);
    const monthExpensesTotal = monthExpenses.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    return {
      todayRevenue: revenueFor(todayStart, tomorrowStart),
      weekRevenue: revenueFor(weekStart, nextWeekStart),
      monthRevenue,
      monthExpenses: monthExpensesTotal,
      monthNetProfit: monthRevenue - monthExpensesTotal,
      todayAppointmentsCount: appointments.filter((appointment) =>
        isInRange(appointment.appointmentDate, todayStart, tomorrowStart),
      ).length,
      weekAppointmentsCount: appointments.filter((appointment) =>
        isInRange(appointment.appointmentDate, weekStart, nextWeekStart),
      ).length,
      monthAppointmentsCount: monthAppointments.length,
      monthModelAppointmentsCount: monthAppointments.filter(
        (appointment) => appointment.type === AppointmentType.MODEL,
      ).length,
      monthTrainingAppointmentsCount: monthAppointments.filter(
        (appointment) => appointment.type === AppointmentType.TRAINING,
      ).length,
      scheduledAppointmentsCount,
      completedAppointmentsCount,
      cancelledAppointmentsCount,
      totalAppointmentsCount:
        scheduledAppointmentsCount +
        completedAppointmentsCount +
        cancelledAppointmentsCount,
      servicesCount,
    };
  }
}
