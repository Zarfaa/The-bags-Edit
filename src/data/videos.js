// Influencer videos, the same four and in the same order as the Shopify store.
// The video files are still hosted by Shopify. If the Shopify store is closed, move them (for example to Cloudinary)
// and change `src` here. The cover pictures are in public/images/videos.
const cdn = (id, n) => `https://cdn.shopify.com/videos/c/vp/${id}/${id}.HD-720p-4.5Mbps-${n}.mp4`

export const VIDEOS = [
  { handle: 'beige-canvas-bag', src: cdn('cff205dc2bfa4354a04486cfed8ee8ff', 94934252), poster: '/images/videos/beige-canvas-bag.webp' },
  { handle: 'black-croc-leather-bag', src: cdn('a902b07df5b844caaddf8bb3f1363071', 94934253), poster: '/images/videos/black-croc-bag.webp' },
  { handle: 'brown-nora-crossbody-bag', src: cdn('9356b461763b4225bf34ed7bd500a626', 94934255), poster: '/images/videos/brown-nora-crossbody-bag.webp' },
  { handle: 'brown-aira-tote-bag', src: cdn('d33818e8ad794abbb7bf05e56787ff50', 94934254), poster: '/images/videos/brown-aira-tote-bag.webp' },
]
