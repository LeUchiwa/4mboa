import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, SlidersIcon } from '@phosphor-icons/react';
import ProductCard from '../components/ui/ProductCard/ProductCard';
import { useProducts } from '../hooks/useProducts';
import styles from './Category.module.css';

const CATEGORIES_INFO = {
  alimentaire: { name: 'Alimentaire', description: 'Produits du terroir et saveurs authentiques.', image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1600&q=80' },
  artisanat: { name: 'Artisanat', description: 'Objets façonnés à la main.', image: 'https://images.unsplash.com/photo-1523805009345-7448845a9e53?auto=format&fit=crop&w=1600&q=80' },
  mode: { name: 'Mode', description: 'Créations vestimentaires et accessoires.', image: 'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=1600&q=80' },
  technologie: { name: 'Technologie', description: 'Électronique de pointe.', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80' },
  automobile: { name: 'Automobile', description: 'Accessoires auto.', image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80' },
};

export default function Category() {
  const { slug } = useParams();
  const category = CATEGORIES_INFO[slug];
  const { products, loading } = useProducts({ category: slug });
  const [sortBy, setSortBy] = useState('default');

  if (!category) {
    return <div style={{ padding: 80 }}><h1>Catégorie introuvable</h1><Link to="/">Retour</Link></div>;
  }

  const sorted = [...products].sort((a, b) => {
    if (sortBy === 'price-asc') return parseFloat(a.price.replace(/\s/g, '')) - parseFloat(b.price.replace(/\s/g, ''));
    if (sortBy === 'price-desc') return parseFloat(b.price.replace(/\s/g, '')) - parseFloat(a.price.replace(/\s/g, ''));
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  });

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <img src={category.image} alt={category.name} className={styles.heroImage} />
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <Link to="/" className={styles.breadcrumb}><ArrowLeftIcon size={16} /> Accueil</Link>
          <h1 className={styles.heroTitle}>{category.name}</h1>
          <p className={styles.heroDescription}>{category.description}</p>
          <span className={styles.heroCount}>{loading ? '…' : `${products.length} produits`}</span>
        </div>
      </header>
      <div className={styles.toolbar}>
        <div className={styles.inner}>
          <div className={styles.resultCount}><SlidersIcon size={16} /><span>{loading ? 'Chargement…' : `${products.length} résultat(s)`}</span></div>
          <div className={styles.sort}>
            <label>Trier par :</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="default">Pertinence</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="rating">Meilleures notes</option>
            </select>
          </div>
        </div>
      </div>
      <section className={styles.products}>
        <div className={styles.grid}>
          {sorted.map((p) => <ProductCard key={p.id} {...p} />)}
        </div>
        {!loading && products.length === 0 && <p className={styles.empty}>Aucun produit dans cette catégorie.</p>}
      </section>
    </div>
  );
}
