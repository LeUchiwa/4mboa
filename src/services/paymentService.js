import { supabase } from '../lib/supabaseClient';
import { PAYMENT_CODES } from '../data/paymentCodes';

const MERCHANT_CODE = '426856';
const MERCHANT_ACCOUNT = '694605929';

export async function createPaymentRequest({ email, phone, pack, amount, operator = 'mtn', paymentCode: providedCode }) {
  const reference = 'PAY-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  let paymentCode = providedCode;
  if (!paymentCode) {
    const codeBuilder = PAYMENT_CODES[operator]?.buildCode || PAYMENT_CODES.mtn.buildCode;
    paymentCode = codeBuilder(amount);
  }

  const { data, error } = await supabase
    .from('payments')
    .insert([{ email, phone, pack, amount, reference, payment_code: paymentCode, status: 'pending' }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function checkPaymentStatus(reference) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('reference', reference)
    .single();
  if (error) throw error;
  return data;
}

export async function confirmPayment(id) {
  // 1. Récupérer le paiement
  const { data: payment, error: fetchError } = await supabase
    .from('payments')
    .select('*')
    .eq('id', id)
    .single();
  if (fetchError) throw fetchError;

  // 2. Mettre à jour le statut
  const { error: updateError } = await supabase
    .from('payments')
    .update({ status: 'confirmed', paid_at: new Date().toISOString() })
    .eq('id', id);
  if (updateError) throw updateError;

  // 3. Activer le pack sur le profil du vendeur (par email)
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + 1); // +1 mois

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      pack: payment.pack,
      pack_status: 'active',
      pack_expires_at: expiresAt.toISOString(),
    })
    .eq('email', payment.email);
  if (profileError) throw profileError;

  return true;
}

export async function fetchAllPayments() {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchAdminStats() {
  const [vendors, products, orders, payments] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('payments').select('*').eq('status', 'confirmed'),
  ]);
  const revenue = (payments.data || []).reduce((sum, p) => sum + p.amount, 0);
  return {
    vendors: vendors.count || 0,
    products: products.count || 0,
    orders: orders.count || 0,
    revenue,
  };
}

// Produits enrichis avec infos vendeur (pour l'admin)
export async function fetchAllProductsAdmin() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const sellerIds = [...new Set((data || []).map(p => p.seller_id).filter(Boolean))];
  const profilesMap = {};
  if (sellerIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, shop_name, email')
      .in('id', sellerIds);
    (profiles || []).forEach(pr => { profilesMap[pr.id] = pr; });
  }

  return (data || []).map(p => ({
    ...p,
    vendor_shop: profilesMap[p.seller_id]?.shop_name || p.seller_name || '—',
    vendor_email: profilesMap[p.seller_id]?.email || '—',
    product_status: (p.stock ?? 0) > 0 ? 'online' : 'out_of_stock',
  }));
}

export async function deleteProductAdmin(productId) {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw error;
}
