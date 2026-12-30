import { supabase } from '../lib/supabaseClient';

export async function fetchReviews(productId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function addReview({ productId, userId, userName, rating, comment }) {
  const { data, error } = await supabase
    .from('reviews')
    .insert([{ product_id: productId, user_id: userId, user_name: userName, rating, comment }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUserReview(productId, userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function fetchProductRating(productId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('product_id', productId);
  if (error) throw error;
  const list = data || [];
  if (list.length === 0) return { avg: 0, count: 0 };
  const total = list.reduce((s, r) => s + r.rating, 0);
  return { avg: +(total / list.length).toFixed(1), count: list.length };
}

export async function fetchProductRatings(productIds) {
  if (!productIds || productIds.length === 0) return {};
  const { data, error } = await supabase
    .from('reviews')
    .select('product_id, rating')
    .in('product_id', productIds);
  if (error) throw error;
  const map = {};
  (data || []).forEach(r => {
    if (!map[r.product_id]) map[r.product_id] = { total: 0, count: 0 };
    map[r.product_id].total += r.rating;
    map[r.product_id].count += 1;
  });
  const out = {};
  Object.entries(map).forEach(([id, v]) => {
    out[id] = { avg: +(v.total / v.count).toFixed(1), count: v.count };
  });
  return out;
}
