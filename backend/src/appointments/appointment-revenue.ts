import { AppointmentType, PriceMode } from '../generated/prisma/enums';

export type RevenueAppointment = {
  type: AppointmentType;
  priceMode: PriceMode;
  customPrice: number | null;
  service: {
    price: number;
  };
};

export function calculateAppointmentRevenue(appointment: RevenueAppointment) {
  if (appointment.type === AppointmentType.TRAINING) {
    return appointment.customPrice ?? 0;
  }

  if (appointment.type === AppointmentType.MODEL) {
    if (appointment.priceMode === PriceMode.HALF) {
      return appointment.service.price / 2;
    }

    if (appointment.priceMode === PriceMode.FREE) {
      return 0;
    }

    if (appointment.priceMode === PriceMode.CUSTOM) {
      return appointment.customPrice ?? 0;
    }
  }

  return appointment.service.price;
}
