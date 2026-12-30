import { useState, useEffect, useRef } from 'react';
import { ListIcon, MagnifyingGlassIcon, ShoppingBagIcon, UserIcon, HeartIcon, XIcon, CaretRightIcon, SignOutIcon, PackageIcon, GearIcon } from '@phosphor-icons/react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';
import { useFavorites } from '../../../context/FavoritesContext';
import { useProducts } from '../../../hooks/useProducts';
import { CATEGORIES } from '../../../data/products';
import styles from './Header.module.css';

const NAV_LINKS = [
  { label: 'Nouveautés', to: '/nouveautes' },
  { label: 'Alimentaire', to: '/category/alimentaire' },
  { label: 'Artisanat', to: '/category/artisanat' },
  { label: 'Mode', to: '/category/mode' },
  { label: 'Technologie', to: '/category/technologie' },
  { label: 'Automobile', to: '/category/automobile' },
];

export default function Header() {
  const { totalItems, openCart } = useCart();
  const { user, logout } = useAuth();
  const isVendor = Boolean(user?.pack_expires_at);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMenuOpen(false);
    navigate('/');
  };
  const { totalFavorites } = useFavorites();
  const { products } = useProducts();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    if (query.length < 2) { setSuggestions([]); return; }
    const q = query.toLowerCase();
    const matches = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.categoryLabel && p.categoryLabel.toLowerCase().includes(q))
    ).slice(0, 5);
    setSuggestions(matches);
  }, [query, products]);

  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/recherche?q=${encodeURIComponent(query.trim())}`);
      setShowSuggestions(false);
      setQuery('');
    }
  };

  const handleSuggestionClick = (product) => {
    navigate(`/product/${product.id}`);
    setShowSuggestions(false);
    setQuery('');
  };

  return (
    <header className={styles.header}>
      <div className={styles.announcement}>
        <span>Livraison offerte dès 50 000 FCFA · Éditions limitées chaque semaine</span>
      </div>

      <div className={styles.main}>
        <div className={styles.inner}>
          <button className={styles.iconButton} aria-label="Menu" onClick={() => setMenuOpen(true)}>
            <ListIcon size={24} weight="light" />
          </button>

          <Link to="/" className={styles.logo}>
            <img src="/images/logo-4mboa.svg" alt="4MBOA" className={styles.logoImg} />
          </Link>

          <div className={styles.searchWrapper} ref={searchRef}>
            <form className={styles.search} onSubmit={handleSubmit}>
              <MagnifyingGlassIcon size={18} weight="light" className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Rechercher un produit, une collection…"
                className={styles.searchInput}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
              />
              {query && (
                <button type="button" className={styles.clearBtn} onClick={() => setQuery('')} aria-label="Effacer">
                  <XIcon size={16} />
                </button>
              )}
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className={styles.suggestions}>
                {suggestions.map((p) => (
                  <button key={p.id} className={styles.suggestion} onClick={() => handleSuggestionClick(p)}>
                    <img src={p.image} alt={p.name} className={styles.suggestionImage} />
                    <div className={styles.suggestionInfo}>
                      <span className={styles.suggestionName}>{p.name}</span>
                      <span className={styles.suggestionCategory}>{p.categoryLabel}</span>
                    </div>
                    <span className={styles.suggestionPrice}>{p.price}</span>
                  </button>
                ))}
                <button type="button" className={styles.suggestionAll} onClick={handleSubmit}>
                  Voir tous les résultats pour « {query} »
                </button>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            {isVendor ? (
              <Link to="/vendor/dashboard" className={styles.vendorBtn}>Espace vendeur</Link>
            ) : (
              <Link to="/vendor/packs" className={styles.vendorBtn}>Devenir vendeur</Link>
            )}
            <Link to="/favoris" className={styles.iconButton} aria-label="Favoris">
              <HeartIcon size={20} weight="light" />
              {totalFavorites > 0 && <span className={styles.badge}>{totalFavorites}</span>}
            </Link>
            {user ? (
              <div className={styles.userMenu} ref={dropdownRef}>
                <button
                  className={styles.userTrigger}
                  onClick={() => setDropdownOpen(o => !o)}
                  aria-label="Mon compte"
                >
                  <UserIcon size={20} weight="light" />
                  <span className={styles.userName}>{user.name || user.email?.split('@')[0]}</span>
                </button>
                {dropdownOpen && (
                  <div className={styles.dropdown}>
                    <div className={styles.dropdownHeader}>
                      <strong>{user.name || 'Utilisateur'}</strong>
                      <span>{user.email}</span>
                    </div>
                    <Link to="/profile" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                      <UserIcon size={16} /> Mon profil
                    </Link>
                    <Link to="/mes-commandes" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                      <ShoppingBagIcon size={16} /> Mes commandes
                    </Link>
                    <Link to="/favoris" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                      <HeartIcon size={16} /> Mes favoris
                    </Link>
                    {isVendor && (
                      <Link to="/vendor/dashboard" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                        <PackageIcon size={16} /> Espace vendeur
                      </Link>
                    )}
                    {user.role === 'admin' && (
                      <Link to="/admin/payments" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                        <GearIcon size={16} /> Admin
                      </Link>
                    )}
                    <div className={styles.dropdownDivider} />
                    <button className={styles.dropdownLogout} onClick={handleLogout}>
                      <SignOutIcon size={16} /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className={styles.iconButton} aria-label="Mon compte">
                <UserIcon size={20} weight="light" />
              </Link>
            )}
            <button className={styles.iconButton} aria-label="Panier" onClick={openCart}>
              <ShoppingBagIcon size={20} weight="light" />
              {totalItems > 0 && <span className={styles.badge}>{totalItems}</span>}
            </button>
          </div>
        </div>
      </div>

      <nav className={styles.nav}>
        <div className={styles.navInner}>
          {NAV_LINKS.map((link) => <Link key={link.to} to={link.to}>{link.label}</Link>)}
        </div>
      </nav>

      {menuOpen && (
        <>
          <div className={styles.menuOverlay} onClick={() => setMenuOpen(false)} />
          <aside className={styles.menuDrawer}>
            <div className={styles.menuHeader}>
              <span className={styles.menuTitle}>Menu</span>
              <button className={styles.iconButton} onClick={() => setMenuOpen(false)} aria-label="Fermer"><XIcon size={22} /></button>
            </div>
            <div className={styles.menuSection}>
              <span className={styles.menuSectionTitle}>Navigation</span>
              <Link to="/" onClick={() => setMenuOpen(false)}>Accueil</Link>
              <Link to="/nouveautes" onClick={() => setMenuOpen(false)}>Nouveautés</Link>
              <Link to="/categories" onClick={() => setMenuOpen(false)}>Toutes les catégories</Link>
              <Link to="/favoris" onClick={() => setMenuOpen(false)}>Mes favoris</Link>
            </div>
            <div className={styles.menuSection}>
              <span className={styles.menuSectionTitle}>Catégories</span>
              {CATEGORIES.map((cat) => (
                <Link key={cat.slug} to={`/category/${cat.slug}`} onClick={() => setMenuOpen(false)} className={styles.menuCategoryLink}>
                  {cat.name}<CaretRightIcon size={16} />
                </Link>
              ))}
            </div>
            <div className={styles.menuSection}>
              <span className={styles.menuSectionTitle}>Compte</span>
              {user ? (
                <>
                  <Link to="/profile" onClick={() => setMenuOpen(false)}>Mon profil</Link>
                  {isVendor ? (
                    <Link to="/vendor/dashboard" onClick={() => setMenuOpen(false)}>Espace vendeur</Link>
                  ) : (
                    <Link to="/vendor/packs" onClick={() => setMenuOpen(false)}>Devenir vendeur</Link>
                  )}
                  {user.role === 'admin' && (
                    <Link to="/admin/payments" onClick={() => setMenuOpen(false)}>Admin</Link>
                  )}
                  <button className={styles.menuLogout} onClick={handleLogout}>Se déconnecter</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>Se connecter</Link>
                  <Link to="/vendor/packs" onClick={() => setMenuOpen(false)}>Devenir vendeur</Link>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </header>
  );
}
