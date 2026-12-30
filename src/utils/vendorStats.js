import { STATUS_LABELS } from '../data/vendor';

const REVENUE_STATUSES = ['paid', 'shipped', 'delivered'];

// Ventes agrégées par jour sur les 7 derniers jours
export function computeSalesLast7Days(orders) {
  const now = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3),
      value: 0,
    });
  }
  const map = {};
  days.forEach(d => { map[d.date] = d; });
  (orders || []).forEach(o => {
    if (!REVENUE_STATUSES.includes(o.status)) return;
    const key = (o.paid_at || o.created_at || '').slice(0, 10);
    if (map[key]) map[key].value += Number(o.total) || 0;
  });
  return days;
}

// Répartition des commandes par statut
export function computeStatusDistribution(orders) {
  const counts = {};
  (orders || []).forEach(o => {
    counts[o.status] = (counts[o.status] || 0) + 1;
  });
  return Object.entries(counts).map(([status, count]) => ({
    name: STATUS_LABELS[status]?.label || status,
    value: count,
    color: STATUS_LABELS[status]?.color || '#6B7280',
    status,
  }));
}

// Top produits par chiffre d'affaires
export function computeTopProducts(orders, limit = 5) {
  const map = {};
  (orders || []).forEach(o => {
    if (!REVENUE_STATUSES.includes(o.status)) return;
    (o.order_items || []).forEach(it => {
      const name = it.product_name || 'Produit';
      if (!map[name]) map[name] = { name, quantity: 0, revenue: 0 };
      map[name].quantity += it.quantity || 0;
      map[name].revenue += (Number(it.price) || 0) * (it.quantity || 0);
    });
  });
  return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

// KPIs globaux
export function computeKPIs(orders) {
  const list = orders || [];
  const totalOrders = list.length;
  const paidOrders = list.filter(o => REVENUE_STATUSES.includes(o.status));
  // Le vendeur voit son NET (seller_payout). Fallback sur total pour les anciennes commandes.
  const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.seller_payout ?? o.total ?? 0), 0);
  const delivered = list.filter(o => o.status === 'delivered').length;
  const refunded = list.filter(o => o.status === 'refunded').length;
  const panierMoyen = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
  return {
    totalOrders,
    totalRevenue,
    delivered,
    refunded,
    panierMoyen,
    deliveryRate: totalOrders > 0 ? (delivered / totalOrders) * 100 : 0,
    refundRate: totalOrders > 0 ? (refunded / totalOrders) * 100 : 0,
  };
}

// Filtre les commandes selon la période ('7d' | '30d' | '90d' | 'all')
export function filterOrdersByPeriod(orders, period) {
  if (period === 'all') return orders || [];
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  return (orders || []).filter(o => new Date(o.created_at).getTime() >= cutoff);
}

// Buckets adaptés à la période (jour / semaine / mois)
export function getSalesBuckets(orders, period) {
  const REVENUE = ['paid', 'shipped', 'delivered'];
  const now = new Date();

  if (period === '7d' || period === '30d') {
    const numDays = period === '7d' ? 7 : 30;
    const buckets = [];
    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      buckets.push({
        date: d.toISOString().slice(0, 10),
        label: numDays <= 7
          ? d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3)
          : String(d.getDate()),
        value: 0,
      });
    }
    const map = {};
    buckets.forEach(b => { map[b.date] = b; });
    (orders || []).forEach(o => {
      if (!REVENUE.includes(o.status)) return;
      const key = (o.paid_at || o.created_at || '').slice(0, 10);
      if (map[key]) map[key].value += Number(o.total) || 0;
    });
    return buckets;
  }

  if (period === '90d') {
    const weeks = [];
    for (let i = 11; i >= 0; i--) {
      const start = new Date(now); start.setDate(start.getDate() - i * 7 - 6); start.setHours(0, 0, 0, 0);
      const end = new Date(now); end.setDate(end.getDate() - i * 7); end.setHours(23, 59, 59, 999);
      weeks.push({ start: start.getTime(), end: end.getTime(), label: `S${12 - i}`, value: 0 });
    }
    (orders || []).forEach(o => {
      if (!REVENUE.includes(o.status)) return;
      const t = new Date(o.paid_at || o.created_at).getTime();
      const w = weeks.find(w => t >= w.start && t <= w.end);
      if (w) w.value += Number(o.total) || 0;
    });
    return weeks;
  }

  // 'all' → 6 derniers mois
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.getTime();
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999).getTime();
    months.push({
      start, end,
      label: d.toLocaleDateString('fr-FR', { month: 'short' }),
      value: 0,
    });
  }
  (orders || []).forEach(o => {
    if (!REVENUE.includes(o.status)) return;
    const t = new Date(o.paid_at || o.created_at).getTime();
    const m = months.find(m => t >= m.start && t <= m.end);
    if (m) m.value += Number(o.total) || 0;
  });
  return months;
}
