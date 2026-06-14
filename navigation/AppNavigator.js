import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createStackNavigator } from '@react-navigation/stack'
import { NavigationContainer } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import HomeScreen from '../screens/HomeScreen'
import CreateEventScreen from '../screens/CreateEventScreen'
import ProfileScreen from '../screens/ProfileScreen'
import EventDetailScreen from '../screens/EventDetailScreen'
import LoginScreen from '../screens/LoginScreen'
import MapExploreScreen from '../screens/MapExploreScreen'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'

const Tab = createBottomTabNavigator()
const Stack = createStackNavigator()


const getTabScreenOptions = (insets, t) => ({ route }) => ({
  headerShown: false,
  tabBarStyle: {
    height: 70 + insets.bottom,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderTopColor: '#f1f5f9',
    paddingBottom: Math.max(12, insets.bottom),
    paddingTop: 8,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    elevation: 0,
    ...SHADOWS.ambient,
  },
  tabBarLabelStyle: {
    fontFamily: FONTS.body,
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  tabBarActiveTintColor: COLORS.primary,
  tabBarInactiveTintColor: '#9ca3af',
  tabBarIcon: ({ color, focused }) => {
    const iconMap = {
      Home: focused ? 'home' : 'home-outline',
      Create: focused ? 'plus-circle' : 'plus-circle-outline',
      Profile: focused ? 'account' : 'account-outline',
    }
    const name = iconMap[route.name] || 'circle-outline'
    return <MaterialCommunityIcons name={name} size={24} color={color} />
  },
})

import { useAuth } from '../contexts/AuthContext'
import { ActivityIndicator, View } from 'react-native'

function MainTabs() {
  const insets = useSafeAreaInsets()
  const { t } = useLanguage()

  return (
    <Tab.Navigator screenOptions={getTabScreenOptions(insets, t)}>
      <Tab.Screen 
        name="Home" 
        options={{ tabBarLabel: t('nav.home') }}
        component={HomeScreen}
      />
      <Tab.Screen 
        name="Create" 
        options={{ tabBarLabel: t('nav.create') }}
        component={CreateEventScreen}
      />
      <Tab.Screen 
        name="Profile" 
        options={{ tabBarLabel: t('nav.profile') }}
        component={ProfileScreen}
      />
    </Tab.Navigator>
  )
}

export default function AppNavigator() {
  const { currentUser, isLoading } = useAuth()

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.surface }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    )
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animationEnabled: true }}>
        {!currentUser ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen} />
            <Stack.Screen name="MapExplore" component={MapExploreScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}
