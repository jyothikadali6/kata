import apiClient from './client';
import type { Booking } from '../types';

export const bookingsApi = {
  myBookings: (): Promise<Booking[]> =>
    apiClient.get('/bookings/me').then((r) => r.data),

  cancel: (bookingId: string): Promise<Booking> =>
    apiClient.post(`/bookings/${bookingId}/cancel`).then((r) => r.data),
};
