// ============================================================
// Type Definitions for Biglietteria Distribuita
// ============================================================

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  venue: string;
  start_time: string;
  end_time: string;
  capacity: number;
  rows_count: number;
  seats_per_row: number;
  status: 'UPCOMING' | 'ONGOING' | 'ENDED' | 'CANCELLED';
  image_url?: string;
  created_at: string;
  available_seats?: number;
  total_seats?: number;
}

export type SeatStatus = 'AVAILABLE' | 'LOCKED' | 'SOLD';

export interface Seat {
  id: string;
  event_id: string;
  row_label: string;
  seat_number: number;
  status: SeatStatus;
  locked_by: string | null;
  lock_expires_at: string | null;
}

export type TicketStatus = 'VALID' | 'USED' | 'CANCELLED' | 'EXPIRED';

export interface Ticket {
  id: string;
  user_id: string;
  seat_id: string;
  event_id: string;
  holder_name: string;
  status: TicketStatus;
  qr_code: string;
  purchased_at: string;
  validated_at?: string;
  cancelled_at?: string;
  // Populated relations
  event?: Event;
  seat?: Seat;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiError {
  message: string;
  error?: string;
}

// WebSocket event types
export interface SeatUpdatePayload {
  event_id: string;
  seat_id: string;
  row_label: string;
  seat_number: number;
  status: SeatStatus;
  locked_by: string | null;
}

export interface TicketUpdatePayload {
  event_id: string;
  ticket_id: string;
  seat_id: string;
  status: TicketStatus;
}
