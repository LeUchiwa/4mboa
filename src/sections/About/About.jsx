import Button from '../../components/ui/Button/Button';
import styles from './About.module.css';

const VALUES = [
  'Authenticité & clarté',
  'Sens & Impact',
  'Idéal engagé',
  'Fierté & Communauté',
];

export default function About({ image }) {
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.heading}>À propos de nous !</h2>
        <div className={styles.grid}>
          <div>
            {image ? (
              <img src={image} alt="À propos de 4MBOA" className={styles.image} />
            ) : (
              <div className={styles.image} />
            )}
          </div>
          <div className={styles.content}>
            <h3 className={styles.subheading}>Qui sommes-nous ?</h3>
            <p className={styles.text}>
              4MBOA c’est l’amour du « made in Cameroon » et la fierté de nos
              savoir-faire. Née de l’envie de donner une vitrine aux créateurs
              locaux, notre plateforme est née de la volonté de devenir la
              vitrine moderne de ce savoir-faire unique.
            </p>
            <h3 className={styles.subheading}>Valeurs éditoriales de 4MBOA</h3>
            <ul className={styles.values}>
              {VALUES.map((v) => (
                <li key={v} className={styles.value}>
                  <span className={styles.check}>✓</span> {v}
                </li>
              ))}
            </ul>
            <Button variant="danger">En savoir plus</Button>
          </div>
        </div>
      </div>
    </section>
  );
}