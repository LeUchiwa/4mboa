import { ArrowRightIcon, StarIcon } from '@phosphor-icons/react';
import Button from '../../components/ui/Button/Button';
import styles from './Hero.module.css';

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        {/* Colonne de gauche : Texte */}
        <div className={styles.content}>
          <div className={styles.badge}>
            <StarIcon size={14} weight="fill" />
            Nouvelle collection exclusive
          </div>
          
          <h1 className={styles.title}>
            L'excellence<br />
            <em>africaine.</em>
          </h1>
          
          <p className={styles.lead}>
            De l'atelier de l'artisan à votre domicile, découvrez une sélection 
            rare de produits camerounais et africains. Qualité, authenticité et 
            exclusivité — sans compromis.
          </p>
          
          <div className={styles.cta}>
            <Button variant="primary" size="lg">
              Explorer la marketplace
              <ArrowRightIcon size={18} weight="regular" />
            </Button>
          </div>

          {/* Preuve sociale / Stats */}
          <div className={styles.stats}>
            <div>
              <strong>+200</strong>
              <span>artisans partenaires</span>
            </div>
            <div className={styles.divider} />
            <div>
              <strong>100%</strong>
              <span>made in Cameroon</span>
            </div>
            <div className={styles.divider} />
            <div>
              <strong>48h</strong>
              <span>livraison Douala</span>
            </div>
          </div>
        </div>

        {/* Colonne de droite : Image et décors */}
        <div className={styles.visual}>
          {/* Formes géométriques en arrière-plan */}
          <div className={styles.circleAccent} />
          <div className={styles.archShape} />
          
          {/* L'image de la femme détourée */}
          <img 
            src="/images/hero-woman.png" 
            alt="Femme souriante 4MBOA" 
            className={styles.heroImage} 
          />
        </div>
      </div>
    </section>
  );
}