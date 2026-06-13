// ============================================================
// EventListPage — Browse all events
// ============================================================
import { useState, useEffect } from 'react';
import { Search, CalendarDays, SlidersHorizontal } from 'lucide-react';
import api from '../api/client';
import type { Event } from '../types';
import EventCard from '../components/EventCard';

export default function EventListPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    let result = events;

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q)
      );
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      result = result.filter((e) => e.status === statusFilter);
    }

    setFilteredEvents(result);
  }, [events, searchQuery, statusFilter]);

  const fetchEvents = async () => {
    try {
      const res = await api.get<Event[]>('/events');
      setEvents(res.data);
    } catch {
      // If backend is not running, use mock data
      setEvents(getMockEvents());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <h1>
            <CalendarDays
              size={32}
              style={{ verticalAlign: 'middle', marginRight: 12 }}
            />
            Eventi disponibili
          </h1>
          <p>Scopri gli eventi e prenota il tuo posto</p>
        </div>

        {/* Filters */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-md)',
            marginBottom: 'var(--space-2xl)',
            flexWrap: 'wrap',
          }}
        >
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Cerca eventi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 44 }}
              id="search-events"
            />
          </div>

          {/* Status filter */}
          <div style={{ display: 'flex', gap: 'var(--space-xs)', alignItems: 'center' }}>
            <SlidersHorizontal size={16} style={{ color: 'var(--text-muted)' }} />
            {['ALL', 'UPCOMING', 'ONGOING', 'ENDED'].map((status) => (
              <button
                key={status}
                className={`btn btn--sm ${statusFilter === status ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setStatusFilter(status)}
                id={`filter-${status.toLowerCase()}`}
              >
                {status === 'ALL' ? 'Tutti' : status}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="loading-page">
            <div className="spinner spinner--lg" />
            <p className="loading-page__text">Caricamento eventi...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">🎭</div>
            <h2 className="empty-state__title">Nessun evento trovato</h2>
            <p className="empty-state__text">
              {searchQuery
                ? 'Prova a modificare i filtri di ricerca'
                : 'Non ci sono eventi disponibili al momento'}
            </p>
          </div>
        ) : (
          <div className="event-grid">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mock data for demo without backend ────────────────────
function getMockEvents(): Event[] {
  return [
    {
      id: '1',
      title: 'Concerto di Natale',
      description: 'Un magico concerto di Natale con orchestra sinfonica e coro.',
      venue: 'Teatro alla Scala, Milano',
      start_time: '2026-12-20T20:00:00+01:00',
      end_time: '2026-12-20T23:00:00+01:00',
      capacity: 100,
      rows_count: 10,
      seats_per_row: 10,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 73,
      total_seats: 100,
    },
    {
      id: '2',
      title: 'Festival del Jazz',
      description: 'Una serata dedicata al jazz con artisti internazionali.',
      venue: 'Blue Note, Milano',
      start_time: '2026-09-15T21:00:00+02:00',
      end_time: '2026-09-16T01:00:00+02:00',
      capacity: 80,
      rows_count: 8,
      seats_per_row: 10,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 45,
      total_seats: 80,
    },
    {
      id: '3',
      title: 'Opera: La Traviata',
      description: 'La celebre opera di Giuseppe Verdi in una nuova produzione.',
      venue: 'Arena di Verona',
      start_time: '2026-08-10T21:30:00+02:00',
      end_time: '2026-08-11T00:30:00+02:00',
      capacity: 150,
      rows_count: 10,
      seats_per_row: 15,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 112,
      total_seats: 150,
    },
    {
      id: '4',
      title: 'Notte Rock Italiana',
      description: 'I grandi classici del rock italiano dal vivo.',
      venue: 'Stadio Olimpico, Roma',
      start_time: '2026-07-04T20:30:00+02:00',
      end_time: '2026-07-05T00:00:00+02:00',
      capacity: 200,
      rows_count: 10,
      seats_per_row: 20,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 15,
      total_seats: 200,
    },
    {
      id: '5',
      title: 'Balletto: Il Lago dei Cigni',
      description: 'Il capolavoro di Čajkovskij in una produzione di prestigio.',
      venue: 'Teatro San Carlo, Napoli',
      start_time: '2026-11-08T19:00:00+01:00',
      end_time: '2026-11-08T22:00:00+01:00',
      capacity: 120,
      rows_count: 12,
      seats_per_row: 10,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 88,
      total_seats: 120,
    },
    {
      id: '6',
      title: 'Stand-up Comedy Night',
      description: 'Una serata di risate con i migliori comici italiani.',
      venue: 'Zelig, Milano',
      start_time: '2026-06-28T21:00:00+02:00',
      end_time: '2026-06-28T23:30:00+02:00',
      capacity: 60,
      rows_count: 6,
      seats_per_row: 10,
      status: 'UPCOMING',
      created_at: new Date().toISOString(),
      available_seats: 2,
      total_seats: 60,
    },
  ];
}
