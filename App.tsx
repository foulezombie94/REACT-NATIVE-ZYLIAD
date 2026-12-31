import 'react-native-gesture-handler';

import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { connect, useBindSessionPreferences } from './src/api/session';
import { PreferencesProvider, usePreferences } from './src/preferences';
import { RootScreen } from './src/screens/RootScreen';
import { theme } from './src/theme';

function AppChrome() {
  const systemScheme = useColorScheme();
  const { appearance } = usePreferences();
  useBindSessionPreferences();

  const resolvedScheme =
    appearance === 'system' ? systemScheme ?? 'light' : appearance === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    void connect();
  }, []);

  return (
    <View style={{ flex: 1, width: '100%', minWidth: 0, height: '100%', backgroundColor: theme.background }}>
      <RootScreen />
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, width: '100%', minWidth: 0, height: '100%' }}>
      <SafeAreaProvider style={{ flex: 1, width: '100%', minWidth: 0 }}>
        <PreferencesProvider>
          <AppChrome />
        </PreferencesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}