
export function avatarFromUser(user) {
  if (!user) return `https://api.dicebear.com/9.x/initials/png?seed=Anon`

  
  const preferred = String(user?.avatarUrl || '').trim()
  if (preferred) return preferred

  
  
  const seed = String(user?.email || user?.name || user?._id || user?.id || 'Player')
  
  return `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(seed)}`
}
