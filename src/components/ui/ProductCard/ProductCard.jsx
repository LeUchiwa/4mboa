import { ShoppingBagIcon, HeartIcon, StorefrontIcon, StarIcon } from '@phosphor-icons/react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import { useFavorites } from '../../../context/FavoritesContext';
import styles from './ProductCard.module.css';

export default function ProductCard({
  id, name, price, image, category, categoryLabel, badge, oldPrice, seller_id, stock, rating = 0, reviewsCount = 0, hideShopBtn = false,
}) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(id);
  const outOfStock = typeof stock === 'number' && stock <= 0;

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem({ id, name, price, image, category, seller_id, stock });
  };

  const handleShop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/shop/${seller_id}`);
  };

  const handleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite({ id, name, price, image, category, categoryLabel, badge, oldPrice });
  };

  return (
    <Link to={`/product/${id}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        {image ? <img src={image} alt={name} className={styles.image} loading="lazy" /> : <div className={styles.placeholder} />}
        {badge && <span className={styles.badge}>{badge}</span>}
        <button className={`${styles.favorite} ${favorite ? styles.favoriteActive : ''}`} onClick={handleFavorite} aria-label="Favoris">
          <HeartIcon size={18} weight="light" weight={favorite ? 'fill' : 'regular'} />
        </button>
        <button className={styles.quickAdd} onClick={handleAdd} disabled={outOfStock}><ShoppingBagIcon size={16} weight="regular" /> {outOfStock ? 'Épuisé' : 'Ajouter'}</button>
      </div>
      <div className={styles.info}>
        {categoryLabel && <span className={styles.category}>{categoryLabel}</span>}
        <h3 className={styles.name}>{name}</h3>
        {rating > 0 && (
          <div className={styles.ratingRow}>
            <StarIcon size={12} weight="fill" color="#F59E0B" />
            <span className={styles.ratingValue}>{rating}</span>
            <span className={styles.ratingCount}>({reviewsCount})</span>
          </div>
        )}
        <div className={styles.priceRow}>
          <span className={styles.price}>{price}</span>
          {oldPrice && <span className={styles.oldPrice}>{oldPrice}</span>}
        </div>
        {seller_id && !hideShopBtn && (
          <button className={styles.shopBtn} onClick={handleShop} type="button">
            <StorefrontIcon size={12} /> Voir la boutique
          </button>
        )}
      </div>
    </Link>
  );
}
