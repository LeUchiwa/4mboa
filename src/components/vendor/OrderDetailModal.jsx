import { useState } from 'react';
import { XIcon, MapPinIcon, PhoneIcon, CreditCardIcon, PackageIcon, ClockIcon, CheckCircleIcon, WarningIcon } from '@phosphor-icons/react';
import styles from './OrderDetailModal.module.css';

const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';

const TRANSITIONS = {
  pending: [
    { to: 'paid', label: 'Paiement reçu', color: '#0E7A00' },
    { to: 'cancelled', label: 'Annuler', color: '#CE1126' },
  ],
  payment_declared: [
    { to: 'paid', label: 'Paiement reçu', color: '#0E7A00' },
    { to: 'cancelled', label: 'Annuler', color: '#CE1126' },
  ],
  paid: [
    { to: 'shipped', label: 'Expédier', color: '#253DE5' },
    { to: 'cancelled', label: 'Annuler', color: '#CE1126' },
  ],
  shipped: [],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export default function OrderDetailModal({ order, onClose, onUpdateStatus, updating }) {
  const [canceling, setCanceling] = useState(false);
  const [reason, setReason] = useState('');

  if (!order) return null;
  const items = order.order_items || [];
  const transitions = TRANSITIONS[order.status] || [];

  const handleConfirmCancel = () => {
    if (reason.trim().length < 3) {
      alert("Merci d'indiquer une raison (3 caractères minimum).");
      return;
    }
    onUpdateStatus(order.id, 'cancelled', reason.trim());
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2>Commande #{order.id.toString().slice(-4)}</h2>
            <span className={styles.date}>
              <ClockIcon size={14} /> {new Date(order.created_at).toLocaleString('fr-FR')}
            </span>
          </div>
          <button onClick={onClose} className={styles.closeBtn}><XIcon size={20} /></button>
        </div>

        <div className={styles.section}>
          <h3>Client</h3>
          <div className={styles.info}>
            <div><strong>{order.customer_name}</strong></div>
            <div><MapPinIcon size={14} /> {order.address}, {order.city}</div>
            <div><PhoneIcon size={14} /> {order.customer_phone}</div>
            <div><CreditCardIcon size={14} /> {order.payment_method || 'N/A'}</div>
          </div>
        </div>

        <div className={styles.section}>
          <h3>Produits ({items.length})</h3>
          {items.length === 0 ? (
            <p className={styles.empty}>Aucun détail de produit disponible.</p>
          ) : (
            <ul className={styles.itemsList}>
              {items.map((it) => (
                <li key={it.id} className={styles.item}>
                  <PackageIcon size={16} />
                  <div className={styles.itemInfo}>
                    <strong>{it.product_name}</strong>
                    <span>Qté : {it.quantity} × {formatPrice(it.price)}</span>
                  </div>
                  <strong className={styles.itemTotal}>{formatPrice(it.price * it.quantity)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.totalRow}>
          <span>Total</span>
          <strong>{formatPrice(order.total)}</strong>
        </div>

        {order.cancel_reason && (
          <div className={styles.cancelBox}>
            <h3><WarningIcon size={14} /> Motif d'annulation</h3>
            <p>{order.cancel_reason}</p>
          </div>
        )}

        {order.escrow_status === 'refunded' && order.refund_amount && (
          <div className={styles.refundBox}>
            💰 Montant à rembourser au client : <strong>{formatPrice(order.refund_amount)}</strong>
            {order.refund_paid_at && (
              <div className={styles.refundDone}>
                ✅ Remboursé le {new Date(order.refund_paid_at).toLocaleDateString('fr-FR')}
              </div>
            )}
          </div>
        )}

        <div className={styles.section}>
          <h3>Statut actuel</h3>
          <div className={styles.statusRow}>
            <CheckCircleIcon size={16} />
            <span className={styles.statusLabel}>{order.status}</span>
          </div>
        </div>

        {canceling ? (
          <div className={styles.cancelForm}>
            <h3>Raison d'annulation</h3>
            <p className={styles.cancelHint}>Cette raison sera visible par le client et l'admin.</p>
            <textarea
              className={styles.cancelTextarea}
              placeholder="Ex : rupture de stock, produit indisponible, erreur de prix..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              maxLength={500}
              autoFocus
            />
            <div className={styles.cancelActions}>
              <button
                type="button"
                className={styles.cancelBackBtn}
                onClick={() => { setCanceling(false); setReason(''); }}
                disabled={updating}
              >
                Retour
              </button>
              <button
                type="button"
                className={styles.cancelConfirmBtn}
                onClick={handleConfirmCancel}
                disabled={updating || reason.trim().length < 3}
              >
                {updating ? '…' : "Confirmer l'annulation"}
              </button>
            </div>
          </div>
        ) : transitions.length > 0 && (
          <div className={styles.actions}>
            {transitions.map((t) => (
              <button
                key={t.to}
                className={styles.actionBtn}
                style={{ background: t.color }}
                onClick={() => {
                  if (t.to === 'cancelled') setCanceling(true);
                  else onUpdateStatus(order.id, t.to);
                }}
                disabled={updating}
              >
                {updating ? '…' : t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
