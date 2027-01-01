import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import styles from './Legal.module.css';

export default function Legal({ title, children }) {
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.backLink}>
          <ArrowLeftIcon size={16} /> Retour à l'accueil
        </Link>
        <article className={styles.card}>
          <h1>{title}</h1>
          <p className={styles.lastUpdate}>
            Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')}
          </p>
          <div className={styles.content}>{children}</div>
        </article>
      </div>
    </div>
  );
}
