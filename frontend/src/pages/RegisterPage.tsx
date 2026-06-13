// ============================================================
// RegisterPage
// ============================================================
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserPlus, Mail, Lock, User } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Le password non corrispondono');
      return;
    }

    if (password.length < 6) {
      setError('La password deve essere di almeno 6 caratteri');
      return;
    }

    setLoading(true);

    try {
      await register(email, password, fullName);
      showToast('Registrazione completata!', 'success');
      navigate('/events');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Errore durante la registrazione';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card card--glass card--elevated auth-card">
        <div className="auth-card__header">
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--gradient-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto var(--space-lg)',
              boxShadow: 'var(--shadow-glow)',
            }}
          >
            <UserPlus size={28} color="white" />
          </div>
          <h1>Crea Account</h1>
          <p>Registrati per acquistare biglietti per gli eventi</p>
        </div>

        <form onSubmit={handleSubmit} id="register-form">
          <div className="form-group">
            <label className="form-label" htmlFor="register-name">
              <User size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Nome completo
            </label>
            <input
              type="text"
              id="register-name"
              className="form-input"
              placeholder="Mario Rossi"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-email">
              <Mail size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Email
            </label>
            <input
              type="email"
              id="register-email"
              className="form-input"
              placeholder="mario@esempio.it"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-password">
              <Lock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Password
            </label>
            <input
              type="password"
              id="register-password"
              className="form-input"
              placeholder="Almeno 6 caratteri"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-confirm-password">
              <Lock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Conferma password
            </label>
            <input
              type="password"
              id="register-confirm-password"
              className="form-input"
              placeholder="Ripeti la password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

          <button
            type="submit"
            className="btn btn--primary btn--full btn--lg"
            disabled={loading}
            id="btn-register-submit"
          >
            {loading ? <span className="spinner" /> : <UserPlus size={18} />}
            {loading ? 'Registrazione...' : 'Registrati'}
          </button>
        </form>

        <div className="auth-card__footer">
          Hai già un account?{' '}
          <Link to="/login">Accedi</Link>
        </div>
      </div>
    </div>
  );
}
