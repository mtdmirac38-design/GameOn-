import React, { useEffect, useMemo, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Modal, Animated, Share, Linking, Platform, TextInput } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import AvatarList from '../components/AvatarList'
import Header from '../components/Header'
import { COLORS, FONTS, SHADOWS, imageForSport } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'
import { Alert, ActivityIndicator } from 'react-native'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'
import EventComments from '../components/EventComments'
import BadgeIcon from '../components/BadgeIcon'

export default function EventDetailScreen({ route, navigation }) {
  const { currentUser } = useAuth()
  const { t } = useLanguage()
  const insets = useSafeAreaInsets()
  const paramsEvent = route.params?.event
  const eventId = route.params?.eventId || paramsEvent?._id
  
  const event = useQuery(api.events.getEventDetail, { eventId: eventId })
  const loading = event === undefined

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    onConfirm: null,
    confirmText: '',
    type: 'warning',
  })

  const joinMutation = useMutation(api.events.joinEvent)
  const leaveMutation = useMutation(api.events.leaveEvent)
  const deleteMutation = useMutation(api.events.deleteEvent)
  const updateMutation = useMutation(api.events.updateEvent)
  const addCommentMutation = useMutation(api.events.addComment)
  const castVoteMutation = useMutation(api.events.castVote)
  const awardBadgesMutation = useMutation(api.events.checkAndAwardBadges)

  const [showEditModal, setShowEditModal] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editTime, setEditTime] = useState('')
  const [editLocation, setEditLocation] = useState('')
  const [editMaxPlayers, setEditMaxPlayers] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [weather, setWeather] = useState(null)
  const [viewingPlayer, setViewingPlayer] = useState(null)

  useEffect(() => {
    const lat = displayEvent?.latitude
    const lng = displayEvent?.longitude
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&forecast_days=1`)
      .then(r => r.json())
      .then(data => {
        const temp = Math.round(data?.current?.temperature_2m ?? 0)
        const code = data?.current?.weather_code ?? 0
        let icon = 'weather-sunny'
        let color = '#fbbf24'
        if (code >= 95) { icon = 'weather-lightning'; color = '#6366f1' }
        else if (code >= 71) { icon = 'weather-snowy'; color = '#60a5fa' }
        else if (code >= 51) { icon = 'weather-rainy'; color = '#38bdf8' }
        else if (code >= 45) { icon = 'weather-fog'; color = '#94a3b8' }
        else if (code >= 1) { icon = 'weather-partly-cloudy'; color = '#94a3b8' }
        setWeather({ temp, icon, color })
      })
      .catch(() => {})
  }, [displayEvent?.latitude, displayEvent?.longitude])

  const openEditModal = () => {
    setEditTitle(displayEvent?.title || '')
    setEditDesc(displayEvent?.description || '')
    setEditDate(displayEvent?.date || '')
    setEditTime(displayEvent?.time || '')
    setEditLocation(displayEvent?.location || '')
    setEditMaxPlayers(String(displayEvent?.maxPlayers || ''))
    setShowEditModal(true)
  }

  const handleSaveEdit = async () => {
    if (isSaving) return
    setIsSaving(true)
    try {
      await updateMutation({
        eventId: String(displayEvent._id),
        userId: currentUser.userId,
        title: editTitle.trim() || undefined,
        description: editDesc.trim() || undefined,
        date: editDate.trim() || undefined,
        time: editTime.trim() || undefined,
        location: editLocation.trim() || undefined,
        maxPlayers: editMaxPlayers ? Number(editMaxPlayers) : undefined,
      })
      setShowEditModal(false)
    } catch (e) {
      Alert.alert(t('common.error'), e.message)
    } finally {
      setIsSaving(false)
    }
  }

  if (loading && !paramsEvent) {
    return (
      <View style={styles.fallback}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    )
  }

  const displayEvent = event || paramsEvent

  if (!displayEvent) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>{t('home.noEvents')}</Text>
      </View>
    )
  }

  const participantsCount = displayEvent.participants?.length || 0
  const maxPlayers = displayEvent.maxPlayers || 0
  const spotsLeft = Math.max(0, maxPlayers - participantsCount)

  const pDetails = Array.isArray(displayEvent.participantDetails) ? displayEvent.participantDetails : []

  const playerAvatars = pDetails.slice(0, 6).map((p) => {
    if (p.avatarUrl) return p.avatarUrl
    return `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(p.name)}`
  })

  const playerNames = pDetails.slice(0, 6).map((p) => p.name)

  const currentUserId = currentUser?.userId ? String(currentUser.userId) : null
  const isCreator = currentUserId && String(displayEvent.creatorId) === currentUserId
  const isJoined = currentUserId && displayEvent.participants?.some(pId => String(pId) === currentUserId)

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
  const isPast = isPastEvent(displayEvent.date)

  const handleAddComment = async (text) => {
    try {
      await addCommentMutation({ eventId: displayEvent._id, userId: currentUser.userId, text })
    } catch (e) {
      console.warn(e)
    }
  }

  const handleVote = async (targetId, type = 'MVP') => {
    try {
      await castVoteMutation({ eventId: displayEvent._id, voterId: currentUser.userId, votedId: targetId, type })
      Alert.alert(t('event.voteSuccess') || 'Voted!', t('event.voteMessage') || 'Your vote has been counted.')
    } catch (e) {
      Alert.alert(t('common.error'), e.message)
    }
  }

  const handleJoin = async () => {
    const userId = currentUser?.userId
    if (!userId) return
    try {
      await joinMutation({ eventId: String(displayEvent._id), userId })
      awardBadgesMutation({ userId }).catch(() => {})
    } catch (error) {
      console.warn(error)
    }
  }

  const handleLeave = () => {
    setAlertConfig({
      visible: true,
      title: t('event.leaveConfirmTitle'),
      message: t('event.leaveConfirmMessage'),
      confirmText: t('event.leave') || 'Leave',
      type: 'warning',
      onConfirm: async () => {
        const userId = currentUser?.userId
        if (!userId) return
        try {
          await leaveMutation({ eventId: String(displayEvent._id), userId })
        } catch (error) {
          console.warn(error)
        }
      }
    })
  }

  const handleDelete = () => {
    setAlertConfig({
      visible: true,
      title: t('event.deleteConfirmTitle'),
      message: t('event.deleteConfirmMessage'),
      confirmText: t('event.delete') || 'Delete',
      type: 'error',
      onConfirm: async () => {
        const userId = currentUser?.userId
        if (!userId) return
        try {
          await deleteMutation({ eventId: String(displayEvent._id), userId })
          navigation.navigate('Main')
        } catch (error) {
          console.warn(error)
        }
      }
    })
  }

  const handleDirections = () => {
    const lat = displayEvent.latitude
    const lng = displayEvent.longitude
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    const url = Platform.OS === 'ios'
      ? `maps://app?daddr=${lat},${lng}`
      : `geo:${lat},${lng}?q=${lat},${lng}`
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://maps.google.com/?q=${lat},${lng}`)
    })
  }

  const handleShare = async () => {
    try {
      const message = `${displayEvent.title}\n📅 ${displayEvent.date} - 🕒 ${displayEvent.time}\n📍 ${displayEvent.location}\n\nJoin me on GameOn! #GameOnApp`
      await Share.share({
        message,
        title: displayEvent.title,
      })
    } catch (error) {
      console.warn(error)
    }
  }

  return (
    <View style={styles.container}>
      <Modal
        transparent
        visible={alertConfig.visible}
        animationType="fade"
        onRequestClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalIconBox, { backgroundColor: alertConfig.type === 'error' ? '#fee2e2' : '#fef3c7' }]}>
              <MaterialCommunityIcons
                name={alertConfig.type === 'error' ? 'trash-can-outline' : 'exit-to-app'}
                size={32}
                color={alertConfig.type === 'error' ? COLORS.error : '#d97706'}
              />
            </View>
            <Text style={styles.modalTitle}>{alertConfig.title}</Text>
            <Text style={styles.modalMessage}>{alertConfig.message}</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => {
                  const cb = alertConfig.onConfirm
                  setAlertConfig(prev => ({ ...prev, visible: false }))
                  if (cb) cb()
                }}
              >
                <LinearGradient
                  colors={alertConfig.type === 'error' ? ['#ef4444', '#b91c1c'] : ['#f59e0b', '#d97706']}
                  style={styles.modalConfirmGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.modalConfirmText}>{alertConfig.confirmText}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Header
        showBrand={true}
        onBackPress={() => navigation.goBack()}
        rightIcon="share-variant-outline"
        onRightPress={handleShare}
      />

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 128 + insets.bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: displayEvent.imageUrl || imageForSport(displayEvent.sport) }} style={styles.heroImage} />
          <LinearGradient colors={['transparent', COLORS.surface]} style={styles.heroGradient} />
        </View>

        <View style={styles.bodyPad}>
          <View style={styles.headerCard}>
            <View style={styles.titleHead}>
              <Text style={styles.title}>{displayEvent.title || 'Community Match'}</Text>
              <View style={styles.spotsWrap}>
                <Text style={styles.spotsValue}>{spotsLeft}</Text>
                <Text style={styles.spotsLabel}>{t('event.spotsLeft')}</Text>
              </View>
            </View>

            <View style={styles.timeGrid}>
              <View style={styles.timeCell}>
                <View style={styles.timeIconBox}>
                  <MaterialCommunityIcons name="calendar-blank-outline" size={20} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.metaLabel}>{t('create.date')}</Text>
                  <Text style={styles.metaValue}>{displayEvent.date || '-'}</Text>
                </View>
              </View>
              <View style={styles.timeCell}>
                <View style={styles.timeIconBox}>
                  <MaterialCommunityIcons name="clock-outline" size={20} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.metaLabel}>{t('create.time')}</Text>
                  <Text style={styles.metaValue}>{displayEvent.time || '-'}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionTopRow}>
            <Text style={styles.sectionTitle}>{t('event.players')} ({participantsCount}/{maxPlayers})</Text>
            {displayEvent.requiredSkillLevel && (
              <View style={[styles.levelBadge, { backgroundColor: COLORS.surfaceContainerHigh }]}>
                <Text style={styles.levelBadgeText}>{displayEvent.requiredSkillLevel.toUpperCase()}</Text>
              </View>
            )}
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pScroll}>
            {pDetails.map((p) => (
              <TouchableOpacity key={p.id} style={styles.pCard} onPress={() => setViewingPlayer(p)} activeOpacity={0.8}>
                <Image
                  source={{ uri: p.avatarUrl || `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(p.name)}` }}
                  style={styles.pAvatar}
                />
                <Text style={styles.pName} numberOfLines={1}>{p.name}</Text>
                <View style={styles.pSkillBadge}>
                  <Text style={styles.pSkillText}>{(p.skillLevels?.[displayEvent.sport.toLowerCase()] || 'Beginner').toUpperCase()}</Text>
                </View>
                {isPast && isJoined && p.id !== currentUserId && (
                  <TouchableOpacity style={styles.voteBtn} onPress={(e) => { e.stopPropagation(); handleVote(p.id) }}>
                    <MaterialCommunityIcons name="crown-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.voteText}>MVP</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Modal visible={!!viewingPlayer} transparent animationType="fade" onRequestClose={() => setViewingPlayer(null)}>
            <TouchableOpacity style={styles.playerModalOverlay} activeOpacity={1} onPress={() => setViewingPlayer(null)}>
              <TouchableOpacity activeOpacity={1} style={styles.playerModalCard}>
                <Image
                  source={{ uri: viewingPlayer?.avatarUrl || `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(viewingPlayer?.name || 'P')}` }}
                  style={styles.playerModalAvatar}
                />
                <Text style={styles.playerModalName}>{viewingPlayer?.name}</Text>
                {viewingPlayer?.badges?.length > 0 && (
                  <View style={styles.playerModalBadges}>
                    {viewingPlayer.badges.map(b => (
                      <BadgeIcon key={b} badgeKey={b} size={28} />
                    ))}
                  </View>
                )}
                {viewingPlayer?.skillLevels && Object.keys(viewingPlayer.skillLevels).length > 0 && (
                  <View style={styles.playerModalSkills}>
                    {Object.entries(viewingPlayer.skillLevels).map(([sport, lvl]) => (
                      <View key={sport} style={styles.playerModalSkillChip}>
                        <Text style={styles.playerModalSkillText}>{sport.toUpperCase()} · {lvl}</Text>
                      </View>
                    ))}
                  </View>
                )}
                <TouchableOpacity style={styles.playerModalClose} onPress={() => setViewingPlayer(null)}>
                  <Text style={styles.playerModalCloseText}>{t('common.close')}</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>

          <View style={styles.section}>
            <Text style={styles.sectionTitleBlock}>{t('create.location')}</Text>
            <View style={styles.locationCard}>
              <View style={styles.mapTop}>
                <Image source={{ uri: displayEvent.imageUrl || imageForSport(displayEvent.sport) }} style={styles.mapImage} />
                <View style={styles.mapPin}>
                  <MaterialCommunityIcons name="map-marker" size={20} color="#ffffff" />
                </View>
                {weather && (
                  <View style={styles.weatherBadge}>
                    <MaterialCommunityIcons name={weather.icon} size={18} color={weather.color} />
                    <Text style={styles.weatherText}>{weather.temp}°C</Text>
                  </View>
                )}
              </View>
              <View style={styles.mapBottom}>
                <View>
                  <Text style={styles.locationTitle}>{displayEvent.location || 'Location TBA'}</Text>
                  <Text style={styles.locationSub}>
                    {Number.isFinite(displayEvent.latitude) && Number.isFinite(displayEvent.longitude) 
                      ? `${displayEvent.latitude.toFixed(5)}, ${displayEvent.longitude.toFixed(5)}` 
                      : 'Coordinates unavailable'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.directionBtn} onPress={handleDirections}>
                  <MaterialCommunityIcons name="compass-outline" size={22} color={COLORS.onSecondaryContainer} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitleBlock}>{t('event.about')}</Text>
            <Text style={styles.about}>
              {displayEvent.description || t('home.noEvents')}
            </Text>
          </View>

          <EventComments 
            comments={displayEvent.comments || []} 
            onAddComment={handleAddComment} 
            currentUserId={currentUserId}
            t={t}
          />
          
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={[styles.bottomCta, { paddingBottom: 24 + insets.bottom }]}>
        {isCreator ? (
          <View style={styles.creatorBtns}>
            <TouchableOpacity style={styles.editBtn} onPress={openEditModal}>
              <MaterialCommunityIcons name="pencil-outline" size={18} color={COLORS.primary} />
              <Text style={styles.editBtnText}>{t('common.edit')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
              <MaterialCommunityIcons name="trash-can-outline" size={18} color="#fff" />
              <Text style={styles.deleteBtnText}>{t('event.delete') || 'Delete'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View>
              <Text style={styles.priceLabel}>GAMEON</Text>
              <Text style={styles.price}>FREE</Text>
            </View>
            <TouchableOpacity
              style={[styles.joinBtn, isPast && { opacity: 0.6 }]}
              onPress={isJoined ? handleLeave : handleJoin}
              disabled={isPast || (!isJoined && participantsCount >= maxPlayers)}
            >
              <LinearGradient
                colors={isPast ? ['#94a3b8', '#cbd5e1'] : (isJoined ? ['#FF4B2B', '#FF416C'] : [COLORS.primary, '#57e879'])}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.joinGrad}
              >
                <View style={styles.btnContent}>
                  {isJoined && <MaterialCommunityIcons name="account-minus-outline" size={20} color={COLORS.onPrimary} style={{ marginRight: 8 }} />}
                  <Text style={styles.joinText}>
                    {isPast ? (t('common.past') || 'PAST') : (isJoined ? (t('event.leave') || 'Leave') : t('event.join'))}
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </>
        )}
      </View>

      <Modal visible={showEditModal} animationType="slide" onRequestClose={() => setShowEditModal(false)}>
        <View style={[styles.editModalContainer, { paddingTop: insets.top }]}>
          <View style={styles.editModalHeader}>
            <TouchableOpacity onPress={() => setShowEditModal(false)} style={styles.editModalClose}>
              <MaterialCommunityIcons name="close" size={22} color={COLORS.onSurface} />
            </TouchableOpacity>
            <Text style={styles.editModalTitle}>{t('common.edit')} — {t('create.title')}</Text>
            <TouchableOpacity onPress={handleSaveEdit} disabled={isSaving} style={styles.editModalSave}>
              <Text style={[styles.editModalSaveText, isSaving && { opacity: 0.5 }]}>{t('common.save')}</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.editScroll} contentContainerStyle={{ padding: 20, gap: 16 }}>
            {[
              { label: t('create.eventTitle'), value: editTitle, set: setEditTitle },
              { label: t('create.date'), value: editDate, set: setEditDate },
              { label: t('create.time'), value: editTime, set: setEditTime },
              { label: t('create.location'), value: editLocation, set: setEditLocation },
              { label: t('create.playerLimit'), value: editMaxPlayers, set: setEditMaxPlayers, numeric: true },
            ].map(({ label, value, set, numeric }) => (
              <View key={label}>
                <Text style={styles.editFieldLabel}>{label}</Text>
                <TextInput
                  style={styles.editFieldInput}
                  value={value}
                  onChangeText={set}
                  keyboardType={numeric ? 'numeric' : 'default'}
                  placeholderTextColor={COLORS.outline}
                />
              </View>
            ))}
            <View>
              <Text style={styles.editFieldLabel}>{t('create.description')}</Text>
              <TextInput
                style={[styles.editFieldInput, { minHeight: 100, textAlignVertical: 'top' }]}
                value={editDesc}
                onChangeText={setEditDesc}
                multiline
                placeholderTextColor={COLORS.outline}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  fallbackText: {
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.body,
  },
  scrollContent: {
  },
  heroWrap: {
    height: 350,
    width: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  bodyPad: {
    marginTop: -34,
    paddingHorizontal: 16,
  },
  headerCard: {
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 16,
    marginBottom: 30,
    ...SHADOWS.ambient,
  },
  titleHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    flex: 1,
    color: COLORS.onSurface,
    fontFamily: FONTS.headingBlack,
    fontSize: 27,
    lineHeight: 34,
    marginRight: 12,
  },
  spotsWrap: {
    alignItems: 'flex-end',
  },
  spotsValue: {
    color: COLORS.tertiary,
    fontFamily: FONTS.headingBlack,
    fontSize: 24,
    lineHeight: 28,
  },
  spotsLabel: {
    color: COLORS.outline,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  timeGrid: {
    flexDirection: 'row',
  },
  timeCell: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLabel: {
    color: COLORS.outline,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
  },
  metaValue: {
    color: '#111827',
    fontFamily: FONTS.heading,
    fontSize: 14,
    marginTop: 2,
  },
  sectionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.onSurface,
    fontFamily: FONTS.heading,
    fontSize: 20,
  },
  sectionAction: {
    color: COLORS.primary,
    fontFamily: FONTS.heading,
    fontSize: 14,
  },
  section: {
    marginTop: 28,
  },
  sectionTitleBlock: {
    color: COLORS.onSurface,
    fontFamily: FONTS.heading,
    fontSize: 20,
    marginBottom: 12,
  },
  locationCard: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLow,
  },
  mapTop: {
    height: 176,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapImage: {
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },
  mapPin: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: '#fff',
  },
  mapBottom: {
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationTitle: {
    color: COLORS.onSurface,
    fontFamily: FONTS.heading,
    fontSize: 15,
  },
  locationSub: {
    marginTop: 2,
    color: COLORS.outline,
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
  },
  directionBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  about: {
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.bodyRegular,
    fontSize: 16,
    lineHeight: 28,
  },
  bottomCta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainerHigh,
    backgroundColor: 'rgba(255,255,255,0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    ...SHADOWS.ambient,
  },
  priceLabel: {
    color: COLORS.outline,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
  },
  price: {
    color: COLORS.onSurface,
    fontFamily: FONTS.headingBlack,
    fontSize: 16,
  },
  joinBtn: {
    flex: 1,
    height: 60,
    borderRadius: 14,
    overflow: 'hidden',
    ...SHADOWS.cta,
  },
  joinGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinText: {
    color: COLORS.onPrimary,
    fontFamily: FONTS.heading,
    fontSize: 18,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.error + '40',
  },
  deleteBtnText: {
    color: COLORS.error,
    fontFamily: FONTS.heading,
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    ...SHADOWS.cta,
  },
  modalIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: FONTS.headingBlack,
    color: COLORS.onSurface,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 15,
    fontFamily: FONTS.bodyRegular,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurface,
  },
  modalConfirmBtn: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalConfirmGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontSize: 16,
    fontFamily: FONTS.bodyBold,
    color: '#fff',
  },
  pScroll: { paddingHorizontal: 20, gap: 16, marginTop: 4 },
  pCard: { width: 80, alignItems: 'center', gap: 6 },
  pAvatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.surfaceContainerHigh },
  pName: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.onSurface, textAlign: 'center' },
  pSkillBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: COLORS.surfaceContainerHighest },
  pSkillText: { fontFamily: FONTS.bodyBold, fontSize: 8, color: COLORS.outline },
  voteBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: `${COLORS.primary}10`, borderWidth: 1, borderColor: `${COLORS.primary}30` },
  voteText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.primary },
  weatherBadge: { position: 'absolute', left: 16, top: 16, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.9)', ...SHADOWS.ambient },
  weatherText: { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.onSurface },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#eaf0f5' },
  levelBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.onSurface, letterSpacing: 0.5 },
  creatorBtns: { flex: 1, flexDirection: 'row', gap: 10 },
  editBtn: { flex: 1, height: 54, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  editBtnText: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.primary },
  deleteBtn: { flex: 1, height: 54, borderRadius: 14, backgroundColor: '#ef4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, ...SHADOWS.cta },
  deleteBtnText: { fontFamily: FONTS.bodyBold, fontSize: 15, color: '#fff' },
  editModalContainer: { flex: 1, backgroundColor: '#fff' },
  editModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  editModalClose: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.surfaceContainerLow, alignItems: 'center', justifyContent: 'center' },
  editModalTitle: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.onSurface },
  editModalSave: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, backgroundColor: COLORS.primary },
  editModalSaveText: { fontFamily: FONTS.bodyBold, color: '#fff', fontSize: 14 },
  editScroll: { flex: 1 },
  editFieldLabel: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.secondary, letterSpacing: 1, marginBottom: 8 },
  editFieldInput: { height: 50, borderRadius: 12, backgroundColor: COLORS.surfaceContainerLowest, borderWidth: 1, borderColor: '#e8eef3', paddingHorizontal: 16, color: COLORS.onSurface, fontFamily: FONTS.body, fontSize: 15 },

  playerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  playerModalCard: { width: '82%', backgroundColor: '#fff', borderRadius: 28, padding: 28, alignItems: 'center', ...SHADOWS.cta },
  playerModalAvatar: { width: 84, height: 84, borderRadius: 42, marginBottom: 14, backgroundColor: COLORS.surfaceContainerLow },
  playerModalName: { fontFamily: FONTS.headingBlack, fontSize: 20, color: COLORS.onSurface, marginBottom: 12 },
  playerModalBadges: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap', justifyContent: 'center' },
  playerModalSkills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 },
  playerModalSkillChip: { backgroundColor: COLORS.surfaceContainerLow, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  playerModalSkillText: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.onSurface },
  playerModalClose: { backgroundColor: COLORS.primary, borderRadius: 16, paddingHorizontal: 32, paddingVertical: 12 },
  playerModalCloseText: { fontFamily: FONTS.bodyBold, color: '#fff', fontSize: 14 },
})
