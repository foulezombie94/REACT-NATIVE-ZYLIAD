import React, { useMemo, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useConversation } from '../chat/conversation';
import { textMatches, type ChatSearch } from '../chat/search';
import { ChatHeader } from '../components/ChatHeader';
import { ChatSearchBar } from '../components/ChatSearchBar';
import { ZyliadMark } from '../components/ZyliadMark';
import { currentHomeGreeting, subscribeHomeGreeting } from '../data/greetings';
import { usePreferences } from '../preferences';
import { createThemedStyles } from '../theme';
import { ScaledText } from '../components/ScaledText';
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
  const greeting = useSyncExternalStore(subscribeHomeGreeting, currentHomeGreeting, currentHomeGreeting);
  const keyboard = useReanimatedKeyboardAnimation();
  // Keeps the greeting centered in what the keyboard and composer leave visible.
  // When the composer opens, lift it a little more so it sits higher above the field.
  const greetingStyle = useAnimatedStyle(() => {
    const covered = Math.max(-keyboard.height.get() - bottomOffset, 0) + composerGrowth.get();
    const openLift = 22 * keyboard.progress.get();
    return { transform: [{ translateY: -18 - covered / 2 - openLift }] };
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
            chatIssue={conversation.chatIssue}
            suggestions={conversation.suggestions}
            onBackgroundTap={onBackgroundTap}
          />
        ) : (
          <View style={styles.body}>
            <View style={styles.spacer} />
            <Animated.View style={[styles.greetingBlock, greetingStyle]}>
              <ZyliadMark size={34} />
              <ScaledText style={styles.greeting} numberOfLines={2}>
                {text(greeting[0], greeting[1])}
              </ScaledText>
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
    fontFamily: 'Geist',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '400',
    color: theme.greeting,
    textAlign: 'center',
    paddingHorizontal: 28,
    width: '100%',
  },
}));
