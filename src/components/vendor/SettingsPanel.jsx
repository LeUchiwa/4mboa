import { useEffect, useState } from 'react';
import { FloppyDiskIcon, PercentIcon, ClockIcon, ArrowCounterClockwiseIcon, InfoIcon, DeviceMobileIcon } from '@phosphor-icons/react';
import { fetchSettings, updateSettings } from '../../services/settingsService';
import { buildPaymentCodes } from '../../data/paymentCodes';
import { invalidateSettingsCache } from '../../hooks/useSettings';
import styles from './SettingsPanel.module.css';

const NUMERIC_FIELDS = ['commission_pct', 'auto_release_hours', 'auto_refund_days'];

export default function SettingsPanel() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const s = await fetchSettings();
      setSettings(s);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newValue = NUMERIC_FIELDS.includes(name) ? (value === '' ? '' : Number(value)) : value;
    setSettings(prev => ({ ...prev, [name]: newValue }));
    setSaved(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({
        commission_pct: Number(settings.commission_pct),
        auto_release_hours: Number(settings.auto_release_hours),
        auto_refund_days: Number(settings.auto_refund_days),
        momo_mtn_number: settings.momo_mtn_number,
        momo_mtn_name: settings.momo_mtn_name,
        momo_om_merchant: settings.momo_om_merchant,
        momo_om_account: settings.momo_om_account,
        momo_om_name: settings.momo_om_name,
      });
      invalidateSettingsCache();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) return <p style={{ padding: 40 }}>Chargement…</p>;

  const previewCodes = buildPaymentCodes(settings);

  return (
    <div className={styles.wrap}>
      <div className={styles.infoBox}>
        <InfoIcon size={18} />
        <div>
          <strong>Comment ça marche</strong>
          <p>Les modifications s'appliquent <strong>uniquement aux nouvelles commandes/paiements</strong>. Les transactions déjà en cours conservent les valeurs appliquées à leur création.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className={styles.card}>
        <h2>Commission & délais</h2>

        <div className={styles.field}>
          <label><PercentIcon size={16} /> Commission plateforme (%)</label>
          <input type="number" name="commission_pct" step="0.1" min="0" max="100" value={settings.commission_pct} onChange={handleChange} required />
          <span className={styles.hint}>Prélevée automatiquement à chaque commande payée. Ex : 3.5 → 3 500 FCFA sur 100 000 FCFA.</span>
        </div>

        <div className={styles.field}>
          <label><ClockIcon size={16} /> Libération automatique après expédition (heures)</label>
          <input type="number" name="auto_release_hours" step="1" min="1" max="720" value={settings.auto_release_hours} onChange={handleChange} required />
          <span className={styles.hint}>Si le client ne confirme pas sous ce délai, la commande passe à "Livrée" et l'escrow est libéré.</span>
        </div>

        <div className={styles.field}>
          <label><ArrowCounterClockwiseIcon size={16} /> Remboursement auto si vendeur inactif (jours)</label>
          <input type="number" name="auto_refund_days" step="1" min="1" max="90" value={settings.auto_refund_days} onChange={handleChange} required />
          <span className={styles.hint}>Si le vendeur ne confirme pas ou n'expédie pas sous ce délai, la commande est remboursée automatiquement.</span>
        </div>

        <h2 style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <DeviceMobileIcon size={18} /> Numéros Mobile Money
        </h2>

        <div className={styles.subSection}>
          <h3>MTN Mobile Money</h3>
          <div className={styles.row}>
            <div className={styles.field}>
              <label>Numéro MTN (sans +237)</label>
              <input type="text" name="momo_mtn_number" value={settings.momo_mtn_number} onChange={handleChange} required />
            </div>
            <div className={styles.field}>
              <label>Nom du bénéficiaire MTN</label>
              <input type="text" name="momo_mtn_name" value={settings.momo_mtn_name} onChange={handleChange} required />
            </div>
          </div>
          <div className={styles.preview}>
            Aperçu code (10 000 FCFA) : <code>{previewCodes.mtn.buildCode(10000)}</code>
          </div>
        </div>

        <div className={styles.subSection}>
          <h3>Orange Money</h3>
          <div className={styles.row}>
            <div className={styles.field}>
              <label>Code marchand OM</label>
              <input type="text" name="momo_om_merchant" value={settings.momo_om_merchant} onChange={handleChange} required />
            </div>
            <div className={styles.field}>
              <label>Numéro de compte OM</label>
              <input type="text" name="momo_om_account" value={settings.momo_om_account} onChange={handleChange} required />
            </div>
          </div>
          <div className={styles.field}>
            <label>Nom du bénéficiaire OM</label>
            <input type="text" name="momo_om_name" value={settings.momo_om_name} onChange={handleChange} required />
          </div>
          <div className={styles.preview}>
            Aperçu code (10 000 FCFA) : <code>{previewCodes.orange.buildCode(10000)}</code>
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.saveBtn} disabled={saving}>
            <FloppyDiskIcon size={16} />
            {saving ? 'Enregistrement…' : (saved ? '✓ Enregistré' : 'Enregistrer')}
          </button>
          {settings.updated_at && (
            <span className={styles.updatedAt}>
              Dernière mise à jour : {new Date(settings.updated_at).toLocaleString('fr-FR')}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
