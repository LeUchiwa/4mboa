import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, CheckIcon, CreditCardIcon, DeviceMobileIcon, MapPinIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { useCart } from '../context/CartContext';
import { buildPaymentCodes } from '../data/paymentCodes';
import { useSettings } from '../hooks/useSettings';
import { supabase } from '../lib/supabaseClient';
import styles from './Checkout.module.css';

const STEPS = ['Livraison', 'Paiement', 'Mobile Money', 'Confirmation'];

export default function Checkout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [user, loading, navigate]);

  const [step, setStep] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('momo');
  const [createdOrders, setCreatedOrders] = useState([]);
  const [createdGroupId, setCreatedGroupId] = useState(null);
  const [declaringPayment, setDeclaringPayment] = useState(false);
  const settings = useSettings();
  const [deliveryMode, setDeliveryMode] = useState('delivery');
  const [vendorShippings, setVendorShippings] = useState({});

  useEffect(() => {
    const sellerIds = [...new Set(items.map(i => i.seller_id).filter(Boolean))];
    if (sellerIds.length === 0) return;
    import('../lib/supabaseClient').then(({ supabase }) => {
      supabase.from('profiles')
        .select('id, shop_name, shipping_douala, shipping_other')
        .in('id', sellerIds)
        .then(({ data }) => {
          const map = {};
          (data || []).forEach(v => { map[v.id] = v; });
          setVendorShippings(map);
        });
    });
  }, [items]);
  const currentCode = buildPaymentCodes(settings)[paymentMethod === 'orange' ? 'orange' : 'mtn'];
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: 'Douala',
    notes: '',
  });

  if (loading) return <div style={{ padding: 60, textAlign: 'center' }}>Chargement…</div>;
  if (!user) return null;

  const formatPrice = (value) =>
    new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';

  const isDouala = form.city === 'Douala';
  const commissionPct = Number(settings?.commission_pct || 2.5);

  const bySeller = {};
  items.forEach(it => {
    const sid = it.seller_id || 'unknown';
    if (!bySeller[sid]) bySeller[sid] = [];
    bySeller[sid].push(it);
  });
  const sellerGroups = Object.entries(bySeller).map(([sellerId, sellerItems]) => {
    const vendor = vendorShippings[sellerId];
    const subtotal = sellerItems.reduce((s, it) => {
      const price = parseFloat(String(it.price).replace(/[^\d]/g, '')) || 0;
      return s + price * it.quantity;
    }, 0);
    const shippingDouala = vendor?.shipping_douala ?? Number(settings?.shipping_douala || 2000);
    const shippingOther = vendor?.shipping_other ?? Number(settings?.shipping_other || 5000);
    const baseShipping = isDouala ? shippingDouala : shippingOther;
    const shipping = deliveryMode === 'pickup' ? 0 : baseShipping;
    const commission = +(subtotal * commissionPct / 100).toFixed(2);
    const total = subtotal + shipping + commission;
    return {
      seller_id: sellerId,
      shop_name: vendor?.shop_name || 'Boutique',
      items: sellerItems,
      subtotal,
      shipping,
      commission,
      total,
    };
  });

  const grandTotal = sellerGroups.reduce((s, g) => s + g.total, 0);
  const shippingTotal = sellerGroups.reduce((s, g) => s + g.shipping, 0);
  const commissionTotal = sellerGroups.reduce((s, g) => s + g.commission, 0);
  const multiVendor = sellerGroups.length > 1;

  // Panier vide → retour home
  if (items.length === 0 && step < 2) {
    return (
      <div className={styles.emptyState}>
        <h1>Votre panier est vide</h1>
        <p>Ajoutez des produits avant de passer commande.</p>
        <Link to="/" className={styles.backHome}>Retour à la boutique</Link>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleNext = (e) => {
    e.preventDefault();
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirm = async () => {
    try {
      const { createOrders } = await import('../services/ordersService');
      const { orders, groupId } = await createOrders({
        customer: { fullName: form.fullName, email: form.email, phone: form.phone, address: form.address, city: form.city },
        sellerGroups,
        paymentMethod,
      });
      setCreatedOrders(orders);
      setCreatedGroupId(groupId);
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert('Erreur lors de la commande : ' + err.message);
    }
  };

  const handleConfirmPayment = async () => {
    if (!createdGroupId) return;
    setDeclaringPayment(true);
    try {
      const { declarePaymentGroup } = await import('../services/ordersService');
      await declarePaymentGroup(createdGroupId);
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert('Erreur : ' + err.message);
    } finally {
      setDeclaringPayment(false);
    }
  };

  const handleFinish = () => {
    clearCart();
    navigate('/');
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.backLink}>
          <ArrowLeftIcon size={18} /> Continuer les achats
        </Link>

        {/* Indicateur d'étapes */}
        <div className={styles.steps}>
          {STEPS.map((label, i) => (
            <div
              key={label}
              className={`${styles.step} ${i <= step ? styles.stepActive : ''}`}
            >
              <div className={styles.stepCircle}>
                {i < step ? <CheckIcon size={16} /> : i + 1}
              </div>
              <span>{label}</span>
              {i < STEPS.length - 1 && <div className={styles.stepLine} />}
            </div>
          ))}
        </div>

        <div className={styles.layout}>
          {/* ===== COLONNE FORMULAIRE ===== */}
          <div className={styles.formColumn}>
            {step === 0 && (
              <form onSubmit={handleNext} className={styles.card}>
                <div className={styles.cardHeader}>
                  <MapPinIcon size={20} />
                  <h2>Adresse de livraison</h2>
                </div>

                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label htmlFor="fullName">Nom complet *</label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      required
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Jean Boné"
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="phone">Téléphone *</label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+237 6XX XXX XXX"
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="email">E-mail *</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="vous@exemple.com"
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="address">Adresse *</label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    required
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Quartier, rue, numéro"
                  />
                </div>

                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label htmlFor="city">Ville *</label>
                    <select
                      id="city"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                    >
                      <option>Douala</option>
                      <option>Yaoundé</option>
                      <option>Bafoussam</option>
                      <option>Bamenda</option>
                      <option>Garoua</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="notes">Notes (optionnel)</label>
                    <input
                      id="notes"
                      name="notes"
                      type="text"
                      value={form.notes}
                      onChange={handleChange}
                      placeholder="Instructions de livraison"
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label>Mode de livraison</label>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
                      <input type="radio" name="deliveryMode" value="delivery" checked={deliveryMode === 'delivery'} onChange={() => setDeliveryMode('delivery')} />
                      🚚 Livraison à domicile
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
                      <input type="radio" name="deliveryMode" value="pickup" checked={deliveryMode === 'pickup'} onChange={() => setDeliveryMode('pickup')} />
                      🏪 Retrait sur place (gratuit)
                    </label>
                  </div>
                </div>

                <button type="submit" className={styles.primaryBtn}>
                  Continuer vers le paiement
                </button>
              </form>
            )}

            {step === 1 && (
              <form onSubmit={handleNext} className={styles.card}>
                <div className={styles.cardHeader}>
                  <CreditCardIcon size={20} />
                  <h2>Mode de paiement</h2>
                </div>

                <div className={styles.paymentOptions}>
                  <label className={`${styles.paymentOption} ${paymentMethod === 'momo' ? styles.paymentActive : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="momo"
                      checked={paymentMethod === 'momo'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <DeviceMobileIcon size={22} />
                    <div>
                      <strong>MTN Mobile Money</strong>
                      <span>Paiement instantané via MoMo</span>
                    </div>
                  </label>

                  <label className={`${styles.paymentOption} ${paymentMethod === 'orange' ? styles.paymentActive : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="orange"
                      checked={paymentMethod === 'orange'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <DeviceMobileIcon size={22} />
                    <div>
                      <strong>Orange Money</strong>
                      <span>Paiement instantané via OM</span>
                    </div>
                  </label>

                  <label className={`${styles.paymentOption} ${paymentMethod === 'card' ? styles.paymentActive : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <CreditCardIcon size={22} />
                    <div>
                      <strong>Carte bancaire</strong>
                      <span>Visa, Mastercard</span>
                    </div>
                  </label>
                </div>

                {paymentMethod === 'card' && (
                  <div className={styles.cardFields}>
                    <div className={styles.field}>
                      <label>Numéro de carte</label>
                      <input type="text" placeholder="1234 5678 9012 3456" />
                    </div>
                    <div className={styles.fieldRow}>
                      <div className={styles.field}>
                        <label>Expiration</label>
                        <input type="text" placeholder="MM/AA" />
                      </div>
                      <div className={styles.field}>
                        <label>CVV</label>
                        <input type="text" placeholder="123" />
                      </div>
                    </div>
                  </div>
                )}

                <div className={styles.secureNotice}>
                  <ShieldCheckIcon size={16} />
                  <span>Vos informations sont chiffrées et sécurisées.</span>
                </div>

                <div className={styles.btnRow}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setStep(0)}
                  >
                    Retour
                  </button>
                  <button type="button" className={styles.primaryBtn} onClick={handleConfirm}>
                    Vérifier et confirmer
                  </button>
                </div>
              </form>
            )}

            {step === 2 && createdOrders.length > 0 && (
              <div className={styles.card}>
                {paymentMethod !== 'card' ? (
                  <>
                    <h2>Payez {formatPrice(grandTotal)}</h2>
                    <p className={styles.orderRef}>
                      Référence : <strong>{createdGroupId ? createdGroupId.slice(0, 6) : '—'}</strong> — {createdOrders.length} commande{createdOrders.length > 1 ? 's' : ''} sur {sellerGroups.length} vendeur{sellerGroups.length > 1 ? 's' : ''}
                    </p>

                    <div className={styles.momoBox}>
                      <div className={styles.momoOperator}>
                        <DeviceMobileIcon size={22} />
                        <strong>{currentCode.operator}</strong>
                      </div>
                      <div className={styles.momoNumber}>
                        <span>Envoyez à :</span>
                        <strong>{currentCode.name}</strong>
                      </div>
                      <div className={styles.momoOwner}>
                        Produits de : <strong>{sellerGroups.length === 1
                        ? (sellerGroups[0]?.shop_name || 'la boutique')
                        : `${sellerGroups.length} vendeurs (${sellerGroups.map(g => g.shop_name).join(', ')})`}</strong>
                      </div>
                    </div>

                    <div className={styles.ussdBox}>
                      <label>Code USSD suggéré</label>
                      <code style={{ color: paymentMethod === 'orange' ? '#FF7900' : '#FCD116' }}>{currentCode.buildCode(Math.round(grandTotal))}</code>
                    </div>

                    <p className={styles.momoNote}>
                      <ShieldCheckIcon size={16} />
                      Composez le code ou envoyez le montant au numéro ci-dessus.
                      Une fois le paiement fait, cliquez sur "J'ai payé".
                      Le vendeur vérifiera et validera votre commande.
                    </p>

                    <div className={styles.btnRow}>
                      <button type="button" className={styles.secondaryBtn} onClick={() => setStep(1)}>
                        Retour
                      </button>
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={handleConfirmPayment}
                        disabled={declaringPayment}
                      >
                        {declaringPayment ? 'Enregistrement…' : "J'ai payé"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2>Paiement par carte indisponible</h2>
                    <p>Le paiement par carte bancaire n'est pas encore disponible. Veuillez choisir Mobile Money (MTN ou Orange).</p>
                    <button type="button" className={styles.primaryBtn} onClick={() => setStep(1)}>
                      Retour au paiement
                    </button>
                  </>
                )}
              </div>
            )}

            {step === 3 && (
              <div className={`${styles.card} ${styles.confirmation}`}>
                <div className={styles.checkCircle}>
                  <CheckIcon size={40} />
                </div>
                <h2>Paiement déclaré !</h2>
                <p>
                  Merci {form.fullName || 'pour votre commande'}. Votre paiement a bien été enregistré.
                  Le vendeur va le vérifier et confirmer votre commande sous peu.
                </p>
                {createdOrders.length > 0 && (
                  <p className={styles.orderRef}>
                    Référence : <strong>{createdGroupId ? createdGroupId.slice(0, 6) : '—'}</strong> — {createdOrders.length} commande{createdOrders.length > 1 ? 's' : ''}
                  </p>
                )}
                <div className={styles.deliveryInfo}>
                  <MapPinIcon size={18} />
                  <span>Livraison prévue à <strong>{form.city}</strong>, sous 48h.</span>
                </div>
                <button onClick={handleFinish} className={styles.primaryBtn}>
                  Retour à la boutique
                </button>
              </div>
            )}
          </div>

          {/* ===== COLONNE RÉCAPITULATIF ===== */}
          {step !== 2 && (
            <aside className={styles.summary}>
              <h3>Récapitulatif</h3>

              <div className={styles.summaryItems}>
                {items.map((item) => (
                  <div key={item.id} className={styles.summaryItem}>
                    <div className={styles.summaryImageWrapper}>
                      <img src={item.image} alt={item.name} />
                      <span className={styles.summaryQty}>{item.quantity}</span>
                    </div>
                    <div className={styles.summaryInfo}>
                      <h4>{item.name}</h4>
                      <span>{item.price}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.summaryLines}>
                <div className={styles.summaryLine}>
                  <span>Sous-total</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
                <div className={styles.summaryLine}>
                  <span>Livraison {deliveryMode === 'pickup' ? '(retrait sur place)' : `(${isDouala ? 'Douala' : 'hors Douala'})`}</span>
                  <span>{deliveryMode === 'pickup' ? 'Gratuit' : formatPrice(shippingTotal)}</span>
                </div>
                <div className={styles.summaryLine}>
                  <span>Frais de service ({commissionPct}%)</span>
                  <span>{formatPrice(commissionTotal)}</span>
                </div>
                {multiVendor && (
                  <div className={styles.multiVendorNotice}>
                    <strong>{sellerGroups.length} vendeurs</strong>
                    {sellerGroups.map(g => (
                      <span key={g.seller_id} className={styles.mvRow}>
                        {g.shop_name} — {formatPrice(g.total)}
                      </span>
                    ))}
                  </div>
                )}
                <div className={`${styles.summaryLine} ${styles.totalLine}`}>
                  <span>Total</span>
                  <strong>{formatPrice(grandTotal)}</strong>
                </div>
              </div>


            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
