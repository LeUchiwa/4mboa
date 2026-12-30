import { supabase } from '../lib/supabaseClient';

export async function createOrder({ customer, items, total, paymentMethod, subtotal, shipping, commission }) {
  console.log('🔵 createOrder appelé avec :', { customer, items, total, paymentMethod });

  // Récupérer le user connecté pour forcer customer_email = auth.email()
  const { data: { user } } = await supabase.auth.getUser();
  const authEmail = user?.email || null;

  const firstSeller = items.find((i) => i.seller_id)?.seller_id || null;
  console.log('🔵 seller_id détecté :', firstSeller, '| authEmail:', authEmail);

  const orderPayload = {
    customer_name: customer.fullName,
    customer_email: authEmail || customer.email,
    customer_phone: customer.phone,
    address: customer.address,
    city: customer.city,
    total,
    subtotal: subtotal ?? total,
    shipping_fee: shipping ?? 0,
    platform_fee: commission ?? 0,
    seller_payout: subtotal ?? total,
    payment_method: paymentMethod,
    status: 'pending',
    seller_id: firstSeller,
  };
  console.log('🔵 Payload commande :', orderPayload);

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert([orderPayload])
    .select()
    .single();

  if (orderError) {
    console.error('🔴 Erreur insertion commande :', orderError);
    throw orderError;
  }

  console.log('🟢 Commande créée :', order);

  const orderItems = items.map((item) => ({
    order_id: order.id,
    product_id: item.id,
    product_name: item.name,
    price: parseFloat(item.price.replace(/\s/g, '').replace('FCFA', '')),
    quantity: item.quantity,
    seller_id: item.seller_id || null,
  }));
  console.log('🔵 Items de commande :', orderItems);

  const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
  if (itemsError) {
    console.error('🔴 Erreur insertion items :', itemsError);
    throw itemsError;
  }

  console.log('🟢 Items insérés avec succès');
  return order;
}

export async function fetchVendorOrders(sellerId) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// Marquer toutes les commandes d'un vendeur comme lues
export async function markVendorOrdersAsRead(sellerId) {
  const { error } = await supabase
    .from('orders')
    .update({ read_at: new Date().toISOString() })
    .eq('seller_id', sellerId)
    .is('read_at', null);
  if (error) throw error;
}

// Compter les commandes non lues
export async function fetchUnreadOrdersCount(sellerId) {
  const { count, error } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('seller_id', sellerId)
    .is('read_at', null);
  if (error) throw error;
  return count || 0;
}

