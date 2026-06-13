// ============================================================
// SeatSelectionPage — Interactive seat picking for an event
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Calendar, ShoppingCart, Loader2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWebSocket } from '../context/WebSocketContext';
import SeatMap from '../components/SeatMap';
import type { Event, Seat, SeatUpdatePayload } from '../types';

export default function SeatSelectionPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { subscribe, unsubscribe, joinEventRoom, leaveEventRoom } = useWebSocket();

  const [event, setEvent] = useState<Event | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [loading, setLoading] = useState(true);
  const [lockLoading, setLockLoading] = useState(false);
  const [lockTimer, setLockTimer] = useState<number>(0);

  // Fetch event & seats
  useEffect(() => {
    if (!eventId) return;
    fetchEventData();
  }, [eventId]);

  // Join WebSocket room
  useEffect(() => {
    if (!eventId) return;
    joinEventRoom(eventId);
    return () => leaveEventRoom(eventId);
  }, [eventId, joinEventRoom, leaveEventRoom]);

  // Listen for real-time seat updates
  const handleSeatUpdate = useCallback(
    (data: unknown) => {
      const update = data as SeatUpdatePayload;
      setSeats((prev) =>
        prev.map((s) =>
          s.id === update.seat_id
            ? { ...s, status: update.status, locked_by: update.locked_by }
            : s
        )
      );
    },
    []
  );

  useEffect(() => {
    subscribe('seat_update', handleSeatUpdate);
    return () => unsubscribe('seat_update', handleSeatUpdate);
  }, [subscribe, unsubscribe, handleSeatUpdate]);

  // Lock countdown timer
  useEffect(() => {
    if (lockTimer <= 0) return;
    const interval = setInterval(() => {
      setLockTimer((prev) => {
        if (prev <= 1) {
          setSelectedSeat(null);
          showToast('Il tempo per completare l\'acquisto è scaduto', 'error');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockTimer, showToast]);

  const fetchEventData = async () => {
    try {
      const [eventRes, seatsRes] = await Promise.all([
        api.get<Event>(`/events/${eventId}`),
        api.get<Seat[]>(`/events/${eventId}/seats`),
      ]);
      setEvent(eventRes.data);
      setSeats(seatsRes.data);
    } catch {
      // Mock data fallback
      setEvent(getMockEvent(eventId!));
      setSeats(generateMockSeats(eventId!));
    } finally {
      setLoading(false);
    }
  };

  const handleSeatClick = async (seat: Seat) => {
    if (!isAuthenticated) {
      showToast('Devi accedere per selezionare un posto', 'error');
      navigate('/login');
      return;
    }

    // Deselect if clicking same seat
    if (selectedSeat?.id === seat.id) {
      try {
        await api.post(`/seats/${seat.id}/release`);
      } catch { /* ignore */ }
      setSelectedSeat(null);
      setLockTimer(0);
      return;
    }

    // Lock the seat
    setLockLoading(true);
    try {
      await api.post(`/seats/${seat.id}/lock`);
      setSelectedSeat(seat);
      setLockTimer(300); // 5 minutes
      showToast(`Posto ${seat.row_label}${seat.seat_number} bloccato per 5 minuti`, 'success');
    } catch {
      showToast('Impossibile bloccare il posto. Potrebbe essere già stato preso.', 'error');
    } finally {
      setLockLoading(false);
    }
  };

  const handlePurchase = () => {
    if (!selectedSeat || !event) return;
    navigate(`/checkout`, {
      state: { event, seat: selectedSeat },
    });
  };

  const formatMinutes = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner spinner--lg" />
        <p className="loading-page__text">Caricamento posti...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-state__icon">❌</div>
            <h2 className="empty-state__title">Evento non trovato</h2>
            <button className="btn btn--primary" onClick={() => navigate('/events')}>
              Torna agli eventi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* Back button + Event Info */}
        <div style={{ marginBottom: 'var(--space-2xl)' }}>
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => navigate('/events')}
            style={{ marginBottom: 'var(--space-md)' }}
            id="btn-back-events"
          >
            <ArrowLeft size={16} /> Torna agli eventi
          </button>

          <h1 style={{ marginBottom: 'var(--space-sm)' }}>{event.title}</h1>

          <div style={{ display: 'flex', gap: 'var(--space-lg)', flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
            <span>
              <Calendar size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {new Date(event.start_time).toLocaleDateString('it-IT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span>
              <Clock size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {new Date(event.start_time).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span>
              <MapPin size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {event.venue}
            </span>
          </div>
        </div>

        {/* Seat Map */}
        <div className="card card--glass" style={{ marginBottom: 'var(--space-2xl)' }}>
          <h2 style={{ marginBottom: 'var(--space-lg)', textAlign: 'center' }}>
            Seleziona il tuo posto
          </h2>
          <SeatMap
            seats={seats}
            selectedSeatId={selectedSeat?.id ?? null}
            currentUserId={user?.id ?? null}
            onSeatClick={handleSeatClick}
            disabled={lockLoading}
          />
        </div>

        {/* Purchase Bar */}
        {selectedSeat && (
          <div
            className="card card--glass"
            style={{
              position: 'sticky',
              bottom: 'var(--space-lg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-lg)',
              flexWrap: 'wrap',
              borderColor: 'var(--primary-500)',
              boxShadow: 'var(--shadow-glow-lg)',
            }}
            id="purchase-bar"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)' }}>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Posto selezionato</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                  Fila {selectedSeat.row_label} — Posto {selectedSeat.seat_number}
                </div>
              </div>
              <div className={`countdown ${lockTimer < 60 ? 'countdown--urgent' : ''}`}>
                <Clock size={16} />
                {formatMinutes(lockTimer)}
              </div>
            </div>

            <button
              className="btn btn--primary btn--lg"
              onClick={handlePurchase}
              disabled={lockLoading}
              id="btn-proceed-checkout"
            >
              {lockLoading ? (
                <Loader2 size={18} className="spinner" />
              ) : (
                <ShoppingCart size={18} />
              )}
              Procedi all'acquisto
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mock data helpers ──────────────────────────────────────
function getMockEvent(id: string): Event {
  const events: Record<string, Event> = {
    '1': {
      id: '1', title: 'Concerto di Natale', description: 'Un magico concerto di Natale.',
      venue: 'Teatro alla Scala, Milano', start_time: '2026-12-20T20:00:00+01:00',
      end_time: '2026-12-20T23:00:00+01:00', capacity: 100, rows_count: 10,
      seats_per_row: 10, status: 'UPCOMING', created_at: new Date().toISOString(),
    },
    '2': {
      id: '2', title: 'Festival del Jazz', description: 'Jazz con artisti internazionali.',
      venue: 'Blue Note, Milano', start_time: '2026-09-15T21:00:00+02:00',
      end_time: '2026-09-16T01:00:00+02:00', capacity: 80, rows_count: 8,
      seats_per_row: 10, status: 'UPCOMING', created_at: new Date().toISOString(),
    },
    '3': {
      id: '3', title: 'Opera: La Traviata', description: 'La Traviata di Verdi.',
      venue: 'Arena di Verona', start_time: '2026-08-10T21:30:00+02:00',
      end_time: '2026-08-11T00:30:00+02:00', capacity: 150, rows_count: 10,
      seats_per_row: 15, status: 'UPCOMING', created_at: new Date().toISOString(),
    },
  };
  return events[id] || events['1'];
}

function generateMockSeats(eventId: string): Seat[] {
  const event = getMockEvent(eventId);
  const seats: Seat[] = [];
  for (let r = 0; r < event.rows_count; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    for (let s = 1; s <= event.seats_per_row; s++) {
      const rand = Math.random();
      let status: Seat['status'] = 'AVAILABLE';
      if (rand < 0.15) status = 'SOLD';
      else if (rand < 0.2) status = 'LOCKED';

      seats.push({
        id: `${eventId}-${rowLabel}${s}`,
        event_id: eventId,
        row_label: rowLabel,
        seat_number: s,
        status,
        locked_by: null,
        lock_expires_at: null,
      });
    }
  }
  return seats;
}
