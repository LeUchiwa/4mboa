import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, StarIcon, ShoppingBagIcon, HeartIcon, ShieldCheckIcon, TruckIcon, StorefrontIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { supabase } from '../lib/supabaseClient';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';
import { fetchReviews, addReview, fetchUserReview, fetchProductRating } from '../services/reviewsService';
import ProductCard from '../components/ui/ProductCard/ProductCard';
import styles from './Product.module.css';

export default function Product() {
  const { id } = useParams();
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [userReview, setUserReview] = useState(null);
  const [ratingStats, setRatingStats] = useState({ avg: 0, count: 0 });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      setError(null);

      // Récupérer le produit depuis Supabase
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        console.error('Erreur chargement produit :', error);
        setError(error.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setProduct(null);
        setLoading(false);
        return;
      }

      setProduct({
        id: data.id,
        name: data.name,
        price: new Intl.NumberFormat('fr-FR').format(data.price) + ' FCFA',
        oldPrice: data.old_price ? new Intl.NumberFormat('fr-FR').format(data.old_price) + ' FCFA' : null,
        category: data.category,
        categoryLabel: data.category_label,
        image: data.image,
        badge: data.badge,
        stock: data.stock,
        description: data.description,
        seller: data.seller_name,
        seller_id: data.seller_id,
        rating: data.rating || 0,
        reviews: data.reviews || 0,
      });

      // Produits similaires (même catégorie)
      const { data: sim } = await supabase
        .from('products')
        .select('*')
        .eq('category', data.category)
        .neq('id', data.id)
        .limit(4);

      if (sim) {
        setSimilar(sim.map((p) => ({
          id: p.id,
          name: p.name,
          price: new Intl.NumberFormat('fr-FR').format(p.price) + ' FCFA',
          image: p.image,
          category: p.category,
          categoryLabel: p.category_label,
          badge: p.badge,
          seller_id: p.seller_id,
        })));
      }

      setLoading(false);
    }

    fetchProduct();
  }, [id]);

  useEffect(() => {
    if (!product) return;
    Promise.all([
      fetchReviews(product.id),
      fetchProductRating(product.id),
    ]).then(([list, stats]) => {
      setReviews(list);
      setRatingStats(stats);
    }).catch(() => {});
  }, [product?.id]);

  useEffect(() => {
    if (!product || !user) { setUserReview(null); return; }
    fetchUserReview(product.id, user.id).then(setUserReview).catch(() => {});
  }, [product?.id, user?.id]);

  if (loading) {
    return <div style={{ padding: 80, textAlign: 'center' }}>Chargement du produit…</div>;
  }

  if (error) {
    return (
      <div className={styles.notFound}>
        <h1>Erreur</h1>
        <p>{error}</p>
        <Link to="/" className={styles.backLink}>Retour à l'accueil</Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={styles.notFound}>
        <h1>Produit introuvable</h1>
        <Link to="/" className={styles.backLink}>Retour à l'accueil</Link>
      </div>
    );
  }

  const favorite = isFavorite(product.id);

  const handleAdd = () => {
    if (!product) return;
    const maxStock = typeof product.stock === 'number' ? product.stock : Infinity;
    if (maxStock <= 0) return;
    const qtyToAdd = Math.min(quantity, maxStock);
    for (let i = 0; i < qtyToAdd; i++) addItem(product);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) { alert('Connectez-vous pour laisser un avis.'); return; }
    if (reviewRating < 1 || reviewRating > 5) { alert('Note requise (1 à 5).'); return; }
    setSubmitting(true);
    try {
      await addReview({
        productId: product.id,
        userId: user.id,
        userName: user.name || user.email,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      const [list, stats, mine] = await Promise.all([
        fetchReviews(product.id),
        fetchProductRating(product.id),
        fetchUserReview(product.id, user.id),
      ]);
      setReviews(list);
      setRatingStats(stats);
      setUserReview(mine);
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      alert('Erreur : ' + (err.message || 'impossible de publier l\'avis'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to={`/category/${product.category}`} className={styles.breadcrumb}>
          <ArrowLeftIcon size={16} /> {product.categoryLabel}
        </Link>

        <div className={styles.layout}>
          <div className={styles.gallery}>
            <div className={styles.mainImage}>
              <img src={product.image} alt={product.name} />
              {product.badge && <span className={styles.badge}>{product.badge}</span>}
            </div>
          </div>

          <div className={styles.info}>
            <span className={styles.category}>{product.categoryLabel}</span>
            <h1 className={styles.title}>{product.name}</h1>

            <div className={styles.rating}>
              <div className={styles.stars}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon
                    key={i}
                    size={16}
                    weight={i < Math.round(ratingStats.avg) ? 'fill' : 'regular'}
                    className={i < Math.round(ratingStats.avg) ? styles.starFilled : styles.starEmpty}
                  />
                ))}
              </div>
              <span className={styles.ratingText}>
                {ratingStats.count > 0 ? `${ratingStats.avg} · ${ratingStats.count} avis` : 'Aucun avis pour le moment'}
              </span>
            </div>

            <div className={styles.priceBlock}>
              <span className={styles.price}>{product.price}</span>
              {product.oldPrice && <span className={styles.oldPrice}>{product.oldPrice}</span>}
            </div>

            <p className={styles.shortDescription}>{product.description}</p>

            <div className={styles.quantityBlock}>
              <label>Quantité</label>
              <div className={styles.quantity}>
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}><MinusIcon size={16} /></button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(q + 1, typeof product?.stock === 'number' ? product.stock : q + 1))}><PlusIcon size={16} /></button>
              </div>
            </div>

            <div className={styles.actions}>
              <button className={styles.addBtn} onClick={handleAdd} disabled={typeof product.stock === 'number' && product.stock <= 0}>
                <ShoppingBagIcon size={18} /> {typeof product.stock === 'number' && product.stock <= 0 ? 'Épuisé' : 'Ajouter au panier'}
              </button>
              <button
                className={`${styles.favoriteBtn} ${favorite ? styles.favoriteActive : ''}`}
                onClick={() => toggleFavorite(product)}
              >
                <HeartIcon size={20} weight={favorite ? 'fill' : 'regular'} />
              </button>
            </div>

            <div className={styles.features}>
              <div className={styles.feature}><TruckIcon size={18} /><div><strong>Livraison 48h</strong><span>Douala & Yaoundé</span></div></div>
              <div className={styles.feature}><ShieldCheckIcon size={18} /><div><strong>Paiement sécurisé</strong><span>Mobile Money & carte</span></div></div>
            </div>

            {product.seller && (
              <div className={styles.seller}>
                <StorefrontIcon size={18} />
                <div><span>Vendu par</span><strong>{product.seller}</strong></div>
              </div>
            )}
          </div>
        </div>

        <section className={styles.reviewsSection}>
          <h2 className={styles.reviewsTitle}>Avis clients {ratingStats.count > 0 ? `(${ratingStats.count})` : ''}</h2>

          {user ? (
            userReview ? (
              <div className={styles.alreadyReviewed}>
                Vous avez déjà noté ce produit ({userReview.rating}/5). Merci pour votre retour !
              </div>
            ) : (
              <form className={styles.reviewForm} onSubmit={handleSubmitReview}>
                <h3>Laisser un avis</h3>
                <div className={styles.reviewStars}>
                  {[1,2,3,4,5].map(n => (
                    <button
                      key={n}
                      type="button"
                      className={styles.reviewStarBtn}
                      onClick={() => setReviewRating(n)}
                      aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                    >
                      <StarIcon
                        size={24}
                        weight={n <= reviewRating ? 'fill' : 'regular'}
                        color={n <= reviewRating ? '#F59E0B' : '#D1D5DB'}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  className={styles.reviewTextarea}
                  placeholder="Votre avis (optionnel)..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={3}
                  maxLength={500}
                />
                <button type="submit" className={styles.reviewSubmit} disabled={submitting}>
                  {submitting ? 'Envoi…' : 'Publier mon avis'}
                </button>
              </form>
            )
          ) : (
            <div className={styles.loginPrompt}>
              <Link to="/login">Connectez-vous</Link> pour laisser un avis.
            </div>
          )}

          {reviews.length > 0 ? (
            <ul className={styles.reviewsList}>
              {reviews.map((r) => (
                <li key={r.id} className={styles.reviewItem}>
                  <div className={styles.reviewHeader}>
                    <strong>{r.user_name || 'Client'}</strong>
                    <div className={styles.reviewItemStars}>
                      {[1,2,3,4,5].map(n => (
                        <StarIcon key={n} size={14} weight={n <= r.rating ? 'fill' : 'regular'} color={n <= r.rating ? '#F59E0B' : '#D1D5DB'} />
                      ))}
                    </div>
                    <span className={styles.reviewDate}>
                      {new Date(r.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  {r.comment && <p className={styles.reviewComment}>{r.comment}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.noReviews}>Aucun avis pour ce produit pour l'instant.</p>
          )}
        </section>

        {similar.length > 0 && (
          <section className={styles.similar}>
            <h2>Vous aimerez aussi</h2>
            <div className={styles.similarGrid}>
              {similar.map((p) => <ProductCard key={p.id} {...p} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
