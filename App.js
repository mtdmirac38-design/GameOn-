import React, { useEffect, useState } from 'react'
import 'intl-pluralrules';
import AppNavigator from './navigation/AppNavigator'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFonts } from 'expo-font'
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_700Bold,
} from '@expo-google-fonts/inter'
import {
  Lexend_700Bold,
  Lexend_800ExtraBold,
} from '@expo-google-fonts/lexend'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { LanguageProvider } from './contexts/LanguageContext'
import './lib/i18n' 


import { ConvexProvider, ConvexReactClient } from "convex/react"


const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL)

import { AuthProvider } from './contexts/AuthContext'

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    Lexend_700Bold,
    Lexend_800ExtraBold,
  })

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#f3f7fb' }} />
  }

  return (
    <ConvexProvider client={convex}>
      <SafeAreaProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppNavigator />
          </AuthProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </ConvexProvider>
  )
}