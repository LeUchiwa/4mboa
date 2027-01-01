import { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../i18n/translations';

const I18nContext = createContext();

const STORAGE_KEY = '4mboa-lang';
const SUPPORTED = ['fr', 'en'];

function getInitialLang() {
  // Langue forcée à FR (traduction désactivée pour l'instant)
  return 'fr';
}

// Résout une clé pointée "header.nav.home" dans l'objet translations[lang]
function resolve(obj, path) {
  if (!path || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key, fallback) => {
    const value = resolve(translations[lang], key);
    if (value !== undefined) return value;
    // Fallback FR si la clé manque en EN
    const frValue = resolve(translations.fr, key);
    if (frValue !== undefined) return frValue;
    return fallback !== undefined ? fallback : key;
  };

  const setLang = (newLang) => {
    if (SUPPORTED.includes(newLang)) setLangState(newLang);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n doit être utilisé dans un I18nProvider');
  return ctx;
}

// Hook raccourci : const { t } = useT();
export function useT() {
  return useI18n();
}
