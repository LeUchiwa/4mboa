import { supabase } from '../lib/supabaseClient';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SquaresFourIcon, PackageIcon, ShoppingBagIcon, ChartBarIcon, SignOutIcon, ArrowLeftIcon, PlusIcon, PencilSimpleIcon, TrashIcon, MagnifyingGlassIcon, CircleNotchIcon, ShieldCheckIcon, UserIcon, UploadSimpleIcon, CheckCircleIcon, MoneyIcon, IdentificationCardIcon, FileTextIcon, XCircleIcon, ClockIcon, PhoneIcon, MapPinIcon, InfoIcon, EnvelopeIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { usePackStatus } from '../hooks/usePackStatus';
import { fetchProducts, createProduct, updateProduct, deleteProduct } from '../services/productsService';
import { uploadAvatar, uploadKycDoc } from '../services/storageService';
import { fetchVendorOrders, markVendorOrdersAsRead, fetchUnreadOrdersCount, subscribeToNewOrders, subscribeToOrderUpdates, updateOrderStatus, callReleaseDueEscrows, callRefundStaleOrders, fetchVendorPayoutSummary, fetchVendorPayouts, fetchPayoutTickets } from '../services/ordersService';
import { SALES_CHART, STATUS_LABELS } from '../data/vendor';
import { computeSalesLast7Days, computeStatusDistribution, computeTopProducts, computeKPIs, filterOrdersByPeriod, getSalesBuckets } from '../utils/vendorStats';
import ProductModal from '../components/vendor/ProductModal';
import ConfirmModal from '../components/vendor/ConfirmModal';
import OrderDetailModal from '../components/vendor/OrderDetailModal';
import styles from './VendorDashboard.module.css';

const MENU_ITEMS = [
  { id: 'overview', label: "Vue d'ensemble", icon: SquaresFourIcon },
  { id: 'products', label: 'Mes produits', icon: PackageIcon },
  { id: 'orders', label: 'Commandes', icon: ShoppingBagIcon },
  { id: 'payouts', label: 'Reversements', icon: MoneyIcon },
  { id: 'kyc', label: 'Vérification KYC', icon: ShieldCheckIcon },
  { id: 'profile', label: 'Mon profil', icon: UserIcon },
];

