import { MIN_ORDER, SHIPPING } from '../config'

export function shippingFor(subtotal) {
  if (subtotal <= 0) return 0
  const { flatRate, freeShippingThreshold } = SHIPPING
  return freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : flatRate
}

export const amountToFreeShipping = (subtotal) =>
  SHIPPING.freeShippingThreshold && subtotal > 0 && subtotal < SHIPPING.freeShippingThreshold
    ? SHIPPING.freeShippingThreshold - subtotal
    : 0

/** Rs still needed to reach the minimum order (0 when it is met or there is none). */
export const amountToMinimum = (payable) => (MIN_ORDER && payable < MIN_ORDER ? MIN_ORDER - payable : 0)
