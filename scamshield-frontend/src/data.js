export const types = ['URL', 'Phone', 'Account', 'Seller']
export const cats = ['Phishing', 'Fake call', 'Online shopping', 'Investment', 'Impersonation', 'Other']
// same rules as the backend (www. is removed even when there is no http://)
export const norm = (t, v) => {
  v = v.trim().toLowerCase()
  if (t === 'Phone') return v.replace(/\D/g, '').replace(/^92/, '0')
  if (t === 'URL') return v.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '')
  return v
}
