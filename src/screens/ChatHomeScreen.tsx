import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useConversation } from '../chat/conversation';
import { textMatches, type ChatSearch } from '../chat/search';
import { ChatHeader } from '../components/ChatHeader';
import { ChatSearchBar } from '../components/ChatSearchBar';
import { ZyliadMark } from '../components/ZyliadMark';
import { usePreferences } from '../preferences';
import { createThemedStyles } from '../theme';
import { ChatTranscript } from './ChatTranscript';

type ChatHomeScreenProps = {
  onMenu: () => void;
  onMore: () => void;
  search: ChatSearch | null;
  onSearchChange: (search: ChatSearch | null) => void;
  /** Distance from the bottom of this screen to the bottom of the device. */
  bottomOffset: number;
  composerGrowth: SharedValue<number>;
  onBackgroundTap: () => void;
};

export function ChatHomeScreen({
  onMenu,
  onMore,
  search,
  onSearchChange,
  bottomOffset,
  composerGrowth,
  onBackgroundTap,
}: ChatHomeScreenProps) {
  const styles = useStyles();
  const { text } = usePreferences();
  const conversation = useConversation();
  const { messages } = conversation;
  const keyboard = useReanimatedKeyboardAnimation();
  // Keeps the greeting centered in what the keyboard and composer leave visible.
  const greetingStyle = useAnimatedStyle(() => {
    const covered = Math.max(-keyboard.height.get() - bottomOffset, 0) + composerGrowth.get();
    return { transform: [{ translateY: -18 - covered / 2 }] };
  });
  const query = search?.query ?? '';
  const matchIds = useMemo(
    () => messages.filter((turn) => textMatches(turn.content, query)).map((turn) => turn.id),
    [messages, query],
  );

  return (
    <Pressable style={styles.root} onPress={onBackgroundTap} accessibilityRole="none">
      <View style={styles.fill} pointerEvents="box-none">
        {search ? (
          <ChatSearchBar search={search} matchCount={matchIds.length} onChange={onSearchChange} />
        ) : (
          <ChatHeader onMenu={onMenu} onMore={messages.length > 0 ? onMore : undefined} />
        )}
        {conversation.isConversationActive ? (
          <ChatTranscript
            messages={messages}
            isLoading={conversation.isLoadingMessages}
            searchQuery={query}
            bottomOffset={bottomOffset}
            composerGrowth={composerGrowth}
            activeMatchId={search ? matchIds[search.index] : undefined}
            isSending={conversation.isSending}
            chatError={conversation.chatError}
            suggestions={conversation.suggestions}
            onBackgroundTap={onBackgroundTap}
          />
        ) : (
          <View style={styles.body}>
            <View style={styles.spacer} />
            <Animated.View style={[styles.greetingBlock, greetingStyle]}>
              <ZyliadMark size={34} />
              <Text style={styles.greeting}>
                {text('Comment puis-je vous aider ?', 'How can I help you today?')}
              </Text>
            </Animated.View>
            <View style={styles.spacer} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    backgroundColor: theme.background,
  },
  fill: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    backgroundColor: theme.background,
  },
  body: {
    flex: 1,
    width: '100%',
    minWidth: 0,
  },
  spacer: {
    flex: 1,
  },
  greetingBlock: {
    alignItems: 'center',
    width: '100%',
    minWidth: 0,
    gap: 14,
  },
  greeting: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontSize: 28,
    fontWeight: '400',
    color: theme.greeting,
    textAlign: 'center',
    paddingHorizontal: 28,
    width: '100%',
  },
}));
