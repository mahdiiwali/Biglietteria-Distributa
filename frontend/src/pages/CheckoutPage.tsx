// ============================================================
// CheckoutPage — Confirm purchase
// ============================================================
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, Armchair, Calendar, MapPin, User, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/client';
import type { Event, Seat } from '../types';

interface LocationState {
  event: Event;
  seat: Seat;
}

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const state = location.state as LocationState | null;
  const [holderName, setHolderName] = useState(user?.full_name || '');
  const [loading, setLoading] = useState(false);

  if (!state?.event || !state?.seat) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-state__icon">🛒</div>
            <h2 className="empty-state__title">Nessun posto selezionato</h2>
            <p className="empty-state__text">Seleziona un posto da un evento per procedere all'acquisto.</p>
            <button className="btn btn--primary" onClick={() => navigate('/events')}>
              Vai agli eventi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { event, seat } = state;

  const handlePurchase = async (e: FormEvent) => {
    e.preventDefault();

    if (!holderName.trim()) {
      showToast('Inserisci il nome dell\'intestatario', 'error');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/tickets/purchase', {
        seat_id: seat.id,
        event_id: event.id,
        holder_name: holderName.trim(),
      });

      showToast('Biglietto acquistato con successo! 🎉', 'success');
      navigate(`/tickets/${res.data.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Errore durante l\'acquisto. Il posto potrebbe non essere più disponibile.';
      showToast(msg, 'error');

      // Demo mode: simulate success
      if (!import.meta.env.VITE_API_URL) {
        const mockTicketId = 'demo-' + Date.now();
        showToast('(Demo) Biglietto creato con successo!', 'success');
        navigate(`/tickets/${mockTicketId}`, {
          state: {
            demoTicket: {
              id: mockTicketId,
              holder_name: holderName,
              status: 'VALID',
              qr_code: `BIGLIETTERIA-${mockTicketId}`,
              purchased_at: new Date().toISOString(),
              event,
              seat,
            },
          },
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 900 }}>
        {/* Back button */}
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 'var(--space-xl)' }}
          id="btn-back-seats"
        >
          <ArrowLeft size={16} /> Torna alla selezione
        </button>

        <div className="page-header">
          <h1>
            <CreditCard size={32} style={{ verticalAlign: 'middle', marginRight: 12 }} />
            Conferma Acquisto
          </h1>
          <p>Rivedi i dettagli e completa l'acquisto del biglietto</p>
        </div>

        <div className="checkout-summary">
          {/* Left — Order Summary */}
          <div className="card card--glass">
            <h3 style={{ marginBottom: 'var(--space-lg)' }}>Riepilogo ordine</h3>

            <div className="checkout-summary__details">
              <div className="checkout-summary__row">
                <span className="checkout-summary__label">
                  <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Evento
                </span>
                <span className="checkout-summary__value">{event.title}</span>
              </div>

              <div className="checkout-summary__row">
                <span className="checkout-summary__label">
                  <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Luogo
                </span>
                <span className="checkout-summary__value">{event.venue}</span>
              </div>

              <div className="checkout-summary__row">
                <span className="checkout-summary__label">
                  <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Data
                </span>
                <span className="checkout-summary__value">
                  {new Date(event.start_time).toLocaleDateString('it-IT', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="checkout-summary__row">
                <span className="checkout-summary__label">
                  <Armchair size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Posto
                </span>
                <span className="checkout-summary__value" style={{ color: 'var(--primary-400)' }}>
                  Fila {seat.row_label} — Posto {seat.seat_number}
                </span>
              </div>
            </div>
          </div>

          {/* Right — Payment Form */}
          <form className="card card--glass" onSubmit={handlePurchase} id="checkout-form">
            <h3 style={{ marginBottom: 'var(--space-lg)' }}>Dati biglietto</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="holder-name">
                <User size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Nome intestatario
              </label>
              <input
                type="text"
                id="holder-name"
                className="form-input"
                placeholder="Nome e cognome"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                padding: 'var(--space-md)',
                background: 'rgba(99, 102, 241, 0.08)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                marginBottom: 'var(--space-xl)',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              ℹ️ Il biglietto sarà intestato al nome indicato sopra. Potrai modificarlo in seguito dalla pagina "I miei biglietti".
            </div>

            <button
              type="submit"
              className="btn btn--primary btn--full btn--lg"
              disabled={loading}
              id="btn-confirm-purchase"
            >
              {loading ? (
                <>
                  <Loader2 size={18} />
                  Acquisto in corso...
                </>
              ) : (
                <>
                  <CreditCard size={18} />
                  Conferma acquisto
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
