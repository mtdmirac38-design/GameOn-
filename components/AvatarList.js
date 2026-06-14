import React from 'react'
import { View, Image, StyleSheet, Text, ScrollView } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS } from '../styles/theme'

export default function AvatarList({ avatars = [], names = [] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {avatars.slice(0, 6).map((uri, idx) => {
        const isHost = idx === 0
        return (
          <View key={`${uri}-${idx}`} style={styles.item}>
            <View style={styles.avatarWrap}>
              <Image source={{ uri }} style={[styles.avatar, isHost && styles.hostAvatar]} />
              {isHost ? (
                <View style={styles.hostBadge}>
                  <MaterialCommunityIcons name="star" size={11} color={COLORS.onPrimary} />
                </View>
              ) : null}
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {names[idx] || `Player ${idx + 1}`}
            </Text>
          </View>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: {
    paddingBottom: 2,
  },
  item: {
    width: 72,
    alignItems: 'center',
    marginRight: 10,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  hostAvatar: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  hostBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 8,
    color: COLORS.onSurface,
    fontFamily: FONTS.bodyRegular,
    fontSize: 15 / 1.1,
  },
})
