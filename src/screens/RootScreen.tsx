import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../api/session';
import { clearConversation, refreshProjects, sendChat, useConversation } from '../chat/conversation';
import { AddToChatSheet } from '../components/AddToChatSheet';
import { Composer } from '../components/Composer';
import { GlassCircleButton } from '../components/GlassCircleButton';
import { Sidebar } from '../components/Sidebar';
import { TabBar } from '../components/TabBar';
import { TabPlaceholder } from '../components/TabPlaceholder';
import { TabRecentsOverlay } from '../components/TabRecentsOverlay';
import { usePreferences } from '../preferences';
import { ChatHomeScreen } from './ChatHomeScreen';
import { SettingsScreen } from './SettingsScreen';
import { theme } from '../theme';
import type { AppTab, TabRecentItem } from '../types';

function ChatHeaderMenuIcon({ color = theme.icon }: { color?: string }) {
  return (
    <View style={menuIconStyles.stack} accessible={false}>
      <View style={[menuIconStyles.line, { backgroundColor: color }]} />
      <View style={[menuIconStyles.line, { backgroundColor: color }]} />
    </View>
  );
}

const menuIconStyles = StyleSheet.create({
  stack: { gap: 4.5 },
  line: { width: 15, height: 1.55, borderRadius: 1 },
});

