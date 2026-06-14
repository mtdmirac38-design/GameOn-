import React, { createContext, useContext, useState, useEffect } from 'react'
import i18n from '../lib/i18n'
import AsyncStorage from '@react-native-async-storage/async-storage'

const LANG_KEY = '@gameon_language'
const LanguageContext = createContext()

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(i18n.language)

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const saved = await AsyncStorage.getItem(LANG_KEY)
        if (saved) {
          i18n.changeLanguage(saved)
          setLanguage(saved)
        }
      } catch (error) {
        console.warn('Failed to load language:', error)
      }
    }
    loadLanguage()
  }, [])

  const changeLanguage = async (newLang) => {
    try {
      await i18n.changeLanguage(newLang)
      await AsyncStorage.setItem(LANG_KEY, newLang)
      setLanguage(newLang)
    } catch (error) {
      console.warn('Failed to change language:', error)
    }
  }

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t: (key, options) => i18n.t(key, options) }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
