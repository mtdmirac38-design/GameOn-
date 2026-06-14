import React, { useEffect, useMemo, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import * as Location from 'expo-location'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import EventCard from '../components/EventCard'
import Header from '../components/Header'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'
import { withDistance } from '../lib/location'
import { useLanguage } from '../contexts/LanguageContext'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'
import EventFilter from '../components/EventFilter'

const CATEGORIES = [
  { key: 'nearby', value: 'Nearby' },
  { key: 'all', value: 'All Events' },
  { key: 'football', value: 'Football' },
  { key: 'basketball', value: 'Basketball' },
  { key: 'volleyball', value: 'Volleyball' }
]


const translateCity = (city, t) => {
  if (!city) return null
  const c = city.toLowerCase()
  
  if (c.includes('warsaw') || c.includes('warszawa') || c.includes('varşova')) {
    return t('cities.warsaw')
  }
  return city 
}

import { useAuth } from '../contexts/AuthContext'

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [userCoords, setUserCoords] = useState(null)
  const [userCity, setUserCity] = useState(t('common.loading'))
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    setTimeout(() => setRefreshing(false), 800)
  }
  
  
  const profile = useQuery(api.users.getUserProfile, { userId: currentUser?.userId || null })
  const remoteEvents = useQuery(api.events.getEvents) || []

  useEffect(() => {
    let mounted = true

    const resolveLocation = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync()
        if (permission.status !== 'granted') {
          if (mounted) setUserCity(t('home.nearYou'))
          return
        }

        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }

        if (mounted) setUserCoords(coords)

        const reverse = await Location.reverseGeocodeAsync(coords)
        const place = reverse?.[0]
        const rawCity = place?.city || place?.district || place?.subregion || place?.region
        const localizedCity = translateCity(rawCity, t) || t('home.nearYou')
        
        if (mounted) setUserCity(localizedCity)
      } catch (error) {
        if (mounted) setUserCity(t('home.nearYou'))
      }
    }

    resolveLocation()
    return () => {
      mounted = false
    }
  }, [t])

  const isPastEvent = (dateStr, timeStr) => {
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

  const events = useMemo(() => {
    const enriched = remoteEvents.map((item) => withDistance(item, userCoords))

    const filtered = enriched.filter((item) => {
      const isPast = isPastEvent(item.date, item.time)
      if (isPast) return false

      const passCategory =
        category === 'all' ||
        (category === 'nearby' ? Number.isFinite(item.distanceKm) && item.distanceKm <= 25 : String(item.sport).toLowerCase().includes(String(category).toLowerCase()))
      const q = query.trim().toLowerCase()
      const passSearch = !q || String(item.title).toLowerCase().includes(q) || String(item.location).toLowerCase().includes(q)
      return passCategory && passSearch
    })

    return filtered.sort((a, b) => {
      const aDistance = Number.isFinite(a.distanceKm) ? a.distanceKm : Number.POSITIVE_INFINITY
      const bDistance = Number.isFinite(b.distanceKm) ? b.distanceKm : Number.POSITIVE_INFINITY
      return aDistance - bDistance
    })
  }, [remoteEvents, query, category, userCoords])

  const joinMutation = useMutation(api.events.joinEvent)

  const handleJoin = async (eventId) => {
    const userId = currentUser?.userId
    if (!userId) {
      navigation.navigate('Login')
      return
    }
    try {
      await joinMutation({ eventId, userId })
    } catch (error) {
      console.warn('Error joining event:', error)
    }
  }

  // Memoize the header to prevent scroll reset on state changes
  const listHeader = useMemo(() => (
    <View style={styles.headerSection}>
      <LinearGradient
        colors={['#006a2d', '#004d20']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroBanner}
      >
        <View style={styles.heroContent}>
          <Text style={styles.heroGreeting}>{t('auth.welcome')}, {profile?.name || currentUser?.name || t('common.players')}! 👋</Text>
          <Text style={styles.heroTitle}>{t('home.heroTitle')}</Text>
          <Text style={styles.heroSubtitle}>{t('home.heroSubtitle')}</Text>
        </View>
        <MaterialCommunityIcons name="trophy-variant" size={80} color="rgba(255,255,255,0.15)" style={styles.heroBgIcon} />
      </LinearGradient>

      <View style={styles.floatingSearchWrap}>
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons name="magnify" size={22} color={COLORS.primary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('home.search')}
            value={query}
            onChangeText={setQuery}
            placeholderTextColor={COLORS.outline}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <MaterialCommunityIcons name="close-circle" size={18} color={COLORS.outline} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>{t('categories.all')}</Text>
        <EventFilter 
          selectedSport={category} 
          onSelectSport={(key) => setCategory(key)} 
        />
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>{t('home.happeningSoon')}</Text>
          <View style={styles.titleUnderline} />
        </View>
        <TouchableOpacity style={styles.seeAllBtn} onPress={() => setCategory('all')}>
          <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
          <MaterialCommunityIcons name="chevron-right" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
    </View>
  ), [t, profile, currentUser, query, category])

  return (
    <View style={styles.container}>
      {}
      <Header
        user={profile || currentUser}
        location={userCity}
        rightIcon="map-marker-radius-outline"
        onRightPress={() => navigation.navigate('MapExplore')}
      />

      <FlatList
        ListHeaderComponent={listHeader}
        data={events}
        keyExtractor={(item) => String(item._id)}
        contentContainerStyle={styles.listPadding}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => navigation.navigate('EventDetail', { eventId: item._id, event: item })}
            onJoin={() => handleJoin(item._id)}
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>{t('home.noEvents')}</Text>}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />}
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('Create')} activeOpacity={0.95}>
        <MaterialCommunityIcons name="plus" size={36} color={COLORS.onPrimary} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  headerSection: {
    paddingTop: 10,
    marginBottom: 12,
  },
  heroBanner: {
    marginHorizontal: 16,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
    marginBottom: -28, // Pull next element up
    ...SHADOWS.cta,
    overflow: 'hidden',
  },
  heroContent: {
    zIndex: 2,
  },
  heroGreeting: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  heroTitle: {
    color: '#fff',
    fontFamily: FONTS.headingBlack,
    fontSize: 26,
    lineHeight: 32,
  },
  heroSubtitle: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '80%',
  },
  heroBgIcon: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    zIndex: 1,
  },
  floatingSearchWrap: {
    paddingHorizontal: 32,
    zIndex: 10,
  },
  searchContainer: {
    height: 56,
    borderRadius: 18,
    backgroundColor: '#fff',
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.ambient,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.onSurface,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
  chipScroll: {
    marginTop: 14,
    marginBottom: 28,
  },
  chipRow: {
    paddingRight: 8,
  },
  chip: {
    height: 36,
    borderRadius: 999,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
  },
  chipInactive: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  chipText: {
    fontFamily: FONTS.body,
    fontSize: 12,
  },
  chipTextActive: {
    color: COLORS.onPrimary,
  },
  chipTextInactive: {
    color: COLORS.onSurfaceVariant,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBlack,
    color: COLORS.onSurface,
    fontSize: 20,
  },
  titleUnderline: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginTop: 4,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAll: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.primary,
    fontSize: 13,
  },
  filterSection: {
    marginTop: 32,
    paddingLeft: 16,
  },
  filterLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginBottom: 12,
    letterSpacing: 1.2,
  },
  listPadding: {
    paddingBottom: 160,
  },
  empty: {
    marginTop: 40,
    textAlign: 'center',
    color: COLORS.outline,
    fontFamily: FONTS.bodyRegular,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 115,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.cta,
  },
})