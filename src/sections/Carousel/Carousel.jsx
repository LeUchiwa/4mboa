import ProductCard from '../../components/ui/ProductCard/ProductCard';
import SectionTitle from '../../components/ui/SectionTitle/SectionTitle';
import styles from './Carousel.module.css';

export default function Carousel({ title, products }) {
  return (
    <section className={styles.section}>
      <SectionTitle>{title}</SectionTitle>
      <div className={styles.track}>
        {products.map((p) => (
          <ProductCard key={p.id} {...p} />
        ))}
      </div>
    </section>
  );
}