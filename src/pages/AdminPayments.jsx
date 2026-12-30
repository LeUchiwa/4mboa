import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, SquaresFourIcon, CreditCardIcon, UsersIcon, PackageIcon, ShoppingBagIcon, CheckCircleIcon, ClockIcon, ArrowClockwiseIcon, TrendUpIcon, SignOutIcon, TrashIcon, WarningIcon, MoneyIcon, DownloadSimpleIcon, GearIcon, ArrowCounterClockwiseIcon, IdentificationCardIcon} from '@phosphor-icons/react';
import {
  fetchAllPayments, confirmPayment, fetchAdminStats,
  fetchAllProductsAdmin, deleteProductAdmin,
} from '../services/paymentService';
import { supabase } from '../lib/supabaseClient';
import { downloadCSV } from '../utils/csvExport';
import DisputesPanel from '../components/vendor/DisputesPanel';
import { STATUS_LABELS } from '../data/vendor';
import { filterOrdersByPeriod, getSalesBuckets, computeKPIs, computeStatusDistribution } from '../utils/vendorStats';
import CommissionsPanel from '../components/vendor/CommissionsPanel';
import SettingsPanel from '../components/vendor/SettingsPanel';
import RefundsPanel from '../components/vendor/RefundsPanel';
import KycPanel from '../components/vendor/KycPanel';
import styles from './AdminPayments.module.css';

const TABS = [
  { id: 'overview', label: 'Vue d\'ensemble', icon: SquaresFourIcon },
  { id: 'payments', label: 'Paiements', icon: CreditCardIcon },
  { id: 'vendors', label: 'Vendeurs', icon: UsersIcon },
  { id: 'products', label: 'Produits', icon: PackageIcon },
  { id: 'orders', label: 'Commandes', icon: ShoppingBagIcon },
  { id: 'disputes', label: 'Litiges', icon: WarningIcon },
  { id: 'commissions', label: 'Commissions', icon: MoneyIcon },
  { id: 'refunds', label: 'Remboursements', icon: ArrowCounterClockwiseIcon },
  { id: 'settings', label: 'Paramètres', icon: GearIcon },
  { id: 'kyc', label: 'KYC', icon: IdentificationCardIcon },
];

