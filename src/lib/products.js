import raw from '../data/products.json'
import { PROMO, SALE } from '../config'
import { priced } from './pricing'

export const products = priced(raw, SALE.live, PROMO)
export const getProduct = (handle) => products.find((p) => p.handle === handle)
export const inCollection = (handle) =>
  handle === 'all' ? products : products.filter((p) => p.collections.includes(handle))
export const bestSellers = () => products.filter((p) => p.bestseller && p.inStock && p.images.length)
export const related = (product, n = 4) => {
  const same = products.filter((p) => p.handle !== product.handle && p.collections.some((c) => product.collections.includes(c)))
  const rest = products.filter((p) => p.handle !== product.handle && !same.includes(p))
  return [...same, ...rest].filter((p) => p.images.length).slice(0, n)
}
