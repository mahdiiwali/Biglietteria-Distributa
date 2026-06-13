// ============================================================
// TicketDetailPage — Full ticket info with QR code
// ============================================================
import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft, Calendar, MapPin, Armchair, User, Clock,
  XCircle, Edit3, Check, Loader2, ShieldCheck,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Ticket } from '../types';

export default function TicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState<Ticket | null>(
    (location.state as { demoTicket?: Ticket })?.demoTicket || null
  );
  const [loading, setLoading] = useState(!ticket);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!ticket) fetchTicket();
  }, [ticketId, isAuthenticated]);

  const fetchTicket = async () => {
    try {
      const res = await api.get<Ticket>(`/tickets/${ticketId}`);
      setTicket(res.data);
    } catch {
      // Demo fallback
      setTicket(getMockTicket(ticketId!));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!ticket || !confirm('Sei sicuro di voler cancellare questo biglietto?')) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/${ticket.id}/cancel`);
      setTicket({ ...ticket, status: 'CANCELLED', cancelled_at: new Date().toISOString() });
      showToast('Biglietto cancellato', 'success');
    } catch {
      showToast('Errore durante la cancellazione', 'error');
      // Demo: just update state
      setTicket({ ...ticket, status: 'CANCELLED', cancelled_at: new Date().toISOString() });
      showToast('(Demo) Biglietto cancellato', 'success');
    } finally {
      setActionLoading(false);
    }
  };

  const handleNameChange = async () => {
    if (!ticket || !newName.trim()) return;
    setActionLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}/name`, { holder_name: newName.trim() });
      setTicket({ ...ticket, holder_name: newName.trim() });
      showToast('Nome aggiornato', 'success');
    } catch {
      // Demo mode
      setTicket({ ...ticket, holder_name: newName.trim() });
      showToast('(Demo) Nome aggiornato', 'success');
    } finally {
      setActionLoading(false);
      setEditingName(false);
    }
  };

  const handleValidate = async () => {
    if (!ticket) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/${ticket.id}/validate`);
      setTicket({ ...ticket, status: 'USED', validated_at: new Date().toISOString() });
      showToast('Biglietto validato! ✅', 'success');
    } catch {
      setTicket({ ...ticket, status: 'USED', validated_at: new Date().toISOString() });
      showToast('(Demo) Biglietto validato!', 'success');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner spinner--lg" />
        <p className="loading-page__text">Caricamento biglietto...</p>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-state__icon">❌</div>
            <h2 className="empty-state__title">Biglietto non trovato</h2>
            <button className="btn btn--primary" onClick={() => navigate('/tickets')}>
              I miei biglietti
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 1000 }}>
        {/* Back button */}
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => navigate('/tickets')}
          style={{ marginBottom: 'var(--space-xl)' }}
          id="btn-back-tickets"
        >
          <ArrowLeft size={16} /> I miei biglietti
        </button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)', marginBottom: 'var(--space-2xl)', flexWrap: 'wrap' }}>
          <h1 style={{ flex: 1 }}>{ticket.event?.title || 'Biglietto'}</h1>
          <span className={`badge badge--${ticket.status.toLowerCase()}`} style={{ fontSize: '0.85rem', padding: '6px 16px' }}>
            {ticket.status}
          </span>
        </div>

        <div className="ticket-detail">
          {/* Left — Ticket info */}
          <div>
            <div className="card card--glass" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3 style={{ marginBottom: 'var(--space-lg)' }}>Dettagli biglietto</h3>

              <div className="ticket-detail__info-grid">
                <div className="ticket-detail__info-item">
                  <div className="ticket-detail__info-label">
                    <User size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Intestatario
                  </div>
                  <div className="ticket-detail__info-value">
                    {editingName ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          className="form-input"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          style={{ padding: '6px 10px', fontSize: '0.9rem' }}
                          id="input-new-name"
                        />
                        <button className="btn btn--primary btn--sm" onClick={handleNameChange} disabled={actionLoading}>
                          <Check size={14} />
                        </button>
                      </div>
                    ) : (
                      <span>
                        {ticket.holder_name}
                        {ticket.status === 'VALID' && (
                          <button
                            className="btn btn--ghost btn--sm"
                            onClick={() => { setEditingName(true); setNewName(ticket.holder_name); }}
                            style={{ marginLeft: 8 }}
                            id="btn-edit-name"
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="ticket-detail__info-item">
                  <div className="ticket-detail__info-label">
                    <Armchair size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Posto
                  </div>
                  <div className="ticket-detail__info-value" style={{ color: 'var(--primary-400)' }}>
                    {ticket.seat ? `Fila ${ticket.seat.row_label} — Posto ${ticket.seat.seat_number}` : '—'}
                  </div>
                </div>

                <div className="ticket-detail__info-item">
                  <div className="ticket-detail__info-label">
                    <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Luogo
                  </div>
                  <div className="ticket-detail__info-value">
                    {ticket.event?.venue || '—'}
                  </div>
                </div>

                <div className="ticket-detail__info-item">
                  <div className="ticket-detail__info-label">
                    <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Data evento
                  </div>
                  <div className="ticket-detail__info-value">
                    {ticket.event
                      ? new Date(ticket.event.start_time).toLocaleDateString('it-IT', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : '—'}
                  </div>
                </div>

                <div className="ticket-detail__info-item">
                  <div className="ticket-detail__info-label">
                    <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Acquistato il
                  </div>
                  <div className="ticket-detail__info-value">
                    {new Date(ticket.purchased_at).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {ticket.validated_at && (
                  <div className="ticket-detail__info-item">
                    <div className="ticket-detail__info-label">
                      <ShieldCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Validato il
                    </div>
                    <div className="ticket-detail__info-value" style={{ color: 'var(--success-400)' }}>
                      {new Date(ticket.validated_at).toLocaleDateString('it-IT', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            {ticket.status === 'VALID' && (
              <div className="card card--glass">
                <h3 style={{ marginBottom: 'var(--space-lg)' }}>Azioni</h3>
                <div style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn--primary"
                    onClick={handleValidate}
                    disabled={actionLoading}
                    id="btn-validate-ticket"
                  >
                    {actionLoading ? <Loader2 size={16} /> : <ShieldCheck size={16} />}
                    Valida ingresso
                  </button>
                  <button
                    className="btn btn--danger"
                    onClick={handleCancel}
                    disabled={actionLoading}
                    id="btn-cancel-ticket"
                  >
                    {actionLoading ? <Loader2 size={16} /> : <XCircle size={16} />}
                    Cancella biglietto
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right — QR Code */}
          <div className="ticket-detail__qr-section">
            <div className="card card--glass" style={{ textAlign: 'center' }}>
              <h3 style={{ marginBottom: 'var(--space-lg)' }}>Codice QR</h3>
              <div className="qr-container">
                <QRCodeSVG
                  value={ticket.qr_code}
                  size={200}
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                  level="H"
                  includeMargin={false}
                />
                <div className="qr-container__label">
                  {ticket.qr_code}
                </div>
              </div>
              <p style={{ marginTop: 'var(--space-md)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Mostra questo codice all'ingresso dell'evento
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Mock data ──────────────────────────────────────────────
function getMockTicket(id: string): Ticket {
  return {
    id,
    user_id: 'user-1',
    seat_id: 'seat-1',
    event_id: '1',
    holder_name: 'Mario Rossi',
    status: 'VALID',
    qr_code: `BIGLIETTERIA-${id}`,
    purchased_at: new Date().toISOString(),
    event: {
      id: '1', title: 'Concerto di Natale', description: '',
      venue: 'Teatro alla Scala, Milano', start_time: '2026-12-20T20:00:00+01:00',
      end_time: '2026-12-20T23:00:00+01:00', capacity: 100, rows_count: 10,
      seats_per_row: 10, status: 'UPCOMING', created_at: new Date().toISOString(),
    },
    seat: {
      id: 'seat-1', event_id: '1', row_label: 'C', seat_number: 7,
      status: 'SOLD', locked_by: null, lock_expires_at: null,
    },
  };
}
