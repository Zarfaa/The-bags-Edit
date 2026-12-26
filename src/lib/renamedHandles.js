// Product URLs that changed so the slug matches the product title: { old handle: new handle }.
// Used by scripts/clean-products.mjs (data), the router (old links), the cart (saved carts) and reviews.
// Keep vercel.json and public/_redirects in step when you add one here.
export const RENAMED_HANDLES = {
  'bloom-shoulder-bag-copy': 'tan-bloom-shoulder-bag',
  'bloom-shoulder-bag': 'black-bloom-shoulder-bag',
  'green-croc-leather-bag': 'green-croc-leather-handbag',
  'bag-charms-bundle': 'bag-charm-bundle',
  'duo-deal-windsor-nora': 'day-night-bundle',
  'duo-deal-windsor-tote-nora-bag': 'day-night-bundle',
}
export const currentHandle = (h) => RENAMED_HANDLES[h] || h
