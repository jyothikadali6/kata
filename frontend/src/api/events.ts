import apiClient from './client';
import type { Event } from '../types';

export interface EventCreatePayload {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: number;
  seats_available: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  price_min?: number;
  price_max?: number;
}

export const eventsApi = {
  list: (): Promise<Event[]> =>
    apiClient.get('/events').then((r) => r.data),

  search: (params: EventSearchParams): Promise<Event[]> =>
    apiClient.get('/events/search', { params }).then((r) => r.data),

  create: (payload: EventCreatePayload): Promise<Event> =>
    apiClient.post('/events', payload).then((r) => r.data),

  update: (id: string, payload: Partial<EventCreatePayload>): Promise<Event> =>
    apiClient.put(`/events/${id}`, payload).then((r) => r.data),

  delete: (id: string): Promise<void> =>
    apiClient.delete(`/events/${id}`).then((r) => r.data),

  addSeats: (id: string, seats: number): Promise<Event> =>
    apiClient.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data),

  book: (id: string, tickets: number) =>
    apiClient.post(`/events/${id}/book`, { tickets }).then((r) => r.data),
};
