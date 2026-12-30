import { Link } from 'react-router-dom';
import Header from '../components/layout/Header/Header';
import Footer from '../components/layout/Footer/Footer';
import { CATEGORIES } from '../data/products';
import styles from './Categories.module.css';

export default function Categories() {
  return (
    <>
      <Header />
      <main className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.header}>
            <span className={styles.eyebrow}>Explorer</span>
            <h1 className={styles.title}>Toutes les catégories</h1>
            <p className={styles.description}>
              Parcourez nos univers et trouvez ce qui vous correspond.
            </p>
          </div>

          <div className={styles.grid}>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className={styles.card}
              >
                <img src={cat.image} alt={cat.name} className={styles.image} />
                <div className={styles.overlay} />
                <div className={styles.content}>
                  <h2 className={styles.cardTitle}>{cat.name}</h2>
                  <p className={styles.cardDescription}>{cat.description}</p>
                  <span className={styles.cta}>Découvrir →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
