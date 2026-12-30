import Button from '../../components/ui/Button/Button';
import styles from './ProductShowcase.module.css';

export default function ProductShowcase({ title, description, image }) {
  return (
    <section className={styles.section}>
      <div className={styles.grid}>
        <div>
          {image && <img src={image} alt={title} className={styles.image} />}
        </div>
        <div className={styles.content}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.text}>{description}</p>
          <div className={styles.buttons}>
            <Button variant="primary">Ajouter</Button>
            <Button variant="secondary">Détails</Button>
          </div>
        </div>
      </div>
    </section>
  );
}