export default function VendorDashboard() {
  const { user, logout, updateUser } = useAuth();
  const kycVerified = user?.kycStatus === 'verified';
  // Tant que le KYC n'est pas vérifié, seuls KYC + Profil sont accessibles
  const allowedTabs = kycVerified ? null : ['kyc', 'profile'];
  const { isExpired, daysLeft, showTimer } = usePackStatus(user?.pack_expires_at, user?.pack_status);
  const navigate = useNavigate();
  useEffect(() => { if (!user) navigate('/vendor'); }, [user, navigate]);
  const [activeTab, setActiveTab] = useState('overview');
  const [period, setPeriod] = useState('7d');
  const [productSearch, setProductSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const showToast = (t) => {
    setToast(t);
    setTimeout(() => setToast(null), 6000);
  };
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingOrder, setUpdatingOrder] = useState(false);
  const [payoutSummary, setPayoutSummary] = useState({ pendingAmount: 0, paidAmount: 0, pendingCount: 0, paidCount: 0 });
  const [payouts, setPayouts] = useState([]);
  const [payoutTickets, setPayoutTickets] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    shop_name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    bio: user?.bio || '',
    momo_number: user?.momo_number || '',
    momo_operator: user?.momo_operator || 'mtn',
    shipping_douala: user?.shipping_douala ?? '',
    shipping_other: user?.shipping_other ?? '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [kycFiles, setKycFiles] = useState({ recto: null, verso: null, proof: null });
  const [kycUploading, setKycUploading] = useState(false);

  // Sync profileForm quand user change (fix bug : champs vides au chargement si user est async)
  useEffect(() => {
    if (user) {
      setProfileForm({
        shop_name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        bio: user.bio || '',
        momo_number: user.momo_number || '',
        momo_operator: user.momo_operator || 'mtn',
        shipping_douala: user.shipping_douala ?? '',
        shipping_other: user.shipping_other ?? '',
      });
    }
  }, [user?.id]);

  const loadData = useCallback(async () => {
    if (!user) return;
    try { await callReleaseDueEscrows(); } catch {}
    try { await callRefundStaleOrders(); } catch {}
    setLoading(true);
    try {
      const [productsData, ordersData, payoutsData, ticketsData] = await Promise.all([
        fetchProducts({ sellerId: user.id }),
        fetchVendorOrders(user.id),
        fetchVendorPayouts(user.id),
        fetchPayoutTickets(user.id),
      ]);
      setProducts(productsData);
      setOrders(ordersData);
      setPayouts(payoutsData || []);
      setPayoutTickets(ticketsData || []);
      if (user?.id) {
        try {
          const summary = await fetchVendorPayoutSummary(user.id);
          setPayoutSummary(summary);
        } catch {}
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  // Notifications : compteur non lues + abonnement Realtime
  useEffect(() => {
    if (!user?.id) return;
    fetchUnreadOrdersCount(user.id).then(setUnreadCount).catch(() => {});

    const unsubNew = subscribeToNewOrders(user.id, (newOrder) => {
      setUnreadCount(n => n + 1);
      showToast({ type: 'info', message: `🎉 Nouvelle commande de ${newOrder.customer_name} — ${formatPrice(newOrder.total)}` });
    });

    const unsubUpdates = subscribeToOrderUpdates(user.id, (oldOrder, newOrder) => {
      // Escrow libéré (commande livrée / confirmée / auto-release / arbitrage)
      if (newOrder.escrow_status === 'released' && oldOrder.escrow_status !== 'released') {
        showToast({ type: 'success', message: `💰 ${formatPrice(newOrder.seller_payout)} libérés — Commande #${newOrder.id.toString().slice(-4)}` });
      }
      // Commande remboursée au client (annulation vendeur, litige, auto-refund)
      if (newOrder.escrow_status === 'refunded' && oldOrder.escrow_status !== 'refunded') {
        showToast({ type: 'warning', message: `⚠️ Commande #${newOrder.id.toString().slice(-4)} remboursée au client` });
      }
    });

    return () => {
      unsubNew();
      unsubUpdates();
    };
  }, [user?.id]);

  if (!user) return null;

  if (!user?.pack_expires_at) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <h2>Espace réservé aux vendeurs</h2>
        <p>Vous devez d'abord souscrire à un pack pour accéder à cet espace.</p>
        <Link to="/vendor/packs">Voir les packs</Link>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center', background: 'var(--color-bg-alt)' }}>
        <h1 style={{ fontFamily: 'var(--font-title)', fontSize: 32, fontWeight: 800, marginBottom: 16 }}>Abonnement expiré</h1>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'var(--color-gray)', marginBottom: 24, maxWidth: 480 }}>
          Votre pack a expiré. Pour continuer à vendre sur 4MBOA, veuillez renouveler votre abonnement.
        </p>
        <Link to="/vendor/packs" style={{ background: 'var(--color-primary)', color: 'white', padding: '14px 32px', borderRadius: 999, fontFamily: 'var(--font-title)', fontWeight: 700, textDecoration: 'none' }}>
          Renouveler mon pack
        </Link>
        <button onClick={async () => { await logout(); navigate('/'); }} style={{ marginTop: 16, background: 'none', border: 'none', color: 'var(--color-gray)', cursor: 'pointer', textDecoration: 'underline' }}>
          Se déconnecter
        </button>
      </div>
    );
  }

  useEffect(() => {
    if (activeTab === 'orders' && user?.id && unreadCount > 0) {
      markVendorOrdersAsRead(user.id).then(() => setUnreadCount(0)).catch(() => {});
    }
  }, [activeTab, user?.id]);

  const handleLogout = async () => { await logout(); navigate('/'); };

  const handleUpdateOrderStatus = async (orderId, newStatus, reason) => {
    setUpdatingOrder(true);
    try {
      const updated = await updateOrderStatus(orderId, newStatus, reason);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updated } : o));
      if (newStatus === 'cancelled') {
        // Annulation : on ferme la modale (le formulaire de raison ne doit pas rester figé)
        setSelectedOrder(null);
      } else if (selectedOrder?.id === orderId) {
        setSelectedOrder(prev => ({ ...prev, ...updated }));
      }
    } catch (err) {
      alert('Erreur : ' + (err.message || 'Impossible de mettre à jour le statut'));
    } finally {
      setUpdatingOrder(false);
    }
  };

  const handleSave = async (payload, id) => {
    try {
      if (id) {
        const updated = await updateProduct(id, payload);
        setProducts(prev => prev.map(p => p.id === id ? updated : p));
      } else {
        const created = await createProduct(payload);
        setProducts(prev => [created, ...prev]);
      }
    } catch (err) { alert(err.message); }
  };

  const handleDelete = async () => {
    if (!deletingProduct) return;
    setActionLoading(true);
    try {
      await deleteProduct(deletingProduct.id);
      setProducts(prev => prev.filter(p => p.id !== deletingProduct.id));
      setDeletingProduct(null);
    } catch (err) { alert('Erreur : ' + err.message); }
    finally { setActionLoading(false); }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({
        shop_name: profileForm.shop_name,
        phone: profileForm.phone,
        address: profileForm.address,
        bio: profileForm.bio,
        momo_number: profileForm.momo_number,
        momo_operator: profileForm.momo_operator,
        shipping_douala: profileForm.shipping_douala === '' ? null : Number(profileForm.shipping_douala),
        shipping_other: profileForm.shipping_other === '' ? null : Number(profileForm.shipping_other),
      }).eq('id', user.id);
      if (error) throw error;
      updateUser({
        name: profileForm.shop_name,
        phone: profileForm.phone,
        address: profileForm.address,
        bio: profileForm.bio,
        momo_number: profileForm.momo_number,
        momo_operator: profileForm.momo_operator,
        shipping_douala: profileForm.shipping_douala === '' ? null : Number(profileForm.shipping_douala),
        shipping_other: profileForm.shipping_other === '' ? null : Number(profileForm.shipping_other),
      });
      alert('Profil mis à jour !');
    } catch (err) { alert('Erreur : ' + err.message); }
    finally { setProfileSaving(false); }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const url = await uploadAvatar(file, user.id);
      await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
      updateUser({ avatar: url });
      alert('Photo mise à jour !');
    } catch (err) { alert('Erreur : ' + err.message); }
  };

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    if (!kycFiles.recto) { alert("Veuillez fournir la pièce d'identité (Recto)."); return; }
    if (!kycFiles.verso) { alert("Veuillez fournir la pièce d'identité (Verso)."); return; }
    if (!kycFiles.proof) { alert("Veuillez fournir le justificatif de domicile."); return; }
    setKycUploading(true);
    try {
      const updates = { kyc_status: 'pending' };
      if (kycFiles.recto) updates.kyc_cni_recto = await uploadKycDoc(kycFiles.recto, user.id, 'cni_recto');
      if (kycFiles.verso) updates.kyc_cni_verso = await uploadKycDoc(kycFiles.verso, user.id, 'cni_verso');
      if (kycFiles.proof) updates.kyc_proof_address = await uploadKycDoc(kycFiles.proof, user.id, 'proof_address');
      await supabase.from('profiles').update(updates).eq('id', user.id);
      updateUser({ kycStatus: 'pending' });
      alert('Dossier KYC soumis !');
    } catch (err) { alert('Erreur : ' + err.message); }
    finally { setKycUploading(false); }
  };

  const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';
  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()));

  // Calculs basés sur les vraies commandes
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = orders.length;
  const periodOrders = useMemo(() => filterOrdersByPeriod(orders, period), [orders, period]);
  const salesData = useMemo(() => getSalesBuckets(periodOrders, period), [periodOrders, period]);
  const statusData = useMemo(() => computeStatusDistribution(periodOrders), [periodOrders]);
  const topProducts = useMemo(() => computeTopProducts(periodOrders, 5), [periodOrders]);
  const kpis = useMemo(() => computeKPIs(periodOrders), [periodOrders]);

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link to="/" className={styles.brand}><img src="/images/logo-4mboa.svg" alt="4MBOA" style={{ height: 40 }} /></Link>
        <nav className={styles.menu}>
          {(kycVerified ? MENU_ITEMS : MENU_ITEMS.filter(i => ['kyc', 'profile'].includes(i.id))).map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={`${styles.menuItem} ${activeTab === item.id ? styles.menuItemActive : ''}`} onClick={() => setActiveTab(item.id)}>
                <Icon size={18} />
                {item.label}
                {item.id === 'orders' && unreadCount > 0 && (
                  <span style={{
                    background: '#CE1126',
                    color: 'white',
                    borderRadius: 999,
                    padding: '2px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    marginLeft: 'auto',
                  }}>{unreadCount}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.vendorCard}>
            {user.avatar ? <img src={user.avatar} alt="Avatar" className={styles.avatar} /> : <div className={styles.avatarPlaceholder}><UserIcon size={20} /></div>}
            <div><strong>{user.name}</strong><span>{user.email}</span></div>
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout}><SignOutIcon size={16} /> Déconnexion</button>
        </div>
      </aside>

      <main className={styles.main}>
        {showTimer && !isExpired && (
          <div style={{ background: daysLeft <= 3 ? '#FEE2E2' : '#FEF3C7', border: `1px solid ${daysLeft <= 3 ? '#FCA5A5' : '#FCD34D'}`, borderRadius: 12, padding: '12px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <span style={{ fontFamily: 'var(--font-title)', fontSize: 14, fontWeight: 600, color: daysLeft <= 3 ? '#991B1B' : '#92400E' }}>
              ⏰ Votre pack expire dans <strong>{daysLeft} jour{daysLeft > 1 ? 's' : ''}</strong>
            </span>
            <Link to="/vendor/packs" style={{ fontFamily: 'var(--font-title)', fontSize: 13, fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'underline' }}>
              Renouveler maintenant →
            </Link>
          </div>
        )}
        <header className={styles.topbar}>
          <div><h1 className={styles.pageTitle}>{MENU_ITEMS.find(m => m.id === activeTab)?.label}</h1><p className={styles.welcome}>Bonjour, {user.name} 👋</p></div>
          <Link to="/" className={styles.backToSite}><ArrowLeftIcon size={16} /> Retour au site</Link>
        </header>

        {!kycVerified && (
          <div className={styles.kycBlockBanner}>
            <ShieldCheckIcon size={20} />
            <div>
              <strong>Vérification KYC requise</strong>
              <span>Pour accéder à toutes les fonctionnalités du dashboard (produits, commandes, reversements), vous devez faire valider votre identité.</span>
            </div>
            <button
              className={styles.kycBlockBtn}
              onClick={() => setActiveTab('kyc')}
            >
              Compléter mon KYC
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className={styles.content}>
            <div className={styles.periodFilter}>
              {[{id: '7d', label: '7 jours'}, {id: '30d', label: '30 jours'}, {id: '90d', label: '90 jours'}, {id: 'all', label: 'Tout'}].map(p => (
                <button
                  key={p.id}
                  className={`${styles.periodBtn} ${period === p.id ? styles.periodActive : ''}`}
                  onClick={() => setPeriod(p.id)}
                >{p.label}</button>
              ))}
              <span className={styles.periodHint}>
                {periodOrders.length} commande{periodOrders.length > 1 ? 's' : ''} sur la période
              </span>
            </div>
            <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <div className={styles.statCard}><div className={styles.statHeader}><span>Produits</span></div><strong className={styles.statValue}>{products.length}</strong></div>
              <div className={styles.statCard}><div className={styles.statHeader}><span>Ventes totales</span></div><strong className={styles.statValue}>{formatPrice(kpis.totalRevenue)}</strong></div>
              <div className={styles.statCard}><div className={styles.statHeader}><span>Commandes</span></div><strong className={styles.statValue}>{kpis.totalOrders}</strong></div>
              <div className={styles.statCard}><div className={styles.statHeader}><span>Panier moyen</span></div><strong className={styles.statValue}>{formatPrice(kpis.panierMoyen)}</strong></div>
              <div className={styles.statCard}><div className={styles.statHeader}><span>Taux de livraison</span></div><strong className={styles.statValue}>{kpis.deliveryRate.toFixed(0)}%</strong></div>
            </div>

            <div className={styles.chartsRow}>
              <div className={styles.chartCard}>
                <div className={styles.chartHeader}><h2>Ventes (7 jours)</h2></div>
                <div className={styles.barChart}>
                  {salesData.map((d, i) => {
                    const maxVal = Math.max(...salesData.map(x => x.value), 1);
                    const height = (d.value / maxVal) * 100;
                    return (
                      <div key={i} className={styles.barCol} title={`${d.label} : ${formatPrice(d.value)}`}>
                        <div className={styles.barColumn}>
                          <div className={styles.barFill} style={{ height: `${height}%` }}>
                            {d.value > 0 && <span className={styles.barValue}>{Math.round(d.value / 1000)}k</span>}
                          </div>
                        </div>
                        <span className={styles.barDay}>{d.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={styles.chartCard}>
                <div className={styles.chartHeader}><h2>Répartition des commandes</h2></div>
                {statusData.length > 0 ? (
                  <div className={styles.pieWrap}>
                    <div className={styles.pieChart} style={{
                      background: `conic-gradient(${(() => {
                        const total = statusData.reduce((s, d) => s + d.value, 0);
                        let acc = 0;
                        return statusData.map(d => {
                          const start = (acc / total) * 360;
                          acc += d.value;
                          const end = (acc / total) * 360;
                          return `${d.color} ${start}deg ${end}deg`;
                        }).join(', ');
                      })()})`
                    }}>
                      <div className={styles.pieHole}>
                        <strong>{statusData.reduce((s, d) => s + d.value, 0)}</strong>
                        <span>commandes</span>
                      </div>
                    </div>
                    <div className={styles.pieLegend}>
                      {statusData.map((d, i) => (
                        <div key={i} className={styles.legendItem}>
                          <span className={styles.legendDot} style={{ background: d.color }} />
                          <span className={styles.legendLabel}>{d.name}</span>
                          <strong className={styles.legendVal}>{d.value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className={styles.chartEmpty}>Aucune commande</p>
                )}
              </div>
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartHeader}><h2>Top 5 produits</h2></div>
              {topProducts.length === 0 ? (
                <p className={styles.chartEmpty}>Aucune vente pour le moment</p>
              ) : (
                <div className={styles.topList}>
                  {topProducts.map((p, i) => (
                    <div key={i} className={styles.topItem}>
                      <span className={styles.topRank}>#{i + 1}</span>
                      <div className={styles.topInfo}>
                        <strong>{p.name}</strong>
                        <span>{p.quantity} vendu{p.quantity > 1 ? 's' : ''}</span>
                      </div>
                      <strong className={styles.topRevenue}>{formatPrice(p.revenue)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className={styles.content}>
            <div className={styles.cardHeader}><h2>Mes produits ({products.length})</h2><button className={styles.primaryBtn} onClick={() => { setEditingProduct(null); setModalOpen(true); }}><PlusIcon size={16} /> Ajouter</button></div>
            <div className={styles.searchBar}><MagnifyingGlassIcon size={18} /><input type="text" placeholder="Rechercher…" value={productSearch} onChange={e => setProductSearch(e.target.value)} /></div>
            {loading ? <p>Chargement…</p> : (
              <div className={styles.table}>
                <div className={`${styles.tableRow} ${styles.tableHead}`}><span>Produit</span><span>Prix</span><span>Stock</span><span>Actions</span></div>
                {filteredProducts.map(p => (
                  <div key={p.id} className={styles.tableRow}>
                    <div className={styles.productCell}>{p.image ? <img src={p.image} alt={p.name} /> : <div className={styles.productPlaceholder} />}<div><strong>{p.name}</strong><span>{p.category_label}</span></div></div>
                    <span>{formatPrice(p.price)}</span><span style={{ color: p.stock === 0 ? '#CE1126' : (p.stock < 5 ? '#E58D25' : 'inherit'), fontWeight: p.stock < 5 ? 700 : 400 }}>{p.stock === 0 ? '⚠️ Rupture' : (p.stock < 5 ? `⚠️ ${p.stock} restant${p.stock > 1 ? 's' : ''}` : `${p.stock} en stock`)}</span>
                    <div className={styles.actions}><button className={styles.iconBtn} onClick={() => { setEditingProduct(p); setModalOpen(true); }}><PencilSimpleIcon size={16} /></button><button className={styles.iconBtn} onClick={() => setDeletingProduct(p)}><TrashIcon size={16} /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className={styles.content}>
            <div className={styles.cardHeader}><h2>Commandes ({orders.length})</h2></div>
            {payoutSummary.pendingAmount > 0 && (
              <div style={{ background: 'rgba(14, 122, 0, 0.08)', border: '1px solid rgba(14, 122, 0, 0.25)', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span style={{ fontFamily: 'var(--font-title)', fontSize: 13, fontWeight: 600, color: 'var(--color-gray)', textTransform: 'uppercase', letterSpacing: 1 }}>Net à recevoir</span>
                  <div style={{ fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 800, color: 'var(--color-primary)' }}>
                    {formatPrice(payoutSummary.pendingAmount)}
                  </div>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--color-gray)' }}>
                    {payoutSummary.pendingCount} commande{payoutSummary.pendingCount > 1 ? 's' : ''} livrée{payoutSummary.pendingCount > 1 ? 's' : ''} · en attente de virement
                  </span>
                </div>
                {payoutSummary.paidAmount > 0 && (
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--color-gray)' }}>Déjà reversé</span>
                    <div style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 700, color: 'var(--color-black)' }}>
                      {formatPrice(payoutSummary.paidAmount)}
                    </div>
                  </div>
                )}
              </div>
            )}
            {loading ? <p>Chargement…</p> : orders.length === 0 ? (
              <div className={styles.placeholder}><ShoppingBagIcon size={48} weight="thin" /><h2>Aucune commande pour l'instant</h2><p>Les commandes apparaîtront ici dès qu'un client passera commande.</p></div>
            ) : (
              <div className={styles.table}>
                <div className={`${styles.tableRow} ${styles.tableRowOrders} ${styles.tableHead}`}><span>Commande</span><span>Client</span><span>Ville</span><span>Adresse</span><span>Montant</span><span>Statut</span></div>
                {orders.map(order => (
                  <div key={order.id} className={`${styles.tableRow} ${styles.tableRowOrders}`} style={{ cursor: 'pointer' }} onClick={() => setSelectedOrder(order)}>
                    <strong>#{order.id.toString().slice(-4)}</strong>
                    <strong>{order.customer_name}</strong><span>{order.city}</span><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={order.address}>{order.address}</span>
                    <span>{formatPrice(order.total)}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: STATUS_LABELS[order.status]?.color || '#666' }}>● {STATUS_LABELS[order.status]?.label || order.status}</span>
                      {(order.status === 'pending' || order.status === 'payment_declared') && (
                        <button className={styles.iconBtn} title="Marquer paiement reçu" onClick={(e) => { e.stopPropagation(); handleUpdateOrderStatus(order.id, 'paid'); }} style={{ color: '#0E7A00' }}>✓</button>
                      )}
                      {order.status === 'paid' && (
                        <button className={styles.iconBtn} title="Expédier" onClick={(e) => { e.stopPropagation(); handleUpdateOrderStatus(order.id, 'shipped'); }} style={{ color: '#253DE5' }}>→</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

                {activeTab === 'payouts' && (
          <div className={styles.content}>
            <div className={styles.cardHeader}><h2>Tickets de reversement ({payoutTickets.length})</h2></div>
            {payoutTickets.length === 0 ? (
              <div className={styles.placeholder}>
                <MoneyIcon size={48} strokeWidth={1} />
                <h2>Aucun ticket de reversement</h2>
                <p>Les virements effectués par l'admin apparaîtront ici, groupés par ticket.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {payoutTickets.map(t => (
                  <div key={t.id} style={{
                    background: 'var(--color-white)', border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)', padding: 'var(--space-lg)',
                    display: 'flex', flexDirection: 'column', gap: 'var(--space-md)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'var(--font-title)', fontSize: 18 }}>🎫</span>
                        <strong style={{ fontFamily: 'var(--font-title)', fontSize: 15, color: 'var(--color-black)' }}>{t.reference}</strong>
                      </div>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--color-gray)' }}>
                        {new Date(t.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 16px', background: 'var(--color-bg-alt)', borderRadius: 8 }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--color-gray)', textTransform: 'uppercase', letterSpacing: 1 }}>Montant reversé</span>
                      <strong style={{ fontFamily: 'var(--font-title)', fontSize: 22, fontWeight: 800, color: 'var(--color-primary)' }}>{formatPrice(t.amount)}</strong>
                    </div>
                    {(t.transaction_ref || t.note) && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontFamily: 'var(--font-body)', fontSize: 13 }}>
                        {t.transaction_ref && <div><span style={{ color: 'var(--color-gray)' }}>N° transaction :</span> <strong>{t.transaction_ref}</strong></div>}
                        {t.note && <div><span style={{ color: 'var(--color-gray)' }}>Note :</span> {t.note}</div>}
                      </div>
                    )}
                    {t.orders && t.orders.length > 0 && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-title)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-gray)', marginBottom: 6 }}>
                          Commandes incluses ({t.orders.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {t.orders.map(o => (
                            <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-body)', fontSize: 13, padding: '4px 0' }}>
                              <span>#{o.id.toString().slice(-4)} — {o.customer_name}</span>
                              <strong style={{ color: 'var(--color-black)' }}>{formatPrice(o.seller_payout)}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {payoutSummary.paidAmount > 0 && (
              <div style={{ marginTop: 16, textAlign: 'right', fontFamily: 'var(--font-title)', fontWeight: 700 }}>
                Total déjà reversé : <span style={{ color: 'var(--color-primary)', fontSize: 18 }}>{formatPrice(payoutSummary.paidAmount)}</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'kyc' && (
          <div className={styles.content}>
            <div className={styles.kycHero}>
              <div className={styles.kycHeroIcon}>
                <ShieldCheckIcon size={32} />
              </div>
              <div>
                <h2>Vérification d'identité</h2>
                <p>Pour garantir la sécurité des transactions sur 4MBOA, nous vérifions l'identité de chaque vendeur.</p>
              </div>
            </div>

            {user.kycStatus === 'verified' && (
              <div className={styles.kycStatusCard} style={{ background: 'rgba(14,122,0,0.08)', borderColor: 'rgba(14,122,0,0.3)' }}>
                <CheckCircleIcon size={32} color="#0E7A00" />
                <div>
                  <strong style={{ color: '#0E7A00' }}>Identité vérifiée</strong>
                  <p>Votre compte est entièrement vérifié. Vous pouvez vendre sereinement.</p>
                </div>
              </div>
            )}

            {user.kycStatus === 'pending' && (
              <div className={styles.kycStatusCard} style={{ background: 'rgba(229,141,37,0.08)', borderColor: 'rgba(229,141,37,0.3)' }}>
                <ClockIcon size={32} color="#E58D25" />
                <div>
                  <strong style={{ color: '#E58D25' }}>Dossier en cours de vérification</strong>
                  <p>Nos équipes examinent vos documents. Vous recevrez une notification dès que la vérification sera terminée (généralement sous 24-48h).</p>
                </div>
              </div>
            )}

            {(user.kycStatus === 'rejected' || user.kycStatus === 'revoked') && (
              <div className={styles.kycStatusCard} style={{ background: 'rgba(206,17,38,0.08)', borderColor: 'rgba(206,17,38,0.3)' }}>
                <XCircleIcon size={32} color="#CE1126" />
                <div>
                  <strong style={{ color: '#991B1B' }}>
                    {user.kycStatus === 'revoked' ? 'Vérification révoquée' : 'Dossier rejeté'}
                  </strong>
                  {user.kycRejectionReason && (
                    <p>Motif : <strong>{user.kycRejectionReason}</strong></p>
                  )}
                  <p>
                    {user.kycStatus === 'revoked'
                      ? 'Votre vérification a été révoquée. Soumettez un nouveau dossier pour retrouver l\'accès à votre dashboard.'
                      : 'Corrigez le problème et soumettez un nouveau dossier ci-dessous.'}
                  </p>
                </div>
              </div>
            )}

            {user.kycStatus !== 'verified' && user.kycStatus !== 'pending' && (
              <form onSubmit={handleKycSubmit} className={styles.kycForm}>
                <h3 className={styles.kycSectionTitle}>Documents à fournir</h3>

                <div className={styles.kycDocGrid}>
                  <label className={styles.kycDocCard}>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={e => setKycFiles({...kycFiles, recto: e.target.files[0]})}
                      required
                      style={{ display: 'none' }}
                    />
                    <div className={styles.kycDocIcon}><IdentificationCardIcon size={28} /></div>
                    <div className={styles.kycDocBody}>
                      <strong>Pièce d'identité — Recto <span style={{ color: '#CE1126' }}>*</span></strong>
                      <span>CNI ou passeport (côté photo)</span>
                    </div>
                    {kycFiles.recto ? (
                      <div className={styles.kycDocFile}>
                        <CheckCircleIcon size={16} color="#0E7A00" /> {kycFiles.recto.name}
                      </div>
                    ) : (
                      <div className={styles.kycDocCta}><UploadSimpleIcon size={14} /> Cliquer pour choisir</div>
                    )}
                  </label>

                  <label className={styles.kycDocCard}>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={e => setKycFiles({...kycFiles, verso: e.target.files[0]})}
                      required
                      style={{ display: 'none' }}
                    />
                    <div className={styles.kycDocIcon}><IdentificationCardIcon size={28} /></div>
                    <div className={styles.kycDocBody}>
                      <strong>Pièce d'identité — Verso <span style={{ color: '#CE1126' }}>*</span></strong>
                      <span>CNI (côté verso, optionnel)</span>
                    </div>
                    {kycFiles.verso ? (
                      <div className={styles.kycDocFile}>
                        <CheckCircleIcon size={16} color="#0E7A00" /> {kycFiles.verso.name}
                      </div>
                    ) : (
                      <div className={styles.kycDocCta}><UploadSimpleIcon size={14} /> Cliquer pour choisir</div>
                    )}
                  </label>

                  <label className={styles.kycDocCard}>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={e => setKycFiles({...kycFiles, proof: e.target.files[0]})}
                      required
                      style={{ display: 'none' }}
                    />
                    <div className={styles.kycDocIcon}><FileTextIcon size={28} /></div>
                    <div className={styles.kycDocBody}>
                      <strong>Justificatif de domicile <span style={{ color: '#CE1126' }}>*</span></strong>
                      <span>Facture, quittance (moins de 3 mois)</span>
                    </div>
                    {kycFiles.proof ? (
                      <div className={styles.kycDocFile}>
                        <CheckCircleIcon size={16} color="#0E7A00" /> {kycFiles.proof.name}
                      </div>
                    ) : (
                      <div className={styles.kycDocCta}><UploadSimpleIcon size={14} /> Cliquer pour choisir</div>
                    )}
                  </label>
                </div>

                <div className={styles.kycNote}>
                  <ShieldCheckIcon size={16} />
                  <span>Vos documents sont chiffrés et ne sont consultés que par nos équipes de vérification.</span>
                </div>

                <button type="submit" className={styles.kycSubmitBtn} disabled={kycUploading}>
                  <UploadSimpleIcon size={16} /> {kycUploading ? 'Envoi en cours…' : 'Soumettre mon dossier'}
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className={styles.content}>
            <div className={styles.profileHero}>
              <div className={styles.profileHeroAvatar}>
                {user.avatar ? <img src={user.avatar} alt="Avatar" /> : <UserIcon size={40} />}
                <label className={styles.avatarUploadBtn} title="Changer la photo">
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                  <UploadSimpleIcon size={14} />
                </label>
              </div>
              <div className={styles.profileHeroInfo}>
                <h2>{user.name || 'Ma Boutique'}</h2>
                <p>{user.email}</p>
              </div>
            </div>

            <div className={styles.profileCardsGrid}>
              <div className={styles.profileMiniCard}>
                <div className={styles.profileMiniIcon} style={{ background: 'rgba(14,122,0,0.1)', color: '#0E7A00' }}>
                  <PackageIcon size={20} />
                </div>
                <div>
                  <span className={styles.profileMiniLabel}>Pack actif</span>
                  <strong>{(user.pack || 'starter').charAt(0).toUpperCase() + (user.pack || 'starter').slice(1)}</strong>
                  {user.pack_expires_at && (
                    <small>Jusqu'au {new Date(user.pack_expires_at).toLocaleDateString('fr-FR')}</small>
                  )}
                </div>
              </div>
              <div className={styles.profileMiniCard}>
                <div className={styles.profileMiniIcon} style={{ background: 'rgba(37,61,229,0.1)', color: '#253DE5' }}>
                  <MoneyIcon size={20} />
                </div>
                <div>
                  <span className={styles.profileMiniLabel}>Mobile Money</span>
                  <strong>{profileForm.momo_operator === 'mtn' ? 'MTN' : 'Orange Money'}</strong>
                  <small>{profileForm.momo_number || 'Non configuré'}</small>
                </div>
              </div>
              <div className={styles.profileMiniCard}>
                <div className={styles.profileMiniIcon} style={{ background: 'rgba(229,141,37,0.1)', color: '#E58D25' }}>
                  <ShieldCheckIcon size={20} />
                </div>
                <div>
                  <span className={styles.profileMiniLabel}>Localisation</span>
                  <strong>{profileForm.address || 'Non renseignée'}</strong>
                </div>
              </div>
            </div>

            <form onSubmit={handleProfileUpdate} className={styles.profileForm}>
              <div className={styles.profileSection}>
                <h3 className={styles.profileSectionTitle}>Identité de la boutique</h3>
                <div className={styles.profileFieldGrid}>
                  <div className={styles.field}>
                    <label>Nom de la boutique</label>
                    <input type="text" value={profileForm.shop_name} onChange={e => setProfileForm({...profileForm, shop_name: e.target.value})} required />
                  </div>
                  <div className={styles.field}>
                    <label><EnvelopeIcon size={14} /> Email (non modifiable)</label>
                    <input type="email" value={user.email} disabled style={{ background: 'var(--color-bg-alt)', cursor: 'not-allowed' }} />
                  </div>
                </div>
                <div className={styles.field}>
                  <label>Bio / Description de la boutique</label>
                  <textarea rows={3} placeholder="Présentez votre activité, vos produits phares, votre histoire…" value={profileForm.bio} onChange={e => setProfileForm({...profileForm, bio: e.target.value})} />
                  <span className={styles.fieldHint}>Visible sur votre page boutique publique. Max 500 caractères recommandé.</span>
                </div>
              </div>

              <div className={styles.profileSection}>
                <h3 className={styles.profileSectionTitle}>Coordonnées</h3>
                <p className={styles.profileSectionHint}>Ces informations aident les clients à vous contacter et à vous localiser.</p>
                <div className={styles.profileFieldGrid}>
                  <div className={styles.field}>
                    <label><PhoneIcon size={14} /> Téléphone</label>
                    <input type="tel" placeholder="+237 6XX XXX XXX" value={profileForm.phone} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} />
                    <span className={styles.fieldHint}>Utilisé par les clients et le livreur en cas de besoin.</span>
                  </div>
                  <div className={styles.field}>
                    <label><MapPinIcon size={14} /> Adresse</label>
                    <input type="text" placeholder="Quartier, ville" value={profileForm.address} onChange={e => setProfileForm({...profileForm, address: e.target.value})} />
                    <span className={styles.fieldHint}>Affichée sur votre vitrine publique.</span>
                  </div>
                </div>
              </div>

              <div className={styles.profileSection}>
                <h3 className={styles.profileSectionTitle}>Paiement Mobile Money</h3>

                <div className={styles.momoInfoBanner}>
                  <InfoIcon size={20} />
                  <div>
                    <strong>C'est sur ce numéro que vous recevrez vos reversements.</strong>
                    <p>Lorsqu'une commande est livrée et confirmée, l'admin de 4MBOA vous verse le montant net des ventes sur ce numéro Mobile Money. Vérifiez-le attentivement avant d'enregistrer.</p>
                  </div>
                </div>

                <div className={styles.profileFieldGrid}>
                  <div className={styles.field}>
                    <label>Opérateur</label>
                    <select value={profileForm.momo_operator} onChange={e => setProfileForm({...profileForm, momo_operator: e.target.value})}>
                      <option value="mtn">MTN Mobile Money</option>
                      <option value="orange">Orange Money</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label><MoneyIcon size={14} /> Numéro Mobile Money</label>
                    <input type="tel" placeholder="6XX XXX XXX" value={profileForm.momo_number} onChange={e => setProfileForm({...profileForm, momo_number: e.target.value})} required />
                    <span className={styles.fieldHint}>Affiché aux clients au moment du paiement.</span>
                  </div>
                </div>
              </div>

              <div className={styles.profileSection}>
                <h3 className={styles.profileSectionTitle}>Frais de livraison (optionnel)</h3>
                <p className={styles.profileSectionHint}>Laissez vide pour utiliser les tarifs par défaut de la plateforme (2 000 FCFA Douala / 5 000 FCFA hors Douala).</p>
                <div className={styles.profileFieldGrid}>
                  <div className={styles.field}>
                    <label>Douala (FCFA)</label>
                    <input type="number" step="100" min="0" placeholder="2000" value={profileForm.shipping_douala} onChange={e => setProfileForm({...profileForm, shipping_douala: e.target.value})} />
                  </div>
                  <div className={styles.field}>
                    <label>Hors Douala (FCFA)</label>
                    <input type="number" step="100" min="0" placeholder="5000" value={profileForm.shipping_other} onChange={e => setProfileForm({...profileForm, shipping_other: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className={styles.profileFormActions}>
                <button type="submit" className={styles.primaryBtn} disabled={profileSaving}>
                  {profileSaving ? 'Enregistrement…' : 'Enregistrer les modifications'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: toast.type === 'success' ? 'var(--color-primary)' : toast.type === 'warning' ? '#CE1126' : '#1E2FCC',
          color: 'white',
          padding: '16px 24px',
          borderRadius: 12,
          boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
          zIndex: 9999,
          fontFamily: 'var(--font-title)',
          fontSize: 14,
          fontWeight: 600,
          maxWidth: 360,
        }}>
          {toast.message}
        </div>
      )}

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={handleUpdateOrderStatus}
        updating={updatingOrder}
      />

      <ProductModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSave} product={editingProduct} />
      <ConfirmModal isOpen={!!deletingProduct} onClose={() => setDeletingProduct(null)} onConfirm={handleDelete} title="Supprimer ?" message={`« ${deletingProduct?.name} » sera retiré.`} loading={actionLoading} />
    </div>
  );
}
