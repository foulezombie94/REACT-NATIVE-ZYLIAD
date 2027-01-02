import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import {
  KeyboardEvents,
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../api/session';
import { clearConversation, refreshProjects, sendChat, useConversation } from '../chat/conversation';
import { rotateHomeGreeting } from '../data/greetings';
import { deleteChat, editChat, refreshChats, setChatAccount, useSavedChats } from '../chat/savedChats';
import type { ChatSearch } from '../chat/search';
import { AddToChatSheet } from '../components/AddToChatSheet';
import { ChatDialog } from '../components/ChatDialog';
import { ChatMenu } from '../components/ChatMenu';
import { Composer, composerRestingHeight } from '../components/Composer';
import { GlassCircleButton } from '../components/GlassCircleButton';
import { Sidebar } from '../components/Sidebar';
import { TabBar, tabBarHeight } from '../components/TabBar';
import { TabPlaceholder } from '../components/TabPlaceholder';
import { TabRecentsOverlay } from '../components/TabRecentsOverlay';
import { useDrawer } from '../components/useDrawer';
import { usePreferences } from '../preferences';
import { ChatHomeScreen } from './ChatHomeScreen';
import { LoginScreen } from './LoginScreen';
import { SettingsScreen } from './SettingsScreen';
import { createThemedStyles, useTheme } from '../theme';
import type { AppTab, TabRecentItem } from '../types';
import { AppIcon } from '../components/AppIcon';

export function RootScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { text, hapticsEnabled, language, textScale } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const sidebarWidth = windowWidth * 0.85;

  const [selectedTab, setSelectedTab] = useState<AppTab>('chat');
  const [composerText, setComposerText] = useState('');
  const [recentsTab, setRecentsTab] = useState<AppTab | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [accountPage, setAccountPage] = useState<'login' | 'settings'>('settings');
  const [showAddToChat, setShowAddToChat] = useState(false);
  const keyboard = useReanimatedKeyboardAnimation();
  const composerGrowth = useSharedValue(0);
  const barHeight = tabBarHeight(insets.bottom);
  // The bar stays mounted behind the keyboard; fading hides it behind translucent keyboards.
  const tabBarStyle = useAnimatedStyle(() => ({ opacity: 1 - keyboard.progress.get() }));
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [chatDialog, setChatDialog] = useState<'rename' | 'delete' | null>(null);
  const [chatSearch, setChatSearch] = useState<ChatSearch | null>(null);
  const savedChats = useSavedChats();
  const currentChat = savedChats.find((chat) => chat.id === conversation.chatId);

  const lightHaptic = useCallback(() => {
    if (!hapticsEnabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [hapticsEnabled]);

  const onSidebarChange = useCallback(() => {
    setShowAddToChat(false);
    lightHaptic();
  }, [lightHaptic]);

  const showComposer = selectedTab === 'chat' && !chatSearch;
  const composerSpace = showComposer ? composerRestingHeight(conversation.isConversationActive, textScale) : 0;
  const reservedBottom = useDerivedValue(() => {
    const lift = Math.max(-keyboard.height.get() - barHeight, 0);
    return barHeight + composerSpace + (showComposer ? composerGrowth.get() + lift : 0);
  });

  const {
    open: sidebarOpen,
    progress: sidebarProgress,
    gesture: sidebarGesture,
    setDrawerOpen: setSidebarOpen,
  } = useDrawer({
    width: sidebarWidth,
    screenHeight: windowHeight,
    reservedBottom,
    onChange: onSidebarChange,
  });

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    // Android's back button hides the keyboard but leaves the input focused.
    const sub = KeyboardEvents.addListener('keyboardWillHide', () => Keyboard.dismiss());
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Never leave one account's conversation on screen for the next one.
    if (setChatAccount(session.email)) clearConversation();
  }, [session.email]);

  useEffect(() => {
    // Opening hides the chat's keyboard; closing hides the sidebar search's.
    Keyboard.dismiss();
    if (sidebarOpen) void refreshChats();
  }, [sidebarOpen]);

  useEffect(() => {
    void refreshProjects(text, session.isSignedIn);
  }, [text, session.isSignedIn]);

  useEffect(() => {
    if (!showSettings) {
      void refreshProjects(text, session.isSignedIn);
    }
  }, [showSettings, text, session.isSignedIn]);

  const mediumHaptic = useCallback(() => {
    if (!hapticsEnabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [hapticsEnabled]);

  const closeSidebar = useCallback(() => setSidebarOpen(false), [setSidebarOpen]);
  const openSidebar = useCallback(() => setSidebarOpen(true), [setSidebarOpen]);

  const openAddToChat = useCallback(() => {
    Keyboard.dismiss();
    setShowAddToChat((shown) => !shown);
  }, []);

  const closeAccount = useCallback(() => setShowSettings(false), []);

  const closeAddToChat = useCallback(() => {
    setShowAddToChat(false);
  }, []);

  const changeTab = useCallback((tab: AppTab) => {
    setSelectedTab(tab);
    setShowAddToChat(false);
    Keyboard.dismiss();
  }, []);

  // The sidebar drifts in slightly behind the page, which slides away and rounds its corners.
  const sidebarStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(sidebarProgress.get(), [0, 1], [-32, 0]) }],
  }));
  const shellStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sidebarProgress.get() * sidebarWidth }],
    borderRadius: interpolate(sidebarProgress.get(), [0, 0.15], [0, 28], 'clamp'),
    shadowOpacity: sidebarProgress.get() * 0.18,
  }));

  const openChatMenu = useCallback(() => {
    Keyboard.dismiss();
    setShowChatMenu(true);
  }, []);
  const closeChatMenu = useCallback(() => setShowChatMenu(false), []);
  const closeChatDialog = useCallback(() => setChatDialog(null), []);

  const shareChat = () => {
    const lines = conversation.messages.map(
      (turn) => `${turn.role === 'user' ? text('Vous', 'You') : 'Zyliad'} : ${turn.content}`,
    );
    const title = currentChat?.title ?? text('Discussion Zyliad', 'Zyliad chat');
    Share.share({ title, message: [title, ...lines].join('\n\n') }).catch(() => {
      // Sharing was cancelled or isn't available on this device.
    });
  };

  const togglePin = () => {
    if (!currentChat) return;
    editChat(currentChat.id, { pinned: !currentChat.pinned }).catch(() => {
      Alert.alert(
        text('Échec', 'That didn’t work'),
        text('Vérifiez votre connexion et réessayez.', 'Check your connection and try again.'),
      );
    });
  };

  const confirmChatDialog = async (title: string) => {
    if (!currentChat) return;
    if (chatDialog === 'rename') {
      await editChat(currentChat.id, { title });
    } else {
      await deleteChat(currentChat.id);
      clearConversation();
    }
  };

  const tabBody = useMemo(() => {
    switch (selectedTab) {
      case 'chat':
        return (
          <ChatHomeScreen
            onMenu={openSidebar}
            onMore={openChatMenu}
            search={chatSearch}
            onSearchChange={setChatSearch}
            bottomOffset={barHeight + composerSpace}
            composerGrowth={composerGrowth}
            onBackgroundTap={() => Keyboard.dismiss()}
          />
        );
      case 'projects':
      case 'explore':
        return <TabPlaceholder tab={selectedTab} />;
      default:
        return null;
    }
  }, [barHeight, chatSearch, composerGrowth, composerSpace, openChatMenu, selectedTab, openSidebar]);

  return (
    <View style={styles.root}>
      <GestureDetector gesture={sidebarGesture}>
      <View style={styles.drawerArea} collapsable={false}>
      <View style={[styles.sidebarSlot, { width: sidebarWidth }]}>
        <Animated.View
          style={[styles.sidebarInner, sidebarStyle]}
          pointerEvents={sidebarOpen ? 'auto' : 'none'}
          importantForAccessibility={sidebarOpen ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!sidebarOpen}
        >
          <Sidebar
            open={sidebarOpen}
            onClose={closeSidebar}
            onSelectTab={(tab: AppTab) => {
              changeTab(tab);
              setChatSearch(null);
              closeSidebar();
            }}
            onNewChat={() => {
              changeTab('chat');
              setChatSearch(null);
              setComposerText('');
              rotateHomeGreeting();
              clearConversation();
              closeSidebar();
            }}
            onAccount={() => {
              setAccountPage(session.isSignedIn ? 'settings' : 'login');
              setShowSettings(true);
            }}
          />
        </Animated.View>
      </View>

        <Animated.View style={[styles.mainShell, shellStyle]}>
          <View style={styles.mainBackground} pointerEvents={sidebarOpen ? 'none' : 'auto'}>
            <View style={styles.mainColumn}>
              <View style={styles.tabContent}>
                {tabBody}
                {showAddToChat ? <AddToChatSheet onClose={closeAddToChat} /> : null}
              </View>

              <View style={{ height: composerSpace }} />

              <Animated.View style={tabBarStyle}>
                <TabBar
                  selection={selectedTab}
                  onChange={changeTab}
                  onLongPress={(tab: AppTab) => {
                    if (tab === 'explore') return;
                    setRecentsTab(tab);
                    mediumHaptic();
                  }}
                />
              </Animated.View>

              {showComposer ? (
                // Rests on the tab bar and follows the keyboard frame by frame.
                <KeyboardStickyView
                  offset={{ closed: 0, opened: barHeight }}
                  style={[styles.composerDock, { bottom: barHeight }]}
                  pointerEvents="box-none"
                >
                  <Composer
                    text={composerText}
                    onChangeText={setComposerText}
                    onFocus={showAddToChat ? closeAddToChat : undefined}
                    isConversationActive={conversation.isConversationActive}
                    growth={composerGrowth}
                    onPlus={openAddToChat}
                    onSend={() => {
                      const value = composerText;
                      void sendChat(value, language, text, session.isSignedIn).then((accepted) => {
                        if (accepted) setComposerText('');
                      });
                    }}
                  />
                </KeyboardStickyView>
              ) : null}
            </View>

            {selectedTab !== 'chat' ? (
              <View style={[styles.menuButtonRow, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
                <GlassCircleButton accessibilityLabel={text('Menu', 'Menu')} onPress={openSidebar}>
                  <AppIcon name="menu" size={22} color={theme.icon} />
                </GlassCircleButton>
              </View>
            ) : null}
          </View>

          {sidebarOpen ? (
            <Pressable
              style={styles.tapCatcher}
              onPress={closeSidebar}
              accessibilityRole="button"
              accessibilityLabel={text('Fermer le menu', 'Close menu')}
            />
          ) : null}
        </Animated.View>
      </View>
      </GestureDetector>

      {recentsTab ? (
        <View style={styles.overlayLayer} pointerEvents="box-none">
        <TabRecentsOverlay
          tab={recentsTab}
          onSelect={(_item: TabRecentItem) => {
            changeTab(recentsTab);
            setRecentsTab(null);
          }}
          onNewItem={() => {
            if (recentsTab === 'chat') {
              rotateHomeGreeting();
              clearConversation();
              setChatSearch(null);
              setComposerText('');
            }
            changeTab(recentsTab);
            setRecentsTab(null);
          }}
          onDismiss={() => setRecentsTab(null)}
        />
        </View>
      ) : null}

      {showChatMenu ? (
        <View style={styles.overlayLayer}>
          <ChatMenu
            pinned={currentChat?.pinned ?? false}
            saved={currentChat != null}
            onShare={shareChat}
            onSearch={() => setChatSearch({ query: '', index: 0 })}
            onRename={() => setChatDialog('rename')}
            onTogglePin={togglePin}
            onDelete={() => setChatDialog('delete')}
            onDismiss={closeChatMenu}
          />
        </View>
      ) : null}

      {chatDialog && currentChat ? (
        <View style={styles.overlayLayer}>
          <ChatDialog
            mode={chatDialog}
            title={currentChat.title}
            onConfirm={confirmChatDialog}
            onDismiss={closeChatDialog}
          />
        </View>
      ) : null}

      <Modal
        visible={showSettings}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeAccount}
      >
        {accountPage === 'login' ? (
          <LoginScreen onClose={closeAccount} />
        ) : (
          <SettingsScreen onClose={closeAccount} onSignIn={() => setAccountPage('login')} />
        )}
      </Modal>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    height: '100%',
    backgroundColor: theme.background,
  },
  drawerArea: {
    flex: 1,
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
  composerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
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
    backgroundColor: 'transparent',
    zIndex: 4,
  },
  overlayLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
  },
}));