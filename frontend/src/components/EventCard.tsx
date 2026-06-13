// ============================================================
// EventCard Component
// ============================================================
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Users, Clock } from 'lucide-react';
import type { Event } from '../types';

interface Props {
  event: Event;
}

const EVENT_EMOJIS = ['🎵', '🎭', '🎪', '🎤', '🎸', '🎻', '🎬', '⚽', '🏀', '🎾'];

function getEmoji(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = title.charCodeAt(i) + ((hash << 5) - hash);
  }
  return EVENT_EMOJIS[Math.abs(hash) % EVENT_EMOJIS.length];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

export default function EventCard({ event }: Props) {
  const navigate = useNavigate();
  const availableSeats = event.available_seats ?? event.capacity;
  const totalSeats = event.total_seats ?? event.capacity;
  const availabilityPercent = (availableSeats / totalSeats) * 100;

  return (
    <div
      className="event-card"
      onClick={() => navigate(`/events/${event.id}`)}
      id={`event-card-${event.id}`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/events/${event.id}`)}
    >
      {/* Image / Placeholder */}
      {event.image_url ? (
        <img src={event.image_url} alt={event.title} className="event-card__image" />
      ) : (
        <div className="event-card__image-placeholder">{getEmoji(event.title)}</div>
      )}

      {/* Badge */}
      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}>
        <span className={`badge badge--${event.status.toLowerCase()}`}>{event.status}</span>
      </div>

      {/* Body */}
      <div className="event-card__body">
        <h3 className="event-card__title">{event.title}</h3>

        <div className="event-card__meta">
          <div className="event-card__meta-item">
            <Calendar size={16} />
            <span>{formatDate(event.start_time)}</span>
          </div>
          <div className="event-card__meta-item">
            <Clock size={16} />
            <span>{formatTime(event.start_time)} – {formatTime(event.end_time)}</span>
          </div>
          <div className="event-card__meta-item">
            <MapPin size={16} />
            <span>{event.venue}</span>
          </div>
        </div>

        <div className="event-card__footer">
          <div className="event-card__seats-info">
            <Users size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            <strong>{availableSeats}</strong> / {totalSeats} posti disponibili
          </div>

          {/* Availability bar */}
          <div
            style={{
              width: 60,
              height: 4,
              borderRadius: 2,
              background: 'rgba(255,255,255,0.1)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${availabilityPercent}%`,
                height: '100%',
                borderRadius: 2,
                background:
                  availabilityPercent > 50
                    ? 'var(--success-400)'
                    : availabilityPercent > 20
                    ? 'var(--warning-400)'
                    : 'var(--danger-400)',
                transition: 'width 300ms ease',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
