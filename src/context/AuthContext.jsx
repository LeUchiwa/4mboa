import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (authUser) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    setUser({
      id: authUser.id,
      email: authUser.email,
      name: data?.shop_name || authUser.user_metadata?.shop_name || 'Ma Boutique',
      avatar: data?.avatar_url || null,
      kycStatus: data?.kyc_status || 'not_submitted',
      kycRejectionReason: data?.kyc_rejection_reason || null,
      pack: data?.pack || 'starter',
      pack_expires_at: data?.pack_expires_at || null,
      pack_status: data?.pack_status || 'active',
      role: data?.role || 'customer',
      phone: data?.phone || '',
      address: data?.address || '',
      bio: data?.bio || '',
      momo_number: data?.momo_number || '',
      momo_operator: data?.momo_operator || 'mtn',
      shipping_douala: data?.shipping_douala ?? null,
      shipping_other: data?.shipping_other ?? null,
    });
    setLoading(false);
  };

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  };

  const register = async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, shop_name: username } },
    });
    if (error) throw error;
    return data.user;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const updateUser = async (updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, resetPassword, updatePassword }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return context;
}
