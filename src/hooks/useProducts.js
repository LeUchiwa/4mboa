import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { fetchProductRatings } from '../services/reviewsService';

export function useProducts(filters = {}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      let query = supabase.from('products').select('*').order('created_at', { ascending: false });
      if (filters.category) query = query.eq('category', filters.category);
      if (filters.badge) query = query.eq('badge', filters.badge);
      if (filters.limit) query = query.limit(filters.limit);
      const { data, error } = await query;
      if (error) {
        setError(error);
      } else {
        const ids = (data || []).map(p => p.id);
        let ratings = {};
        try { ratings = await fetchProductRatings(ids); } catch {}
        const formatted = (data || []).map(p => {
          const f = formatProduct(p);
          const r = ratings[p.id];
          return { ...f, rating: r?.avg || 0, reviewsCount: r?.count || 0 };
        });
        setProducts(formatted);
      }
      setLoading(false);
    }
    fetchProducts();
  }, [filters.category, filters.badge, filters.limit]);

  return { products, loading, error };
}

function formatProduct(p) {
  return {
    id: p.id,
    name: p.name,
    price: formatPrice(p.price),
    oldPrice: p.old_price ? formatPrice(p.old_price) : null,
    category: p.category,
    categoryLabel: p.category_label,
    image: p.image,
    badge: p.badge,
    description: p.description,
    seller: p.seller_name,
    seller_id: p.seller_id,
    rating: p.rating,
    reviews: p.reviews,
    stock: p.stock,
    inStock: p.stock > 0,
  };
}

function formatPrice(value) {
  return new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';
}
