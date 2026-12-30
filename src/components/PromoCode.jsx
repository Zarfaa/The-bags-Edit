import { useState } from 'react'
import { useCart } from '../context/CartContext'

/** Code box for the cart and checkout. Not a <form>, because checkout already is one. */
export default function PromoCode() {
  const { code, codeNeeded, applyCode, removeCode } = useCart()
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const apply = () => {
    if (!typed.trim()) return setError('Type your code first.')
    if (applyCode(typed)) { setTyped(''); setError('') } else setError('This code is not valid.')
  }
  if (code)
    return (
      <p className="promo-on" role="status">
        <span><strong>{code}</strong> {codeNeeded ? 'applied: free delivery' : 'saved. Your delivery is already free.'}</span>
        <button type="button" className="link-arrow" onClick={removeCode}>Remove</button>
      </p>
    )
  return (
    <div className="promo">
      <label htmlFor="promo-code">Have a code?</label>
      <div className="promo-row">
        <input id="promo-code" value={typed} onChange={(e) => { setTyped(e.target.value); setError('') }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply() } }}
          placeholder="Enter code" autoComplete="off" autoCapitalize="characters" aria-invalid={!!error} aria-describedby={error ? 'promo-err' : undefined} />
        <button type="button" className="btn btn-outline" onClick={apply}>Apply</button>
      </div>
      {error && <p className="err" id="promo-err" role="alert">{error}</p>}
    </div>
  )
}
