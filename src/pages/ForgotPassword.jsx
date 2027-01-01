import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, EnvelopeSimpleIcon, CheckCircleIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import styles from './ForgotPassword.module.css';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Erreur lors de l\'envoi de l\'email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Link to="/login" className={styles.backLink}>
          <ArrowLeftIcon size={16} /> Retour à la connexion
        </Link>

        {sent ? (
          <div className={styles.success}>
            <div className={styles.successIcon}><CheckCircleIcon size={48} /></div>
            <h1>Email envoyé !</h1>
            <p>
              Si un compte existe avec l'adresse <strong>{email}</strong>, vous recevrez
              un email contenant un lien pour réinitialiser votre mot de passe.
            </p>
            <p className={styles.hint}>
              💡 Vérifiez aussi vos spams. Le lien expire dans 1 heure.
            </p>
            <Link to="/login" className={styles.primaryBtn}>Retour à la connexion</Link>
          </div>
        ) : (
          <>
            <div className={styles.header}>
              <div className={styles.iconWrap}><EnvelopeSimpleIcon size={32} /></div>
              <h1>Mot de passe oublié ?</h1>
              <p>Entrez votre adresse email pour recevoir un lien de réinitialisation.</p>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label>Adresse e-mail</label>
                <input
                  type="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  disabled={loading}
                />
              </div>
              {error && <p className={styles.error}>{error}</p>}
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Envoi…' : 'Envoyer le lien'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
