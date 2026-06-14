import React, { createContext, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

const AuthContext = createContext()
const USER_KEY = 'gameon.user'

const memoryStorage = {}
let hasNativeStorage = true

async function safeGetItem(key) {
  if (!hasNativeStorage) return memoryStorage[key] ?? null
  try {
    return await AsyncStorage.getItem(key)
  } catch (error) {
    hasNativeStorage = false
    return memoryStorage[key] ?? null
  }
}

async function safeSetItem(key, value) {
  memoryStorage[key] = value
  if (!hasNativeStorage) return
  try {
    await AsyncStorage.setItem(key, value)
  } catch (error) {
    hasNativeStorage = false
  }
}

async function safeRemoveItem(key) {
  delete memoryStorage[key]
  if (!hasNativeStorage) return
  try {
    await AsyncStorage.removeItem(key)
  } catch (error) {
    hasNativeStorage = false
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const restoreUser = async () => {
      try {
        const saved = await safeGetItem(USER_KEY)
        if (saved) {
          const parsed = JSON.parse(saved)
          // Normalize legacy IDs
          if (parsed && parsed.id && !parsed.userId) {
            parsed.userId = parsed.id
          }
          setCurrentUser(parsed)
        }
      } catch (error) {
        console.warn('Auth restore error:', error)
      } finally {
        setIsLoading(false)
      }
    }
    restoreUser()
  }, [])

  const login = async (user) => {
    const normalized = {
      userId: user.userId || user.id || user._id,
      name: user.name || 'Player',
      email: user.email || '',
      city: user.city || '',
      avatarUrl: user.avatarUrl || null,
    }
    setCurrentUser(normalized)
    await safeSetItem(USER_KEY, JSON.stringify(normalized))
  }

  const logout = async () => {
    setCurrentUser(null)
    await safeRemoveItem(USER_KEY)
  }

  const updateUser = async (updatedData) => {
    const merged = { ...currentUser, ...updatedData }
    setCurrentUser(merged)
    await safeSetItem(USER_KEY, JSON.stringify(merged))
  }

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
