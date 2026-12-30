import { useSearchParams, Link } from 'react-router-dom';
import { MagnifyingGlassIcon as SearchIcon } from '@phosphor-icons/react';
import Header from '../components/layout/Header/Header';
import Footer from '../components/layout/Footer/Footer';
import ProductCard from '../components/ui/ProductCard/ProductCard';
import { useProducts } from '../hooks/useProducts';
import styles from './Search.module.css';

export default function Search() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const { products, loading } = useProducts();

  const results = products.filter((p) => {
    if (!query) return false;
    return (
      p.name.toLowerCase().includes(query) ||
      p.categoryLabel?.toLowerCase().includes(query) ||
      p.description?.toLowerCase().includes(query)
    );
  });

  return (
    <>
      <Header />
      <main className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.header}>
            <span className={styles.eyebrow}>Recherche</span>
            <h1 className={styles.title}>
              {query ? `Résultats pour « ${query} »` : 'Rechercher un produit'}
            </h1>
            <p className={styles.count}>
              {loading ? 'Chargement…' : query ? `${results.length} résultat(s)` : 'Utilisez la barre de recherche.'}
            </p>
          </div>

          {!loading && query && results.length > 0 && (
            <div className={styles.grid}>
              {results.map((p) => <ProductCard key={p.id} {...p} />)}
            </div>
          )}

          {!loading && query && results.length === 0 && (
            <div className={styles.empty}>
              <SearchIcon size={48} weight="thin" />
              <h2>Aucun résultat</h2>
              <p>Essayez un autre mot-clé.</p>
              <Link to="/categories" className={styles.cta}>Voir les catégories →</Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
