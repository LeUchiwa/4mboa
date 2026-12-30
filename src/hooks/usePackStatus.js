import { useEffect, useState } from 'react';

export function usePackStatus(expiresAt, status) {
  const [isExpired, setIsExpired] = useState(false);
  const [daysLeft, setDaysLeft] = useState(null);
  const [showTimer, setShowTimer] = useState(false);

  useEffect(() => {
    if (!expiresAt) {
      setIsExpired(false);
      setDaysLeft(null);
      setShowTimer(false);
      return;
    }

    const check = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiresAt).getTime();
      const diff = expiry - now;
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

      setDaysLeft(days);
      setIsExpired(diff <= 0);
      // Afficher le timer si on est à 7 jours ou moins de l'échéance (ou dépassé)
      setShowTimer(days <= 7);
    };

    check();
    const interval = setInterval(check, 60 * 1000); // refresh chaque minute
    return () => clearInterval(interval);
  }, [expiresAt, status]);

  return { isExpired, daysLeft, showTimer };
}
