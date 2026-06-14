import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS, SHADOWS, imageForSport, iconForSport } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'


export default function EventCard({ event, onPress, onJoin }) {
  const { t } = useLanguage()
  const participants = event.participants?.length || event.joinedCount || 0
  const maxPlayers = event.maxPlayers || 10
  const sport = event.sport || event.sportType || 'Football'
  const progress = Math.min(participants / maxPlayers, 1)
  const isFull = participants >= maxPlayers
  
  const distance = (event.distanceKm != null && Number.isFinite(event.distanceKm)) ? event.distanceKm.toFixed(1) : null
  
  let sportKey = 'football'
  const sLow = sport.toLowerCase()
  if (sLow.includes('basket')) sportKey = 'basketball'
  else if (sLow.includes('volley')) sportKey = 'volleyball'
  else if (sLow.includes('run')) sportKey = 'running'
  else if (sLow.includes('ten')) sportKey = 'tennis'
  else if (sLow.includes('cycl')) sportKey = 'cycling'

  const isSecondary = sportKey === 'basketball'

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.95} onPress={onPress}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: event.imageUrl || imageForSport(sport) }} style={styles.image} />
        
        <View style={styles.topBadges}>
          <View style={styles.glassBadge}>
            <MaterialCommunityIcons name={iconForSport(sport)} size={16} color="#fff" />
            <Text style={styles.glassBadgeText}>{t(`categories.${sportKey}`)}</Text>
          </View>
          
          {event.requiredSkillLevel && (
            <View style={[styles.glassBadge, styles.skillBadge]}>
              <Text style={[styles.glassBadgeText, styles.skillBadgeText]}>{event.requiredSkillLevel}</Text>
            </View>
          )}
        </View>

        {distance && (
          <View style={styles.distanceBadge}>
            <MaterialCommunityIcons name="map-marker-distance" size={12} color={COLORS.primary} />
            <Text style={styles.distanceText}>{distance} km</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.mainInfo}>
          <Text style={styles.title} numberOfLines={1}>{event.title || 'Untitled Event'}</Text>
          
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="calendar-clock" size={14} color={COLORS.primary} />
              <Text style={styles.metaText}>{event.time || '18:30'} • {event.date}</Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="map-marker-outline" size={14} color={COLORS.onSurfaceVariant} />
              <Text style={styles.metaText} numberOfLines={1}>{event.location}</Text>
            </View>
          </View>
        </View>

        <View style={styles.capacitySection}>
          <View style={styles.capacityHeader}>
            <View style={styles.playerStats}>
              <MaterialCommunityIcons name="account-group" size={16} color={isFull ? COLORS.error : COLORS.onSurfaceVariant} />
              <Text style={[styles.capacityText, isFull && styles.fullText]}>
                {participants}/{maxPlayers} {t('event.players')}
              </Text>
            </View>
            {isFull ? (
              <Text style={styles.statusBadgeFull}>{t('common.full')}</Text>
            ) : (
              <Text style={styles.statusBadgeOpen}>{maxPlayers - participants} {t('map.spotsLeft')}</Text>
            )}
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progress * 100}%`, backgroundColor: isFull ? COLORS.error : COLORS.primary }]} />
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={[styles.actionBtn, isFull && styles.actionBtnDisabled]} onPress={onJoin} disabled={isFull}>
            <Text style={styles.actionBtnText}>{isFull ? t('common.full') : t('event.join')}</Text>
            {!isFull && <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 24,
    backgroundColor: '#fff',
    ...SHADOWS.cta,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  imageWrap: {
    height: 180,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topBadges: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  glassBadge: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  skillBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderColor: '#fff',
  },
  glassBadgeText: {
    fontSize: 11,
    fontFamily: FONTS.bodyBold,
    color: '#fff',
  },
  skillBadgeText: {
    color: COLORS.onSurface,
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    ...SHADOWS.ambient,
  },
  distanceText: {
    fontSize: 11,
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurface,
  },
  content: {
    padding: 20,
  },
  mainInfo: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontFamily: FONTS.headingBlack,
    color: COLORS.onSurface,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontFamily: FONTS.bodyRegular,
    color: COLORS.onSurfaceVariant,
  },
  capacitySection: {
    marginBottom: 20,
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  playerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  capacityText: {
    fontSize: 13,
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurface,
  },
  fullText: {
    color: COLORS.error,
  },
  statusBadgeOpen: {
    fontSize: 11,
    fontFamily: FONTS.bodyBold,
    color: COLORS.primary,
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeFull: {
    fontSize: 11,
    fontFamily: FONTS.bodyBold,
    color: COLORS.error,
    backgroundColor: COLORS.error + '15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    ...SHADOWS.cta,
  },
  actionBtnDisabled: {
    backgroundColor: COLORS.outline,
    shadowOpacity: 0,
    elevation: 0,
  },
  actionBtnText: {
    color: '#fff',
    fontFamily: FONTS.heading,
    fontSize: 15,
  },
})