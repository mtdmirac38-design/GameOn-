import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ActivityIndicator, ScrollView, Modal, TextInput, Dimensions, Alert, RefreshControl } from 'react-native'
const { width: SCREEN_WIDTH } = Dimensions.get('window')
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import * as Location from 'expo-location'
import Header from '../components/Header'
import { COLORS, FONTS, SHADOWS, imageForSport, iconForSport } from '../styles/theme'
import { avatarFromUser } from '../lib/user'
import { uploadToImgBB } from '../lib/imgbb'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'

function LanguageSwitcher() {
  const { language, changeLanguage } = useLanguage()
  const langs = [
    { code: 'pl', label: 'PL', flag: '🇵🇱' },
    { code: 'tr', label: 'TR', flag: '🇹🇷' },
    { code: 'en', label: 'EN', flag: '🇺🇸' },
  ]
  return (
    <View style={styles.langWrapper}>
      <View style={styles.langContainer}>
        {langs.map((l) => {
          const isActive = language === l.code
          return (
            <TouchableOpacity
              key={l.code}
              style={[styles.langBtn, isActive && styles.langBtnActive]}
              onPress={() => changeLanguage(l.code)}
              activeOpacity={0.7}
            >
              <Text style={styles.langFlag}>{l.flag}</Text>
              <Text style={[styles.langLabel, isActive && styles.langLabelActive]}>{l.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}


function ActivityCard({ item, t }) {
  const isFull = item.status === 'FULL'
  const isExpired = item.status === 'EXPIRED'

  const getBadgeStyle = () => {
    if (isExpired) return styles.badgeExpired
    return isFull ? styles.badgeFull : styles.badgeOpen
  }

  const getBadgeTextStyle = () => {
    if (isExpired) return styles.badgeTextExpired
    return isFull ? styles.badgeTextFull : styles.badgeTextOpen
  }

  const getBadgeLabel = () => {
    if (isExpired) return t('common.past') || 'PAST'
    return isFull ? t('common.full') : t('common.open')
  }

  return (
    <View style={[styles.activityCard, isExpired && { opacity: 0.7 }]}>
      <Image source={{ uri: item.image }} style={styles.activityImage} />
      <View style={styles.activityBody}>
        <View style={[styles.badge, getBadgeStyle()]}>
          <Text style={[styles.badgeText, getBadgeTextStyle()]}>
            {getBadgeLabel()}
          </Text>
        </View>
        <Text style={styles.activityTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.activityMetaRow}>
          <View style={styles.activityMetaItem}>
            <MaterialCommunityIcons name="calendar-clock" size={14} color={COLORS.outline} />
            <Text style={styles.activityMetaText}>{item.metaLeft}</Text>
          </View>
          <View style={styles.activityMetaItem}>
            <MaterialCommunityIcons name="account-group" size={14} color={COLORS.outline} />
            <Text style={styles.activityMetaText}>{item.metaRight} {t('common.spots')}</Text>
          </View>
        </View>
      </View>
      <View style={styles.activityStatCol}>
        <Text style={styles.activityStatValue}>{item.statValue}</Text>
        <Text style={styles.activityStatLabel}>{t('profile.maxPlayers')}</Text>
      </View>
    </View>
  )
}


import BadgeIcon from '../components/BadgeIcon'

function SkillLevelCard({ sport, level, t }) {
  const levelColors = {
    'beginner': '#10b981',
    'intermediate': '#3b82f6',
    'pro': '#f59e0b'
  }
  const levelLabel = (lvl) => {
    const key = lvl.toLowerCase()
    if (key === 'beginner') return t('profile.levelBeginner')
    if (key === 'intermediate') return t('profile.levelIntermediate')
    if (key === 'pro') return t('profile.levelPro')
    return lvl.toUpperCase()
  }
  return (
    <View style={styles.skillCard}>
      <MaterialCommunityIcons name={iconForSport(sport)} size={20} color={COLORS.onSurfaceVariant} />
      <Text style={styles.skillSport}>{String(sport).toUpperCase()}</Text>
      <View style={[styles.levelBadge, { backgroundColor: levelColors[level.toLowerCase()] || '#94a3b8' }]}>
        <Text style={styles.levelText}>{levelLabel(level)}</Text>
      </View>
    </View>
  )
}

export default function ProfileScreen() {
  const { currentUser, logout, updateUser } = useAuth()
  const { t } = useLanguage()
  const insets = useSafeAreaInsets()
  const userId = currentUser?.userId || 'user_anon'
  
  const profile = useQuery(api.users.getUserProfile, { userId }) || currentUser
  const userEvents = useQuery(api.users.getUserEvents, { userId })

  const [isUpdating, setIsUpdating] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 600) }
  
  const [showEditModal, setShowEditModal] = useState(false)
  const [editName, setEditName] = useState('')
  const [editCity, setEditCity] = useState('')
  const [tempAvatar, setTempAvatar] = useState(null)
  const [editSkills, setEditSkills] = useState({})
  const [selectedBadge, setSelectedBadge] = useState(null)
  
  const heroAvatar = avatarFromUser(profile)

  const stats = [
    { label: t('profile.eventsJoined'), value: String(userEvents?.joined?.length || 0), icon: 'account-group', color: '#3b82f6' },
    { label: t('profile.reliability'), value: `${profile?.reliabilityScore || 100}%`, icon: 'shield-check', color: '#10b981' },
  ]

  const useCurrentLocation = async () => {
    try {
      setIsLocating(true)
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') return
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      const reverse = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      })
      const place = reverse?.[0]
      if (place) {
        const finalCity = place.city || place.region || place.subregion || 'Unknown City'
        setEditCity(finalCity)
      }
    } catch (err) {
      console.warn(err)
    } finally {
      setIsLocating(false)
    }
  }

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (permission.status !== 'granted') return
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      })
      if (result.canceled || !result.assets?.length) return
      setTempAvatar(result.assets[0].uri)
    } catch (err) {
      console.warn(err)
    }
  }

  const upsertMutation = useMutation(api.users.upsertUser)

  const handleSaveProfile = async () => {
    if (isUpdating) return
    setIsUpdating(true)
    try {
      let resolvedAvatar = profile?.avatarUrl || undefined
      if (tempAvatar && tempAvatar.startsWith('file')) {
        try {
          resolvedAvatar = await uploadToImgBB(tempAvatar)
        } catch {
          resolvedAvatar = tempAvatar
        }
      } else if (tempAvatar) {
        resolvedAvatar = tempAvatar
      }

      const payload = {
        name: editName.trim() || profile?.name || 'Player',
        city: editCity.trim() || profile?.city || '',
        email: profile?.email || currentUser?.email || '',
        avatarUrl: resolvedAvatar,
        skillLevels: editSkills
      }
      const updated = await upsertMutation(payload)
      if (updated) {
        setShowEditModal(false)
        updateUser({
          name: payload.name,
          city: payload.city,
          avatarUrl: payload.avatarUrl || profile?.avatarUrl
        })
      }
    } catch (err) {
      console.warn(err)
    } finally {
      setIsUpdating(false)
    }
  }

  const renderEditModal = () => (
    <ProfileEditModal
      visible={showEditModal}
      onClose={() => setShowEditModal(false)}
      onSave={handleSaveProfile}
      name={editName}
      setName={setEditName}
      city={editCity}
      setCity={setEditCity}
      onPickImage={handlePickImage}
      avatarUri={tempAvatar || avatarFromUser(profile || currentUser)}
      isUpdating={isUpdating}
      isLocating={isLocating}
      onUseLocation={useCurrentLocation}
      skills={editSkills}
      setSkills={setEditSkills}
      t={t}
    />
  )

  const res = { 
    created: Array.isArray(userEvents?.created) ? userEvents.created : [], 
    joined: Array.isArray(userEvents?.joined) ? userEvents.joined : [] 
  }
  const isPastEvent = (dateStr) => {
    if (!dateStr) return false
    try {
      const [m, d, y] = dateStr.split('/')
      const eventDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d))
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return eventDate < today
    } catch (e) {
      return false
    }
  }

  const activityData = [...res.joined, ...res.created]
    .slice(0, 8)
    .map((item, index) => {
      const isPast = isPastEvent(item.date)
      let statusLabel = 'OPEN'
      if (isPast) {
        statusLabel = 'EXPIRED'
      } else if (Number.isFinite(item.maxPlayers) && (item.participants?.length || 0) >= item.maxPlayers) {
        statusLabel = 'FULL'
      }

      return {
        id: String(item._id || `activity_${index}`),
        status: statusLabel,
        title: item.title || 'Community Event',
        metaLeft: item.time || item.date || 'Upcoming',
        metaRight: `${item.participants?.length || 0}`,
        statValue: String(item.maxPlayers || 0),
        image: item.imageUrl || imageForSport(item.sport),
      }
    })

  const renderProfileHero = () => (
    <View style={styles.hero}>
      <View style={styles.profileWrap}>
        <View style={styles.ringWrap}>
          <Image source={{ uri: heroAvatar }} style={styles.profilePhoto} />
        </View>
        <View style={styles.verifyBadge}>
          <MaterialCommunityIcons name="check-decagram" size={18} color="#fff" />
        </View>
      </View>
      <Text style={styles.userName}>{profile?.name || currentUser?.name || 'Player'}</Text>
      
      <View style={styles.badgeRow}>
        {(profile?.badges || ['RELIABLE', 'PRO']).map((b) => (
          <TouchableOpacity 
            key={b} 
            onPress={() => {
              const badgeInfo = t(`badges.${b}`, { returnObjects: true })
              setSelectedBadge({ ...badgeInfo, type: b })
            }}
          >
            <BadgeIcon type={b} size={18} />
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.locationBadge}>
        <MaterialCommunityIcons name="map-marker-outline" size={14} color={COLORS.primary} />
        <Text style={styles.userSub}>{String(profile?.city || currentUser?.city || t('cities.warsaw')).toUpperCase()}</Text>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity 
          style={styles.primaryBtn} 
          activeOpacity={0.8}
          onPress={() => {
            setEditName(profile?.name || currentUser?.name || '')
            setEditCity(profile?.city || currentUser?.city || '')
            setTempAvatar(null)
            setEditSkills(profile?.skillLevels || {})
            setShowEditModal(true)
          }}
        >
          <MaterialCommunityIcons name="account-edit-outline" size={20} color={COLORS.onPrimary} />
          <Text style={styles.primaryBtnText}>{t('profile.editProfile')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={logout} activeOpacity={0.8}>
          <MaterialCommunityIcons name="logout" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <LanguageSwitcher />

      <View style={styles.statsRow}>
        {stats.map((s, i) => (
          <View key={i} style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: `${s.color}15` }]}>
              <MaterialCommunityIcons name={s.icon} size={22} color={s.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>{s.label}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>{t('profile.skillLevels') || 'Skill Levels'}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.skillScroll}>
        {Object.keys(profile?.skillLevels || {}).length > 0
          ? Object.entries(profile.skillLevels).map(([sport, level]) => (
              <SkillLevelCard key={sport} sport={sport} level={level} t={t} />
            ))
          : <Text style={styles.emptySkills}>{t('profile.noSkills') || '—'}</Text>
        }
      </ScrollView>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>{t('profile.recentActivities')}</Text>
      </View>
    </View>
  )

  return (
    <View style={styles.safeArea}>
      <Header
        user={profile || currentUser}
        showBrand={true}
        location={t('nav.profile')}
      />
      <FlatList
        data={activityData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ActivityCard item={item} t={t} />}
        ListHeaderComponent={renderProfileHero}
        contentContainerStyle={[styles.container, { paddingBottom: 110 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="calendar-blank" size={48} color={COLORS.surfaceContainerHighest} />
            <Text style={styles.emptyText}>{t('home.noEvents')}</Text>
          </View>
        }
      />
      {renderEditModal()}
      <BadgeDetailModal 
        visible={!!selectedBadge} 
        badge={selectedBadge} 
        onClose={() => setSelectedBadge(null)} 
        t={t}
      />
    </View>
  )
}

function BadgeDetailModal({ visible, badge, onClose, t }) {
  if (!badge) return null
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.badgeModalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.badgeDetailCard}>
          <View style={styles.badgeDetailIconBox}>
            <BadgeIcon type={badge.type} size={42} />
          </View>
          <Text style={styles.badgeDetailTitle}>{badge.label}</Text>
          <Text style={styles.badgeDetailDesc}>{badge.desc}</Text>
          <TouchableOpacity style={styles.badgeDetailOk} onPress={onClose}>
            <Text style={styles.badgeDetailOkText}>{t('common.ok')}</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  )
}

function ProfileEditModal({ 
  visible, onClose, onSave, name, setName, city, setCity, onPickImage, avatarUri, isUpdating, isLocating, onUseLocation, skills, setSkills, t 
}) {
  const SPORTS = ['Football', 'Basketball', 'Volleyball', 'Running', 'Tennis', 'Cycling']
  const LEVELS = ['Beginner', 'Intermediate', 'Pro']

  const updateSkill = (sport, level) => {
    setSkills(prev => ({
      ...prev,
      [sport]: level
    }))
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('profile.editProfile')}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={22} color={COLORS.onSurfaceVariant} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalAvatarWrap}>
              <View style={styles.modalAvatarRing}>
                <Image source={{ uri: avatarUri }} style={styles.modalAvatar} />
                <TouchableOpacity style={styles.modalCameraBtn} onPress={onPickImage}>
                  <MaterialCommunityIcons name="camera" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.modalLabel}>{t('profile.name')}</Text>
            <TextInput style={styles.modalInput} value={name} onChangeText={setName} placeholder="Your Name" placeholderTextColor="#9ca3af" />
            <Text style={styles.modalLabel}>{t('profile.city')}</Text>
            <View style={styles.modalInputWithAction}>
              <TextInput style={[styles.modalInput, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0 }]} value={city} onChangeText={setCity} placeholder="City Name" placeholderTextColor="#9ca3af" />
              <TouchableOpacity style={styles.modalLocateBtn} onPress={onUseLocation} disabled={isLocating}>
                {isLocating ? <ActivityIndicator color={COLORS.onPrimary} size="small" /> : <MaterialCommunityIcons name="crosshairs-gps" size={20} color={COLORS.onPrimary} />}
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t('profile.skillLevels') || 'SKILL LEVELS'}</Text>
            {SPORTS.map(sport => {
              const current = skills[sport] || 'Beginner'
              return (
                <View key={sport} style={styles.skillEditRow}>
                  <Text style={styles.skillEditSport}>{sport}</Text>
                  <View style={styles.skillLevelPicker}>
                    {LEVELS.map(lvl => (
                      <TouchableOpacity 
                        key={lvl} 
                        style={[styles.skillLevelBtn, current === lvl && styles.skillLevelBtnActive]}
                        onPress={() => updateSkill(sport, lvl)}
                      >
                        <Text style={[styles.skillLevelBtnText, current === lvl && styles.skillLevelBtnTextActive]}>{lvl[0]}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )
            })}
            <TouchableOpacity style={[styles.modalSaveBtn, isUpdating && styles.modalBtnDisabled]} onPress={onSave} disabled={isUpdating}>
              {isUpdating ? <ActivityIndicator color="#fff" /> : <><Text style={styles.modalSaveText}>{t('common.save')}</Text><MaterialCommunityIcons name="check-circle" size={18} color="#fff" /></>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose}>
              <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  badgeModalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'center', alignItems: 'center', padding: 30 },
  badgeDetailCard: { width: '100%', maxWidth: 300, backgroundColor: '#fff', borderRadius: 28, padding: 24, alignItems: 'center', ...SHADOWS.cta },
  badgeDetailIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.surfaceContainerLow, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  badgeDetailTitle: { fontFamily: FONTS.headingBlack, fontSize: 22, color: COLORS.onSurface, marginBottom: 8 },
  badgeDetailDesc: { fontFamily: FONTS.bodyRegular, fontSize: 14, color: COLORS.onSurfaceVariant, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  badgeDetailOk: { width: '100%', height: 48, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', ...SHADOWS.cta },
  badgeDetailOkText: { color: '#fff', fontFamily: FONTS.heading, fontSize: 15 },
  safeArea: { flex: 1, backgroundColor: COLORS.surface },
  container: { backgroundColor: COLORS.surface },
  flex: { flex: 1 },
  modalScroll: { paddingBottom: 20 },
  hero: { alignItems: 'center', paddingTop: 24, paddingBottom: 10 },
  profileWrap: { marginBottom: 16 },
  ringWrap: {
    width: SCREEN_WIDTH > 400 ? 140 : 120, 
    height: SCREEN_WIDTH > 400 ? 140 : 120, 
    borderRadius: SCREEN_WIDTH > 400 ? 70 : 60, 
    borderWidth: 4, borderColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', ...SHADOWS.ambient
  },
  profilePhoto: { 
    width: SCREEN_WIDTH > 400 ? 128 : 108, 
    height: SCREEN_WIDTH > 400 ? 128 : 108, 
    borderRadius: SCREEN_WIDTH > 400 ? 64 : 54 
  },
  verifyBadge: {
    position: 'absolute', right: 0, bottom: 8, width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: COLORS.surface,
  },
  userName: { 
    color: COLORS.onSurface, 
    fontFamily: FONTS.headingBlack, 
    fontSize: SCREEN_WIDTH > 400 ? 28 : 24, 
    letterSpacing: -0.5,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  locationBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  userSub: { color: COLORS.onSurfaceVariant, fontFamily: FONTS.bodyBold, letterSpacing: 1.5, fontSize: 12 },
  actionRow: { marginTop: 24, width: '100%', paddingHorizontal: 20, flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1, height: 50, borderRadius: 14, backgroundColor: COLORS.primary, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 8, ...SHADOWS.cta,
  },
  primaryBtnText: { color: COLORS.onPrimary, fontFamily: FONTS.heading, fontSize: 15 },
  secondaryBtn: { width: 50, height: 50, borderRadius: 14, backgroundColor: COLORS.surfaceContainerHigh, justifyContent: 'center', alignItems: 'center' },
  langWrapper: { paddingHorizontal: 20, width: '100%', marginTop: 20 },
  langContainer: {
    flexDirection: 'row', backgroundColor: COLORS.surfaceContainerLowest, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: '#eaf0f5',
  },
  langBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, borderRadius: 12 },
  langBtnActive: { backgroundColor: COLORS.surfaceContainerHigh, ...SHADOWS.ambient },
  langFlag: { fontSize: 14 },
  langLabel: { fontSize: 12, fontFamily: FONTS.bodyBold, color: COLORS.onSurfaceVariant },
  langLabelActive: { color: COLORS.onSurface },
  statsRow: { marginTop: 24, paddingHorizontal: 20, flexDirection: 'row', gap: 10, width: '100%' },
  statCard: {
    flex: 1, borderRadius: 18, backgroundColor: COLORS.surfaceContainerLowest, borderWidth: 1, borderColor: '#eaf0f5',
    padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, ...SHADOWS.ambient,
  },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statIconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontFamily: FONTS.headingBlack, fontSize: 24, lineHeight: 28 },
  skillScroll: { paddingHorizontal: 24, gap: 12, paddingBottom: 10 },
  emptySkills: { paddingHorizontal: 24, paddingVertical: 12, color: COLORS.outline, fontFamily: FONTS.bodyRegular, fontSize: 14 },
  skillCard: { 
    width: 140, backgroundColor: COLORS.surfaceContainerLowest, borderRadius: 20, 
    borderWidth: 1, borderColor: '#eaf0f5', padding: 16, alignItems: 'center', gap: 8, ...SHADOWS.ambient 
  },
  skillSport: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.onSurfaceVariant, letterSpacing: 0.5 },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  levelText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: '#fff' },
  sectionRow: { marginTop: 32, marginBottom: 16, paddingHorizontal: 24, width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: COLORS.onSurface, fontFamily: FONTS.heading, fontSize: 20 },
  sectionSeeAll: { color: COLORS.primary, fontFamily: FONTS.bodyBold, fontSize: 14 },
  activityCard: {
    marginHorizontal: 24, marginBottom: 14, borderRadius: 20, backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1, borderColor: '#eaf0f5', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 14, ...SHADOWS.ambient,
  },
  activityImage: { width: 76, height: 76, borderRadius: 14 },
  activityBody: { flex: 1, justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 6 },
  badgeOpen: { backgroundColor: '#e6f4ea' },
  badgeFull: { backgroundColor: '#fef2f2' },
  badgeExpired: { backgroundColor: '#f1f5f9' },
  badgeText: { fontFamily: FONTS.bodyBold, fontSize: 10, letterSpacing: 1 },
  badgeTextOpen: { color: COLORS.primary },
  badgeTextFull: { color: '#ef4444' },
  badgeTextExpired: { color: '#64748b' },
  activityTitle: { color: COLORS.onSurface, fontFamily: FONTS.heading, fontSize: 16, marginBottom: 6 },
  activityMetaRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  activityMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  activityMetaText: { color: COLORS.onSurfaceVariant, fontFamily: FONTS.bodyRegular, fontSize: 12 },
  activityStatCol: { alignItems: 'center', justifyContent: 'center', paddingLeft: 10, borderLeftWidth: 1, borderLeftColor: '#f1f5f9' },
  activityStatValue: { color: COLORS.onSurface, fontFamily: FONTS.headingBlack, fontSize: 22 },
  activityStatLabel: { color: COLORS.outline, fontFamily: FONTS.bodyBold, fontSize: 10, letterSpacing: 0.5 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 40, paddingHorizontal: 40 },
  emptyText: { marginTop: 12, textAlign: 'center', color: COLORS.onSurfaceVariant, fontFamily: FONTS.bodyRegular, fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 20 },
  modalContent: { backgroundColor: COLORS.surface, borderRadius: 24, padding: 24, maxHeight: '85%', ...SHADOWS.ambient, borderWidth: 1, borderColor: '#e8eef3' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: COLORS.onSurface, fontFamily: FONTS.heading, fontSize: 22 },
  modalAvatarWrap: { alignItems: 'center', marginBottom: 24 },
  modalAvatarRing: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: COLORS.primary, padding: 2, backgroundColor: '#fff', ...SHADOWS.ambient },
  modalAvatar: { width: '100%', height: '100%', borderRadius: 46 },
  modalCameraBtn: { position: 'absolute', right: -4, bottom: -4, width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.surface },
  modalLabel: { color: COLORS.onSurfaceVariant, fontFamily: FONTS.bodyBold, fontSize: 12, marginBottom: 8, marginTop: 16, letterSpacing: 1 },
  modalInput: { height: 52, backgroundColor: COLORS.surfaceContainerLowest, borderRadius: 14, paddingHorizontal: 16, color: COLORS.onSurface, fontFamily: FONTS.body, fontSize: 15, borderWidth: 1, borderColor: '#e8eef3' },
  modalInputWithAction: { flexDirection: 'row', alignItems: 'center' },
  modalLocateBtn: { height: 52, width: 52, backgroundColor: COLORS.primary, borderTopRightRadius: 14, borderBottomRightRadius: 14, justifyContent: 'center', alignItems: 'center', ...SHADOWS.cta },
  modalSaveBtn: { marginTop: 32, height: 56, backgroundColor: COLORS.primary, borderRadius: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, ...SHADOWS.cta },
  modalSaveText: { color: '#fff', fontFamily: FONTS.heading, fontSize: 16 },
  modalCancelBtn: { marginTop: 12, height: 48, justifyContent: 'center', alignItems: 'center' },
  modalCancelText: { color: COLORS.onSurfaceVariant, fontFamily: FONTS.bodyBold, fontSize: 14 },
  modalBtnDisabled: { opacity: 0.7 },
  skillEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  skillEditSport: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  skillLevelPicker: {
    flexDirection: 'row',
    gap: 6,
  },
  skillLevelBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillLevelBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  skillLevelBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  skillLevelBtnTextActive: {
    color: '#fff',
  },
})