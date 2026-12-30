import { Link, useNavigate } from 'react-router-dom';
import { CheckIcon, ArrowRightIcon, LightningIcon, StarIcon, CrownIcon } from '@phosphor-icons/react';
import styles from './VendorPacks.module.css';

const PACKS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 5000,
    icon: LightningIcon,
    description: 'Pour démarrer et tester la marketplace.',
    features: [
      '5 produits maximum',
      'Commission 10% sur les ventes',
      'Support par email',
      'Accès au dashboard de base',
    ],
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 15000,
    icon: StarIcon,
    description: 'Pour les vendeurs sérieux qui veulent grandir.',
    features: [
      '20 produits maximum',
      'Commission 7% sur les ventes',
      'Support prioritaire',
      'Badge "Vendeur vérifié"',
      'Statistiques avancées',
    ],
    highlight: true,
  },
  {
    id: 'elite',
    name: 'Elite',
    price: 35000,
    icon: CrownIcon,
    description: 'Pour les boutiques qui veulent dominer.',
    features: [
      'Produits illimités',
      'Commission 5% sur les ventes',
      'Support dédié 24/7',
      'Mise en avant sur la Home',
      'Badge "Elite" doré',
      'Campagnes marketing incluses',
    ],
    highlight: false,
  },
];

export default function VendorPacks() {
  const navigate = useNavigate();

  const handleChoose = (packId) => {
    // Rediriger vers le formulaire d'inscription avec le pack choisi
    navigate(`/vendor/pay?pack=${packId}`);
  };

  const formatPrice = (val) => new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.backLink}>← Retour à l'accueil</Link>

        <div className={styles.header}>
          <span className={styles.eyebrow}>Devenir vendeur</span>
          <h1 className={styles.title}>
            Choisissez votre pack<br />
            <em>et commencez à vendre.</em>
          </h1>
          <p className={styles.subtitle}>
            Rejoignez la marketplace 4MBOA et vendez vos créations à des milliers
            de clients au Cameroun et en Afrique. Paiement mensuel, sans engagement.
          </p>
        </div>

        <div className={styles.grid}>
          {PACKS.map((pack) => {
            const Icon = pack.icon;
            return (
              <div
                key={pack.id}
                className={`${styles.card} ${pack.highlight ? styles.cardHighlight : ''}`}
              >
                {pack.highlight && <span className={styles.badge}>Le plus populaire</span>}

                <div className={styles.cardHeader}>
                  <div className={styles.iconWrapper}>
                    <Icon size={24} />
                  </div>
                  <h2 className={styles.cardTitle}>{pack.name}</h2>
                  <p className={styles.cardDescription}>{pack.description}</p>
                </div>

                <div className={styles.priceBlock}>
                  <span className={styles.price}>{formatPrice(pack.price)}</span>
                  <span className={styles.period}>/ mois</span>
                </div>

                <ul className={styles.features}>
                  {pack.features.map((feature) => (
                    <li key={feature}>
                      <CheckIcon size={16} weight="bold" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  className={`${styles.cta} ${pack.highlight ? styles.ctaPrimary : styles.ctaSecondary}`}
                  onClick={() => handleChoose(pack.id)}
                >
                  Choisir {pack.name} <ArrowRightIcon size={16} />
                </button>
              </div>
            );
          })}
        </div>

        <p className={styles.note}>
          Paiement sécurisé par Mobile Money (MTN MoMo, Orange Money) ou carte bancaire.
          Annulable à tout moment.
        </p>
      </div>
    </div>
  );
}
