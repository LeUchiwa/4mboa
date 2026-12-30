import { useEffect, useState, useMemo } from 'react';
import { CheckCircleIcon, XCircleIcon, ClockIcon, FileTextIcon, ShieldCheckIcon, XIcon, WarningIcon} from '@phosphor-icons/react';
import { fetchKycQueue, validateKyc, rejectKyc, revokeKyc, getKycDocUrl } from '../../services/kycService';
import styles from './KycPanel.module.css';

const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';

export default function KycPanel() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [actionLoading, setActionLoading] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [revoking, setRevoking] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [docModal, setDocModal] = useState(null); // { url, title }
  const [docLoading, setDocLoading] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchKycQueue();
      setVendors(list);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    pending: vendors.filter(v => v.kyc_status === 'pending').length,
    verified: vendors.filter(v => v.kyc_status === 'verified').length,
    rejected: vendors.filter(v => v.kyc_status === 'rejected').length,
    revoked: vendors.filter(v => v.kyc_status === 'revoked').length,
  }), [vendors]);

  const filtered = useMemo(() => {
    return vendors.filter(v => v.kyc_status === filter);
  }, [vendors, filter]);

  const handleValidate = async (userId) => {
    if (!window.confirm('Valider ce KYC ?')) return;
    setActionLoading(userId);
    try {
      await validateKyc(userId);
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevokeConfirm = async () => {
    if (!revoking) return;
    if (revokeReason.trim().length < 3) {
      alert('Motif requis (3 caractères min).');
      return;
    }
    setActionLoading(revoking.id);
    try {
      await revokeKyc(revoking.id, revokeReason.trim());
      setRevoking(null);
      setRevokeReason('');
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejecting) return;
    if (rejectReason.trim().length < 3) {
      alert('Motif requis (3 caractères min).');
      return;
    }
    setActionLoading(rejecting.id);
    try {
      await rejectKyc(rejecting.id, rejectReason.trim());
      setRejecting(null);
      setRejectReason('');
      await load();
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const openDoc = async (path, title, docKey) => {
    if (!path) return;
    setDocLoading(docKey);
    try {
      const url = await getKycDocUrl(path);
      setDocModal({ url, title });
    } catch (err) {
      alert('Erreur chargement document : ' + err.message);
    } finally {
      setDocLoading(null);
    }
  };

  if (loading) return <p style={{ padding: 40 }}>Chargement…</p>;

  return (
    <div className={styles.wrap}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon} style={{ background: 'rgba(229,141,37,0.1)', color: '#E58D25' }}><ClockIcon size={20} /></div>
          <span className={styles.kpiLabel}>En attente</span>
          <strong className={styles.kpiValue}>{stats.pending}</strong>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon} style={{ background: 'rgba(14,122,0,0.1)', color: '#0E7A00' }}><ShieldCheckIcon size={20} /></div>
          <span className={styles.kpiLabel}>Vérifiés</span>
          <strong className={styles.kpiValue}>{stats.verified}</strong>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon} style={{ background: 'rgba(206,17,38,0.1)', color: '#CE1126' }}><XCircleIcon size={20} /></div>
          <span className={styles.kpiLabel}>Rejetés</span>
          <strong className={styles.kpiValue}>{stats.rejected}</strong>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon} style={{ background: 'rgba(120,53,15,0.1)', color: '#78350F' }}><WarningIcon size={20} /></div>
          <span className={styles.kpiLabel}>Révoqués</span>
          <strong className={styles.kpiValue}>{stats.revoked}</strong>
        </div>
      </div>

      <div className={styles.filters}>
        {[
          { id: 'pending', label: 'À valider', count: stats.pending },
          { id: 'verified', label: 'Vérifiés', count: stats.verified },
          { id: 'rejected', label: 'Rejetés', count: stats.rejected },
          { id: 'revoked', label: 'Révoqués', count: stats.revoked },
        ].map(f => (
          <button
            key={f.id}
            className={`${styles.filterBtn} ${filter === f.id ? styles.filterActive : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}<span className={styles.filterCount}>{f.count}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className={styles.empty}>Aucun dossier dans cette catégorie.</p>
      ) : (
        <div className={styles.list}>
          {filtered.map(v => (
            <div key={v.id} className={styles.card}>
              <div className={styles.header}>
                <div>
                  <strong>{v.shop_name || 'Boutique'}</strong>
                  <span>{v.email}</span>
                  {v.phone && <span>📞 {v.phone}</span>}
                </div>
                <span className={styles.date}>Soumis le {formatDate(v.updated_at)}</span>
              </div>

              <div className={styles.docs}>
                <button
                  className={styles.docBtn}
                  onClick={() => openDoc(v.kyc_cni_recto, 'CNI Recto', `${v.id}-recto`)}
                  disabled={!v.kyc_cni_recto || docLoading === `${v.id}-recto`}
                >
                  <FileTextIcon size={16} /> CNI Recto {v.kyc_cni_recto ? '' : '(manquant)'}
                </button>
                <button
                  className={styles.docBtn}
                  onClick={() => openDoc(v.kyc_cni_verso, 'CNI Verso', `${v.id}-verso`)}
                  disabled={!v.kyc_cni_verso || docLoading === `${v.id}-verso`}
                >
                  <FileTextIcon size={16} /> CNI Verso {v.kyc_cni_verso ? '' : '(manquant)'}
                </button>
                <button
                  className={styles.docBtn}
                  onClick={() => openDoc(v.kyc_proof_address, 'Justificatif de domicile', `${v.id}-proof`)}
                  disabled={!v.kyc_proof_address || docLoading === `${v.id}-proof`}
                >
                  <FileTextIcon size={16} /> Justificatif {v.kyc_proof_address ? '' : '(manquant)'}
                </button>
              </div>

              {v.kyc_rejection_reason && (
                <div className={styles.rejectReason}>
                  <strong>Motif de rejet précédent :</strong> {v.kyc_rejection_reason}
                </div>
              )}

              {filter === 'pending' && (
                <div className={styles.actions}>
                  <button
                    className={styles.rejectBtn}
                    onClick={() => { setRejecting(v); setRejectReason(''); }}
                    disabled={actionLoading === v.id}
                  >
                    <XCircleIcon size={16} /> Rejeter
                  </button>
                  <button
                    className={styles.validateBtn}
                    onClick={() => handleValidate(v.id)}
                    disabled={actionLoading === v.id}
                  >
                    <CheckCircleIcon size={16} /> {actionLoading === v.id ? '…' : 'Valider'}
                  </button>
                </div>
              )}
              {filter === 'verified' && (
                <div className={styles.actions}>
                  <div className={styles.verifiedBadge}><CheckCircleIcon size={16} /> KYC vérifié</div>
                  <button
                    className={styles.rejectBtn}
                    onClick={() => { setRevoking(v); setRevokeReason(''); }}
                    disabled={actionLoading === v.id}
                  >
                    <WarningIcon size={16} /> Révoquer
                  </button>
                </div>
              )}
              {filter === 'rejected' && (
                <div className={styles.rejectedBadge}><XCircleIcon size={16} /> Rejeté — en attente de re-soumission</div>
              )}
              {filter === 'revoked' && (
                <>
                  <div className={styles.rejectedBadge}><WarningIcon size={16} /> KYC révoqué — accès dashboard bloqué</div>
                  {v.kyc_rejection_reason && (
                    <div className={styles.rejectReason}><strong>Motif :</strong> {v.kyc_rejection_reason}</div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {revoking && (
        <div className={styles.overlay} onClick={() => !actionLoading && setRevoking(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>Révoquer la vérification KYC</h2>
            <p className={styles.modalSub}>
              <strong>{revoking.shop_name || 'Boutique'}</strong> — {revoking.email}
            </p>
            <div style={{ padding: '10px 14px', background: 'rgba(206,17,38,0.06)', borderLeft: '3px solid #CE1126', borderRadius: 6, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--color-ink)' }}>
              ⚠️ Le vendeur perdra l'accès à son dashboard (produits, commandes, reversements) jusqu'à ce qu'il soumette un nouveau dossier valide.
            </div>
            <textarea
              className={styles.rejectTextarea}
              placeholder="Motif de la révocation (visible par le vendeur) : ex. CNI expirée, changement de situation, fraude présumée..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              rows={4}
              maxLength={500}
              autoFocus
            />
            <div className={styles.modalActions}>
              <button type="button" className={styles.modalCancel} onClick={() => setRevoking(null)} disabled={actionLoading}>
                Annuler
              </button>
              <button type="button" className={styles.modalReject} onClick={handleRevokeConfirm} disabled={actionLoading || revokeReason.trim().length < 3}>
                {actionLoading ? '…' : 'Confirmer la révocation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className={styles.overlay} onClick={() => !actionLoading && setRejecting(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>Rejeter le KYC</h2>
            <p className={styles.modalSub}>
              <strong>{rejecting.shop_name || 'Boutique'}</strong> — {rejecting.email}
            </p>
            <textarea
              className={styles.rejectTextarea}
              placeholder="Motif du rejet (visible par le vendeur) : ex. CNI illisible, justificatif expiré..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              maxLength={500}
              autoFocus
            />
            <div className={styles.modalActions}>
              <button type="button" className={styles.modalCancel} onClick={() => setRejecting(null)} disabled={actionLoading}>
                Annuler
              </button>
              <button type="button" className={styles.modalReject} onClick={handleRejectConfirm} disabled={actionLoading || rejectReason.trim().length < 3}>
                {actionLoading ? '…' : 'Confirmer le rejet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {docModal && (
        <div className={styles.overlay} onClick={() => setDocModal(null)}>
          <div className={styles.docModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.docModalHeader}>
              <strong>{docModal.title}</strong>
              <button className={styles.closeBtn} onClick={() => setDocModal(null)}><XIcon size={20} /></button>
            </div>
            <img src={docModal.url} alt={docModal.title} className={styles.docImage} />
          </div>
        </div>
      )}
    </div>
  );
}
