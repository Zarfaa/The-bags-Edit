import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getProduct } from '../lib/products'
import { bundleDiscount, dealLabel, kindOf } from '../lib/discount'
import { currentHandle } from '../lib/renamedHandles'
import { amountToFreeShipping, cleanCode, isFreeDeliveryCode, shippingFor } from '../lib/shipping'
import { maxQty } from '../config'
import { track } from '../lib/track'

const CartContext = createContext(null)
const KEY = 'tbe-cart-v1'
const CODE_KEY = 'tbe-code-v1'

export function CartProvider({ children }) {
  const [lines, setLines] = useState(() => {
    try { return (JSON.parse(localStorage.getItem(KEY)) || []).map((l) => ({ ...l, handle: currentHandle(l.handle) })) } catch { return [] }
  })
  const [code, setCode] = useState(() => {
    try { const c = cleanCode(localStorage.getItem(CODE_KEY)); return isFreeDeliveryCode(c) ? c : '' } catch { return '' }
  })
  useEffect(() => { try { localStorage.setItem(CODE_KEY, code) } catch { /* storage blocked: the code just isn't remembered */ } }, [code])
  const [drawerOpen, setDrawerOpen] = useState(false)
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)) }, [lines])

  // Save the cart for the abandoned-cart list, only when it actually changes (not on every page load)
  const saved = useRef(JSON.stringify(lines))
  useEffect(() => {
    const now = JSON.stringify(lines)
    if (now === saved.current) return
    const t = setTimeout(() => {
      saved.current = now
      const items = lines.map((l) => ({ ...l, product: getProduct(l.handle) })).filter((l) => l.product)
      track('cart', { items: items.map((l) => ({ title: l.product.title, price: l.product.price, qty: l.qty, kind: kindOf(l.product) })) })
    }, 800)
    return () => clearTimeout(t)
  }, [lines])

  const api = useMemo(() => {
    const items = lines
      .map((l) => ({ ...l, product: getProduct(l.handle) }))
      .filter((l) => l.product)
    const subtotal = items.reduce((n, l) => n + l.qty * l.product.price, 0)
    const priced = items.map((l) => ({ kind: kindOf(l.product), price: l.product.price, qty: l.qty }))
    const discount = bundleDiscount(priced)
    const payable = subtotal - discount
    const promo = items.some((l) => l.product.promoFreeDelivery)
    const shipping = shippingFor(payable, { code, promo })
    return {
      items,
      count: items.reduce((n, l) => n + l.qty, 0),
      subtotal, // before discount
      discount,
      discountLabel: dealLabel(priced),
      payable, // what shipping rules and the total use
      shipping,
      toFreeShipping: shipping ? amountToFreeShipping(payable) : 0,
      code, // accepted code, '' when none
      codeNeeded: shippingFor(payable, { promo }) > 0, // false when delivery is free without a code
      applyCode: (typed) => { const ok = isFreeDeliveryCode(typed); if (ok) setCode(cleanCode(typed)); return ok },
      removeCode: () => setCode(''),
      drawerOpen,
      closeDrawer: () => setDrawerOpen(false),
      add: (handle, qty = 1) => {
        setDrawerOpen(true)
        setLines((cur) => {
          const found = cur.find((l) => l.handle === handle)
          return found
            ? cur.map((l) => (l.handle === handle ? { ...l, qty: Math.min(maxQty(handle), l.qty + qty) } : l))
            : [...cur, { handle, qty: Math.min(maxQty(handle), qty) }]
        })
      },
      setQty: (handle, qty) =>
        setLines((cur) => cur.map((l) => (l.handle === handle ? { ...l, qty: Math.min(maxQty(handle), Math.max(1, qty)) } : l))),
      remove: (handle) => setLines((cur) => cur.filter((l) => l.handle !== handle)),
      clear: () => setLines([]),
    }
  }, [lines, drawerOpen, code])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
