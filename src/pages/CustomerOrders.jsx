import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PackageIcon, CheckCircleIcon, ClockIcon, StorefrontIcon, TruckIcon, CreditCardIcon, MapPinIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { fetchCustomerOrders, confirmReception, callReleaseDueEscrows, openDispute, callRefundStaleOrders, subscribeToCustomerOrderUpdates } from '../services/ordersService';
import { STATUS_LABELS } from '../data/vendor';
import styles from './CustomerOrders.module.css';

const formatPrice = (v) => new Intl.NumberFormat('fr-FR').format(v) + ' FCFA';
const formatDate = (d) => d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : null;

// Les 5 étapes du parcours (dans l'ordre)
const TIMELINE_STEPS = [
  { key: 'created',   label: 'Commande passée',   field: 'created_at',           icon: PackageIcon },
  { key: 'declared',  label: 'Paiement déclaré',  field: 'payment_declared_at',  icon: CreditCardIcon },
  { key: 'paid',      label: 'Paiement confirmé', field: 'paid_at',              icon: CheckCircleIcon },
  { key: 'shipped',   label: 'Expédiée',          field: 'shipped_at',           icon: TruckIcon },
  { key: 'delivered', label: 'Livrée',            field: 'delivered_at',         icon: MapPinIcon },
];

const FILTERS = [
  { id: 'all', label: 'Toutes' },
  { id: 'active', label: 'En cours', match: ['pending','payment_declared','paid','shipped'] },
  { id: 'delivered', label: 'Livrées', match: ['delivered'] },
  { id: 'cancelled', label: 'Annulées / Remboursées', match: ['cancelled', 'refunded'] },
];

