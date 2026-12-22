// Accepts 03XXXXXXXXX, +923XXXXXXXXX, 923XXXXXXXXX, 00923XXXXXXXXX (spaces/dashes ignored). Returns 03XXXXXXXXX or null.
export function normalizePkPhone(input) {
  const d = String(input).replace(/[\s\-()]/g, '')
  const m = d.match(/^(?:\+92|0092|92|0)(3\d{9})$/)
  return m ? `0${m[1]}` : null
}

export const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad',
  'Sialkot', 'Gujranwala', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Abbottabad', 'Mardan', 'Gujrat', 'Sahiwal',
]

export function validateCheckout(f) {
  const e = {}
  if (f.name.trim().length < 3) e.name = 'Please enter your full name.'
  if (!normalizePkPhone(f.phone)) e.phone = 'Enter a valid Pakistani mobile number, e.g. 0300 1234567.'
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'That email address looks incorrect.'
  if (f.address.trim().length < 10) e.address = 'Please enter your full delivery address (house, street, area).'
  if (f.city.trim().length < 2) e.city = 'Please enter your city.'
  return e
}
