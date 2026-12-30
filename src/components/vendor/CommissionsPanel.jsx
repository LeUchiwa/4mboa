import { useEffect, useState, useMemo } from 'react';
import { CheckIcon, ClockIcon, TrendUpIcon, MoneyIcon, UsersIcon, ReceiptIcon, DownloadSimpleIcon } from '@phosphor-icons/react';
import { fetchCommissionStats, fetchReleasedOrders, createPayoutTicket } from '../../services/ordersService';
import { downloadCSV } from '../../utils/csvExport';
import styles from './CommissionsPanel.module.css';

const formatPrice = (v) => new Intl.NumberFormat('fr-FR').format(v) + ' FCFA';
const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';

export default function CommissionsPanel() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');
  const [onlyPending, setOnlyPending] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [ticketModal, setTicketModal] = useState(null);
  const [ticketTxnRef, setTicketTxnRef] = useState('');
  const [ticketNote, setTicketNote] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [s, list] = await Promise.all([fetchCommissionStats(), fetchReleasedOrders()]);
      setStats(s);
      setOrders(list);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const filtered = useMemo(() => {
    let list = orders;
    if (period !== 'all') {
      const days = period === '7d' ? 7 : 30;
      const cutoff = Date.now() - days * 24 * 3600 * 1000;
      list = list.filter(o => o.delivered_at && new Date(o.delivered_at).getTime() >= cutoff);
    }
    if (onlyPending) list = list.filter(o => !o.payout_paid_at);
    return list;
  }, [orders, period, onlyPending]);

  const groupedByVendor = useMemo(() => {
    const map = {};
    orders.filter(o => !o.payout_paid_at).forEach(o => {
      const key = o.seller_id;
      if (!map[key]) map[key] = { vendor: o.vendor, total: 0, count: 0 };
      map[key].total += Number(o.seller_payout) || 0;
      map[key].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [orders]);

  const openTicketModal = () => {
    if (selectedIds.length === 0) return;
    const selected = orders.filter(o => selectedIds.includes(o.id) && !o.payout_paid_at);
    if (selected.length === 0) {
      alert('Aucune commande éligible (déjà reversées).');
      return;
    }
    const sellerId = selected[0].seller_id;
    const sameSeller = selected.every(o => o.seller_id === sellerId);
    if (!sameSeller) {
      alert("Sélectionne des commandes d'un seul vendeur à la fois.");
      return;
    }
    const total = selected.reduce((s, o) => s + Number(o.seller_payout || 0), 0);
    const ids = selected.map(o => '#' + o.id.toString().slice(-4)).join(', ');
    const today = new Date().toLocaleDateString('fr-FR');
    const autoNote = `Virement groupé du ${today} — ${selected.length} commande${selected.length > 1 ? 's' : ''} : ${ids}`;
    setTicketModal({
      sellerId,
      sellerName: selected[0].vendor?.shop_name || 'Vendeur',
      orders: selected,
      total,
    });
    setTicketTxnRef('');
    setTicketNote(autoNote);
  };

  const handleCreateTicket = async () => {
    if (!ticketModal) return;
    setCreatingTicket(true);
    try {
      await createPayoutTicket({
        sellerId: ticketModal.sellerId,
        orderIds: ticketModal.orders.map(o => o.id),
        transactionRef: ticketTxnRef,
        note: ticketNote,
      });
      setTicketModal(null);
      setSelectedIds([]);
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleExportCommissions = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCSV(`commissions-${dateTag}.csv`, filtered, [
      { key: 'id', label: 'Commande' },
      { key: 'delivered_at', label: 'Date livraison', format: o => o.delivered_at ? new Date(o.delivered_at).toLocaleDateString('fr-FR') : '' },
      { key: 'vendor_shop', label: 'Vendeur', format: o => o.vendor?.shop_name || '' },
      { key: 'vendor_email', label: 'Email vendeur', format: o => o.vendor?.email || '' },
      { key: 'total', label: 'Total' },
      { key: 'platform_fee', label: 'Commission' },
      { key: 'seller_payout', label: 'Net vendeur' },
      { key: 'payout_paid_at', label: 'Reversé le', format: o => o.payout_paid_at ? new Date(o.payout_paid_at).toLocaleDateString('fr-FR') : 'Non reversé' },
    ]);
  };

  if (loading || !stats) return <p style={{ padding: 40 }}>Chargement…</p>;

  return (
    <div className={styles.wrap}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}><TrendUpIcon size={20} /></div>
          <span className={styles.kpiLabel}>Commissions perçues</span>
          <strong className={styles.kpiValue}>{formatPrice(stats.commissionsPerceived)}</strong>
          <span className={styles.kpiSub}>{stats.countReleased} commande{stats.countReleased > 1 ? 's' : ''} livrée{stats.countReleased > 1 ? 's' : ''}</span>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}><ClockIcon size={20} /></div>
          <span className={styles.kpiLabel}>Commissions en attente</span>
          <strong className={styles.kpiValue}>{formatPrice(stats.commissionsHeld)}</strong>
          <span className={styles.kpiSub}>escrow encore bloqué</span>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}><MoneyIcon size={20} /></div>
          <span className={styles.kpiLabel}>À reverser aux vendeurs</span>
          <strong className={styles.kpiValue}>{formatPrice(stats.totalToPayout)}</strong>
          <span className={styles.kpiSub}>{stats.countToPayout} virement{stats.countToPayout > 1 ? 's' : ''} en attente</span>
        </div>
      </div>

      {groupedByVendor.length > 0 && (
        <div className={styles.vendorBox}>
          <h3><UsersIcon size={16} /> À reverser par vendeur</h3>
          {groupedByVendor.map((g, i) => (
            <div key={i} className={styles.vendorRow}>
              <div>
                <strong>{g.vendor?.shop_name || 'Vendeur'}</strong>
                <span>{g.vendor?.email || '—'}</span>
                {g.vendor?.momo_number && (
                  <span className={styles.momo}>
                    {g.vendor.momo_operator === 'mtn' ? 'MTN' : 'Orange'} · {g.vendor.momo_number}
                  </span>
                )}
              </div>
              <div className={styles.vendorTotals}>
                <strong>{formatPrice(g.total)}</strong>
                <span>{g.count} commande{g.count > 1 ? 's' : ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.filters}>
        {['all', '30d', '7d'].map(p => (
          <button
            key={p}
            className={`${styles.filterBtn} ${period === p ? styles.filterActive : ''}`}
            onClick={() => setPeriod(p)}
          >
            {p === 'all' ? 'Tout' : p === '30d' ? '30 jours' : '7 jours'}
          </button>
        ))}
        <label className={styles.checkbox}>
          <input type="checkbox" checked={onlyPending} onChange={e => setOnlyPending(e.target.checked)} />
          Non reversés seulement
        </label>
        <button className={styles.exportBtn} onClick={handleExportCommissions}>
          <DownloadSimpleIcon size={14} /> Exporter CSV
        </button>
      </div>

      {selectedIds.length > 0 && (
        <div className={styles.bulkBar}>
          <span>{selectedIds.length} commande{selectedIds.length > 1 ? 's' : ''} sélectionnée{selectedIds.length > 1 ? 's' : ''}</span>
          <button className={styles.bulkBtn} onClick={openTicketModal}>
            <ReceiptIcon size={16} /> Créer un ticket de reversement
          </button>
        </div>
      )}

      <div className={styles.table}>
        <div className={`${styles.row} ${styles.head}`}>
          <span></span>
          <span>Date</span>
          <span>Commande</span>
          <span>Vendeur</span>
          <span>Total</span>
          <span>Commission</span>
          <span>Net vendeur</span>
          <span>Statut</span>
        </div>
        {filtered.map(o => (
          <div key={o.id} className={styles.row}>
            <span>
              {!o.payout_paid_at && (
                <input
                  type="checkbox"
                  checked={selectedIds.includes(o.id)}
                  onChange={() => toggleSelect(o.id)}
                />
              )}
            </span>
            <span>{formatDate(o.delivered_at || o.created_at)}</span>
            <strong>#{o.id.toString().slice(-4)}</strong>
            <span>{o.vendor?.shop_name || '—'}</span>
            <span>{formatPrice(o.total)}</span>
            <span className={styles.commission}>{formatPrice(o.platform_fee)}</span>
            <strong>{formatPrice(o.seller_payout)}</strong>
            <span>
              {o.payout_paid_at ? (
                <span className={styles.paid}>
                  <CheckIcon size={14} /> Reversé le {formatDate(o.payout_paid_at)}
                </span>
              ) : (
                <span className={styles.pendingHint}>À cocher pour reverser</span>
              )}
            </span>
          </div>
        ))}
        {filtered.length === 0 && <p className={styles.empty}>Aucune commande dans cette sélection.</p>}
      </div>

      {ticketModal && (
        <div className={styles.overlay} onClick={() => !creatingTicket && setTicketModal(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>🎫 Nouveau ticket de reversement</h2>
            <p className={styles.modalSub}>
              <strong>{ticketModal.sellerName}</strong> — {ticketModal.orders.length} commande{ticketModal.orders.length > 1 ? 's' : ''}
            </p>
            <div className={styles.ticketSummary}>
              <span>Montant total à reverser</span>
              <strong>{formatPrice(ticketModal.total)}</strong>
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--color-gray)', padding: '8px 12px', background: 'rgba(14,122,0,0.06)', borderRadius: 8 }}>
              ℹ️ Une référence interne <strong>PAYOUT-YYMMDD-XXXX</strong> sera générée automatiquement à la création.
            </div>
            <ul className={styles.ticketOrders}>
              {ticketModal.orders.map(o => (
                <li key={o.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>
                    <strong>#{o.id.toString().slice(-4)}</strong>
                    {o.customer_name && <span style={{ color: 'var(--color-gray)', marginLeft: 6, fontSize: 12 }}>{o.customer_name}</span>}
                  </span>
                  <strong>{formatPrice(o.seller_payout)}</strong>
                </li>
              ))}
            </ul>
            <div className={styles.field}>
              <label>N° de transaction MoMo (optionnel)</label>
              <input
                type="text"
                placeholder="Ex : MP261228.1432.A12345 (optionnel — laissez vide si vous n'avez pas la réf.)"
                value={ticketTxnRef}
                onChange={(e) => setTicketTxnRef(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label>Note (pré-remplie — modifiable)</label>
              <input
                type="text"
                placeholder="Ex : virement MoMo du 28/12"
                value={ticketNote}
                onChange={(e) => setTicketNote(e.target.value)}
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" className={styles.modalCancel} onClick={() => setTicketModal(null)} disabled={creatingTicket}>
                Annuler
              </button>
              <button type="button" className={styles.modalSubmit} onClick={handleCreateTicket} disabled={creatingTicket}>
                {creatingTicket ? '…' : 'Créer le ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