function Timeline({ order }) {
  const currentIdx = TIMELINE_STEPS.findLastIndex(s => order[s.field]);
  return (
    <div className={styles.timeline}>
      {TIMELINE_STEPS.map((step, i) => {
        const date = order[step.field];
        const done = !!date;
        const current = i === currentIdx;
        const Icon = step.icon;
        return (
          <div key={step.key} className={`${styles.tlStep} ${done ? styles.tlDone : ''} ${current ? styles.tlCurrent : ''}`}>
            <div className={styles.tlBullet}>
              {done ? <CheckCircleIcon size={16} /> : <ClockIcon size={14} />}
            </div>
            <div className={styles.tlLabel}>
              <span>{step.label}</span>
              {date && <small>{formatDate(date)}</small>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function CustomerOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(null);
  const [filter, setFilter] = useState('all');
  const [disputeOrder, setDisputeOrder] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [openingDispute, setOpeningDispute] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (t) => {
    setToast(t);
    setTimeout(() => setToast(null), 6000);
  };

  const load = async () => {
    if (!user?.email) { setLoading(false); return; }
    setLoading(true);
    try {
      await callReleaseDueEscrows();
      await callRefundStaleOrders();
      const list = await fetchCustomerOrders();
      setOrders(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user?.email]);

  useEffect(() => {
    if (!user?.email) return;
    const unsub = subscribeToCustomerOrderUpdates(user.email, (oldOrder, newOrder) => {
      // Commande livrée
      if (newOrder.status === 'delivered' && oldOrder.status !== 'delivered') {
        showToast({ type: 'success', message: `✅ Commande #${newOrder.id.toString().slice(-4)} livrée` });
      }
      // Remboursement effectué (admin a marqué remboursé)
      if (newOrder.refund_paid_at && !oldOrder.refund_paid_at) {
        const amount = Number(newOrder.refund_amount || 0);
        showToast({ type: 'success', message: `💰 Remboursement de ${formatPrice(amount)} effectué` });
      }
      // Litige tranché (disputed → released ou refunded)
      if (oldOrder.escrow_status === 'disputed' && newOrder.escrow_status !== 'disputed') {
        if (newOrder.escrow_status === 'refunded') {
          showToast({ type: 'success', message: `⚖️ Litige tranché en votre faveur — remboursement en cours` });
        } else if (newOrder.escrow_status === 'released') {
          showToast({ type: 'warning', message: `⚖️ Litige tranché en faveur du vendeur` });
        }
      }
    });
    return unsub;
  }, [user?.email]);

  const handleConfirm = async (orderId) => {
    if (!window.confirm('Confirmer la réception de cette commande ?')) return;
    setConfirming(orderId);
    try {
      await confirmReception(orderId);
      await load();
    } catch (err) {
      alert('Erreur : ' + (err.message || 'Impossible de confirmer'));
    } finally {
      setConfirming(null);
    }
  };

  const handleOpenDispute = async (e) => {
    e.preventDefault();
    if (!disputeOrder) return;
    if (!disputeReason.trim()) { alert('Merci de décrire le problème.'); return; }
    setOpeningDispute(true);
    try {
      await openDispute(disputeOrder.id, disputeReason.trim());
      setDisputeOrder(null);
      setDisputeReason('');
      await load();
    } catch (err) {
      alert("Erreur : " + (err.message || "Impossible d'ouvrir le litige"));
    } finally {
      setOpeningDispute(false);
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    const f = FILTERS.find(f => f.id === filter);
    if (!f?.match) return orders;
    return orders.filter(o => f.match.includes(o.status));
  }, [orders, filter]);

  const counts = useMemo(() => ({
    all: orders.length,
    active: orders.filter(o => ['pending','payment_declared','paid','shipped'].includes(o.status)).length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => ['cancelled','refunded'].includes(o.status)).length,
  }), [orders]);

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.center}>
          <h2>Connectez-vous pour voir vos commandes</h2>
          <Link to="/login" className={styles.btn}>Se connecter</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <h1 className={styles.title}>Mes commandes</h1>

        {!loading && orders.length > 0 && (
          <div className={styles.filters}>
            {FILTERS.map(f => (
              <button
                key={f.id}
                className={`${styles.filterBtn} ${filter === f.id ? styles.filterActive : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                <span className={styles.filterCount}>{counts[f.id]}</span>
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className={styles.empty}>Chargement…</p>
        ) : orders.length === 0 ? (
          <div className={styles.emptyBox}>
            <PackageIcon size={48} weight="thin" />
            <h2>Aucune commande pour le moment</h2>
            <Link to="/" className={styles.btn}>Explorer la marketplace</Link>
          </div>
        ) : filtered.length === 0 ? (
          <p className={styles.empty}>Aucune commande dans cette catégorie.</p>
        ) : (
          <div className={styles.list}>
            {filtered.map(order => {
              const status = STATUS_LABELS[order.status] || { label: order.status, color: '#666' };
              const items = order.order_items || [];
              const vendor = order.vendor;
              return (
                <div key={order.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <strong>#{order.id.toString().slice(-6)}</strong>
                      <span className={styles.date}>{formatDate(order.created_at)}</span>
                      {order.status === 'shipped' && order.shipped_at && order.escrow_status !== 'disputed' && (() => {
                        const deadline = new Date(order.shipped_at).getTime() + 48 * 3600 * 1000;
                        const hoursLeft = Math.max(0, Math.round((deadline - Date.now()) / 3600000));
                        return (
                          <span className={styles.countdown}>
                            ⏱ À confirmer dans {hoursLeft}h
                          </span>
                        );
                      })()}
                      {(order.status === 'payment_declared' || order.status === 'paid') && (() => {
                        const baseDate = order.status === 'payment_declared'
                          ? (order.payment_declared_at || order.created_at)
                          : (order.paid_at || order.created_at);
                        const deadline = new Date(baseDate).getTime() + 7 * 24 * 3600 * 1000;
                        const daysLeft = Math.max(0, Math.ceil((deadline - Date.now()) / (24 * 3600 * 1000)));
                        const label = order.status === 'payment_declared'
                          ? 'En attente de confirmation vendeur'
                          : "En attente d'expédition";
                        return (
                          <span className={styles.staleCountdown}>
                            ⏳ {label} — remboursement auto dans {daysLeft}j
                          </span>
                        );
                      })()}
                    </div>
                    <span className={styles.status} style={{ color: status.color }}>
                      ● {status.label}
                    </span>
                  </div>

                  <Timeline order={order} />

                  {items.length > 0 && (
                    <div className={styles.items}>
                      {items.map(it => (
                        <div key={it.id} className={styles.item}>
                          <span>{it.quantity} × {it.product_name}</span>
                          <strong>{formatPrice(it.price * it.quantity)}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {vendor && (
                    <div className={styles.vendorRow}>
                      <StorefrontIcon size={16} />
                      <span>Vendu par <strong>{vendor.shop_name || 'Boutique'}</strong></span>
                      <Link to={`/shop/${order.seller_id}`} className={styles.vendorLink}>
                        Voir la boutique
                      </Link>
                    </div>
                  )}

                  {(order.status === 'cancelled' || order.status === 'refunded') && order.cancel_reason && (
                    <div className={styles.cancelInfo}>
                      <strong>Motif d'annulation :</strong> {order.cancel_reason}
                    </div>
                  )}
                  {order.escrow_status === 'refunded' && order.refund_amount && (
                    <div className={styles.refundInfo}>
                      💰 Remboursement de <strong>{formatPrice(order.refund_amount)}</strong>
                      {order.refund_paid_at
                        ? ` · effectué le ${formatDate(order.refund_paid_at)}`
                        : ' · en cours de traitement'}
                    </div>
                  )}

                  <div className={styles.cardFooter}>
                    <div className={styles.total}>
                      Total : <strong>{formatPrice(order.total)}</strong>
                    </div>
                    {order.status === 'shipped' && order.escrow_status !== 'disputed' && (
                      <div className={styles.confirmRow}>
                        <button
                          className={styles.disputeBtn}
                          onClick={() => { setDisputeOrder(order); setDisputeReason(''); }}
                        >
                          Ouvrir un litige
                        </button>
                        <button
                          className={styles.confirmBtn}
                          onClick={() => handleConfirm(order.id)}
                          disabled={confirming === order.id}
                        >
                          {confirming === order.id ? '…' : 'Confirmer la réception'}
                        </button>
                      </div>
                    )}
                    {order.escrow_status === 'disputed' && (
                      <div className={styles.disputedBadge}>
                        ⚠️ Litige ouvert — en attente d'arbitrage
                      </div>
                    )}
                    {order.status === 'delivered' && (
                      <span className={styles.delivered}>
                        <CheckCircleIcon size={16} /> Livrée
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: toast.type === 'success' ? 'var(--color-primary)' : toast.type === 'warning' ? '#E58D25' : '#1E2FCC',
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

      {disputeOrder && (
        <div className={styles.overlay} onClick={() => !openingDispute && setDisputeOrder(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>Ouvrir un litige</h2>
            <p className={styles.modalSub}>
              Commande #{disputeOrder.id.toString().slice(-6)} — décrivez le problème rencontré.
              Les fonds resteront bloqués jusqu'à l'arbitrage.
            </p>
            <form onSubmit={handleOpenDispute}>
              <textarea
                className={styles.modalTextarea}
                placeholder="Ex : le produit reçu est endommagé / je n'ai jamais reçu ma commande / le vendeur ne répond plus..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                rows={5}
                required
                maxLength={500}
              />
              <div className={styles.modalActions}>
                <button type="button" className={styles.modalCancel} onClick={() => setDisputeOrder(null)} disabled={openingDispute}>
                  Annuler
                </button>
                <button type="submit" className={styles.modalSubmit} disabled={openingDispute}>
                  {openingDispute ? '…' : 'Ouvrir le litige'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
