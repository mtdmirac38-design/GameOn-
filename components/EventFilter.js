import React from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'

export const SPORTS_CATEGORIES = [
  { key: 'all', icon: 'apps' },
  { key: 'football', icon: 'soccer' },
  { key: 'basketball', icon: 'basketball' },
  { key: 'volleyball', icon: 'volleyball' },
  { key: 'tennis', icon: 'tennis' },
  { key: 'running', icon: 'run' },
  { key: 'cycling', icon: 'bicycle' },
]

export default function EventFilter({ selectedSport, onSelectSport, style }) {
  const { t } = useLanguage()
  return (
    <View style={[styles.container, style]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {SPORTS_CATEGORIES.map((sport) => {
          const isActive = selectedSport === sport.key
          return (
            <TouchableOpacity
              key={sport.key}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onSelectSport(sport.key)}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={sport.icon}
                size={18}
                color={isActive ? '#fff' : COLORS.onSurfaceVariant}
              />
              <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>
                {t(`categories.${sport.key}`)}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    ...SHADOWS.ambient,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  chipLabelActive: {
    color: '#fff',
  },
})
