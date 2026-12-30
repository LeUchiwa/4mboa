import { Link } from 'react-router-dom';
import { HeartIcon, ShoppingBagIcon } from '@phosphor-icons/react';
import Header from '../components/layout/Header/Header';
import Footer from '../components/layout/Footer/Footer';
import ProductCard from '../components/ui/ProductCard/ProductCard';
import { useFavorites } from '../context/FavoritesContext';
import styles from './Favorites.module.css';

export default function Favorites() {
  const { favorites, clearFavorites } = useFavorites();

  return (
    <>
      <Header />
      <main className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.header}>
            <div>
              <span className={styles.eyebrow}>Ma sélection</span>
              <h1 className={styles.title}>Mes favoris</h1>
              <p className={styles.count}>
                {favorites.length} produit{favorites.length > 1 ? 's' : ''} enregistré{favorites.length > 1 ? 's' : ''}
              </p>
            </div>
            {favorites.length > 0 && (
              <button className={styles.clearBtn} onClick={clearFavorites}>
                Tout retirer
              </button>
            )}
          </div>

          {favorites.length > 0 ? (
            <div className={styles.grid}>
              {favorites.map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <HeartIcon size={48} weight="thin" />
              </div>
              <h2>Aucun favori pour l'instant</h2>
              <p>
                Parcourez la marketplace et cliquez sur le cœur des produits qui
                vous plaisent pour les retrouver ici.
              </p>
              <div className={styles.emptyActions}>
                <Link to="/categories" className={styles.primaryBtn}>
                  Explorer les catégories
                </Link>
                <Link to="/nouveautes" className={styles.secondaryBtn}>
                  Voir les nouveautés
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
