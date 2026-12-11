import apiClient from './client';
import type { Booking } from '../types';

export interface BookingAdmin extends Booking {
  username: string;
}

export const bookingsApi = {
  myBookings: (): Promise<Booking[]> =>
    apiClient.get('/bookings/me').then((r) => r.data),

  allBookings: (): Promise<BookingAdmin[]> =>
    apiClient.get('/bookings/all').then((r) => r.data),

  cancel: (bookingId: string): Promise<Booking> =>
    apiClient.post(`/bookings/${bookingId}/cancel`).then((r) => r.data),
};
