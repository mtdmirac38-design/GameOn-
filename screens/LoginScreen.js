import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'

const SPORTS = [
  { key: 'football',   icon: 'soccer',              labelKey: 'categories.football' },
  { key: 'basketball', icon: 'basketball',           labelKey: 'categories.basketball' },
  { key: 'volleyball', icon: 'volleyball',           labelKey: 'categories.volleyball' },
  { key: 'running',    icon: 'run',                  labelKey: 'categories.running' },
  { key: 'tennis',     icon: 'tennis',               labelKey: 'categories.tennis' },
  { key: 'cycling',    icon: 'bicycle',              labelKey: 'categories.cycling' },
]

const LEVELS = ['Beginner', 'Intermediate', 'Pro']

export default function LoginScreen() {
  const { login } = useAuth()
  const { t, language, changeLanguage } = useLanguage()
  const insets = useSafeAreaInsets()

  const [step, setStep] = useState('auth')
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendingUser, setPendingUser] = useState(null)
  const [skillLevels, setSkillLevels] = useState({})

  const loginMutation = useMutation(api.users.login)
  const registerMutation = useMutation(api.users.register)
  const upsertUserMutation = useMutation(api.users.upsertUser)

  const formatError = (err) => {
    const msg = err?.message || ''
    if (msg.includes('registered')) return t('auth.errorEmailTaken')
    if (msg.includes('found')) return t('auth.errorUserNotFound')
    if (msg.includes('password')) return t('auth.errorInvalidPass')
    return t('auth.errorGeneric')
  }

  const handleSubmit = async () => {
    const trimmedEmail = email.trim()
    const trimmedPass = password.trim()
    setError('')

    if (!trimmedEmail || !trimmedPass) {
      setError(t('auth.errorAllFields'))
      return
    }

    try {
      setLoading(true)
      if (isLogin) {
        const user = await loginMutation({ email: trimmedEmail, password: trimmedPass })
        login(user)
      } else {
        const user = await registerMutation({
          name: trimmedEmail.split('@')[0],
          email: trimmedEmail,
          password: trimmedPass,
        })
        setPendingUser(user)
        setSkillLevels({})
        setStep('skills')
      }
    } catch (err) {
      setError(formatError(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSkillConfirm = async () => {
    try {
      setLoading(true)
      if (Object.keys(skillLevels).length > 0) {
        await upsertUserMutation({
          email: pendingUser.email,
          name: pendingUser.name,
          skillLevels,
        })
      }
      login(pendingUser)
    } catch {
      login(pendingUser)
    } finally {
      setLoading(false)
    }
  }

  const toggleLevel = (sportKey, level) => {
    setSkillLevels(prev => ({
      ...prev,
      [sportKey]: prev[sportKey] === level ? undefined : level,
    }))
  }

  const levelColor = (level) => {
    if (level === 'Beginner') return '#16a34a'
    if (level === 'Intermediate') return '#d97706'
    return '#dc2626'
  }

  const levelLabel = (level) => {
    if (level === 'Beginner') return t('auth.levelBeginner') || 'BEG'
    if (level === 'Intermediate') return t('auth.levelIntermediate') || 'INT'
    return t('auth.levelPro') || 'PRO'
  }

  return (
    <LinearGradient colors={['#f3f7fb', '#ceffd0']} style={styles.root}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.langRow}>
              {[{ code: 'pl', flag: '🇵🇱' }, { code: 'tr', flag: '🇹🇷' }, { code: 'en', flag: '🇺🇸' }].map((l) => (
                <TouchableOpacity
                  key={l.code}
                  style={[styles.langBtn, language === l.code && styles.langBtnActive]}
                  onPress={() => changeLanguage(l.code)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.langFlag}>{l.flag}</Text>
                  <Text style={[styles.langLabel, language === l.code && styles.langLabelActive]}>{l.code.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.brandWrap}>
              <View style={styles.logoBox}>
                <MaterialCommunityIcons name="flag-checkered" size={34} color={COLORS.onPrimary} />
              </View>
              <Text style={styles.brand}>GAMEON</Text>
              <Text style={styles.tagline}>ELEVATE EVERY MOVE</Text>
            </View>

            {step === 'auth' ? (
              <View style={styles.card}>
                <View style={styles.headerBlock}>
                  <Text style={styles.welcome}>{isLogin ? t('auth.welcome') : t('auth.createAccount')}</Text>
                  <Text style={styles.subtitle}>
                    {isLogin ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
                  </Text>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>{t('auth.email')}</Text>
                  <View style={styles.inputWrap}>
                    <MaterialCommunityIcons name="email-outline" size={20} color={COLORS.outline} />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="name@example.com"
                      autoCapitalize="none"
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>{t('auth.password')}</Text>
                  <View style={styles.inputWrap}>
                    <MaterialCommunityIcons name="lock-outline" size={20} color={COLORS.outline} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="••••••••"
                      secureTextEntry={!showPassword}
                      style={styles.input}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      <MaterialCommunityIcons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={22}
                        color={COLORS.outline}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {!!error && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color="#fff" /> : (
                    <Text style={styles.primaryBtnText}>{isLogin ? t('auth.login') : t('auth.register')}</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.switchBox}>
                  <Text style={styles.switchText}>
                    {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}
                  </Text>
                  <TouchableOpacity onPress={() => { setIsLogin(!isLogin); setError('') }}>
                    <Text style={styles.switchLink}>{isLogin ? ` ${t('auth.register')}` : ` ${t('auth.login')}`}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.headerBlock}>
                  <View style={styles.skillIconWrap}>
                    <MaterialCommunityIcons name="trophy-outline" size={28} color={COLORS.primary} />
                  </View>
                  <Text style={styles.welcome}>{t('auth.skillsTitle') || 'Your Skill Levels'}</Text>
                  <Text style={styles.subtitle}>{t('auth.skillsSubtitle') || 'Set your level for each sport (optional)'}</Text>
                </View>

                {SPORTS.map((sport) => {
                  const selected = skillLevels[sport.key]
                  return (
                    <View key={sport.key} style={styles.sportRow}>
                      <View style={styles.sportInfo}>
                        <MaterialCommunityIcons name={sport.icon} size={20} color={COLORS.onSurface} />
                        <Text style={styles.sportLabel}>{t(sport.labelKey)}</Text>
                      </View>
                      <View style={styles.levelBtns}>
                        {LEVELS.map((level) => {
                          const active = selected === level
                          return (
                            <TouchableOpacity
                              key={level}
                              style={[
                                styles.levelChip,
                                active && { backgroundColor: levelColor(level), borderColor: levelColor(level) },
                              ]}
                              onPress={() => toggleLevel(sport.key, level)}
                              activeOpacity={0.75}
                            >
                              <Text style={[styles.levelChipText, active && styles.levelChipTextActive]}>
                                {levelLabel(level)}
                              </Text>
                            </TouchableOpacity>
                          )
                        })}
                      </View>
                    </View>
                  )
                })}

                <TouchableOpacity
                  style={[styles.primaryBtn, { marginTop: 24 }]}
                  onPress={handleSkillConfirm}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color="#fff" /> : (
                    <Text style={styles.primaryBtnText}>{t('auth.skillsConfirm') || 'Continue'}</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.skipBtn} onPress={() => login(pendingUser)}>
                  <Text style={styles.skipText}>{t('auth.skillsSkip') || 'Skip for now'}</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={[styles.terms, { marginBottom: insets.bottom + 20 }]}>
              {t('auth.terms')}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingVertical: 40 },
  brandWrap: { alignItems: 'center', marginBottom: 30 },
  logoBox: {
    width: 80, height: 80, borderRadius: 20, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '3deg' }],
    marginBottom: 16, ...SHADOWS.cta,
  },
  brand: { fontFamily: FONTS.headingBlack, fontSize: 48, color: COLORS.onSurface, letterSpacing: -2 },
  tagline: { fontFamily: FONTS.bodyBold, color: COLORS.secondary, letterSpacing: 3, fontSize: 12 },
  card: {
    borderRadius: 30, padding: 20,
    backgroundColor: 'rgba(255,255,255,0.9)', ...SHADOWS.ambient,
  },
  headerBlock: { alignItems: 'center', marginBottom: 20 },
  skillIconWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#f0fdf4', alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
  },
  welcome: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.onSurface },
  subtitle: { textAlign: 'center', color: COLORS.onSurfaceVariant, fontSize: 14, marginTop: 4 },
  formGroup: { marginBottom: 16 },
  label: { fontFamily: FONTS.bodyBold, color: COLORS.secondary, fontSize: 11, marginBottom: 8, letterSpacing: 1 },
  inputWrap: {
    height: 56, borderRadius: 16, paddingHorizontal: 16,
    backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  input: { flex: 1, fontSize: 16, color: COLORS.onSurface },
  errorBox: {
    backgroundColor: '#fee2e2', padding: 12, borderRadius: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#fecaca',
  },
  errorText: { color: '#b91c1c', fontSize: 13, textAlign: 'center', fontWeight: '500' },
  primaryBtn: {
    height: 56, borderRadius: 16, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', ...SHADOWS.cta,
  },
  primaryBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  switchBox: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { color: COLORS.onSurfaceVariant, fontSize: 14 },
  switchLink: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  terms: { marginTop: 30, textAlign: 'center', color: '#6b7280', fontSize: 12, lineHeight: 18 },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginBottom: 16 },
  langBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.6)', borderWidth: 1, borderColor: 'transparent' },
  langBtnActive: { backgroundColor: '#fff', borderColor: COLORS.primary },
  langFlag: { fontSize: 14 },
  langLabel: { fontSize: 11, fontWeight: '600', color: COLORS.onSurfaceVariant },
  langLabelActive: { color: COLORS.primary },
  sportRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#f1f5f9',
  },
  sportInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  sportLabel: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.onSurface },
  levelBtns: { flexDirection: 'row', gap: 6 },
  levelChip: {
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8,
    borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f9fafb',
  },
  levelChipText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.onSurfaceVariant, letterSpacing: 0.5 },
  levelChipTextActive: { color: '#fff' },
  skipBtn: { alignItems: 'center', marginTop: 14, paddingVertical: 8 },
  skipText: { color: COLORS.onSurfaceVariant, fontSize: 13 },
})
