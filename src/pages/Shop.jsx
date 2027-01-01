import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, StorefrontIcon, MapPinIcon, PackageIcon, PhoneIcon } from '@phosphor-icons/react';
import { supabase } from '../lib/supabaseClient';
import ProductCard from '../components/ui/ProductCard/ProductCard';
import { fetchProductRatings } from '../services/reviewsService';
import styles from './Shop.module.css';

export default function Shop() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data: prof, error: profErr } = await supabase
          .from('public_profiles')
          .select('id, shop_name, bio, avatar_url, phone, address')
          .eq('id', id)
          .maybeSingle();
        if (profErr) throw profErr;
        if (!prof) { setError('Boutique introuvable.'); setLoading(false); return; }

        const { data: prods, error: prodErr } = await supabase
          .from('products')
          .select('*')
          .eq('seller_id', id)
          .order('created_at', { ascending: false });
        if (prodErr) throw prodErr;

        setProfile(prof);
        const ids = (prods || []).map(p => p.id);
        let ratings = {};
        try { ratings = await fetchProductRatings(ids); } catch {}
        const enriched = (prods || []).map(p => ({
          ...p,
          rating: ratings[p.id]?.avg || 0,
          reviewsCount: ratings[p.id]?.count || 0,
        }));
        setProducts(enriched);
      } catch (err) {
        setError(err.message || 'Erreur de chargement.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';

  if (loading) {
    return <div className={styles.page}><div className={styles.center}><p>Chargement…</p></div></div>;
  }
  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.center}>
          <h2>{error}</h2>
          <Link to="/" className={styles.backBtn}><ArrowLeftIcon size={16} /> Retour à la marketplace</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.backLink}><ArrowLeftIcon size={16} /> Retour à la marketplace</Link>

        <header className={styles.shopHeader}>
          <div className={styles.avatar}>
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt={profile.shop_name} />
              : <StorefrontIcon size={32} />}
          </div>
          <div className={styles.shopInfo}>
            <h1>{profile.shop_name || 'Boutique'}</h1>
            {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
            <div className={styles.meta}>
              {profile.address && <span><MapPinIcon size={14} /> {profile.address}</span>}
              {profile.phone && <span><PhoneIcon size={14} /> {profile.phone}</span>}
              <span><PackageIcon size={14} /> {products.length} produit{products.length > 1 ? 's' : ''}</span>
            </div>
          </div>
        </header>

        <section className={styles.productsSection}>
          <h2 className={styles.sectionTitle}>Produits</h2>
          {products.length === 0 ? (
            <p className={styles.empty}>Cette boutique n'a pas encore de produits.</p>
          ) : (
            <div className={styles.grid}>
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  price={formatPrice(p.price)}
                  image={p.image}
                  category={p.category}
                  categoryLabel={p.category_label || p.categoryLabel}
                  badge={p.badge}
                  oldPrice={p.old_price ? formatPrice(p.old_price) : null}
                  seller_id={p.seller_id}
                  stock={p.stock}
                  rating={p.rating}
                  reviewsCount={p.reviewsCount}
                  hideShopBtn
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
