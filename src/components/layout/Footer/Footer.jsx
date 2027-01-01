import { Link } from 'react-router-dom';
import { EnvelopeIcon } from '@phosphor-icons/react';
import { Facebook, Twitter, Instagram, Linkedin } from '../../ui/BrandIcons';
import styles from './Footer.module.css';

const QUICK_LINKS = [
  { label: 'Accueil', to: '/' },
  { label: 'Nouveautés', to: '/nouveautes' },
  { label: 'Toutes les catégories', to: '/categories' },
  { label: 'Mes favoris', to: '/favoris' },
  { label: 'Devenir vendeur', to: '/vendor' },
];

const CATEGORY_LINKS = [
  { label: 'Alimentaire', to: '/category/alimentaire' },
  { label: 'Artisanat', to: '/category/artisanat' },
  { label: 'Mode', to: '/category/mode' },
  { label: 'Technologie', to: '/category/technologie' },
  { label: 'Automobile', to: '/category/automobile' },
];

const LEGAL_LINKS = [
  { label: 'Conditions générales de vente', to: '/cgv' },
  { label: "Conditions générales d'utilisation", to: '/cgu' },
  { label: 'Politique de confidentialité', to: '/confidentialite' },
  { label: 'Mentions légales', to: '#' },
  { label: 'Politique de retour', to: '#' },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {/* Colonne 1 : Logo + description */}
        <div className={styles.brand}>
          <Link to="/" className={styles.logo}>
            <img src="/images/logo-4mboa.svg" alt="4MBOA" className={styles.logoImg} />
          </Link>
          <p className={styles.about}>
            La marketplace qui rassemble le meilleur de plusieurs univers :
            alimentaire raffiné, technologies de pointe, artisanat et bien plus
            encore. Qualité, authenticité et exclusivité.
          </p>
          <div className={styles.socials}>
            <a href="#" aria-label="Facebook"><Facebook size={18} /></a>
            <a href="#" aria-label="Twitter"><Twitter size={18} /></a>
            <a href="#" aria-label="Instagram"><Instagram size={18} /></a>
            <a href="#" aria-label="LinkedIn"><Linkedin size={18} /></a>
          </div>
        </div>

        {/* Colonne 2 : Navigation */}
        <div className={styles.column}>
          <span className={styles.columnTitle}>Navigation</span>
          <div className={styles.links}>
            {QUICK_LINKS.map((l) => (
              <Link key={l.to} to={l.to}>{l.label}</Link>
            ))}
          </div>
        </div>

        {/* Colonne 3 : Catégories */}
        <div className={styles.column}>
          <span className={styles.columnTitle}>Catégories</span>
          <div className={styles.links}>
            {CATEGORY_LINKS.map((l) => (
              <Link key={l.to} to={l.to}>{l.label}</Link>
            ))}
          </div>
        </div>

        {/* Colonne 4 : Légal + contact */}
        <div className={styles.column}>
          <span className={styles.columnTitle}>Légal</span>
          <div className={styles.links}>
            {LEGAL_LINKS.map((l) =>
              l.to.startsWith("/")
                ? <Link key={l.label} to={l.to}>{l.label}</Link>
                : <a key={l.label} href={l.to}>{l.label}</a>
            )}
          </div>
          <div className={styles.contact}>
            <EnvelopeIcon size={16} />
            <a href="mailto:contact@4mboa.cm">contact@4mboa.cm</a>
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <span>© 2025 4MBOA. Tous droits réservés.</span>
        <span>Publié au Cameroun · Bilingue : Français & Anglais</span>
      </div>
    </footer>
  );
}
