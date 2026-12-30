import { XIcon, PlusIcon, MinusIcon, TrashIcon, ShoppingBagIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import Button from '../../ui/Button/Button';
import styles from './CartDrawer.module.css';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    totalPrice,
    totalItems,
    clearCart,
  } = useCart();

  if (!isOpen) return null;

  const formatPrice = (value) =>
    new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';

  return (
    <>
      <div className={styles.overlay} onClick={closeCart} />
      <aside className={styles.drawer}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <ShoppingBagIcon size={20} />
            <h2>Mon panier ({totalItems})</h2>
          </div>
          <button className={styles.closeBtn} onClick={closeCart} aria-label="Fermer">
            <XIcon size={22} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <ShoppingBagIcon size={48} weight="thin" />
            <p>Votre panier est vide</p>
            <Button variant="primary" onClick={closeCart}>
              Continuer les achats
            </Button>
          </div>
        ) : (
          <>
            <div className={styles.items}>
              {items.map((item) => (
                <div key={item.id} className={styles.item}>
                  <img src={item.image} alt={item.name} className={styles.itemImage} />
                  <div className={styles.itemInfo}>
                    <h3>{item.name}</h3>
                    <span className={styles.itemPrice}>{item.price}</span>
                    <div className={styles.quantity}>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Diminuer"
                      >
                        <MinusIcon size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Augmenter"
                      >
                        <PlusIcon size={14} />
                      </button>
                    </div>
                  </div>
                  <button
                    className={styles.removeBtn}
                    onClick={() => removeItem(item.id)}
                    aria-label="Retirer"
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>
              ))}
            </div>

            <footer className={styles.footer}>
              <div className={styles.total}>
                <span>Total</span>
                <strong>{formatPrice(totalPrice)}</strong>
              </div>
              <Link to="/checkout" onClick={closeCart} className={styles.checkoutBtn}>
                Passer la commande
              </Link>
              <button className={styles.clearBtn} onClick={clearCart}>
                Vider le panier
              </button>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
