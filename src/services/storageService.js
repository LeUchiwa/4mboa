import { supabase } from '../lib/supabaseClient';

// Upload de la photo de profil (bucket "avatars")
export async function uploadAvatar(file, userId) {
  const fileExt = file.name.split('.').pop();
  const filePath = `${userId}/avatar.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return data.publicUrl;
}

// Upload d'un document KYC (bucket "kyc-docs")
export async function uploadKycDoc(file, userId, docType) {
  const fileExt = file.name.split('.').pop();
  const filePath = `${userId}/${docType}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('kyc-docs')
    .upload(filePath, file, { upsert: true });

  if (uploadError) throw uploadError;
  
  // On renvoie le chemin (pas l'URL publique car le bucket est privé)
  return filePath;
}
