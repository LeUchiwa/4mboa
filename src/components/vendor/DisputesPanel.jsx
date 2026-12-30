import { useEffect, useState } from 'react';
import { WarningIcon, CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react';
import { fetchDisputedOrders, resolveDispute } from '../../services/ordersService';
import styles from './DisputesPanel.module.css';

const formatPrice = (v) => new Intl.NumberFormat('fr-FR').format(v) + ' FCFA';

export default function DisputesPanel() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchDisputedOrders();
      setOrders(list);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleResolve = async (orderId, resolution) => {
    const label = resolution === 'release' ? 'Libérer les fonds au vendeur' : 'Rembourser le client';
    if (!window.confirm(`${label} ?`)) return;
    setResolving(orderId);
    try {
      await resolveDispute(orderId, resolution);
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setResolving(null);
    }
  };

  if (loading) return <p style={{ padding: 40 }}>Chargement…</p>;

  if (orders.length === 0) {
    return (
      <div className={styles.empty}>
        <CheckCircleIcon size={48} weight="thin" />
        <h2>Aucun litige en cours</h2>
        <p>Tous les problèmes ont été résolus.</p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {orders.map(o => (
        <div key={o.id} className={styles.card}>
          <div className={styles.header}>
            <WarningIcon size={20} color="#CE1126" />
            <strong>Commande #{o.id.toString().slice(-6)}</strong>
            <span className={styles.date}>
              Litige ouvert le {o.disputed_at ? new Date(o.disputed_at).toLocaleDateString('fr-FR') : '—'}
            </span>
          </div>
          <div className={styles.info}>
            <div><span>Client</span><strong>{o.customer_name} ({o.customer_email})</strong></div>
            <div><span>Montant</span><strong>{formatPrice(o.total)}</strong></div>
            <div><span>Raison</span><strong>{o.dispute_reason || '—'}</strong></div>
          </div>
          <div className={styles.actions}>
            <button
              className={styles.releaseBtn}
              onClick={() => handleResolve(o.id, 'release')}
              disabled={resolving === o.id}
            >
              <CheckCircleIcon size={16} /> Libérer au vendeur
            </button>
            <button
              className={styles.refundBtn}
              onClick={() => handleResolve(o.id, 'refund')}
              disabled={resolving === o.id}
            >
              <XCircleIcon size={16} /> Rembourser le client
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
