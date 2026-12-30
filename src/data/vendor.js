// ============================================
// DONNÉES MOCKÉES DU VENDEUR
// À remplacer par un appel API plus tard
// ============================================

export const VENDOR_INFO = {
  name: 'Boutique KMER',
  owner: 'Jean Boné',
  email: 'jean@kmer.cm',
  avatar: 'https://i.pravatar.cc/150?img=12',
  joinedAt: '2024-03-15',
  rating: 4.8,
  totalReviews: 245,
};

export const VENDOR_STATS = {
  revenue: 450000,
  revenueChange: 12.5,
  orders: 25,
  ordersChange: 8.2,
  rating: 4.8,
  ratingChange: 0.3,
  products: 12,
  productsChange: 2,
};

export const VENDOR_ORDERS = [
  {
    id: '#1204',
    customer: 'Jean Boné',
    city: 'Bonadjo, Douala',
    amount: 150000,
    status: 'pending',
    date: '2025-11-24',
    items: 3,
  },
  {
    id: '#1203',
    customer: 'Aïcha M.',
    city: 'Bastos, Yaoundé',
    amount: 85000,
    status: 'shipped',
    date: '2025-11-23',
    items: 2,
  },
  {
    id: '#1202',
    customer: 'Paul K.',
    city: 'Akwa, Douala',
    amount: 220000,
    status: 'delivered',
    date: '2025-11-22',
    items: 5,
  },
  {
    id: '#1201',
    customer: 'Marie T.',
    city: 'Bafoussam',
    amount: 45000,
    status: 'pending',
    date: '2025-11-21',
    items: 1,
  },
  {
    id: '#1200',
    customer: 'Eric N.',
    city: 'Bamenda',
    amount: 120000,
    status: 'delivered',
    date: '2025-11-20',
    items: 2,
  },
  {
    id: '#1199',
    customer: 'Sarah B.',
    city: 'Bonapriso, Douala',
    amount: 67000,
    status: 'shipped',
    date: '2025-11-19',
    items: 3,
  },
];

export const SALES_CHART = [
  { day: 'Lun', value: 45000 },
  { day: 'Mar', value: 78000 },
  { day: 'Mer', value: 62000 },
  { day: 'Jeu', value: 91000 },
  { day: 'Ven', value: 55000 },
  { day: 'Sam', value: 120000 },
  { day: 'Dim', value: 38000 },
];

export const STATUS_LABELS = {
  pending: { label: 'En attente', color: '#E58D25' },
  payment_declared: { label: 'Paiement déclaré', color: '#E58D25' },
  paid: { label: 'Payée', color: '#0E7A00' },
  shipped: { label: 'Expédiée', color: '#253DE5' },
  delivered: { label: 'Livrée', color: '#0A5C00' },
  refunded: { label: 'Remboursée', color: '#CE1126' },
  cancelled: { label: 'Annulée', color: '#CE1126' },
};
