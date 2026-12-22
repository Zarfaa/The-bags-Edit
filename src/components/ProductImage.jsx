export default function ProductImage({ product, index = 0, eager = false, className = '' }) {
  const img = product.images[index]
  if (!img) {
    return (
      <div className={`img-placeholder ${className}`} role="img" aria-label={`${product.title} photo coming soon`}>
        <span>{product.title}</span>
        <small>Photo coming soon</small>
      </div>
    )
  }
  return <img className={className} src={img.src} alt={img.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
}
