import { useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Login.module.css';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Formulaire de connexion
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Formulaire d'inscription
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regTerms, setRegTerms] = useState(false);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await login(loginEmail.trim(), loginPassword);
      navigate('/');
    } catch (err) {
      setLoginError(err.message || 'Identifiants invalides');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regTerms) { setRegError("Veuillez accepter les termes et conditions."); return; }
    if (regPassword.length < 6) { setRegError("Le mot de passe doit faire au moins 6 caractères."); return; }
    setRegError('');
    setRegLoading(true);
    try {
      await register(regEmail.trim(), regPassword, regUsername.trim());
      alert("Compte créé ! Vous pouvez maintenant vous connecter.");
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
      setRegTerms(false);
    } catch (err) {
      setRegError(err.message || "Erreur lors de l'inscription");
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <Link to="/" className={styles.backLink}>
          <ArrowLeftIcon size={20} /> Retour à l'accueil
        </Link>

        <div className={styles.split}>
          {/* Panneau gauche : Connexion */}
          <div className={styles.leftPanel}>
            <div className={styles.panelHeader}>
              <h1 className={styles.panelTitle}>BIENVENUE !</h1>
              <p className={styles.panelSubtitle}>Connectez-vous à votre compte</p>
            </div>

            <form className={styles.form} onSubmit={handleLogin}>
              <div className={styles.field}>
                <input
                  type="email"
                  placeholder="Adresse E-mail"
                  className={styles.input}
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <input
                  type="password"
                  placeholder="Mot de passe"
                  className={styles.input}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>

              {loginError && <p className={styles.errorMsg}>{loginError}</p>}

              <div className={styles.options}>
                <label>
                  <input type="checkbox" /> Se souvenir de moi
                </label>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loginLoading}>
                {loginLoading ? 'Connexion…' : 'Se connecter'}
              </button>

              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <Link
                  to="/forgot-password"
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'rgba(255, 255, 255, 0.9)',
                    textDecoration: 'underline',
                  }}
                >
                  Mot de passe oublié ?
                </Link>
              </div>
            </form>

            <p className={styles.switchLink}>
              Pas encore de compte ? <a href="#register">Créer un compte</a>
            </p>
          </div>

          {/* Panneau droit : Inscription */}
          <div className={styles.rightPanel} id="register">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>REJOIGNEZ LA FAMILLE</h2>
              <p className={styles.panelSubtitle}>Créez votre compte en quelques étapes</p>
            </div>

            <form className={styles.form} onSubmit={handleRegister}>
              <div className={styles.field}>
                <input
                  type="text"
                  placeholder="Nom d'utilisateur"
                  className={styles.input}
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <input
                  type="email"
                  placeholder="Adresse E-mail"
                  className={styles.input}
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <input
                  type="password"
                  placeholder="Mot de passe (6 caractères min.)"
                  className={styles.input}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              {regError && <p className={styles.errorMsg}>{regError}</p>}

              <div className={styles.options}>
                <label>
                  <input
                    type="checkbox"
                    checked={regTerms}
                    onChange={(e) => setRegTerms(e.target.checked)}
                  /> J'accepte les termes et conditions.
                </label>
              </div>

              <button type="submit" className={styles.registerBtn} disabled={regLoading}>
                {regLoading ? 'Création…' : 'Créer le compte'}
              </button>
            </form>

            <p className={styles.switchLink}>
              Déjà un compte ? <a href="#">Se connecter</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
