import { FREE_DELIVERY_CODES, MIN_ORDER, PROMO, SHIPPING } from '../config'

export const cleanCode = (code) => String(code || '').trim().toUpperCase()
export const isFreeDeliveryCode = (code) => FREE_DELIVERY_CODES.includes(cleanCode(code))

/**
 * Delivery charge. `subtotal` is the items total after discounts but before the bank-transfer discount, so paying by
 * bank never costs someone their free delivery. Same rule in apps-script/Code.gs.
 */
export function shippingFor(subtotal, { code = '', promo = false } = {}) {
  if (subtotal <= 0) return 0
  if ((promo && PROMO.freeDelivery) || isFreeDeliveryCode(code)) return 0
  const { flatRate, freeShippingThreshold } = SHIPPING
  return freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : flatRate
}

export const amountToFreeShipping = (subtotal) =>
  SHIPPING.freeShippingThreshold && subtotal > 0 && subtotal < SHIPPING.freeShippingThreshold
    ? SHIPPING.freeShippingThreshold - subtotal
    : 0

/** Rs still needed to reach the minimum order (0 when it is met or there is none). */
export const amountToMinimum = (payable) => (MIN_ORDER && payable < MIN_ORDER ? MIN_ORDER - payable : 0)
