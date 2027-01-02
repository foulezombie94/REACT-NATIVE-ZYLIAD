import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { KeyboardChatScrollView } from 'react-native-keyboard-controller';
import type { SharedValue } from 'react-native-reanimated';
import { errorMessage, errorTitle, type AppIssue } from '../api/errors';
import type { ChatTurn } from '../chat/conversation';
import { splitMatches } from '../chat/search';
import { ScaledText } from '../components/ScaledText';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';

type Props = {
  messages: ChatTurn[];
  isLoading: boolean;
  searchQuery: string;
  /** Distance from the bottom of this list to the bottom of the screen. */
  bottomOffset: number;
  composerGrowth: SharedValue<number>;
  activeMatchId?: string;
  isSending: boolean;
  chatIssue: AppIssue | null;
  suggestions: string[];
  onBackgroundTap: () => void;
};

export function ChatTranscript({
  messages,
  isLoading,
  searchQuery,
  bottomOffset,
  composerGrowth,
  activeMatchId,
  isSending,
  chatIssue,
  suggestions,
  onBackgroundTap,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const rowOffsets = useRef(new Map<string, number>());

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, isSending, chatIssue, suggestions.length]);

  useEffect(() => {
    const y = activeMatchId === undefined ? undefined : rowOffsets.current.get(activeMatchId);
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(y - 24, 0), animated: true });
  }, [activeMatchId]);

  return (
    <KeyboardChatScrollView
      ref={scrollRef}
      style={styles.root}
      contentContainerStyle={styles.content}
      // Messages rise with the keyboard, unless the user has scrolled up to read.
      keyboardLiftBehavior="whenAtEnd"
      offset={bottomOffset}
      extraContentPadding={composerGrowth}
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={onBackgroundTap} accessibilityRole="none">
        {messages.map((turn) => {
          const isUser = turn.role === 'user';
          return (
            <View
              key={turn.id}
              onLayout={(event) => rowOffsets.current.set(turn.id, event.nativeEvent.layout.y)}
              style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}
              accessibilityLabel={isUser ? text('Vous', 'You') : 'Zyliad'}
            >
              {isUser ? <View style={styles.spacer} /> : null}
              <View
                style={[
                  styles.bubble,
                  isUser ? { backgroundColor: theme.userBubble } : styles.assistantBubble,
                ]}
              >
                <ScaledText style={[styles.bubbleText, isUser && { color: theme.userBubbleText }]}>
                  {searchQuery
                    ? splitMatches(turn.content, searchQuery).map((part, index) =>
                        part.match ? (
                          <ScaledText
                            key={index}
                            style={turn.id === activeMatchId ? styles.matchActive : styles.match}
                          >
                            {part.text}
                          </ScaledText>
                        ) : (
                          part.text
                        ),
                      )
                    : turn.content}
                </ScaledText>
              </View>
              {isUser ? null : <View style={styles.spacer} />}
            </View>
          );
        })}

        {isLoading ? <ActivityIndicator style={styles.loading} color={theme.placeholder} /> : null}

        {isSending ? (
          <View style={styles.sendingRow}>
            <ActivityIndicator size="small" color={theme.placeholder} />
            <ScaledText style={styles.sendingText}>{text('Zyliad écrit…', 'Zyliad is writing…')}</ScaledText>
          </View>
        ) : null}

        {chatIssue ? (
          <View style={styles.errorBlock} accessibilityRole="alert">
            <ScaledText style={styles.errorTitle}>
              {errorTitle(chatIssue.kind, chatIssue.context ?? 'chat', text)}
            </ScaledText>
            <ScaledText style={styles.error}>
              {errorMessage(chatIssue, chatIssue.context ?? 'chat', text)}
            </ScaledText>
          </View>
        ) : null}

        {!isSending && suggestions.length > 0 ? (
          <View style={styles.suggestions}>
            {suggestions.map((suggestion) => (
              <View key={suggestion} style={styles.suggestionChip}>
                <ScaledText style={styles.suggestionText}>{suggestion}</ScaledText>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    </KeyboardChatScrollView>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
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
    borderColor: theme.hairline,
  },
  userBubble: {
    backgroundColor: theme.userBubble,
  },
  assistantBubble: {
    backgroundColor: theme.assistantBubble,
  },
  bubbleText: {
    fontSize: 17,
    color: theme.icon,
  },
  match: {
    backgroundColor: theme.highlight,
  },
  matchActive: {
    backgroundColor: theme.highlightActive,
  },
  loading: {
    marginTop: 40,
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
  errorBlock: {
    gap: 2,
    paddingHorizontal: 4,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.error,
  },
  error: {
    fontSize: 15,
    color: theme.error,
  },
  suggestions: {
    gap: 8,
    alignItems: 'flex-start',
  },
  suggestionChip: {
    backgroundColor: theme.assistantBubble,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: theme.sidebarRow,
  },
}));
