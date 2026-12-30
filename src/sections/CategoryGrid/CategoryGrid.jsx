import { Link } from 'react-router-dom';
import styles from './CategoryGrid.module.css';

const CATEGORIES = [
  {
    name: 'Alimentaire',
    slug: 'alimentaire',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80',
    count: '48 produits',
  },
  {
    name: 'Artisanat',
    slug: 'artisanat',
    image: 'https://images.unsplash.com/photo-1523805009345-7448845a9e53?auto=format&fit=crop&w=600&q=80',
    count: '126 produits',
  },
  {
    name: 'Mode',
    slug: 'mode',
    image: 'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=600&q=80',
    count: '89 produits',
  },
  {
    name: 'Technologie',
    slug: 'technologie',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    count: '37 produits',
  },
  {
    name: 'Automobile',
    slug: 'automobile',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
    count: '12 produits',
  },
];

export default function CategoryGrid() {
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>Explorer</span>
            <h2 className={styles.title}>Nos univers</h2>
          </div>
        </div>

        <div className={styles.grid}>
          {CATEGORIES.map((cat, i) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className={`${styles.card} ${i === 0 ? styles.featured : ''}`}
            >
              <img src={cat.image} alt={cat.name} className={styles.image} loading="lazy" />
              <div className={styles.overlay} />
              <div className={styles.content}>
                <h3 className={styles.cardTitle}>{cat.name}</h3>
                <span className={styles.count}>{cat.count}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