// S'abonner aux nouvelles commandes (Realtime)
export function subscribeToNewOrders(sellerId, onNewOrder) {
  const channel = supabase
    .channel(`vendor-orders-${sellerId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'orders',
      filter: `seller_id=eq.${sellerId}`,
    }, (payload) => onNewOrder(payload.new))
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// Mettre à jour le statut d'une commande
export async function updateOrderStatus(orderId, newStatus, reason) {
  if (newStatus === 'delivered') {
    throw new Error("Le statut 'delivered' ne peut être défini que par le client (confirmation de réception) ou l'auto-release.");
  }
  if (newStatus === 'cancelled') {
    return cancelOrder(orderId, reason);
  }
  const updates = { status: newStatus };
  if (newStatus === 'paid') updates.paid_at = new Date().toISOString();
  if (newStatus === 'shipped') updates.shipped_at = new Date().toISOString();
  const { data, error } = await supabase
    .from('orders')
    .update(updates)
    .eq('id', orderId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Le client déclare avoir payé (RPC sécurisée, calcul commission côté DB)
export async function declarePayment(orderId) {
  const { data, error } = await supabase.rpc('declare_payment', { p_order_id: orderId });
  if (error) throw error;
  return data;
}

// Le client confirme la réception
export async function confirmReception(orderId) {
  const { data, error } = await supabase.rpc('confirm_reception', { p_order_id: orderId });
  if (error) throw error;
  return data;
}

// Appel idempotent : libère les escrows échus (retourne le nombre libéré)
export async function callReleaseDueEscrows() {
  const { data, error } = await supabase.rpc('release_due_escrows');
  if (error) return 0;
  return data || 0;
}

// Commandes du client (filtrées par email via RLS)
export async function fetchCustomerOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;

  // Enrichir avec le nom du vendeur (shop_name)
  const sellerIds = [...new Set((data || []).map(o => o.seller_id).filter(Boolean))];
  if (sellerIds.length > 0) {
    const { data: vendors } = await supabase
      .from('profiles')
      .select('id, shop_name, momo_number, momo_operator, phone')
      .in('id', sellerIds);
    const map = {};
    (vendors || []).forEach(v => { map[v.id] = v; });
    return (data || []).map(o => ({ ...o, vendor: map[o.seller_id] || null }));
  }
  return data || [];
}

export async function openDispute(orderId, reason) {
  const { data, error } = await supabase.rpc('open_dispute', { p_order_id: orderId, p_reason: reason });
  if (error) throw error;
  return data;
}

export async function resolveDispute(orderId, resolution) {
  const { data, error } = await supabase.rpc('resolve_dispute', { p_order_id: orderId, p_resolution: resolution });
  if (error) throw error;
  return data;
}

export async function fetchDisputedOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('escrow_status', 'disputed')
    .order('disputed_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Stats commissions (admin)
export async function fetchCommissionStats() {
  const { data, error } = await supabase
    .from('orders')
    .select('platform_fee, seller_payout, escrow_status, payout_paid_at');
  if (error) throw error;
  const list = data || [];
  const released = list.filter(o => o.escrow_status === 'released');
  const held = list.filter(o => o.escrow_status === 'held');
  const toPayout = released.filter(o => !o.payout_paid_at);
  return {
    commissionsPerceived: released.reduce((s, o) => s + (Number(o.platform_fee) || 0), 0),
    commissionsHeld: held.reduce((s, o) => s + (Number(o.platform_fee) || 0), 0),
    totalToPayout: toPayout.reduce((s, o) => s + (Number(o.seller_payout) || 0), 0),
    countReleased: released.length,
    countToPayout: toPayout.length,
  };
}

// Commandes libérées (pour le tableau admin)
export async function fetchReleasedOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('id, total, platform_fee, seller_payout, escrow_status, payout_paid_at, created_at, delivered_at, seller_id, customer_name')
    .eq('escrow_status', 'released')
    .order('delivered_at', { ascending: false });
  if (error) throw error;

  const sellerIds = [...new Set((data || []).map(o => o.seller_id).filter(Boolean))];
  let vendorsMap = {};
  if (sellerIds.length > 0) {
    const { data: vendors } = await supabase
      .from('profiles')
      .select('id, shop_name, email, momo_number, momo_operator')
      .in('id', sellerIds);
    (vendors || []).forEach(v => { vendorsMap[v.id] = v; });
  }
  return (data || []).map(o => ({ ...o, vendor: vendorsMap[o.seller_id] || null }));
}

// Marquer le virement au vendeur comme effectué
export async function markPayoutPaid(orderId) {
  const { data, error } = await supabase
    .from('orders')
    .update({ payout_paid_at: new Date().toISOString() })
    .eq('id', orderId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Total net à recevoir pour un vendeur (commandes released non encore reversées)
export async function fetchVendorPayoutSummary(sellerId) {
  const { data, error } = await supabase
    .from('orders')
    .select('seller_payout, payout_paid_at, escrow_status')
    .eq('seller_id', sellerId)
    .eq('escrow_status', 'released');
  if (error) throw error;
  const list = data || [];
  const pending = list.filter(o => !o.payout_paid_at);
  const paid = list.filter(o => o.payout_paid_at);
  return {
    pendingAmount: pending.reduce((s, o) => s + (Number(o.seller_payout) || 0), 0),
    paidAmount: paid.reduce((s, o) => s + (Number(o.seller_payout) || 0), 0),
    pendingCount: pending.length,
    paidCount: paid.length,
  };
}

// Reversements déjà effectués (admin → vendeur) pour un vendeur donné
export async function fetchVendorPayouts(sellerId) {
  const { data, error } = await supabase
    .from('orders')
    .select('id, total, seller_payout, platform_fee, delivered_at, payout_paid_at, customer_name')
    .eq('seller_id', sellerId)
    .eq('escrow_status', 'released')
    .not('payout_paid_at', 'is', null)
    .order('payout_paid_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Rembourse automatiquement les commandes où le vendeur n'a pas agi sous 7j
export async function callRefundStaleOrders() {
  const { data, error } = await supabase.rpc('refund_stale_orders');
  if (error) return 0;
  return data || 0;
}

export async function cancelOrder(orderId, reason) {
  if (!reason || reason.trim().length < 3) {
    throw new Error("La raison d'annulation est requise (3 caractères minimum).");
  }
  const { data, error } = await supabase.rpc('cancel_order', { p_order_id: orderId, p_reason: reason.trim() });
  if (error) throw error;
  return data;
}

export async function fetchRefundsData() {
  const { data, error } = await supabase
    .from('orders')
    .select('id, status, escrow_status, total, platform_fee, refund_amount, refund_paid_at, cancel_reason, created_at, released_at, customer_name, customer_email, customer_phone, city, seller_id')
    .eq('escrow_status', 'refunded')
    .order('released_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function markRefundPaid(orderId) {
  const { data, error } = await supabase
    .from('orders')
    .update({ refund_paid_at: new Date().toISOString() })
    .eq('id', orderId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Crée N commandes (une par vendeur) à partir d'un panier multi-boutiques
export async function createOrders({ customer, sellerGroups, paymentMethod }) {
  const { data: { user } } = await supabase.auth.getUser();
  const authEmail = user?.email || null;

  // Pre-check stock (message clair avant création)
  const allItems = sellerGroups.flatMap(g => g.items);
  const productIds = allItems.map(i => i.id).filter(Boolean);
  if (productIds.length > 0) {
    const { data: stockData } = await supabase
      .from('products')
      .select('id, stock, name')
      .in('id', productIds);
    const stockMap = {};
    (stockData || []).forEach(p => { stockMap[p.id] = p; });
    for (const it of allItems) {
      const s = stockMap[it.id];
      if (s && typeof s.stock === 'number' && s.stock < it.quantity) {
        throw new Error(`Stock insuffisant pour "${s.name || 'produit'}" : il reste ${s.stock}, vous en demandez ${it.quantity}.`);
      }
    }
  }

  const groupId = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });

  const orderPayloads = sellerGroups.map(g => ({
    customer_name: customer.fullName,
    customer_email: authEmail || customer.email,
    customer_phone: customer.phone,
    address: customer.address,
    city: customer.city,
    total: g.total,
    subtotal: g.subtotal,
    shipping_fee: g.shipping,
    platform_fee: g.commission,
    seller_payout: g.subtotal,
    payment_method: paymentMethod,
    status: 'pending',
    seller_id: g.seller_id,
    payment_group_id: groupId,
  }));

  const { data: createdOrders, error: orderErr } = await supabase
    .from('orders')
    .insert(orderPayloads)
    .select();
  if (orderErr) throw orderErr;

  // Insérer les order_items par commande
  const orderItems = [];
  createdOrders.forEach(order => {
    const group = sellerGroups.find(g => g.seller_id === order.seller_id);
    if (!group) return;
    group.items.forEach(it => {
      orderItems.push({
        order_id: order.id,
        product_id: it.id,
        product_name: it.name,
        price: parseFloat(String(it.price).replace(/[^\d]/g, '')),
        quantity: it.quantity,
        seller_id: it.seller_id,
      });
    });
  });

  const { error: itemsErr } = await supabase.from('order_items').insert(orderItems);
  if (itemsErr) {
    // Cleanup : supprimer les commandes orphelines (le trigger a rollback les decrements)
    try {
      await supabase.from('orders').delete().in('id', createdOrders.map(o => o.id));
    } catch {}
    throw itemsErr;
  }

  return { orders: createdOrders, groupId };
}

// Le client déclare avoir payé → toutes les commandes du groupe passent payment_declared
export async function declarePaymentGroup(groupId) {
  const { data, error } = await supabase.rpc('declare_payment_group', { p_group_id: groupId });
  if (error) throw error;
  return data;
}

// Vendeur : écoute les UPDATE sur ses commandes (escrow libéré, remboursement)
export function subscribeToOrderUpdates(sellerId, onUpdate) {
  const channel = supabase
    .channel(`vendor-orders-updates-${sellerId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'orders',
      filter: `seller_id=eq.${sellerId}`,
    }, (payload) => onUpdate(payload.old, payload.new))
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// Client : écoute les UPDATE sur ses commandes (livraison, remboursement, litige)
export function subscribeToCustomerOrderUpdates(customerEmail, onUpdate) {
  const channel = supabase
    .channel(`customer-orders-updates-${customerEmail}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'orders',
      filter: `customer_email=eq.${customerEmail}`,
    }, (payload) => onUpdate(payload.old, payload.new))
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// Tickets de reversement (admin : tous ; vendeur : les siens)
export async function fetchPayoutTickets(sellerId = null) {
  let q = supabase
    .from('payout_tickets')
    .select('*')
    .order('created_at', { ascending: false });
  if (sellerId) q = q.eq('seller_id', sellerId);
  const { data, error } = await q;
  if (error) throw error;

  // Enrichir avec les orders liés (1 requête)
  const ticketIds = (data || []).map(t => t.id);
  let ordersByTicket = {};
  if (ticketIds.length > 0) {
    const { data: orders } = await supabase
      .from('orders')
      .select('id, total, seller_payout, delivered_at, payout_ticket_id, customer_name')
      .in('payout_ticket_id', ticketIds);
    (orders || []).forEach(o => {
      if (!ordersByTicket[o.payout_ticket_id]) ordersByTicket[o.payout_ticket_id] = [];
      ordersByTicket[o.payout_ticket_id].push(o);
    });
  }
  return (data || []).map(t => ({ ...t, orders: ordersByTicket[t.id] || [] }));
}

export async function createPayoutTicket({ sellerId, orderIds, transactionRef, note }) {
  const { data, error } = await supabase.rpc('create_payout_ticket', {
    p_seller_id: sellerId,
    p_order_ids: orderIds,
    p_transaction_ref: transactionRef || null,
    p_note: note || null,
  });
  if (error) throw error;
  return data;
}
