import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const [isOpen, setIsOpen] = useState(false);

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

  // Charger le panier du bon user quand userId change
  useEffect(() => {
    setLoaded(false);
    try {
      const key = `4mboa-cart-${userId || 'guest'}`;
      const saved = localStorage.getItem(key);
      setItems(saved ? JSON.parse(saved) : []);
    } catch { setItems([]); }
    const t = setTimeout(() => setLoaded(true), 0);
    return () => clearTimeout(t);
  }, [userId]);

  // Sauvegarder sur la bonne clé (seulement quand chargé)
  useEffect(() => {
    if (!loaded) return;
    try {
      const key = `4mboa-cart-${userId || 'guest'}`;
      localStorage.setItem(key, JSON.stringify(items));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loaded]);

  // Rafraîchir les stocks depuis Supabase quand le panier s'ouvre
  useEffect(() => {
    if (!isOpen || items.length === 0) return;
    const ids = items.map(i => i.id);
    supabase.from('products').select('id, stock').in('id', ids).then(({ data }) => {
      if (!data) return;
      const stockMap = {};
      data.forEach(p => { stockMap[p.id] = p.stock; });
      setItems(prev => prev.map(item => {
        if (item.id in stockMap) {
          const newStock = stockMap[item.id];
          const newQty = typeof newStock === 'number' && newStock >= 0
            ? Math.min(item.quantity, newStock)
            : item.quantity;
          return { ...item, stock: newStock, quantity: newQty };
        }
        return item;
      }).filter(item => item.quantity > 0));
    });
  }, [isOpen]);

  const addItem = (product) => {
    const maxStock = typeof product.stock === 'number' ? product.stock : Infinity;
    if (maxStock <= 0) return false;

    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > maxStock) return prev;
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      // On stocke tous les champs du produit, y compris seller_id et stock
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsOpen(true);
    return true;
  };

  const removeItem = (id) => setItems((prev) => prev.filter((item) => item.id !== id));

  const updateQuantity = (id, quantity) => {
    if (quantity <= 0) { removeItem(id); return; }
    setItems((prev) => prev.map((item) => {
      if (item.id !== id) return item;
      const maxStock = typeof item.stock === 'number' ? item.stock : (parseInt(item.stock) || Infinity);
      return { ...item, quantity: Math.min(quantity, maxStock) };
    }));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => {
    const price = parseFloat(item.price.replace(/[^\d]/g, '')) || 0;
    return sum + price * item.quantity;
  }, 0);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const toggleCart = () => setIsOpen((prev) => !prev);

  return (
    <CartContext.Provider value={{ items, isOpen, totalItems, totalPrice, addItem, removeItem, updateQuantity, clearCart, openCart, closeCart, toggleCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart doit être utilisé dans un CartProvider');
  return context;
}
