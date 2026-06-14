import React, { useState } from 'react'
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, Image } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { COLORS, FONTS, SHADOWS } from '../styles/theme'

export default function EventComments({ comments, onAddComment, currentUserId, t }) {
  const [text, setText] = useState('')

  const handleSend = () => {
    if (!text.trim()) return
    onAddComment(text.trim())
    setText('')
  }

  const renderItem = ({ item }) => (
    <View style={styles.commentItem}>
      <Image 
        source={{ uri: item.avatarUrl || `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(item.userName)}` }} 
        style={styles.avatar} 
      />
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={styles.userName}>{item.userName}</Text>
          <Text style={styles.time}>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        <Text style={styles.text}>{item.text}</Text>
      </View>
    </View>
  )

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('event.comments') || 'Comments'}</Text>
      
      <FlatList
        data={comments}
        renderItem={renderItem}
        keyExtractor={item => item._id}
        scrollEnabled={false}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('event.noComments') || 'No comments yet. Start the conversation!'}</Text>
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder={t('event.typeComment') || 'Type a message...'}
          value={text}
          onChangeText={setText}
          placeholderTextColor={COLORS.outline}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
          <MaterialCommunityIcons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.onSurface,
    marginBottom: 16,
  },
  commentItem: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  commentContent: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e8eef3',
    ...SHADOWS.ambient,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  userName: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  time: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 10,
    color: COLORS.outline,
  },
  text: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    lineHeight: 20,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 24,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#e8eef3',
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.cta,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.outline,
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    marginVertical: 20,
  },
})
