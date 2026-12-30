import { Link } from 'react-router-dom';
import ProductCard from '../../components/ui/ProductCard/ProductCard';
import styles from './ProductGrid.module.css';

export default function ProductGrid({ title, eyebrow, products, categorySlug }) {
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <div>
            {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
            <h2 className={styles.title}>{title}</h2>
          </div>
          {categorySlug && (
            <Link to={`/category/${categorySlug}`} className={styles.viewAll}>
              Voir tout →
            </Link>
          )}
        </div>

        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
      </div>
    </section>
  );
}
