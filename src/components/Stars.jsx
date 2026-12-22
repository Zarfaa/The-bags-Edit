export function Stars({ value, label }) {
  const full = Math.round(value)
  return <span className="stars" role="img" aria-label={label || `${value.toFixed(1)} out of 5 stars`}>{'★'.repeat(full)}<span className="dim">{'★'.repeat(5 - full)}</span></span>
}

export function StarInput({ value, onChange, id }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Your rating" id={id}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= value ? 'on' : ''} onClick={() => onChange(n)}>★</button>
      ))}
    </div>
  )
}