export function RootScreen() {
  const { text, hapticsEnabled, language } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const sidebarWidth = Math.min(windowWidth * 0.84, 360);

  const [selectedTab, setSelectedTab] = useState<AppTab>('chat');
  const [composerText, setComposerText] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [recentsTab, setRecentsTab] = useState<AppTab | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddToChat, setShowAddToChat] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const dragStartX = useRef(0);
  const revealAnim = useRef(new Animated.Value(0)).current;

  const sidebarReveal = useCallback(
    (open: boolean, offset: number) => {
      const base = open ? sidebarWidth : 0;
      return Math.min(Math.max(base + offset, 0), sidebarWidth);
    },
    [sidebarWidth],
  );

  const reveal = sidebarReveal(sidebarOpen, dragOffset);
  const isDragging = dragOffset !== 0;

  useEffect(() => {
    if (isDragging) {
      revealAnim.setValue(reveal);
    }
  }, [isDragging, reveal, revealAnim]);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardWillShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardWillHide', () => setKeyboardVisible(false));
    const showSubAndroid = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSubAndroid = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
      showSubAndroid.remove();
      hideSubAndroid.remove();
    };
  }, []);

  useEffect(() => {
    setShowAddToChat(false);
    setComposerFocused(false);
    Keyboard.dismiss();
  }, [selectedTab]);

  useEffect(() => {
    void refreshProjects(text, session.isSignedIn);
  }, [text, session.isSignedIn]);

  useEffect(() => {
    if (!showSettings) {
      void refreshProjects(text, session.isSignedIn);
    }
  }, [showSettings, text, session.isSignedIn]);

  const animateReveal = useCallback(
    (nextOpen: boolean) => {
      const target = nextOpen ? sidebarWidth : 0;
      Animated.spring(revealAnim, {
        toValue: target,
        useNativeDriver: true,
        damping: 28,
        stiffness: 320,
        mass: 0.9,
      }).start();
    },
    [revealAnim, sidebarWidth],
  );

  const lightHaptic = useCallback(() => {
    if (!hapticsEnabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [hapticsEnabled]);

  const mediumHaptic = useCallback(() => {
    if (!hapticsEnabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [hapticsEnabled]);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    setDragOffset(0);
    animateReveal(false);
  }, [animateReveal]);

  const toggleSidebar = useCallback(() => {
    setDragOffset(0);
    setSidebarOpen((open) => {
      const next = !open;
      animateReveal(next);
      return next;
    });
    lightHaptic();
  }, [animateReveal, lightHaptic]);

  const openAddToChat = useCallback(() => {
    Keyboard.dismiss();
    setShowAddToChat(true);
  }, []);

  const closeAddToChat = useCallback(() => {
    setShowAddToChat(false);
  }, []);

  const finishSidebarDrag = useCallback(
    (translationX: number, velocityX: number, startX: number) => {
      const offset =
        sidebarOpen ? Math.min(0, translationX) : startX < 28 ? Math.max(0, translationX) : 0;
      const currentReveal = sidebarReveal(sidebarOpen, offset);
      const shouldOpen =
        currentReveal > sidebarWidth * 0.38 || translationX > 80 || velocityX > 900;
      let nextOpen = shouldOpen && (sidebarOpen || startX < 28 || translationX > 0);
      if (!sidebarOpen && translationX > 0 && startX >= 28) {
        nextOpen = false;
      }
      setSidebarOpen(nextOpen);
      setDragOffset(0);
      animateReveal(nextOpen);
      lightHaptic();
    },
    [animateReveal, lightHaptic, sidebarOpen, sidebarReveal, sidebarWidth],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(16)
        .onBegin((event) => {
          dragStartX.current = event.x;
        })
        .onUpdate((event) => {
          const horizontal = event.translationX;
          const vertical = Math.abs(event.translationY);
          if (Math.abs(horizontal) <= vertical) return;
          let offset = 0;
          if (sidebarOpen) {
            offset = Math.min(0, horizontal);
          } else if (dragStartX.current < 28) {
            offset = Math.max(0, horizontal);
          } else {
            return;
          }
          setDragOffset(offset);
          revealAnim.setValue(sidebarReveal(sidebarOpen, offset));
        })
        .onEnd((event) => {
          finishSidebarDrag(event.translationX, event.velocityX, dragStartX.current);
        }),
    [finishSidebarDrag, sidebarOpen],
  );

  const shellRadius = reveal > 1 ? 28 : 0;
  const showSidebarInteractive = reveal > 8;
  const showDismissOverlay = reveal > 1;

  const tabBody = useMemo(() => {
    switch (selectedTab) {
      case 'chat':
        return (
          <ChatHomeScreen
            onMenu={toggleSidebar}
            onBackgroundTap={() => Keyboard.dismiss()}
          />
        );
      case 'projects':
      case 'code':
      case 'artifacts':
        return <TabPlaceholder tab={selectedTab} />;
      default:
        return null;
    }
  }, [selectedTab, toggleSidebar]);

  return (
    <View style={styles.root}>
      <View style={[styles.sidebarSlot, { width: sidebarWidth }]}>
        <View
          style={[styles.sidebarInner, { opacity: showSidebarInteractive ? 1 : 0 }]}
          pointerEvents={showSidebarInteractive ? 'auto' : 'none'}
          importantForAccessibility={showSidebarInteractive ? 'auto' : 'no-hide-descendants'}
        >
          <Sidebar
            onClose={closeSidebar}
            onSelectTab={(tab: AppTab) => {
              setSelectedTab(tab);
              closeSidebar();
            }}
            onNewChat={() => {
              setSelectedTab('chat');
              setComposerText('');
              clearConversation();
              closeSidebar();
            }}
            onSettings={() => {
              closeSidebar();
              setShowSettings(true);
            }}
          />
        </View>
      </View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.mainShell,
            {
              borderRadius: shellRadius,
              transform: [{ translateX: revealAnim }],
              shadowOpacity: reveal > 1 ? 0.16 : 0,
            },
          ]}
        >
          <View style={styles.mainBackground}>
            <View style={styles.mainColumn}>
              <View style={styles.tabContent}>{tabBody}</View>

              {selectedTab === 'chat' ? (
                <View style={{ paddingBottom: keyboardVisible ? 0 : 4 }}>
                  <Composer
                    text={composerText}
                    onChangeText={setComposerText}
                    focused={composerFocused}
                    onFocus={() => setComposerFocused(true)}
                    onBlur={() => setComposerFocused(false)}
                    isConversationActive={conversation.isConversationActive}
                    onPlus={openAddToChat}
                    onSend={() => {
                      const value = composerText;
                      void sendChat(value, language, text, session.isSignedIn).then((accepted) => {
                        if (accepted) setComposerText('');
                      });
                    }}
                  />
                </View>
              ) : null}

              {!keyboardVisible && !showAddToChat ? (
                <TabBar
                  selection={selectedTab}
                  onChange={setSelectedTab}
                  onLongPress={(tab: AppTab) => {
                    setRecentsTab(tab);
                    mediumHaptic();
                  }}
                />
              ) : null}
            </View>

            {selectedTab !== 'chat' ? (
              <View style={[styles.menuButtonRow, { paddingTop: insets.top + 8 }]}>
                <GlassCircleButton accessibilityLabel={text('Menu', 'Menu')} onPress={toggleSidebar}>
                  <ChatHeaderMenuIcon />
                </GlassCircleButton>
              </View>
            ) : null}
          </View>

          {showDismissOverlay ? (
            <Pressable
              style={styles.tapCatcher}
              onPress={closeSidebar}
              accessibilityRole="button"
              accessibilityLabel={text('Fermer le menu', 'Close menu')}
            />
          ) : null}
        </Animated.View>
      </GestureDetector>

      {recentsTab ? (
        <View style={styles.overlayLayer} pointerEvents="box-none">
        <TabRecentsOverlay
          tab={recentsTab}
          onSelect={(_item: TabRecentItem) => {
            setSelectedTab(recentsTab);
            setRecentsTab(null);
          }}
          onNewItem={() => {
            if (recentsTab === 'chat') {
              clearConversation();
              setComposerText('');
            }
            setSelectedTab(recentsTab);
            setRecentsTab(null);
          }}
          onDismiss={() => setRecentsTab(null)}
        />
        </View>
      ) : null}

      {showAddToChat ? (
        <View style={[styles.overlayLayer, { zIndex: 2 }]}>
          <AddToChatSheet onClose={closeAddToChat} />
        </View>
      ) : null}

      <Modal
        visible={showSettings}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSettings(false)}
      >
        <SettingsScreen
          onClose={() => {
            setShowSettings(false);
            void refreshProjects(text, session.isSignedIn);
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    height: '100%',
    backgroundColor: theme.background,
  },
  sidebarSlot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'flex-start',
  },
  sidebarInner: {
    flex: 1,
    width: '100%',
  },
  mainShell: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: theme.background,
    shadowColor: '#000',
    shadowRadius: 24,
    shadowOffset: { width: -6, height: 0 },
    overflow: 'hidden',
  },
  mainBackground: {
    flex: 1,
    backgroundColor: theme.background,
  },
  mainColumn: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
  },
  menuButtonRow: {
    position: 'absolute',
    left: 16,
    top: 0,
  },
  tapCatcher: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.001)',
  },
  overlayLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
  },
});