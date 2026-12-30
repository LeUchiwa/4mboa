import styles from './Button.module.css';

export default function Button({
  variant = 'primary',
  size = 'md',
  full = false,
  children,
  className = '',
  ...props
}) {
  return (
    <button
      className={`${styles.button} ${styles[variant]} ${styles[size]} ${full ? styles.full : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}