import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS } from '../styles/theme'

export const BADGE_CONFIG = {
  'MVP': { icon: 'crown', color: '#fbbf24', label: 'MVP', desc: 'Most Valuable Player award from matches.' },
  'EARLY_BIRD': { icon: 'weather-sunset', color: '#f59e0b', label: 'Early Bird', desc: 'Joined matches scheduled before 9 AM.' },
  'IRON_MAN': { icon: 'weight-lifter', color: '#3b82f6', label: 'Iron Man', desc: 'Participated in 5 matches in a single week.' },
  'PRO': { icon: 'star', color: '#10b981', label: 'Pro Player', desc: 'Maintains a high skill level across multiple sports.' },
  'VETERAN': { icon: 'shield-star', color: '#6366f1', label: 'Veteran', desc: 'Active member of GameOn for over a year.' },
  'RELIABLE': { icon: 'handshake', color: '#10b981', label: 'Reliable', desc: 'Has a 100% match attendance record.' },
}

export default function BadgeIcon({ type, size = 24, showLabel = false }) {
  const config = BADGE_CONFIG[type] || { icon: 'help-circle', color: '#94a3b8', label: 'Newbie' }
  
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { width: size * 1.8, height: size * 1.8, backgroundColor: `${config.color}20` }]}>
        <MaterialCommunityIcons name={config.icon} size={size} color={config.color} />
      </View>
      {showLabel && <Text style={[styles.label, { color: '#1e293b' }]}>{config.label}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 4,
  },
  iconCircle: {
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    textTransform: 'uppercase',
  },
})
