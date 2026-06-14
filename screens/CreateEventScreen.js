import React, { useEffect, useState } from 'react'
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Modal, Keyboard, Dimensions } from 'react-native'
import * as Location from 'expo-location'
import * as ImagePicker from 'expo-image-picker'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import MapView, { Marker } from 'react-native-maps'
import Header from '../components/Header'
import { COLORS, FONTS, SHADOWS, imageForSport, iconForSport } from '../styles/theme'
import { findKnownLocation, parseLatLngText } from '../lib/location'
import { uploadToImgBB } from '../lib/imgbb'
import { useLanguage } from '../contexts/LanguageContext'
import { useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'


const SPORT_OPTIONS = [
  { key: 'running', value: 'Running' },
  { key: 'football', value: 'Football' },
  { key: 'basketball', value: 'Basketball' },
  { key: 'volleyball', value: 'Volleyball' },
  { key: 'tennis', value: 'Tennis' },
  { key: 'cycling', value: 'Cycling' }
]

const { width } = Dimensions.get('window')

import { useAuth } from '../contexts/AuthContext'

export default function CreateEventScreen({ navigation }) {
  const { currentUser } = useAuth()
  const { t } = useLanguage()
  const insets = useSafeAreaInsets()
  const createEventMutation = useMutation(api.events.createEvent)
  
  const [title, setTitle] = useState('')
  const [sportKey, setSportKey] = useState('running')
  const [sportOpen, setSportOpen] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [maxPlayers, setMaxPlayers] = useState('12')
  const [description, setDescription] = useState('')
  const [selectedImageUri, setSelectedImageUri] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [datePickerValue, setDatePickerValue] = useState(new Date())
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [pendingDate, setPendingDate] = useState(new Date())
  
  
  const [showTimePicker, setShowTimePicker] = useState(false)
  const [pendingHour, setPendingHour] = useState(7)
  const [pendingMinute, setPendingMinute] = useState(0)
  const [pendingMeridiem, setPendingMeridiem] = useState('PM')

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    confirmText: '',
    type: 'info',
    onConfirm: null,
  })
  
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [showPlayerPicker, setShowPlayerPicker] = useState(false)
  const [pendingPlayers, setPendingPlayers] = useState(12)
  const [requiredLevel, setRequiredLevel] = useState('Intermediate')

  const [showMapPicker, setShowMapPicker] = useState(false)
  const [mapPickerCoord, setMapPickerCoord] = useState(null)
  const [mapPickerRegion, setMapPickerRegion] = useState(null)

  const MONTH_NAMES = t('calendar.months', { returnObjects: true })
  const WEEK_DAYS = t('calendar.weekdays', { returnObjects: true })

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardVisible(true)
      setKeyboardHeight(event?.endCoordinates?.height || 0)
    })

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false)
      setKeyboardHeight(0)
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const formatDate = (value) => {
    const mm = String(value.getMonth() + 1).padStart(2, '0')
    const dd = String(value.getDate()).padStart(2, '0')
    const yyyy = value.getFullYear()
    return `${mm}/${dd}/${yyyy}`
  }

  const openDatePicker = () => {
    setPendingDate(datePickerValue)
    setCalendarMonth(new Date(datePickerValue.getFullYear(), datePickerValue.getMonth(), 1))
    setShowDatePicker(true)
  }

  const shiftCalendarMonth = (delta) => {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))
  }

  const buildCalendarDays = () => {
    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const firstWeekDay = firstDay.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const days = []
    for (let i = 0; i < firstWeekDay; i += 1) days.push(null)
    for (let d = 1; d <= daysInMonth; d += 1) days.push(new Date(year, month, d))
    while (days.length % 7 !== 0) days.push(null)
    return days
  }

  const selectDay = (day) => {
    if (!day) return
    setPendingDate(day)
  }

  const closeDatePicker = () => setShowDatePicker(false)

  const applySelectedDate = () => {
    setDatePickerValue(pendingDate)
    setDate(formatDate(pendingDate))
    setShowDatePicker(false)
    setTimeout(() => openTimePicker(), 300)
  }

  const isSameDay = (a, b) => {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  }

  const formatTime = (hour, minute, meridiem) => {
    const hh = String(hour).padStart(2, '0')
    const mm = String(minute).padStart(2, '0')
    return `${hh}:${mm} ${meridiem}`
  }

  const openTimePicker = () => {
    const raw = String(time || '').trim().toUpperCase()
    const match = raw.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/)

    if (match) {
      setPendingHour(Math.min(12, Math.max(1, Number(match[1]) || 7)))
      setPendingMinute(Math.min(59, Math.max(0, Number(match[2]) || 0)))
      setPendingMeridiem(match[3])
    }

    setShowTimePicker(true)
  }

  const stepHour = (delta) => {
    setPendingHour((prev) => {
      const next = prev + delta
      if (next < 1) return 12
      if (next > 12) return 1
      return next
    })
  }

  const stepMinute = (delta) => {
    setPendingMinute((prev) => {
      const next = prev + delta
      if (next < 0) return 55
      if (next > 59) return 0
      return next
    })
  }

  const closeTimePicker = () => setShowTimePicker(false)

  const applySelectedTime = () => {
    setTime(formatTime(pendingHour, pendingMinute, pendingMeridiem))
    setShowTimePicker(false)
  }

  const openPlayerPicker = () => {
    setPendingPlayers(Number(maxPlayers) || 12)
    setShowPlayerPicker(true)
  }

  const stepPlayers = (delta) => {
    setPendingPlayers(prev => {
      const next = prev + delta
      return Math.min(60, Math.max(2, next))
    })
  }

  const applySelectedPlayers = () => {
    setMaxPlayers(String(pendingPlayers))
    setShowPlayerPicker(false)
  }

  const pickEventImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (permission.status !== 'granted') return

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      })

      if (result.canceled || !result.assets?.length) return
      setSelectedImageUri(result.assets[0].uri || '')
    } catch (_error) {
    }
  }

  const resolveCoordinates = async (locationText) => {
    const parsed = parseLatLngText(locationText)
    if (parsed) return parsed

    const known = findKnownLocation(locationText)
    if (known) return known

    try {
      const geocoded = await Location.geocodeAsync(locationText)
      if (geocoded?.length) {
        return {
          latitude: geocoded[0].latitude,
          longitude: geocoded[0].longitude,
        }
      }
    } catch (error) {}

    return null
  }

  const useCurrentLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') return

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }
      const reverse = await Location.reverseGeocodeAsync(coords)
      const place = reverse?.[0]
      const label = [place?.name, place?.city || place?.district || place?.region].filter(Boolean).join(', ')
      const latStr = (coords.latitude != null) ? coords.latitude.toFixed(5) : '0.00000'
      const lngStr = (coords.longitude != null) ? coords.longitude.toFixed(5) : '0.00000'
      setLocation(label || `${latStr}, ${lngStr}`)
    } catch (error) {}
  }

  const openMapPicker = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      let region = { latitude: 52.2297, longitude: 21.0122, latitudeDelta: 0.05, longitudeDelta: 0.05 }
      if (permission.status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        region = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }
      }
      setMapPickerRegion(region)
      setMapPickerCoord(null)
      setShowMapPicker(true)
    } catch {
      setMapPickerRegion({ latitude: 52.2297, longitude: 21.0122, latitudeDelta: 0.05, longitudeDelta: 0.05 })
      setMapPickerCoord(null)
      setShowMapPicker(true)
    }
  }

  const applyMapLocation = async () => {
    if (!mapPickerCoord) return
    try {
      const reverse = await Location.reverseGeocodeAsync(mapPickerCoord)
      const place = reverse?.[0]
      const label = [place?.name, place?.city || place?.district || place?.region].filter(Boolean).join(', ')
      setLocation(label || `${mapPickerCoord.latitude.toFixed(5)}, ${mapPickerCoord.longitude.toFixed(5)}`)
    } catch {
      setLocation(`${mapPickerCoord.latitude.toFixed(5)}, ${mapPickerCoord.longitude.toFixed(5)}`)
    }
    setShowMapPicker(false)
  }

  const handleCreate = async () => {
    if (isSubmitting) return

    const safeTitle = title.trim()
    const currentSportObj = SPORT_OPTIONS.find(s => s.key === sportKey)
    const safeSportValue = currentSportObj?.value || 'Running'
    const safeDate = date.trim()
    const safeTime = time.trim()
    const safeLocation = location.trim()
    const safeDescription = description.trim()
    const safeMaxPlayers = Number(maxPlayers)

    let errorMsg = ''
    if (!safeTitle) errorMsg = t('create.errorTitle') || 'Please enter an event title.'
    else if (!safeDate) errorMsg = t('create.errorDate') || 'Please select a date.'
    else if (!safeTime) errorMsg = t('create.errorTime') || 'Please select a time.'
    else if (!safeLocation) errorMsg = t('create.errorLocation') || 'Please enter or select a location.'
    else if (!safeMaxPlayers || safeMaxPlayers < 2) errorMsg = t('create.errorPlayers') || 'Please set a valid player limit (min 2).'

    if (errorMsg) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: errorMsg,
        confirmText: t('common.ok') || 'OK',
        type: 'error',
        onConfirm: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      })
      return
    }

    const isPastEvent = (dateStr) => {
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

    if (isPastEvent(safeDate)) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('create.pastDateError') || 'You cannot create an event in the past.',
        confirmText: t('common.ok') || 'OK',
        type: 'error',
        onConfirm: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      })
      return
    }

    const coords = await resolveCoordinates(safeLocation)
    if (!coords) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('create.locationNotFound') || 'Could not resolve location. Please enter a valid address.',
        confirmText: t('common.ok') || 'OK',
        type: 'error',
        onConfirm: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      })
      return
    }



    const ev = {
      title: safeTitle,
      sport: safeSportValue,
      date: safeDate,
      time: safeTime,
      location: safeLocation,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
      maxPlayers: safeMaxPlayers,
      description: safeDescription,
      creatorId: currentUser?.userId || 'user_anon',
      requiredSkillLevel: requiredLevel,
    }
    
    try {
      setIsSubmitting(true)
      if (selectedImageUri) {
        try {
          ev.imageUrl = await uploadToImgBB(selectedImageUri)
        } catch {
          ev.imageUrl = imageForSport(safeSportValue)
        }
      } else {
        ev.imageUrl = imageForSport(safeSportValue)
      }
      
      await createEventMutation(ev)
      setIsSubmitting(false)

      setAlertConfig({
        visible: true,
        title: t('create.title'),
        message: t('create.createSuccess') || 'Event created successfully!',
        confirmText: t('common.ok') || 'OK',
        type: 'success',
        onConfirm: () => {
          setAlertConfig(prev => ({ ...prev, visible: false }))
          navigation.reset({ index: 0, routes: [{ name: 'Main' }] })
        },
      })
      return
    } catch (e) {
      console.warn(e)
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('create.createError') || 'Unable to create event. Please try again.',
        confirmText: t('common.ok') || 'OK',
        type: 'error',
        onConfirm: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const currentSport = SPORT_OPTIONS.find(s => s.key === sportKey)?.value || 'Running'
  const displayImageUri = selectedImageUri || imageForSport(currentSport)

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
            <View style={[styles.modalIconBox, { backgroundColor: alertConfig.type === 'error' ? '#fee2e2' : '#d1fae5' }]}>
              <MaterialCommunityIcons
                name={alertConfig.type === 'error' ? 'alert-circle-outline' : 'check-circle-outline'}
                size={32}
                color={alertConfig.type === 'error' ? COLORS.error : COLORS.primary}
              />
            </View>
            <Text style={styles.modalTitle}>{alertConfig.title}</Text>
            <Text style={styles.modalMessage}>{alertConfig.message}</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={() => {
                const cb = alertConfig.onConfirm
                setAlertConfig(prev => ({ ...prev, visible: false }))
                if (cb) cb()
              }}>
                <Text style={styles.modalConfirmText}>{alertConfig.confirmText}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Header
        user={currentUser}
        showBrand={true}
        onRightPress={openMapPicker}
        rightIcon="map-search-outline"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: (keyboardVisible ? Math.max(0, keyboardHeight - insets.bottom) : 0) + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={['#dbffe3', '#eef7ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <Text style={styles.kicker}>{t('create.newSession')}</Text>
          <Text style={styles.heading}>{t('create.curate')}</Text>
          <Text style={styles.descriptionLead}>{t('create.define')}</Text>
        </LinearGradient>

        <Text style={styles.label}>{t('create.eventTitle')}</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder={t('create.titlePlaceholder')}
          placeholderTextColor="#6b7280"
        />

        <Text style={styles.label}>{t('create.eventImage')}</Text>
        <TouchableOpacity style={styles.imagePickerBtn} onPress={pickEventImage} activeOpacity={0.9}>
          <MaterialCommunityIcons name="image-plus" size={20} color={COLORS.primary} />
          <Text style={styles.imagePickerText}>{selectedImageUri ? t('create.changeImage') : t('create.selectImage')}</Text>
        </TouchableOpacity>

        {}
        <View style={styles.previewWrap}>
          <Image source={{ uri: displayImageUri }} style={styles.previewImage} />
          {!selectedImageUri && (
            <View style={styles.defaultBadge}>
              <Text style={styles.defaultBadgeText}>DEFAULT ASSET</Text>
            </View>
          )}
        </View>

        <Text style={styles.label}>{t('create.sportType')}</Text>
        <View>
          <TouchableOpacity style={styles.dropdownWrap} onPress={() => setSportOpen((prev) => !prev)} activeOpacity={0.9}>
            <Text style={styles.dropdownValue}>{t(`categories.${sportKey}`)}</Text>
            <MaterialCommunityIcons name={sportOpen ? 'chevron-up' : 'chevron-down'} size={24} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>

          {sportOpen && (
            <View style={styles.dropdownMenu}>
              {SPORT_OPTIONS.map((item) => {
                const selected = item.key === sportKey
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.dropdownItem, selected && styles.dropdownItemSelected]}
                    onPress={() => {
                      setSportKey(item.key)
                      setSportOpen(false)
                    }}
                    activeOpacity={0.85}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <MaterialCommunityIcons name={iconForSport(item.key)} size={20} color={selected ? COLORS.primary : COLORS.onSurfaceVariant} />
                      <Text style={[styles.dropdownItemText, selected && styles.dropdownItemTextSelected]}>{t(`categories.${item.key}`)}</Text>
                    </View>
                    {selected ? <MaterialCommunityIcons name="check" size={18} color={COLORS.primary} /> : null}
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>

        <Text style={styles.label}>{t('create.playerLimit')}</Text>
        <TouchableOpacity style={styles.dropdownWrap} onPress={openPlayerPicker} activeOpacity={0.9}>
          <Text style={styles.dropdownValue}>{maxPlayers}</Text>
          <MaterialCommunityIcons name="account-group-outline" size={22} color={COLORS.onSurfaceVariant} />
        </TouchableOpacity>

        <Text style={styles.label}>{t('profile.skillLevels') || 'REQUIRED SKILL LEVEL'}</Text>
        <View style={styles.levelSelector}>
          {['Beginner', 'Intermediate', 'Pro'].map((lvl) => (
            <TouchableOpacity 
              key={lvl} 
              style={[styles.levelBtn, requiredLevel === lvl && styles.levelBtnActive]}
              onPress={() => setRequiredLevel(lvl)}
            >
              <Text style={[styles.levelBtnText, requiredLevel === lvl && styles.levelBtnTextActive]}>{lvl.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.scheduleCard}>
          <View style={styles.scheduleHeader}>
            <View style={styles.scheduleIcon}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={COLORS.onPrimary} />
            </View>
            <Text style={styles.scheduleTitle}>{t('create.timeSchedule')}</Text>
          </View>

          <Text style={styles.miniLabel}>{t('create.date')}</Text>
          <View style={styles.scheduleInputWrap}>
            <TouchableOpacity style={styles.dateTrigger} onPress={openDatePicker} activeOpacity={0.8}>
              <Text style={[styles.dateValueText, !date && styles.datePlaceholder]}>{date || 'mm/dd/yyyy'}</Text>
            </TouchableOpacity>
            <MaterialCommunityIcons name="calendar-blank-outline" size={18} color="#111827" />
          </View>

          <Text style={styles.miniLabel}>{t('create.time')}</Text>
          <View style={styles.scheduleInputWrap}>
            <TouchableOpacity style={styles.dateTrigger} onPress={openTimePicker} activeOpacity={0.8}>
              <Text style={[styles.dateValueText, !time && styles.datePlaceholder, time && styles.timeValueText]}>{time || '--:-- --'}</Text>
            </TouchableOpacity>
            <MaterialCommunityIcons name="clock-time-eight-outline" size={18} color="#111827" />
          </View>
        </View>

        <Text style={styles.label}>{t('create.location')}</Text>
        <View style={styles.locationWrap}>
          <MaterialCommunityIcons name="map-marker" size={20} color={COLORS.primary} />
          <TextInput
            style={styles.locationInput}
            value={location}
            onChangeText={setLocation}
            placeholder={t('create.locationPlaceholder')}
            placeholderTextColor="#4b5563"
          />
        </View>

        <View style={styles.mapPreview}>
          <Image source={{ uri: displayImageUri }} style={styles.mapImage} />
          <View style={styles.mapOverlay}>
            <TouchableOpacity style={styles.mapCta} onPress={useCurrentLocation}>
              <MaterialCommunityIcons name="compass-outline" size={14} color={COLORS.primary} />
              <Text style={styles.mapCtaText}>{t('create.useCurrentLocation')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.mapCta, { marginTop: 10 }]} onPress={openMapPicker}>
              <MaterialCommunityIcons name="map-search-outline" size={14} color={COLORS.primary} />
              <Text style={styles.mapCtaText}>{t('create.selectFromMap') || 'SELECT ON MAP'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.label}>{t('create.description')}</Text>
        <TextInput
          style={styles.textArea}
          value={description}
          onChangeText={setDescription}
          placeholder={t('create.descPlaceholder')}
          placeholderTextColor="#6b7280"
          multiline
        />

        <TouchableOpacity style={styles.createBtn} onPress={handleCreate} activeOpacity={0.95} disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <>
              <Text style={styles.createBtnText}>{t('create.submit')}</Text>
              <MaterialCommunityIcons name="flash" size={19} color={COLORS.onPrimary} />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footerText}>{t('create.footer')}</Text>
      </ScrollView>

      {}
      <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={closeDatePicker}>
        <View style={styles.dateModalOverlay}>
          <View style={styles.dateModalCard}>
            <View style={styles.dateModalHeader}>
              <Text style={styles.dateModalTitle}>{t('create.selectDate')}</Text>
              <TouchableOpacity style={styles.dateModalCloseBtn} onPress={closeDatePicker}>
                <MaterialCommunityIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthRow}>
              <TouchableOpacity style={styles.monthArrowBtn} onPress={() => shiftCalendarMonth(-1)}>
                <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.onSurface} />
              </TouchableOpacity>
              <Text style={styles.monthLabel}>{`${MONTH_NAMES[calendarMonth.getMonth()]} ${calendarMonth.getFullYear()}`}</Text>
              <TouchableOpacity style={styles.monthArrowBtn} onPress={() => shiftCalendarMonth(1)}>
                <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.onSurface} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekdayRow}>
              {WEEK_DAYS.map((wd) => <Text key={wd} style={styles.weekdayText}>{wd}</Text>)}
            </View>

            <View style={styles.calendarGrid}>
              {buildCalendarDays().map((day, idx) => {
                const selected = day ? isSameDay(day, pendingDate) : false
                return (
                  <TouchableOpacity
                    key={`${idx}-${day ? day.toISOString() : 'blank'}`}
                    style={[styles.dayCell, selected && styles.dayCellSelected, !day && styles.dayCellBlank]}
                    onPress={() => selectDay(day)}
                    disabled={!day}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{day ? day.getDate() : ''}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <View style={styles.dateModalActions}>
              <TouchableOpacity style={styles.modalSecondaryBtn} onPress={closeDatePicker}>
                <Text style={styles.modalSecondaryText}>{t('common.close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={applySelectedDate}>
                <Text style={styles.modalPrimaryText}>{t('common.apply')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {}
      <Modal visible={showTimePicker} transparent animationType="fade" onRequestClose={closeTimePicker}>
        <View style={styles.dateModalOverlay}>
          <View style={styles.dateModalCard}>
            <View style={styles.dateModalHeader}>
              <Text style={styles.dateModalTitle}>{t('create.selectTime')}</Text>
              <TouchableOpacity style={styles.dateModalCloseBtn} onPress={closeTimePicker}>
                <MaterialCommunityIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <View style={styles.timePickerContainer}>
              <View style={styles.timeColumn}>
                <TouchableOpacity style={styles.timeArrow} onPress={() => stepHour(1)}>
                  <MaterialCommunityIcons name="chevron-up" size={24} color={COLORS.primary} />
                </TouchableOpacity>
                <View style={[styles.timeBox, styles.timeBoxActive]}>
                  <Text style={[styles.timeBoxText, styles.timeBoxTextActive]}>{String(pendingHour).padStart(2, '0')}</Text>
                </View>
                <TouchableOpacity style={styles.timeArrow} onPress={() => stepHour(-1)}>
                  <MaterialCommunityIcons name="chevron-down" size={24} color={COLORS.primary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.timeColon}>:</Text>

              <View style={styles.timeColumn}>
                <TouchableOpacity style={styles.timeArrow} onPress={() => stepMinute(5)}>
                  <MaterialCommunityIcons name="chevron-up" size={24} color={COLORS.primary} />
                </TouchableOpacity>
                <View style={[styles.timeBox, styles.timeBoxActive]}>
                  <Text style={[styles.timeBoxText, styles.timeBoxTextActive]}>{String(pendingMinute).padStart(2, '0')}</Text>
                </View>
                <TouchableOpacity style={styles.timeArrow} onPress={() => stepMinute(-5)}>
                  <MaterialCommunityIcons name="chevron-down" size={24} color={COLORS.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.meridiemColumn}>
                <TouchableOpacity 
                  style={[styles.meridiemBtn, pendingMeridiem === 'AM' && styles.meridiemBtnActive]} 
                  onPress={() => setPendingMeridiem('AM')}
                >
                  <Text style={[styles.meridiemText, pendingMeridiem === 'AM' && styles.meridiemTextActive]}>AM</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.meridiemBtn, pendingMeridiem === 'PM' && styles.meridiemBtnActive]} 
                  onPress={() => setPendingMeridiem('PM')}
                >
                  <Text style={[styles.meridiemText, pendingMeridiem === 'PM' && styles.meridiemTextActive]}>PM</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.dateModalActions}>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={applySelectedTime}>
                <Text style={styles.modalPrimaryText}>{t('common.apply')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {}
      <Modal visible={showMapPicker} animationType="slide" onRequestClose={() => setShowMapPicker(false)}>
        <View style={styles.mapPickerContainer}>
          <View style={[styles.mapPickerHeader, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity onPress={() => setShowMapPicker(false)} style={styles.mapPickerBtn}>
              <MaterialCommunityIcons name="close" size={22} color={COLORS.onSurface} />
            </TouchableOpacity>
            <Text style={styles.mapPickerTitle}>{t('create.selectFromMap') || 'Select Location'}</Text>
            <TouchableOpacity
              onPress={applyMapLocation}
              style={[styles.mapPickerConfirmBtn, !mapPickerCoord && styles.mapPickerConfirmDisabled]}
              disabled={!mapPickerCoord}
            >
              <Text style={styles.mapPickerConfirmText}>{t('common.apply')}</Text>
            </TouchableOpacity>
          </View>

          {!mapPickerCoord && (
            <View style={styles.mapHintBanner}>
              <MaterialCommunityIcons name="gesture-tap" size={16} color={COLORS.primary} />
              <Text style={styles.mapHintText}>{t('create.mapHint') || 'Tap on map to drop a pin'}</Text>
            </View>
          )}

          {mapPickerRegion && (
            <MapView
              style={styles.mapPickerMap}
              initialRegion={mapPickerRegion}
              onPress={(e) => setMapPickerCoord(e.nativeEvent.coordinate)}
            >
              {mapPickerCoord && (
                <Marker coordinate={mapPickerCoord} pinColor={COLORS.primary} />
              )}
            </MapView>
          )}
        </View>
      </Modal>

      {}
      <Modal visible={showPlayerPicker} transparent animationType="fade" onRequestClose={() => setShowPlayerPicker(false)}>
        <View style={styles.dateModalOverlay}>
          <View style={styles.dateModalCard}>
            <View style={styles.dateModalHeader}>
              <Text style={styles.dateModalTitle}>{t('create.playerLimit')}</Text>
              <TouchableOpacity style={styles.dateModalCloseBtn} onPress={() => setShowPlayerPicker(false)}>
                <MaterialCommunityIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <View style={styles.playerPickerMain}>
              <TouchableOpacity style={styles.stepperBtn} onPress={() => stepPlayers(-1)}>
                <MaterialCommunityIcons name="minus" size={24} color={COLORS.primary} />
              </TouchableOpacity>
              
              <View style={styles.playerCountDisplay}>
                <Text style={styles.playerCountText}>{pendingPlayers}</Text>
                <Text style={styles.playerCountSub}>{t('common.players') || 'Players'}</Text>
              </View>

              <TouchableOpacity style={styles.stepperBtn} onPress={() => stepPlayers(1)}>
                <MaterialCommunityIcons name="plus" size={24} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.quickSelectRow}>
              {[10, 12, 14, 22].map(num => (
                <TouchableOpacity 
                  key={num} 
                  style={[styles.quickBtn, pendingPlayers === num && styles.quickBtnActive]}
                  onPress={() => setPendingPlayers(num)}
                >
                  <Text style={[styles.quickBtnText, pendingPlayers === num && styles.quickBtnTextActive]}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dateModalActions}>
              <TouchableOpacity style={styles.modalSecondaryBtn} onPress={() => setShowPlayerPicker(false)}>
                <Text style={styles.modalSecondaryText}>{t('common.close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={applySelectedPlayers}>
                <Text style={styles.modalPrimaryText}>{t('common.apply')}</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  heroBanner: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
    ...SHADOWS.ambient,
  },
  kicker: {
    color: COLORS.primary,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    letterSpacing: 2.2,
  },
  heading: {
    marginTop: 8,
    color: COLORS.onSurface,
    fontFamily: FONTS.heading,
    fontSize: 21,
  },
  descriptionLead: {
    marginTop: 8,
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.bodyRegular,
    fontSize: 15,
    lineHeight: 24,
  },
  label: {
    marginTop: 18,
    marginBottom: 9,
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.body,
    fontSize: 13,
    letterSpacing: 1.6,
  },
  input: {
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    paddingHorizontal: 16,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  imagePickerBtn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  imagePickerText: {
    color: COLORS.onSurface,
    fontFamily: FONTS.bodyBold,
    letterSpacing: 0.5,
  },
  previewWrap: {
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLow,
    ...SHADOWS.ambient,
  },
  previewImage: {
    width: '100%',
    height: 180,
  },
  defaultBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,106,45,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  defaultBadgeText: {
    color: '#fff',
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  dropdownWrap: {
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownValue: {
    flex: 1,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 16,
  },
  dropdownMenu: {
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainerHigh,
    overflow: 'hidden',
    zIndex: 10,
  },
  dropdownItem: {
    minHeight: 46,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownItemSelected: {
    backgroundColor: '#ecfdf3',
  },
  dropdownItemText: {
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  dropdownItemTextSelected: {
    color: COLORS.primary,
    fontFamily: FONTS.bodyBold,
  },
  scheduleCard: {
    marginTop: 24,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceContainerHigh,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  scheduleIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  scheduleTitle: {
    color: '#111827',
    fontFamily: FONTS.heading,
    fontSize: 16,
  },
  miniLabel: {
    marginTop: 10,
    marginBottom: 7,
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  scheduleInputWrap: {
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLowest,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTrigger: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  dateValueText: {
    color: '#111827',
    fontFamily: FONTS.body,
    fontSize: 16,
  },
  timeValueText: {
    color: '#111827',
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
  },
  datePlaceholder: {
    color: '#6b7280',
  },
  locationWrap: {
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationInput: {
    flex: 1,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  mapPreview: {
    marginTop: 12,
    height: 180,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLow,
    ...SHADOWS.ambient,
  },
  mapImage: {
    flex: 1,
    opacity: 0.6,
  },
  mapOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCta: {
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surfaceContainerLowest,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
    ...SHADOWS.cta,
  },
  mapCtaText: {
    color: COLORS.primary,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    letterSpacing: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.onSurface,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalMessage: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  modalConfirmBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  modalConfirmText: {
    color: '#ffffff',
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
  },
  textArea: {
    minHeight: 120,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  createBtn: {
    marginTop: 32,
    height: 64,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...SHADOWS.cta,
  },
  createBtnText: {
    color: COLORS.onPrimary,
    fontFamily: FONTS.heading,
    fontSize: 18,
  },
  footerText: {
    marginTop: 20,
    textAlign: 'center',
    color: COLORS.onSurfaceVariant,
    fontFamily: FONTS.bodyRegular,
    fontSize: 10,
    letterSpacing: 1,
  },
  dateModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateModalCard: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
  },
  dateModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateModalTitle: {
    fontFamily: FONTS.heading,
    color: COLORS.onSurface,
    fontSize: 18,
  },
  dateModalCloseBtn: {
    padding: 4,
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthArrowBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  monthLabel: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurface,
    fontSize: 15,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  weekdayText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.outline,
    fontSize: 11,
    width: 40,
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: (width * 0.9 - 40) / 7,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  dayCellSelected: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
  },
  dayCellBlank: {
    opacity: 0,
  },
  dayText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  dayTextSelected: {
    color: '#fff',
    fontFamily: FONTS.bodyBold,
  },
  dateModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 24,
  },
  modalSecondaryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  modalSecondaryText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurfaceVariant,
    fontSize: 14,
  },
  modalPrimaryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#005d26',
  },
  modalPrimaryText: {
    fontFamily: FONTS.bodyBold,
    color: '#ffffff',
    fontSize: 14,
  },
  timeBoxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timeBoxTextActive: {
    color: COLORS.onPrimary,
  },
  dropdownInput: {
    flex: 1,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 16,
  },
  timePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  timeColumn: {
    alignItems: 'center',
    gap: 8,
  },
  timeArrow: {
    padding: 8,
  },
  timeBox: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#eaf0f5',
  },
  timeBoxText: {
    fontFamily: FONTS.heading,
    fontSize: 24,
    color: COLORS.onSurface,
  },
  timeColon: {
    fontFamily: FONTS.heading,
    fontSize: 24,
    color: COLORS.outline,
    marginTop: -4,
  },
  meridiemColumn: {
    marginLeft: 15,
    gap: 10,
  },
  meridiemBtn: {
    width: 50,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.surfaceContainerLow,
  },
  meridiemBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  meridiemText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  meridiemTextActive: {
    color: '#ffffff',
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
  },
  playerPickerMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 30,
    paddingVertical: 20,
  },
  stepperBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#eaf0f5',
    ...SHADOWS.ambient,
  },
  playerCountDisplay: {
    alignItems: 'center',
  },
  playerCountText: {
    fontFamily: FONTS.heading,
    fontSize: 48,
    color: COLORS.primary,
  },
  playerCountSub: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    letterSpacing: 1,
    marginTop: -5,
  },
  quickSelectRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
    marginBottom: 10,
  },
  quickBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
  },
  quickBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickBtnText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.onSurface,
    fontSize: 14,
  },
  quickBtnTextActive: {
    color: '#fff',
  },
  mapPickerContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#fff',
  },
  mapPickerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPickerTitle: {
    fontFamily: FONTS.heading,
    fontSize: 17,
    color: COLORS.onSurface,
  },
  mapPickerConfirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  mapPickerConfirmDisabled: {
    opacity: 0.35,
  },
  mapPickerConfirmText: {
    fontFamily: FONTS.bodyBold,
    color: '#fff',
    fontSize: 14,
  },
  mapHintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#dcfce7',
  },
  mapHintText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.primary,
  },
  mapPickerMap: {
    flex: 1,
  },
  levelSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  levelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#e8eef3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    ...SHADOWS.cta,
  },
  levelBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    letterSpacing: 0.5,
  },
  levelBtnTextActive: {
    color: '#fff',
  },
})
