export const promoOn = (promo) => !!promo && Date.now() <= Date.parse(promo.endsAt)

/**
 * Products at the price that applies now: salePrice while the store-wide sale is live, the PROMO price while that
 * offer runs (with the normal price crossed out), otherwise the normal price.
 */
export const priced = (list, saleLive, promo) =>
  list.map((p) => {
    if (saleLive) return p.salePrice ? { ...p, price: p.salePrice } : p
    const offer = promoOn(promo) && promo.prices[p.handle]
    return offer ? { ...p, compareAtPrice: p.price, price: offer, promo: true, promoFreeDelivery: promo.freeDelivery && !p.collections.includes('accessories') } : p
  })
