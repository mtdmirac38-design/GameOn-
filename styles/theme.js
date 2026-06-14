export const COLORS = {
  // Primary (Green)
  primary: '#006a2d',
  onPrimary: '#ffffff',
  primaryContainer: '#6bff8f',
  onPrimaryContainer: '#002108',
  
  // Secondary (Blue/Gray)
  secondary: '#3b82f6',
  onSecondary: '#ffffff',
  secondaryContainer: '#dbeafe',
  onSecondaryContainer: '#1e3a8a',
  
  // Neutral
  surface: '#f8fafc',
  onSurface: '#0f172a',
  surfaceVariant: '#e2e8f0',
  onSurfaceVariant: '#475569',
  outline: '#94a3b8',
  
  // Special
  error: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  
  // Surface Containers
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f1f5f9',
  surfaceContainer: '#e2e8f0',
  surfaceContainerHigh: '#cbd5e1',
  surfaceContainerHighest: '#94a3b8',
  
  // Glassmorphism effect helpers
  glass: 'rgba(255, 255, 255, 0.8)',
  glassDark: 'rgba(15, 23, 42, 0.8)',
}

export const FONTS = {
  heading: 'Lexend_700Bold',
  headingBlack: 'Lexend_800ExtraBold',
  body: 'Inter_500Medium',
  bodyRegular: 'Inter_400Regular',
  bodyBold: 'Inter_700Bold',
}

export const SHADOWS = {
  ambient: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cta: {
    shadowColor: '#006a2d',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 8,
  },
  glass: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  }
}

export const SPORT_IMAGES = {
  football: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=800',
  basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&q=80&w=800',
  volleyball: 'https://images.unsplash.com/photo-1592656094267-764a45160876?auto=format&fit=crop&q=80&w=800',
  running: 'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&q=80&w=800',
  tennis: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&q=80&w=800',
  cycling: 'https://images.unsplash.com/photo-1541625602330-2277a1c4b6c3?auto=format&fit=crop&q=80&w=800',
  fallback: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=800',
}

export function imageForSport(sport = '') {
  const key = String(sport).toLowerCase()
  if (key.includes('foot') || key.includes('soccer')) return SPORT_IMAGES.football
  if (key.includes('basket')) return SPORT_IMAGES.basketball
  if (key.includes('volley')) return SPORT_IMAGES.volleyball
  if (key.includes('run')) return SPORT_IMAGES.running
  if (key.includes('tennis')) return SPORT_IMAGES.tennis
  if (key.includes('cycl') || key.includes('bike')) return SPORT_IMAGES.cycling
  return SPORT_IMAGES.fallback
}

export function iconForSport(sport = '') {
  const key = String(sport).toLowerCase()
  if (key.includes('foot') || key.includes('soccer')) return 'soccer'
  if (key.includes('basket')) return 'basketball'
  if (key.includes('volley')) return 'volleyball'
  if (key.includes('run')) return 'run'
  if (key.includes('ten')) return 'tennis'
  if (key.includes('cycl') || key.includes('bike')) return 'bike'
  return 'trophy-outline'
}
