import { supabase } from '../lib/supabaseClient';

export async function fetchProducts(filters = {}) {
  let query = supabase.from('products').select('*').order('created_at', { ascending: false });
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.sellerId) query = query.eq('seller_id', filters.sellerId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createProduct(product) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Vous devez être connecté pour ajouter un produit.');

  const payload = {
    ...product,
    seller_id: user.id, // <-- Lien avec l'utilisateur connecté
  };

  const { data, error } = await supabase
    .from('products')
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error('Erreur Supabase:', error);
    throw error;
  }
  return data;
}

export async function updateProduct(id, updates) {
  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
  return true;
}
