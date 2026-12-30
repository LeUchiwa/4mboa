export function buildPaymentCodes(settings) {
  const s = settings || {};
  const mtnNumber = s.momo_mtn_number || '679561237';
  const mtnName = s.momo_mtn_name || 'KINDENGUE';
  const omMerchant = s.momo_om_merchant || '426856';
  const omAccount = s.momo_om_account || '694605929';
  const omName = s.momo_om_name || 'DUALWALLETOM';

  return {
    mtn: {
      operator: 'MTN Mobile Money',
      name: mtnName,
      buildCode: (amount) => `*126*14*${mtnNumber}*${amount}#`,
    },
    orange: {
      operator: 'Orange Money',
      name: omName,
      buildCode: (amount) => `#150*14*${omMerchant}*${omAccount}*${amount}#`,
    },
  };
}

// Fallback (utilisé par paymentService si settings indisponible)
export const PAYMENT_CODES = buildPaymentCodes(null);
