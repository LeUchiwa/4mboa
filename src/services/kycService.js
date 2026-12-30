import { supabase } from '../lib/supabaseClient';

// Récupère les vendeurs par statut KYC
export async function fetchKycQueue() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, shop_name, email, phone, address, kyc_status, kyc_cni_recto, kyc_cni_verso, kyc_proof_address, kyc_rejection_reason, updated_at')
    .not('kyc_status', 'is', null)
    .neq('kyc_status', 'not_submitted')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Génère une URL signée temporaire pour un document KYC (1h)
export async function getKycDocUrl(path) {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from('kyc-docs')
    .createSignedUrl(path, 3600);
  if (error) throw error;
  return data?.signedUrl || null;
}

export async function validateKyc(userId) {
  const { data, error } = await supabase.rpc('validate_kyc', { p_user_id: userId });
  if (error) throw error;
  return data;
}

export async function rejectKyc(userId, reason) {
  const { data, error } = await supabase.rpc('reject_kyc', { p_user_id: userId, p_reason: reason });
  if (error) throw error;
  return data;
}

export async function revokeKyc(userId, reason) {
  const { data, error } = await supabase.rpc('revoke_kyc', { p_user_id: userId, p_reason: reason });
  if (error) throw error;
  return data;
}
