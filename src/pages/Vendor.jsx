import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeftIcon, StorefrontIcon, TrendUpIcon, ShieldCheckIcon, UsersIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import styles from './Vendor.module.css';

export default function Vendor() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedPack = searchParams.get('pack') || 'starter';
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(false);
  const [form, setForm] = useState({ shopName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await register(form.email, form.password, form.shopName);
        // Attendre que le trigger crée le profil
        await new Promise((r) => setTimeout(r, 800));
        // Enregistrer le pack choisi
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (currentUser) {
          await supabase.from('profiles').update({ pack: selectedPack }).eq('id', currentUser.id);
        }
      }
      navigate('/vendor/dashboard');
    } catch (err) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <Link to="/" className={styles.backLink}><ArrowLeftIcon size={18} /> Retour à l'accueil</Link>
        <div className={styles.split}>
          <div className={styles.leftPanel}>
            <div className={styles.brandBadge}><StorefrontIcon size={16} /> Espace Vendeur</div>
            <h1 className={styles.title}>Vendez au-delà<br /><em>des frontières.</em></h1>
            <p className={styles.subtitle}>Rejoignez la première marketplace qui valorise le savoir-faire camerounais.</p>
            <ul className={styles.benefits}>
              <li><TrendUpIcon size={20} /><div><strong>+40% de visibilité</strong><span>grâce à notre trafic qualifié</span></div></li>
              <li><ShieldCheckIcon size={20} /><div><strong>Paiements sécurisés</strong><span>Mobile Money & carte bancaire</span></div></li>
              <li><UsersIcon size={20} /><div><strong>+200 vendeurs</strong><span>déjà partenaires</span></div></li>
            </ul>
          </div>

          <div className={styles.rightPanel}>
            <div className={styles.formHeader}>
              <h2>{isLogin ? 'Bon retour !' : 'Rejoignez la famille'}</h2>
              <p>{isLogin ? 'Connectez-vous à votre espace vendeur' : 'Créez votre compte vendeur'}</p>
              {!isLogin && (
                <p style={{ fontSize: 13, color: 'var(--color-primary)', fontWeight: 600, marginTop: 4 }}>
                  Pack sélectionné : {selectedPack.charAt(0).toUpperCase() + selectedPack.slice(1)}
                </p>
              )}
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              {!isLogin && (
                <div className={styles.field}>
                  <label>Nom de la boutique</label>
                  <input type="text" placeholder="Ex : Atelier Aïcha" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} required />
                </div>
              )}
              <div className={styles.field}>
                <label>Adresse e-mail</label>
                <input type="email" placeholder="vous@exemple.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className={styles.field}>
                <label>Mot de passe</label>
                <input type="password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              {error && <p style={{ color: 'var(--color-danger)', fontSize: 13 }}>{error}</p>}
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Chargement…' : isLogin ? 'Se connecter' : 'Créer mon compte'}
              </button>
            </form>
            <p className={styles.switchLink}>
              {isLogin ? (
                <>Pas encore de compte ? <button type="button" onClick={() => setIsLogin(false)}>Inscrivez-vous</button></>
              ) : (
                <>Déjà vendeur ? <button type="button" onClick={() => setIsLogin(true)}>Connectez-vous</button></>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
