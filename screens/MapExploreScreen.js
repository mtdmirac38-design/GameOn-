import React, { useEffect, useState, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Image,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native'
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps'
import * as Location from 'expo-location'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { COLORS, FONTS, SHADOWS, imageForSport, iconForSport } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'


import { useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import EventFilter from '../components/EventFilter'

const { width } = Dimensions.get('window')


export default function MapExploreScreen({ navigation }) {
  const { t } = useLanguage()
  const insets = useSafeAreaInsets()
  const mapRef = useRef(null)
  
  
  const slideAnim = useRef(new Animated.Value(400)).current
  
  
  const [userLocation, setUserLocation] = useState(null)
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [selectedSport, setSelectedSport] = useState('all')

  
  const rawEvents = useQuery(api.events.getEvents)
  const allEvents = rawEvents || []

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
  
  const events = (allEvents || []).filter(e => {
    if (isPastEvent(e.date)) return false
    if (selectedSport === 'all') return true
    return String(e.sport).toLowerCase().includes(selectedSport.toLowerCase())
  })

  const selectedEvent = (events || []).find(e => e._id === selectedEventId)

  useEffect(() => {
    let mounted = true
    const initLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync()
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
          if (mounted) {
            setUserLocation({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            })
          }
        }
      } catch (err) {
        console.warn('Konum alınamadı:', err)
      }
    }
    initLocation()
    return () => { mounted = false }
  }, [])

  
  useEffect(() => {
    if (selectedEventId) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start()
    } else {
      Animated.timing(slideAnim, {
        toValue: 400,
        duration: 250,
        useNativeDriver: true,
      }).start()
    }
  }, [selectedEventId])

  const handleMarkerPress = (event) => {
    
    setSelectedEventId(event._id)
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: (event.latitude || 0) - 0.003, 
        longitude: event.longitude || 0,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }, 500)
    }
  }

  const handleLocateMe = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion(userLocation, 500)
    }
  }

  
  if (rawEvents === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>{t('map.searching')}</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={userLocation || {
          latitude: 52.2297, longitude: 21.0122, latitudeDelta: 0.1, longitudeDelta: 0.1, 
        }}
        showsUserLocation={true}
        showsMyLocationButton={false}
        provider={PROVIDER_DEFAULT}
        onPress={() => setSelectedEventId(null)} 
      >
        {(events || []).map((event) => {
          const lat = Number(event.latitude)
          const lng = Number(event.longitude)
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

          const isActive = selectedEventId === event._id

          return (
            <Marker
              key={String(event._id)}
              coordinate={{ latitude: lat, longitude: lng }}
              onPress={(e) => {
                e.stopPropagation() 
                handleMarkerPress(event)
              }}
              tracksViewChanges={false} 
            >
              {}
              <View style={[styles.markerWrap, isActive && styles.markerActive]}>
                <MaterialCommunityIcons 
                  name={iconForSport(event.sport)} 
                  size={20} 
                  color={isActive ? '#fff' : COLORS.primary} 
                />
              </View>
            </Marker>
          )
        })}
      </MapView>

      {}
      <View style={[styles.floatHeader, { top: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={COLORS.onSurface} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>{t('map.title')}</Text>
        </View>
      </View>

      <View style={[styles.filterWrapper, { top: insets.top + 70 }]}>
        <EventFilter 
          selectedSport={selectedSport} 
          onSelectSport={(key) => setSelectedSport(key)} 
        />
      </View>

      {}
      <Animated.View 
        style={[
          styles.popupContainer, 
          { 
            bottom: Platform.OS === 'ios' ? insets.bottom + 20 : 30,
            transform: [{ translateY: slideAnim }] 
          }
        ]}
        pointerEvents="box-none" 
      >
        {selectedEvent && (
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.popupCard}
            onPress={() => navigation.navigate('EventDetail', { eventId: selectedEvent._id, event: selectedEvent })}
          >
            <TouchableOpacity style={styles.popupClose} onPress={(e) => { e.stopPropagation(); setSelectedEventId(null) }} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
              <MaterialCommunityIcons name="close" size={16} color={COLORS.onSurface} />
            </TouchableOpacity>
            {}
            <View style={styles.cardImageContainer}>
              <Image 
                source={{ uri: selectedEvent.imageUrl || imageForSport(selectedEvent.sport) }} 
                style={styles.popupImage} 
              />
              <View style={styles.sportBadge}>
                <MaterialCommunityIcons name={iconForSport(selectedEvent.sport)} size={12} color="#fff" />
                <Text style={styles.sportBadgeText}>{String(selectedEvent.sport).toUpperCase()}</Text>
              </View>
              {selectedEvent.requiredSkillLevel && (
                <View style={[styles.sportBadge, styles.levelBadge]}>
                  <Text style={styles.sportBadgeText}>{selectedEvent.requiredSkillLevel.toUpperCase()}</Text>
                </View>
              )}
            </View>

            {}
            <View style={styles.popupContent}>
              <Text style={styles.popupTitle} numberOfLines={1}>{selectedEvent.title}</Text>
              
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <MaterialCommunityIcons name="calendar-range" size={14} color={COLORS.primary} />
                  <Text style={styles.infoText}>{selectedEvent.date}</Text>
                </View>
                <View style={styles.infoItem}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color={COLORS.primary} />
                  <Text style={styles.infoText}>{selectedEvent.time}</Text>
                </View>
              </View>

              <View style={styles.locationRow}>
                <MaterialCommunityIcons name="map-marker-outline" size={14} color={COLORS.onSurfaceVariant} />
                <Text style={styles.locationText} numberOfLines={1}>{selectedEvent.location}</Text>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.playerStats}>
                  <View style={styles.playerCount}>
                    <MaterialCommunityIcons name="account-group" size={16} color={COLORS.onSurfaceVariant} />
                    <Text style={styles.playerText}>
                      {(selectedEvent.participants?.length || 0)}/{selectedEvent.maxPlayers || 0}
                    </Text>
                  </View>
                  <Text style={[
                    styles.spotsText, 
                    ((selectedEvent.maxPlayers || 0) - (selectedEvent.participants?.length || 0)) <= 0 && styles.fullText
                  ]}>
                    {((selectedEvent.maxPlayers || 0) - (selectedEvent.participants?.length || 0)) > 0 
                      ? `${(selectedEvent.maxPlayers || 0) - (selectedEvent.participants?.length || 0)} ${t('map.spotsLeft')}`
                      : t('common.full')}
                  </Text>
                </View>
                <View style={styles.goBtn}>
                  <Text style={styles.goBtnText}>{t('map.viewEvent')}</Text>
                  <MaterialCommunityIcons name="arrow-right" size={16} color="#fff" />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>

      {}
      <TouchableOpacity 
        style={[
          styles.locateBtn, 
          { bottom: selectedEventId ? 280 : (Platform.OS === 'ios' ? insets.bottom + 20 : 30) }
        ]}
        onPress={handleLocateMe}
      >
        <MaterialCommunityIcons name="crosshairs-gps" size={24} color={COLORS.onSurface} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  map: { width: '100%', height: '100%', zIndex: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 12, fontFamily: FONTS.body, color: COLORS.outline },
  
  floatHeader: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 100 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...SHADOWS.ambient },
  headerTitleBox: { flex: 1, height: 48, backgroundColor: '#fff', borderRadius: 24, justifyContent: 'center', paddingHorizontal: 20, ...SHADOWS.ambient },
  headerTitle: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.onSurface },
  filterWrapper: { position: 'absolute', left: 0, right: 0, zIndex: 100 },
  
  markerWrap: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', borderWidth: 3, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', ...SHADOWS.ambient },
  markerActive: { backgroundColor: COLORS.primary, borderColor: '#fff', transform: [{ scale: 1.2 }] },
  
  popupContainer: { position: 'absolute', left: 14, right: 14, zIndex: 999, elevation: 10 },
  popupCard: { backgroundColor: '#fff', borderRadius: 24, padding: 14, ...SHADOWS.cta, borderWidth: 1, borderColor: '#f0f0f0' },
  popupClose: { position: 'absolute', top: 12, right: 12, zIndex: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  cardImageContainer: { width: '100%', height: 120, borderRadius: 18, overflow: 'hidden', backgroundColor: COLORS.surfaceContainerLow, marginBottom: 12 },
  popupImage: { width: '100%', height: '100%' },
  sportBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  levelBadge: { left: undefined, right: 10, backgroundColor: COLORS.primary + 'CC' },
  sportBadgeText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 9, letterSpacing: 0.8 },
  popupContent: { flex: 1 },
  popupTitle: { fontFamily: FONTS.heading, fontSize: 19, color: COLORS.onSurface, marginBottom: 8 },
  infoRow: { flexDirection: 'row', gap: 16, marginBottom: 8 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.onSurfaceVariant },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  locationText: { fontFamily: FONTS.bodyRegular, fontSize: 13, color: '#6b7280', flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f5f5f5', paddingTop: 12 },
  playerStats: { flexDirection: 'column', gap: 2 },
  playerCount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  playerText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.onSurface },
  spotsText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.primary },
  fullText: { color: COLORS.error },
  goBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 6, ...SHADOWS.cta },
  goBtnText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 12 },
  
  locateBtn: { position: 'absolute', right: 16, width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', zIndex: 500, ...SHADOWS.ambient },
})