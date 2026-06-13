// ============================================================
// MyTicketsPage — User's purchased tickets
// ============================================================
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket as TicketIcon, Filter } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Ticket } from '../types';
import TicketCard from '../components/TicketCard';

export default function MyTicketsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchTickets();
  }, [isAuthenticated, navigate]);

  const fetchTickets = async () => {
    try {
      const res = await api.get<Ticket[]>('/tickets');
      setTickets(res.data);
    } catch {
      // Demo fallback
      setTickets(getMockTickets());
    } finally {
      setLoading(false);
    }
  };

  const filteredTickets =
    statusFilter === 'ALL'
      ? tickets
      : tickets.filter((t) => t.status === statusFilter);

  const statusCounts = {
    ALL: tickets.length,
    VALID: tickets.filter((t) => t.status === 'VALID').length,
    USED: tickets.filter((t) => t.status === 'USED').length,
    CANCELLED: tickets.filter((t) => t.status === 'CANCELLED').length,
    EXPIRED: tickets.filter((t) => t.status === 'EXPIRED').length,
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>
            <TicketIcon size={32} style={{ verticalAlign: 'middle', marginRight: 12 }} />
            I miei biglietti
          </h1>
          <p>Gestisci e visualizza i tuoi biglietti acquistati</p>
        </div>

        {/* Filter tabs */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-xs)',
            marginBottom: 'var(--space-2xl)',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <Filter size={16} style={{ color: 'var(--text-muted)', marginRight: 8 }} />
          {Object.entries(statusCounts).map(([status, count]) => (
            <button
              key={status}
              className={`btn btn--sm ${statusFilter === status ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setStatusFilter(status)}
              id={`filter-ticket-${status.toLowerCase()}`}
            >
              {status === 'ALL' ? 'Tutti' : status} ({count})
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="loading-page">
            <div className="spinner spinner--lg" />
            <p className="loading-page__text">Caricamento biglietti...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">🎫</div>
            <h2 className="empty-state__title">
              {statusFilter === 'ALL'
                ? 'Nessun biglietto'
                : `Nessun biglietto ${statusFilter}`}
            </h2>
            <p className="empty-state__text">
              {statusFilter === 'ALL'
                ? 'Non hai ancora acquistato biglietti. Esplora gli eventi!'
                : 'Non hai biglietti con questo stato.'}
            </p>
            {statusFilter === 'ALL' && (
              <button className="btn btn--primary" onClick={() => navigate('/events')}>
                Esplora eventi
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            {filteredTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mock data ──────────────────────────────────────────────
function getMockTickets(): Ticket[] {
  return [
    {
      id: 'demo-1',
      user_id: 'user-1',
      seat_id: 'seat-1',
      event_id: '1',
      holder_name: 'Mario Rossi',
      status: 'VALID',
      qr_code: 'BIGLIETTERIA-demo-1',
      purchased_at: '2026-06-10T14:30:00Z',
      event: {
        id: '1', title: 'Concerto di Natale', description: '', venue: 'Teatro alla Scala, Milano',
        start_time: '2026-12-20T20:00:00+01:00', end_time: '2026-12-20T23:00:00+01:00',
        capacity: 100, rows_count: 10, seats_per_row: 10, status: 'UPCOMING',
        created_at: new Date().toISOString(),
      },
      seat: {
        id: 'seat-1', event_id: '1', row_label: 'C', seat_number: 7,
        status: 'SOLD', locked_by: null, lock_expires_at: null,
      },
    },
    {
      id: 'demo-2',
      user_id: 'user-1',
      seat_id: 'seat-2',
      event_id: '2',
      holder_name: 'Mario Rossi',
      status: 'USED',
      qr_code: 'BIGLIETTERIA-demo-2',
      purchased_at: '2026-05-01T10:00:00Z',
      validated_at: '2026-09-15T20:45:00Z',
      event: {
        id: '2', title: 'Festival del Jazz', description: '', venue: 'Blue Note, Milano',
        start_time: '2026-09-15T21:00:00+02:00', end_time: '2026-09-16T01:00:00+02:00',
        capacity: 80, rows_count: 8, seats_per_row: 10, status: 'ENDED',
        created_at: new Date().toISOString(),
      },
      seat: {
        id: 'seat-2', event_id: '2', row_label: 'A', seat_number: 3,
        status: 'SOLD', locked_by: null, lock_expires_at: null,
      },
    },
  ];
}
