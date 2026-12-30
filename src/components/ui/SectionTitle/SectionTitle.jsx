import styles from './SectionTitle.module.css';

export default function SectionTitle({ children, center = false }) {
  return (
    <h2 className={`${styles.title} ${center ? styles.center : ''}`}>
      {children}
    </h2>
  );
}