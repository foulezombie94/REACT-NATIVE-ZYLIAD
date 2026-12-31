import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import type { ChatTurn } from '../chat/conversation';
import { usePreferences } from '../preferences';
import { chrome, theme } from '../theme';

type Props = {
  messages: ChatTurn[];
  isSending: boolean;
  chatError: string | null;
  suggestions: string[];
  onBackgroundTap: () => void;
};

export function ChatTranscript({
  messages,
  isSending,
  chatError,
  suggestions,
  onBackgroundTap,
}: Props) {
  const { text } = usePreferences();
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, isSending, chatError, suggestions.length]);

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.root}
      contentContainerStyle={styles.content}
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={onBackgroundTap} accessibilityRole="none">
        {messages.map((turn) => {
          const isUser = turn.role === 'user';
          return (
            <View
              key={turn.id}
              style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}
              accessibilityLabel={isUser ? text('Vous', 'You') : 'Zyliad'}
            >
              {isUser ? <View style={styles.spacer} /> : null}
              <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
                <Text style={styles.bubbleText}>{turn.content}</Text>
              </View>
              {isUser ? null : <View style={styles.spacer} />}
            </View>
          );
        })}

        {isSending ? (
          <View style={styles.sendingRow}>
            <ActivityIndicator size="small" color={theme.placeholder} />
            <Text style={styles.sendingText}>{text('Zyliad écrit…', 'Zyliad is writing…')}</Text>
          </View>
        ) : null}

        {chatError ? <Text style={styles.error}>{chatError}</Text> : null}

        {!isSending && suggestions.length > 0 ? (
          <View style={styles.suggestions}>
            {suggestions.map((suggestion) => (
              <View key={suggestion} style={styles.suggestionChip}>
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowAssistant: {
    justifyContent: 'flex-start',
  },
  spacer: {
    width: 48,
  },
  bubble: {
    flexShrink: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: chrome.hairline,
  },
  userBubble: {
    backgroundColor: theme.userBubble,
  },
  assistantBubble: {
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  bubbleText: {
    fontSize: 17,
    color: theme.icon,
  },
  sendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  sendingText: {
    fontSize: 15,
    color: theme.placeholder,
  },
  error: {
    fontSize: 15,
    color: 'rgba(220, 38, 38, 0.82)',
    paddingHorizontal: 4,
  },
  suggestions: {
    gap: 8,
    alignItems: 'flex-start',
  },
  suggestionChip: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: chrome.sidebarRow,
  },
});
