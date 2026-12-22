import { useEffect } from 'react'
import { SITE_URL } from './site'
import { abs } from './seo'

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', value)
}

// Keeps <head> in sync when the visitor moves between pages without a reload.
export function useSeo(meta) {
  const key = meta ? JSON.stringify([meta.title, meta.description, meta.path, meta.image, meta.noindex, meta.jsonLd]) : ''
  useEffect(() => {
    if (!meta) return
    const url = SITE_URL + (meta.path === '/' ? '/' : meta.path)
    const img = abs(meta.image, SITE_URL)
    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('property', 'og:title', meta.title); setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', url); setMeta('property', 'og:image', img); setMeta('property', 'og:type', meta.type || 'website')
    setMeta('name', 'twitter:title', meta.title); setMeta('name', 'twitter:description', meta.description); setMeta('name', 'twitter:image', img)
    let link = document.head.querySelector('link[rel="canonical"]')
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
    link.href = url
    setMeta('name', 'robots', meta.noindex ? 'noindex,follow' : 'index,follow')
    document.head.querySelectorAll('script[data-seo-ld]').forEach((n) => n.remove())
    document.head.querySelectorAll('script[type="application/ld+json"]:not([data-seo-ld])').forEach((n) => n.remove()) // prerendered copy
    ;(meta.jsonLd || []).forEach((j) => { const s = document.createElement('script'); s.type = 'application/ld+json'; s.dataset.seoLd = '1'; s.textContent = JSON.stringify(j); document.head.appendChild(s) })
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
}
