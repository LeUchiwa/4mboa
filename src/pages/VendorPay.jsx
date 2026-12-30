import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftIcon, CreditCardIcon, ShieldCheckIcon, LockIcon, DeviceMobileIcon, CheckCircleIcon, CopyIcon, InfoIcon } from '@phosphor-icons/react';
import { createPaymentRequest, checkPaymentStatus } from '../services/paymentService';
import { buildPaymentCodes } from '../data/paymentCodes';
import { useSettings } from '../hooks/useSettings';
import styles from './VendorPay.module.css';

const PACKS_INFO = {
  starter: { name: 'Starter', price: 5000 },
  pro: { name: 'Pro', price: 15000 },
  elite: { name: 'Elite', price: 35000 },
};

export default function VendorPay() {
  const [searchParams] = useSearchParams();
  const packId = searchParams.get('pack') || 'starter';
  const pack = PACKS_INFO[packId] || PACKS_INFO.starter;

  const [step, setStep] = useState('idle');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [operator, setOperator] = useState('mtn');
  const settings = useSettings();
  const codes = buildPaymentCodes(settings);

  const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';

  const handlePay = async () => {
    if (!email.trim()) { setError('Veuillez saisir votre email.'); return; }
    if (!phone.trim()) { setError('Veuillez saisir votre numéro.'); return; }
    setError('');
    try {
      const paymentCode = codes[operator].buildCode(pack.price);
      const p = await createPaymentRequest({ email, phone, pack: packId, amount: pack.price, operator, paymentCode });
      setPayment(p);
      setStep('pending');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const p = await checkPaymentStatus(payment.reference);
      if (p.status === 'confirmed') {
        setStep('success');
      } else {
        setError('Paiement pas encore confirmé. Veuillez patienter ou contacter l\'administrateur.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(payment.payment_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/vendor/packs" className={styles.backLink}><ArrowLeftIcon size={16} /> Changer de pack</Link>

        <div className={styles.card}>
          {/* Header avec récap pack */}
          <div className={styles.cardHeader}>
            <div className={styles.packInfo}>
              <span className={styles.packLabel}>Pack sélectionné</span>
              <h1 className={styles.packName}>{pack.name}</h1>
              <span className={styles.packPrice}>{formatPrice(pack.price)} <span className={styles.perMonth}>/ mois</span></span>
            </div>
            <div className={styles.iconWrapper}><CreditCardIcon size={32} /></div>
          </div>

          {step === 'idle' && (
            <div className={styles.form}>
              <div className={styles.sectionTitle}>Vos informations</div>
              <div className={styles.field}>
                <label>Adresse e-mail</label>
                <input type="email" placeholder="vous@exemple.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label>Numéro Mobile Money</label>
                <div className={styles.inputWrapper}>
                  <DeviceMobileIcon size={18} className={styles.inputIcon} />
                  <input type="tel" placeholder="+237 6XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <div className={styles.field}>
                <label>Opérateur Mobile Money</label>
                <div className={styles.operatorRow}>
                  <button
                    type="button"
                    className={`${styles.operatorBtn} ${operator === 'mtn' ? styles.operatorActive : ''}`}
                    onClick={() => setOperator('mtn')}
                  >
                    MTN Mobile Money
                  </button>
                  <button
                    type="button"
                    className={`${styles.operatorBtn} ${operator === 'orange' ? styles.operatorActive : ''}`}
                    onClick={() => setOperator('orange')}
                  >
                    Orange Money
                  </button>
                </div>
              </div>
              {error && <p className={styles.error}>{error}</p>}
              <button className={styles.payBtn} onClick={handlePay}>
                <LockIcon size={16} /> Continuer vers le paiement
              </button>
              <div className={styles.secure}><ShieldCheckIcon size={14} /><span>Transaction sécurisée · Aucun débit automatique</span></div>
            </div>
          )}

          {step === 'pending' && payment && (
            <div className={styles.form}>
              <div className={styles.instructionBox}>
                <div className={styles.instructionHeader}>
                  <InfoIcon size={18} />
                  <span>Instructions de paiement</span>
                </div>
                <ol className={styles.instructions}>
                  <li>Composez le code ci-dessous sur votre téléphone</li>
                  <li>Validez avec votre code PIN Mobile Money</li>
                  <li>Communiquez votre référence à l'administrateur</li>
                </ol>
              </div>

              <div className={styles.codeBox}>
                <span className={styles.codeLabel}>Code de paiement</span>
                <div className={styles.codeValue}>
                  <code style={{ color: payment.payment_code?.startsWith('#150*') ? '#FF7900' : '#FCD116' }}>{payment.payment_code}</code>
                  <button onClick={handleCopy} className={styles.copyBtn} title="Copier">
                    {copied ? <CheckCircleIcon size={18} /> : <CopyIcon size={18} />}
                  </button>
                </div>
                <span className={styles.reference}>Référence : <strong>{payment.reference}</strong></span>
                <span className={styles.reference}>Bénéficiaire : <strong>{payment.payment_code?.startsWith('*126*') ? 'KINDENGUE' : (payment.payment_code?.startsWith('#150*') ? 'DUALWALLETOM' : '—')}</strong></span>
              </div>

              <div className={styles.amountReminder}>
                Montant à payer : <strong>{formatPrice(pack.price)}</strong>
              </div>

              {error && <p className={styles.error}>{error}</p>}
              <button className={styles.payBtn} onClick={handleCheckStatus} disabled={checking}>
                {checking ? 'Vérification…' : 'J\'ai payé · Vérifier le statut'}
              </button>
            </div>
          )}

          {step === 'success' && (
            <div className={styles.success}>
              <div className={styles.successIcon}><CheckCircleIcon size={56} /></div>
              <h2>Paiement confirmé !</h2>
              <p>Votre pack <strong>{pack.name}</strong> est activé. Créez votre compte vendeur pour commencer à vendre.</p>
              <Link to={`/vendor?pack=${packId}&paid=true&email=${encodeURIComponent(email)}`} className={styles.continueBtn}>
                Créer mon compte vendeur
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
