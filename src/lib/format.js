export const formatPrice = (n) => `Rs. ${Number(n).toLocaleString('en-PK')}`
export const discountPercent = (price, compare) =>
  compare && compare > price ? Math.round(((compare - price) / compare) * 100) : 0
