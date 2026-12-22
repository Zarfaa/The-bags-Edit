import { SHIPPING } from '../config'

export function shippingFor(subtotal) {
  if (subtotal <= 0) return 0
  const { flatRate, freeShippingThreshold } = SHIPPING
  return freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : flatRate
}

export const amountToFreeShipping = (subtotal) =>
  SHIPPING.freeShippingThreshold && subtotal > 0 && subtotal < SHIPPING.freeShippingThreshold
    ? SHIPPING.freeShippingThreshold - subtotal
    : 0
