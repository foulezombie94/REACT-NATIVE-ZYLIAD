import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useConversation } from '../chat/conversation';
import { ChatHeader } from '../components/ChatHeader';
import { ZyliadMark } from '../components/ZyliadMark';
import { usePreferences } from '../preferences';
import { theme } from '../theme';
import { ChatTranscript } from './ChatTranscript';

type ChatHomeScreenProps = {
  onMenu: () => void;
  onBackgroundTap: () => void;
};

export function ChatHomeScreen({ onMenu, onBackgroundTap }: ChatHomeScreenProps) {
  const { text } = usePreferences();
  const conversation = useConversation();

  return (
    <Pressable style={styles.root} onPress={onBackgroundTap} accessibilityRole="none">
      <View style={styles.fill} pointerEvents="box-none">
        <ChatHeader onMenu={onMenu} onIncognito={() => {}} />
        {conversation.isConversationActive ? (
          <ChatTranscript
            messages={conversation.messages}
            isSending={conversation.isSending}
            chatError={conversation.chatError}
            suggestions={conversation.suggestions}
            onBackgroundTap={onBackgroundTap}
          />
        ) : (
          <View style={styles.body}>
            <View style={styles.spacer} />
            <View style={styles.greetingBlock}>
              <ZyliadMark size={34} />
              <Text style={styles.greeting}>
                {text('Comment puis-je vous aider ?', 'How can I help you today?')}
              </Text>
            </View>
            <View style={styles.spacer} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    transform: [{ translateY: -18 }],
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
});
