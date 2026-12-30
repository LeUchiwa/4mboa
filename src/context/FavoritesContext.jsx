import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

const FavoritesContext = createContext();

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loaded, setLoaded] = useState(false);

  // Écouter les changements d'auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data?.session?.user?.id || null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id || null);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // Charger les favoris du bon user quand userId change
  useEffect(() => {
    setLoaded(false);
    try {
      const key = `4mboa-favorites-${userId || 'guest'}`;
      const saved = localStorage.getItem(key);
      setFavorites(saved ? JSON.parse(saved) : []);
    } catch { setFavorites([]); }
    const t = setTimeout(() => setLoaded(true), 0);
    return () => clearTimeout(t);
  }, [userId]);

  // Sauvegarder sur la bonne clé
  useEffect(() => {
    if (!loaded) return;
    try {
      const key = `4mboa-favorites-${userId || 'guest'}`;
      localStorage.setItem(key, JSON.stringify(favorites));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, loaded]);

  const isFavorite = (id) => favorites.some((f) => f.id === id);

  const toggleFavorite = (product) => {
    setFavorites((prev) => {
      if (prev.some((f) => f.id === product.id)) {
        return prev.filter((f) => f.id !== product.id);
      }
      return [...prev, product];
    });
  };

  const removeFavorite = (id) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const clearFavorites = () => setFavorites([]);

  const totalFavorites = favorites.length;

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        totalFavorites,
        isFavorite,
        toggleFavorite,
        removeFavorite,
        clearFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites doit être utilisé dans un FavoritesProvider');
  }
  return context;
}
