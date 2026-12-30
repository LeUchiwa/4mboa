import { useState } from 'react';
import styles from './Newsletter.module.css';

export default function Newsletter() {
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: brancher sur votre API
    console.log('Inscription :', email);
    setEmail('');
  };

  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.title}>Notre newsletter hebdomadaire</h2>
        <p className={styles.subtitle}>
          Inscrivez-vous pour recevoir nos nouvelles tendances
        </p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="email"
            required
            placeholder="Entrer votre adresse email"
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className={styles.submit}>
            Souscrire
          </button>
        </form>
      </div>
    </section>
  );
}