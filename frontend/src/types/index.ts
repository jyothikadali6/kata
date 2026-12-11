export interface User {
  id: string;
  email: string;
  username: string;
  role: 'user' | 'admin';
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface Event {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: number;
  seats_available: number;
  is_past: boolean;
  is_sold_out: boolean;
}

export interface Booking {
  id: string;
  event_id: string;
  user_id: string;
  tickets: number;
  total_price: number;
  status: 'confirmed' | 'cancelled';
  booked_at: string;
  event_name: string;
  event_datetime: string;
  event_venue: string;
}

export interface ApiError {
  detail: string;
}
