// Public address of the live site. Used for canonical links, social previews and the sitemap.
// Set VITE_SITE_URL on Vercel to the real address (for example the custom domain once it points here).
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://thebagsedit.shop').replace(/\/$/, '')
