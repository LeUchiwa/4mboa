import { useEffect, useState, useMemo } from 'react';
import { MoneyIcon, ClockIcon, CheckIcon, UserIcon } from '@phosphor-icons/react';
import { fetchRefundsData, markRefundPaid } from '../../services/ordersService';
import styles from './RefundsPanel.module.css';

const formatPrice = (v) => new Intl.NumberFormat('fr-FR').format(v) + ' FCFA';
const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';

export default function RefundsPanel() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [marking, setMarking] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchRefundsData();
      setRefunds(list);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleMark = async (orderId) => {
    if (!window.confirm('Confirmer : le remboursement au client a bien été effectué ?')) return;
    setMarking(orderId);
    try {
      await markRefundPaid(orderId);
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setMarking(null);
    }
  };

  const stats = useMemo(() => {
    const pending = refunds.filter(r => !r.refund_paid_at);
    const paid = refunds.filter(r => r.refund_paid_at);
    return {
      pendingAmount: pending.reduce((s, r) => s + Number(r.refund_amount || 0), 0),
      pendingCount: pending.length,
      paidAmount: paid.reduce((s, r) => s + Number(r.refund_amount || 0), 0),
      paidCount: paid.length,
    };
  }, [refunds]);

  const byCustomer = useMemo(() => {
    const map = {};
    refunds.filter(r => !r.refund_paid_at).forEach(r => {
      const key = r.customer_email || 'inconnu';
      if (!map[key]) map[key] = { email: key, name: r.customer_name, phone: r.customer_phone, total: 0, count: 0 };
      map[key].total += Number(r.refund_amount || 0);
      map[key].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [refunds]);

  const filtered = useMemo(() => {
    if (filter === 'pending') return refunds.filter(r => !r.refund_paid_at);
    if (filter === 'paid') return refunds.filter(r => r.refund_paid_at);
    return refunds;
  }, [refunds, filter]);

  if (loading) return <p style={{ padding: 40 }}>Chargement…</p>;

  return (
    <div className={styles.wrap}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}><ClockIcon size={20} /></div>
          <span className={styles.kpiLabel}>Remboursements en attente</span>
          <strong className={styles.kpiValue}>{formatPrice(stats.pendingAmount)}</strong>
          <span className={styles.kpiSub}>{stats.pendingCount} client{stats.pendingCount > 1 ? 's' : ''} à rembourser</span>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}><MoneyIcon size={20} /></div>
          <span className={styles.kpiLabel}>Total remboursé</span>
          <strong className={styles.kpiValue}>{formatPrice(stats.paidAmount)}</strong>
          <span className={styles.kpiSub}>{stats.paidCount} remboursement{stats.paidCount > 1 ? 's' : ''} effectué{stats.paidCount > 1 ? 's' : ''}</span>
        </div>
      </div>

      {byCustomer.length > 0 && (
        <div className={styles.customerBox}>
          <h3><UserIcon size={16} /> À rembourser par client</h3>
          {byCustomer.map((c, i) => (
            <div key={i} className={styles.customerRow}>
              <div>
                <strong>{c.name}</strong>
                <span>{c.email}</span>
                {c.phone && <span className={styles.phone}>📞 {c.phone}</span>}
              </div>
              <div className={styles.customerTotals}>
                <strong>{formatPrice(c.total)}</strong>
                <span>{c.count} commande{c.count > 1 ? 's' : ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.filters}>
        {[
          { id: 'pending', label: 'À rembourser', count: stats.pendingCount },
          { id: 'paid', label: 'Déjà remboursés', count: stats.paidCount },
          { id: 'all', label: 'Tous', count: refunds.length },
        ].map(f => (
          <button
            key={f.id}
            className={`${styles.filterBtn} ${filter === f.id ? styles.filterActive : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className={styles.filterCount}>{f.count}</span>
          </button>
        ))}
      </div>

      <div className={styles.table}>
        <div className={`${styles.row} ${styles.head}`}>
          <span>Date</span><span>Commande</span><span>Client</span><span>Montant</span><span>Motif</span><span>Statut</span>
        </div>
        {filtered.map(r => (
          <div key={r.id} className={styles.row}>
            <span>{formatDate(r.released_at || r.created_at)}</span>
            <strong>#{r.id.toString().slice(-4)}</strong>
            <div className={styles.customerCell}>
              <strong>{r.customer_name}</strong>
              <span>{r.customer_email}</span>
              {r.customer_phone && <span className={styles.phone}>📞 {r.customer_phone}</span>}
            </div>
            <strong style={{ color: 'var(--color-primary)' }}>{formatPrice(r.refund_amount)}</strong>
            <span className={styles.reason} title={r.cancel_reason || ''}>{r.cancel_reason || '—'}</span>
            <span>
              {r.refund_paid_at ? (
                <span className={styles.paid}><CheckIcon size={14} /> {formatDate(r.refund_paid_at)}</span>
              ) : (
                <button
                  className={styles.markBtn}
                  onClick={() => handleMark(r.id)}
                  disabled={marking === r.id}
                >
                  {marking === r.id ? '…' : 'Marquer remboursé'}
                </button>
              )}
            </span>
          </div>
        ))}
        {filtered.length === 0 && <p className={styles.empty}>Aucun remboursement dans cette catégorie.</p>}
      </div>
    </div>
  );
}
