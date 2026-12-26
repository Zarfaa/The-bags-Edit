/** Products at the price that applies now: salePrice while the sale is live, otherwise the normal price. */
export const priced = (list, saleLive) => (saleLive ? list.map((p) => (p.salePrice ? { ...p, price: p.salePrice } : p)) : list)
