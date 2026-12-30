import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, UserIcon, EnvelopeIcon, PackageIcon, SignOutIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import styles from './Profile.module.css';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.center}>
          <h2>Vous n'êtes pas connecté</h2>
          <Link to="/login" className={styles.btn}>Se connecter</Link>
        </div>
      </div>
    );
  }

  const isVendor = Boolean(user?.pack_expires_at);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.backLink}><ArrowLeftIcon size={16} /> Retour</Link>

        <div className={styles.card}>
          <div className={styles.header}>
            <div className={styles.avatar}><UserIcon size={40} /></div>
            <div>
              <h1>{user.name || 'Utilisateur'}</h1>
              <p>{user.email}</p>
            </div>
          </div>

          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <EnvelopeIcon size={18} />
              <div>
                <span>Email</span>
                <strong>{user.email}</strong>
              </div>
            </div>
            <div className={styles.infoItem}>
              <ShieldCheckIcon size={18} />
              <div>
                <span>Statut KYC</span>
                <strong>{user.kycStatus === 'verified' ? 'Vérifié' : 'Non soumis'}</strong>
              </div>
            </div>
            {isVendor && (
              <div className={styles.infoItem}>
                <PackageIcon size={18} />
                <div>
                  <span>Pack vendeur</span>
                  <strong>{user.pack} {user.pack_status === 'active' ? '· actif' : ''}</strong>
                </div>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            {isVendor && (
              <Link to="/vendor/dashboard" className={styles.secondaryBtn}>
                <PackageIcon size={16} /> Mon espace vendeur
              </Link>
            )}
            <Link to="/favoris" className={styles.secondaryBtn}>Mes favoris</Link>
            <button onClick={handleLogout} className={styles.logoutBtn}>
              <SignOutIcon size={16} /> Se déconnecter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
