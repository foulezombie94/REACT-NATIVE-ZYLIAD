import 'react-native-gesture-handler';

import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { connect, useBindSessionPreferences } from './src/api/session';
import { useAppFonts } from './src/fonts';
import { PreferencesProvider } from './src/preferences';
import { RootScreen } from './src/screens/RootScreen';
import { useTheme } from './src/theme';

function AppChrome() {
  const theme = useTheme();
  useBindSessionPreferences();

  useEffect(() => {
    void connect();
  }, []);

  return (
    <View style={{ flex: 1, width: '100%', minWidth: 0, height: '100%', backgroundColor: theme.background }}>
      <RootScreen />
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useAppFonts();

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, width: '100%', minWidth: 0, height: '100%' }}>
      <SafeAreaProvider style={{ flex: 1, width: '100%', minWidth: 0 }}>
        <KeyboardProvider>
          <PreferencesProvider>
            <AppChrome />
          </PreferencesProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
