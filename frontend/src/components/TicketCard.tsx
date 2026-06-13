// ============================================================
// TicketCard Component
// ============================================================
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Armchair, User } from 'lucide-react';
import type { Ticket } from '../types';

interface Props {
  ticket: Ticket;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TicketCard({ ticket }: Props) {
  const navigate = useNavigate();

  return (
    <div
      className={`ticket-card ticket-card--${ticket.status.toLowerCase()}`}
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/tickets/${ticket.id}`)}
      id={`ticket-card-${ticket.id}`}
    >
      <div className="ticket-card__body">
        <div className="ticket-card__info">
          <h3>{ticket.event?.title || 'Evento'}</h3>
          <div className="ticket-card__details">
            <div className="ticket-card__detail">
              <User size={14} />
              <span>{ticket.holder_name}</span>
            </div>
            {ticket.event && (
              <>
                <div className="ticket-card__detail">
                  <Calendar size={14} />
                  <span>{formatDate(ticket.event.start_time)}</span>
                </div>
                <div className="ticket-card__detail">
                  <MapPin size={14} />
                  <span>{ticket.event.venue}</span>
                </div>
              </>
            )}
            {ticket.seat && (
              <div className="ticket-card__detail">
                <Armchair size={14} />
                <span>Fila {ticket.seat.row_label} — Posto {ticket.seat.seat_number}</span>
              </div>
            )}
          </div>
        </div>

        <div className="ticket-card__actions">
          <span className={`badge badge--${ticket.status.toLowerCase()}`}>
            {ticket.status}
          </span>
          {ticket.status === 'VALID' && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {ticket.event && formatTime(ticket.event.start_time)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
