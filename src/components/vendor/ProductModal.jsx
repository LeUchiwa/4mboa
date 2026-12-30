import { useState, useEffect } from 'react';
import { XIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import styles from './ProductModal.module.css';

const CATEGORIES = [
  { slug: 'alimentaire', label: 'Alimentaire' },
  { slug: 'artisanat', label: 'Artisanat' },
  { slug: 'mode', label: 'Mode' },
  { slug: 'technologie', label: 'Technologie' },
  { slug: 'automobile', label: 'Automobile' },
];

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  old_price: '',
  category: 'artisanat',
  category_label: 'Artisanat',
  image: '',
  badge: '',
  stock: 10,
};

export default function ProductModal({ isOpen, onClose, onSave, product }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        description: product.description || '',
        price: product.price || '',
        old_price: product.old_price || '',
        category: product.category || 'artisanat',
        category_label: product.category_label || 'Artisanat',
        image: product.image || '',
        badge: product.badge || '',
        stock: product.stock || 0,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError(null);
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'category') {
      const cat = CATEGORIES.find((c) => c.slug === value);
      setForm({ ...form, category: value, category_label: cat?.label || value });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        old_price: form.old_price ? Number(form.old_price) : null,
        category: form.category,
        category_label: form.category_label,
        image: form.image,
        badge: form.badge || null,
        stock: Number(form.stock),
      };
      await onSave(payload, product?.id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <header className={styles.header}>
          <h2>{product ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <XIcon size={22} />
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label>Nom du produit *</label>
            <input
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Ex : Sac artisanal en cuir"
            />
          </div>

          <div className={styles.field}>
            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Décrivez votre produit…"
            />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Prix (FCFA) *</label>
              <input
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                required
                placeholder="15000"
              />
            </div>
            <div className={styles.field}>
              <label>Ancien prix (optionnel)</label>
              <input
                name="old_price"
                type="number"
                value={form.old_price}
                onChange={handleChange}
                placeholder="20000"
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Catégorie *</label>
              <select name="category" value={form.category} onChange={handleChange}>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label>Stock *</label>
              <input
                name="stock"
                type="number"
                value={form.stock}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className={styles.field}>
            <label>Badge (optionnel)</label>
            <select name="badge" value={form.badge} onChange={handleChange}>
              <option value="">Aucun</option>
              <option value="Promo">Promo</option>
              <option value="Nouveau">Nouveau</option>
            </select>
          </div>

          <div className={styles.field}>
            <label>URL de l'image</label>
            <input
              name="image"
              type="url"
              value={form.image}
              onChange={handleChange}
              placeholder="https://images.unsplash.com/..."
            />
            {form.image && (
              <div className={styles.preview}>
                <img src={form.image} alt="Aperçu" />
              </div>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? 'Enregistrement…' : product ? 'Enregistrer' : 'Créer le produit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
