import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getProduct } from '../lib/products'

const CartContext = createContext(null)
const KEY = 'tbe-cart-v1'

export function CartProvider({ children }) {
  const [lines, setLines] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)) }, [lines])

  const api = useMemo(() => {
    const items = lines
      .map((l) => ({ ...l, product: getProduct(l.handle) }))
      .filter((l) => l.product)
    return {
      items,
      count: items.reduce((n, l) => n + l.qty, 0),
      subtotal: items.reduce((n, l) => n + l.qty * l.product.price, 0),
      add: (handle, qty = 1) =>
        setLines((cur) => {
          const found = cur.find((l) => l.handle === handle)
          return found
            ? cur.map((l) => (l.handle === handle ? { ...l, qty: l.qty + qty } : l))
            : [...cur, { handle, qty }]
        }),
      setQty: (handle, qty) =>
        setLines((cur) => cur.map((l) => (l.handle === handle ? { ...l, qty: Math.max(1, qty) } : l))),
      remove: (handle) => setLines((cur) => cur.filter((l) => l.handle !== handle)),
      clear: () => setLines([]),
    }
  }, [lines])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
