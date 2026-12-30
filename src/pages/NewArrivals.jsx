import Header from '../components/layout/Header/Header';
import Footer from '../components/layout/Footer/Footer';
import ProductGrid from '../sections/ProductGrid/ProductGrid';
import { PRODUCTS } from '../data/products';
import styles from './SimplePage.module.css';

const NEW_PRODUCTS = PRODUCTS.filter((p) => p.badge === 'Nouveau');

export default function NewArrivals() {
  return (
    <>
      <Header />
      <main>
        <div className={styles.hero}>
          <div className={styles.inner}>
            <span className={styles.eyebrow}>Fraîchement arrivé</span>
            <h1 className={styles.title}>Nouveautés</h1>
            <p className={styles.description}>
              Découvrez les dernières pièces ajoutées à la marketplace 4MBOA.
              Des éditions limitées, sélectionnées avec soin.
            </p>
          </div>
        </div>
        <ProductGrid title="" products={NEW_PRODUCTS.length > 0 ? NEW_PRODUCTS : PRODUCTS.slice(0, 4)} />
      </main>
      <Footer />
    </>
  );
}