export default function AdminPayments() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({ vendors: 0, products: 0, orders: 0, revenue: 0 });
  const [payments, setPayments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [productVendorFilter, setProductVendorFilter] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('');
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, p, v, prod, o] = await Promise.all([
        fetchAdminStats(),
        fetchAllPayments(),
        supabase.from('profiles').select('*').order('updated_at', { ascending: false }),
        fetchAllProductsAdmin(),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
      ]);
      setStats(s);
      setPayments(p);
      setVendors(v.data || []);
      setProducts(Array.isArray(prod) ? prod : (prod.data || []));
      setOrders(o.data || []);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleConfirm = async (id) => {
    if (!window.confirm('Confirmer ce paiement ?')) return;
    try {
      await confirmPayment(id);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Supprimer ce produit ? Action irréversible.')) return;
    try {
      await deleteProductAdmin(id);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';

  const dateTag = () => new Date().toISOString().slice(0, 10);

  const handleExportOrders = () => {
    downloadCSV(`commandes-${dateTag()}.csv`, orders, [
      { key: 'id', label: 'ID' },
      { key: 'created_at', label: 'Date', format: o => new Date(o.created_at).toLocaleString('fr-FR') },
      { key: 'customer_name', label: 'Client' },
      { key: 'customer_email', label: 'Email' },
      { key: 'customer_phone', label: 'Téléphone' },
      { key: 'city', label: 'Ville' },
      { key: 'address', label: 'Adresse' },
      { key: 'total', label: 'Montant' },
      { key: 'status', label: 'Statut' },
      { key: 'escrow_status', label: 'Escrow' },
      { key: 'platform_fee', label: 'Commission' },
      { key: 'seller_payout', label: 'Net vendeur' },
      { key: 'payment_method', label: 'Paiement' },
    ]);
  };

  const handleExportPayments = () => {
    downloadCSV(`paiements-${dateTag()}.csv`, payments, [
      { key: 'id', label: 'ID' },
      { key: 'created_at', label: 'Date', format: p => new Date(p.created_at).toLocaleString('fr-FR') },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Téléphone' },
      { key: 'pack', label: 'Pack' },
      { key: 'amount', label: 'Montant' },
      { key: 'status', label: 'Statut' },
      { key: 'reference', label: 'Référence' },
      { key: 'payment_code', label: 'Code paiement' },
    ]);
  };

  const handleExportVendors = () => {
    downloadCSV(`vendeurs-${dateTag()}.csv`, vendors, [
      { key: 'id', label: 'ID' },
      { key: 'shop_name', label: 'Boutique' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Téléphone' },
      { key: 'address', label: 'Adresse' },
      { key: 'pack', label: 'Pack' },
      { key: 'pack_expires_at', label: 'Expire', format: v => v.pack_expires_at ? new Date(v.pack_expires_at).toLocaleDateString('fr-FR') : '' },
      { key: 'kyc_status', label: 'KYC' },
      { key: 'role', label: 'Rôle' },
      { key: 'momo_number', label: 'MoMo' },
      { key: 'momo_operator', label: 'Opérateur' },
    ]);
  };

  const handleExportProducts = () => {
    downloadCSV(`produits-${dateTag()}.csv`, products, [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Produit' },
      { key: 'category_label', label: 'Catégorie' },
      { key: 'price', label: 'Prix' },
      { key: 'stock', label: 'Stock' },
      { key: 'vendor_shop', label: 'Vendeur' },
      { key: 'vendor_email', label: 'Email vendeur' },
      { key: 'product_status', label: 'Statut' },
      { key: 'created_at', label: 'Ajouté', format: p => new Date(p.created_at).toLocaleDateString('fr-FR') },
    ]);
  };

  const vendorMap = useMemo(() => {
    const map = {};
    (vendors || []).forEach(v => { map[v.id] = v; });
    return map;
  }, [vendors]);

  const periodOrders = useMemo(() => filterOrdersByPeriod(orders, period), [orders, period]);
  const adminKpis = useMemo(() => computeKPIs(periodOrders), [periodOrders]);
  const adminSalesData = useMemo(() => getSalesBuckets(periodOrders, period), [periodOrders, period]);
  const adminStatusData = useMemo(() => computeStatusDistribution(periodOrders), [periodOrders]);
  const commissionsReleased = useMemo(() => (periodOrders || []).filter(o => o.escrow_status === 'released').reduce((s, o) => s + (Number(o.platform_fee) || 0), 0), [periodOrders]);
  const adminTopVendors = useMemo(() => {
    const grouped = {};
    (periodOrders || []).forEach(o => {
      if (!['paid', 'shipped', 'delivered'].includes(o.status)) return;
      const key = o.seller_id;
      if (!key) return;
      if (!grouped[key]) grouped[key] = { seller_id: key, revenue: 0, orders: 0 };
      grouped[key].revenue += Number(o.total) || 0;
      grouped[key].orders += 1;
    });
    return Object.values(grouped)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map(g => ({
        ...g,
        shop_name: vendorMap[g.seller_id]?.shop_name || 'Vendeur',
      }));
  }, [periodOrders, vendorMap]);

  const filteredProducts = products.filter(p => {
    if (productSearch && !p.name.toLowerCase().includes(productSearch.toLowerCase())) return false;
    if (productVendorFilter && p.seller_id !== productVendorFilter) return false;
    if (productCategoryFilter && p.category_label !== productCategoryFilter) return false;
    if (productStatusFilter && p.product_status !== productStatusFilter) return false;
    return true;
  });

  return (
    <div className={styles.admin}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img src="/images/logo-4mboa.svg" alt="4MBOA" style={{ height: 36 }} />
          <span className={styles.brandLabel}>Admin</span>
        </div>
        <nav className={styles.menu}>
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} className={`${styles.menuItem} ${tab === t.id ? styles.menuItemActive : ''}`} onClick={() => setTab(t.id)}>
                <Icon size={18} /> {t.label}
              </button>
            );
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <Link to="/" className={styles.logoutBtn}><SignOutIcon size={16} /> Quitter l'admin</Link>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <h1 className={styles.pageTitle}>{TABS.find((t) => t.id === tab)?.label}</h1>
          <button className={styles.refreshBtn} onClick={loadAll}><ArrowClockwiseIcon size={16} /> Rafraîchir</button>
        </header>

        {loading ? <p style={{ padding: 40 }}>Chargement…</p> : (
          <>
            {tab === 'overview' && (
              <div>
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
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}><UsersIcon size={20} /></div>
                    <span className={styles.statLabel}>Vendeurs</span>
                    <strong className={styles.statValue}>{stats.vendors}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}><PackageIcon size={20} /></div>
                    <span className={styles.statLabel}>Produits</span>
                    <strong className={styles.statValue}>{stats.products}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}><ShoppingBagIcon size={20} /></div>
                    <span className={styles.statLabel}>Commandes</span>
                    <strong className={styles.statValue}>{adminKpis.totalOrders}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}><TrendUpIcon size={20} /></div>
                    <span className={styles.statLabel}>Ventes</span>
                    <strong className={styles.statValue}>{formatPrice(adminKpis.totalRevenue)}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}><MoneyIcon size={20} /></div>
                    <span className={styles.statLabel}>Commissions perçues</span>
                    <strong className={styles.statValue}>{formatPrice(commissionsReleased)}</strong>
                  </div>
                </div>

                <div className={styles.chartsRow}>
                  <div className={styles.chartCard}>
                    <div className={styles.chartHeader}><h2>Ventes ({period === '7d' ? '7 jours' : period === '30d' ? '30 jours' : period === '90d' ? '90 jours' : 'tous les temps'})</h2></div>
                    <div className={styles.barChart}>
                      {adminSalesData.map((d, i) => {
                        const maxVal = Math.max(...adminSalesData.map(x => x.value), 1);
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
                    {adminStatusData.length > 0 ? (
                      <div className={styles.pieWrap}>
                        <div className={styles.pieChart} style={{
                          background: `conic-gradient(${(() => {
                            const total = adminStatusData.reduce((s, d) => s + d.value, 0);
                            let acc = 0;
                            return adminStatusData.map(d => {
                              const start = (acc / total) * 360;
                              acc += d.value;
                              const end = (acc / total) * 360;
                              return `${d.color} ${start}deg ${end}deg`;
                            }).join(', ');
                          })()})`
                        }}>
                          <div className={styles.pieHole}>
                            <strong>{adminStatusData.reduce((s, d) => s + d.value, 0)}</strong>
                            <span>commandes</span>
                          </div>
                        </div>
                        <div className={styles.pieLegend}>
                          {adminStatusData.map((d, i) => (
                            <div key={i} className={styles.legendItem}>
                              <span className={styles.legendDot} style={{ background: d.color }} />
                              <span className={styles.legendLabel}>{d.name}</span>
                              <strong className={styles.legendVal}>{d.value}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className={styles.chartEmpty}>Aucune commande sur la période</p>
                    )}
                  </div>
                </div>

                <div className={styles.chartCard}>
                  <div className={styles.chartHeader}><h2>Top 5 vendeurs</h2></div>
                  {adminTopVendors.length === 0 ? (
                    <p className={styles.chartEmpty}>Aucune vente sur la période</p>
                  ) : (
                    <div className={styles.topList}>
                      {adminTopVendors.map((v, i) => (
                        <div key={i} className={styles.topItem}>
                          <span className={styles.topRank}>#{i + 1}</span>
                          <div className={styles.topInfo}>
                            <strong>{v.shop_name}</strong>
                            <span>{v.orders} commande{v.orders > 1 ? 's' : ''}</span>
                          </div>
                          <strong className={styles.topRevenue}>{formatPrice(v.revenue)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'payments' && (
              <div className={styles.table}>
                <div className={styles.exportBar}>
                  <button className={styles.exportBtn} onClick={handleExportPayments}>
                    <DownloadSimpleIcon size={16} /> Exporter en CSV
                  </button>
                </div>
                <div className={`${styles.row} ${styles.head}`}>
                  <span>Référence</span><span>Email</span><span>Pack</span><span>Montant</span><span>Statut</span><span>Action</span>
                </div>
                {payments.map((p) => (
                  <div key={p.id} className={styles.row}>
                    <code className={styles.ref}>{p.reference}</code>
                    <span>{p.email}</span>
                    <span>{p.pack}</span>
                    <span>{formatPrice(p.amount)}</span>
                    <span className={p.status === 'confirmed' ? styles.confirmed : styles.pending}>
                      {p.status === 'confirmed' ? <><CheckCircleIcon size={14} /> Confirmé</> : <><ClockIcon size={14} /> En attente</>}
                    </span>
                    <span>
                      {p.status !== 'confirmed' && (
                        <button onClick={() => handleConfirm(p.id)} className={styles.confirmBtn}>Confirmer</button>
                      )}
                    </span>
                  </div>
                ))}
                {payments.length === 0 && <p className={styles.empty}>Aucun paiement.</p>}
              </div>
            )}

            {tab === 'vendors' && (
              <div className={styles.table}>
                <div className={styles.exportBar}>
                  <button className={styles.exportBtn} onClick={handleExportVendors}>
                    <DownloadSimpleIcon size={16} /> Exporter en CSV
                  </button>
                </div>
                <div className={`${styles.rowVendor} ${styles.head}`}>
                  <span>Boutique</span><span>Email</span><span>Pack</span><span>KYC</span>
                </div>
                {vendors.map((v) => (
                  <div key={v.id} className={styles.rowVendor}>
                    <strong>{v.shop_name || '—'}</strong>
                    <span>{v.email}</span>
                    <span className={styles.packBadge}>{v.pack || 'starter'}</span>
                    <span className={v.kyc_status === 'verified' ? styles.confirmed : styles.pending}>
                      {v.kyc_status || 'not_submitted'}
                    </span>
                  </div>
                ))}
                {vendors.length === 0 && <p className={styles.empty}>Aucun vendeur.</p>}
              </div>
            )}

            {tab === 'products' && (
              <div>
                <div className={styles.exportBar}>
                  <button className={styles.exportBtn} onClick={handleExportProducts}>
                    <DownloadSimpleIcon size={16} /> Exporter en CSV
                  </button>
                </div>
                <div className={styles.filterBar}>
                  <input
                    type="text"
                    placeholder="Rechercher un produit..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className={styles.filterInput}
                  />
                  <select value={productVendorFilter} onChange={(e) => setProductVendorFilter(e.target.value)} className={styles.filterSelect}>
                    <option value="">Tous les vendeurs</option>
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>{v.shop_name || v.email}</option>
                    ))}
                  </select>
                  <select value={productCategoryFilter} onChange={(e) => setProductCategoryFilter(e.target.value)} className={styles.filterSelect}>
                    <option value="">Toutes les catégories</option>
                    {[...new Set(products.map(p => p.category_label).filter(Boolean))].map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <select value={productStatusFilter} onChange={(e) => setProductStatusFilter(e.target.value)} className={styles.filterSelect}>
                    <option value="">Tous les statuts</option>
                    <option value="online">En ligne</option>
                    <option value="out_of_stock">Épuisé</option>
                  </select>
                </div>

                <div className={styles.table}>
                  <div className={`${styles.rowProductAdmin} ${styles.head}`}>
                    <span>Produit</span><span>Vendeur</span><span>Catégorie</span><span>Prix</span><span>Stock</span><span>Statut</span><span>Ajouté</span><span>Actions</span>
                  </div>
                  {filteredProducts.map((p) => (
                    <div key={p.id} className={styles.rowProductAdmin}>
                      <div className={styles.productCell}>
                        {p.image && <img src={p.image} alt={p.name} />}
                        <strong>{p.name}</strong>
                      </div>
                      <div className={styles.vendorCell}>
                        <span className={styles.vendorName}>{p.vendor_shop}</span>
                        <span className={styles.vendorEmail}>{p.vendor_email}</span>
                      </div>
                      <span>{p.category_label || '—'}</span>
                      <span>{formatPrice(p.price)}</span>
                      <span>{p.stock ?? 0}</span>
                      <span className={p.product_status === 'online' ? styles.statusOnline : styles.statusOffline}>
                        ● {p.product_status === 'online' ? 'En ligne' : 'Épuisé'}
                      </span>
                      <span>{p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR') : '—'}</span>
                      <div className={styles.actionCell}>
                        <Link
                          to={`/shop/${p.seller_id}`}
                          className={styles.actionBtn}
                          title="Voir la boutique"
                        >
                          <UsersIcon size={14} />
                        </Link>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className={styles.deleteBtn}
                          title="Supprimer (modération)"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredProducts.length === 0 && <p className={styles.empty}>Aucun produit trouvé.</p>}
                </div>
              </div>
            )}

            {tab === 'disputes' && <DisputesPanel />}
            {tab === 'commissions' && <CommissionsPanel />}
            {tab === 'refunds' && <RefundsPanel />}
            {tab === 'settings' && <SettingsPanel />}
            {tab === 'kyc' && <KycPanel />}

            {tab === 'orders' && (
              <div className={styles.table}>
                <div className={styles.exportBar}>
                  <button className={styles.exportBtn} onClick={handleExportOrders}>
                    <DownloadSimpleIcon size={16} /> Exporter en CSV
                  </button>
                </div>
                <div className={`${styles.rowOrder} ${styles.head}`}>
                  <span>ID</span><span>Client</span><span>Ville</span><span>Montant</span><span>Statut</span>
                </div>
                {orders.map((o) => (
                  <div key={o.id} className={styles.rowOrder}>
                    <strong>#{o.id}</strong>
                    <span>{o.customer_name}</span>
                    <span>{o.city}</span>
                    <span>{formatPrice(o.total)}</span>
                    <span style={{ color: STATUS_LABELS[o.status]?.color || '#666', fontWeight: 600 }}>● {STATUS_LABELS[o.status]?.label || o.status}</span>
                  </div>
                ))}
                {orders.length === 0 && <p className={styles.empty}>Aucune commande.</p>}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
