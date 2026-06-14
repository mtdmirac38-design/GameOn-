import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'
import { avatarFromUser } from '../lib/user'


export default function Header({
  title,
  showBrand = true,
  user,
  location,
  rightIcon,
  onRightPress,
  onBackPress,
}) {
  const insets = useSafeAreaInsets()
  const avatarUri = avatarFromUser(user)

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        {}
        <View style={styles.leftSection}>
          {onBackPress ? (
            <TouchableOpacity onPress={onBackPress} style={styles.iconButton}>
              <MaterialCommunityIcons name="chevron-left" size={28} color={COLORS.onSurface} />
            </TouchableOpacity>
          ) : user ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : null}
        </View>

        {}
        <View style={styles.centerSection}>
          {showBrand ? (
            <View style={styles.brandRow}>
              {location ? <Text style={styles.locationText}>{location.toUpperCase()}</Text> : null}
              <Text style={styles.brandText}>GAMEON</Text>
            </View>
          ) : title ? (
            <Text style={styles.titleText}>{title}</Text>
          ) : null}
        </View>

        {}
        <View style={styles.rightSection}>
          {rightIcon ? (
            <TouchableOpacity onPress={onRightPress} style={styles.iconButton}>
              <MaterialCommunityIcons name={rightIcon} size={22} color={COLORS.onSurfaceVariant} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    ...SHADOWS.ambient,
  },
  content: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  centerSection: {
    flex: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  brandRow: {
    alignItems: 'center',
  },
  locationText: {
    color: COLORS.primary,
    fontSize: 10,
    letterSpacing: 1.2,
    fontFamily: FONTS.bodyBold,
    marginBottom: -4,
  },
  brandText: {
    color: '#111827',
    fontSize: 22,
    letterSpacing: -1,
    fontFamily: FONTS.headingBlack,
  },
  titleText: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.onSurface,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLow,
  },
})
