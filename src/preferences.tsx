import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_COMPOSE_COLOR } from './data/avatar';
import type { AppAppearance, AppLanguage, VideoFormat } from './types';

const KEYS = {
  language: 'zyliad.language',
  appearance: 'zyliad.appearance',
  haptics: 'zyliad.haptics',
  notifications: 'zyliad.notifications',
  generationReady: 'zyliad.generationReady',
  format: 'zyliad.format',
  duration: 'zyliad.duration',
  nickname: 'zyliad.nickname',
  instructions: 'zyliad.instructions',
  avatarColor: 'zyliad.avatarColor',
  composeColor: 'zyliad.composeColor',
} as const;

type PreferencesState = {
  language: AppLanguage;
  appearance: AppAppearance;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  generationReadyNotifications: boolean;
  defaultFormat: VideoFormat;
  defaultDuration: number;
  nickname: string;
  instructions: string;
  /** null until the user picks one; the avatar then derives it from the initials. */
  avatarColor: string | null;
  composeColor: string;
  ready: boolean;
  text: (french: string, english: string) => string;
  setLanguage: (value: AppLanguage) => void;
  setAppearance: (value: AppAppearance) => void;
  setHapticsEnabled: (value: boolean) => void;
  setNotificationsEnabled: (value: boolean) => void;
  setGenerationReadyNotifications: (value: boolean) => void;
  setDefaultFormat: (value: VideoFormat) => void;
  setDefaultDuration: (value: number) => void;
  setNickname: (value: string) => void;
  setInstructions: (value: string) => void;
  setAvatarColor: (value: string) => void;
  setComposeColor: (value: string) => void;
};

const PreferencesContext = createContext<PreferencesState | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('fr');
  const [appearance, setAppearanceState] = useState<AppAppearance>('system');
  const [hapticsEnabled, setHapticsState] = useState(true);
  const [notificationsEnabled, setNotificationsState] = useState(true);
  const [generationReadyNotifications, setGenerationReadyState] = useState(true);
  const [defaultFormat, setDefaultFormatState] = useState<VideoFormat>('vertical');
  const [defaultDuration, setDefaultDurationState] = useState(30);
  const [nickname, setNicknameState] = useState('');
  const [instructions, setInstructionsState] = useState('');
  const [avatarColor, setAvatarColorState] = useState<string | null>(null);
  const [composeColor, setComposeColorState] = useState<string>(DEFAULT_COMPOSE_COLOR);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.multiGet(Object.values(KEYS));
      const map = Object.fromEntries(stored);
      const language = map[KEYS.language];
      if (language === 'en' || language === 'fr') setLanguageState(language);
      const appearance = map[KEYS.appearance];
      if (appearance === 'light' || appearance === 'dark' || appearance === 'system') {
        setAppearanceState(appearance);
      }
      if (map[KEYS.haptics] != null) setHapticsState(map[KEYS.haptics] === '1');
      if (map[KEYS.notifications] != null) setNotificationsState(map[KEYS.notifications] === '1');
      if (map[KEYS.generationReady] != null) setGenerationReadyState(map[KEYS.generationReady] === '1');
      const format = map[KEYS.format];
      if (format === 'vertical' || format === 'horizontal' || format === 'square') {
        setDefaultFormatState(format);
      }
      const duration = Number(map[KEYS.duration]);
      if ([18, 24, 30, 48, 60].includes(duration)) setDefaultDurationState(duration);
      if (map[KEYS.nickname] != null) setNicknameState(map[KEYS.nickname] ?? '');
      if (map[KEYS.instructions] != null) setInstructionsState(map[KEYS.instructions] ?? '');
      if (map[KEYS.avatarColor]) setAvatarColorState(map[KEYS.avatarColor]);
      setComposeColorState(map[KEYS.composeColor] ?? DEFAULT_COMPOSE_COLOR);
      setReady(true);
    })();
  }, []);

  const persist = (key: string, value: string) => {
    void AsyncStorage.setItem(key, value);
  };

  const value = useMemo<PreferencesState>(
    () => ({
      language,
      appearance,
      hapticsEnabled,
      notificationsEnabled,
      generationReadyNotifications,
      defaultFormat,
      defaultDuration,
      nickname,
      instructions,
      avatarColor,
      composeColor,
      ready,
      text: (french, english) => (language === 'fr' ? french : english),
      setLanguage: (next) => {
        setLanguageState(next);
        persist(KEYS.language, next);
      },
      setAppearance: (next) => {
        setAppearanceState(next);
        persist(KEYS.appearance, next);
      },
      setHapticsEnabled: (next) => {
        setHapticsState(next);
        persist(KEYS.haptics, next ? '1' : '0');
      },
      setNotificationsEnabled: (next) => {
        setNotificationsState(next);
        persist(KEYS.notifications, next ? '1' : '0');
      },
      setGenerationReadyNotifications: (next) => {
        setGenerationReadyState(next);
        persist(KEYS.generationReady, next ? '1' : '0');
      },
      setDefaultFormat: (next) => {
        setDefaultFormatState(next);
        persist(KEYS.format, next);
      },
      setDefaultDuration: (next) => {
        setDefaultDurationState(next);
        persist(KEYS.duration, String(next));
      },
      setNickname: (next) => {
        setNicknameState(next);
        persist(KEYS.nickname, next);
      },
      setInstructions: (next) => {
        setInstructionsState(next);
        persist(KEYS.instructions, next);
      },
      setAvatarColor: (next) => {
        setAvatarColorState(next);
        persist(KEYS.avatarColor, next);
      },
      setComposeColor: (next) => {
        setComposeColorState(next);
        persist(KEYS.composeColor, next);
      },
    }),
    [
      language,
      appearance,
      hapticsEnabled,
      notificationsEnabled,
      generationReadyNotifications,
      defaultFormat,
      defaultDuration,
      nickname,
      instructions,
      avatarColor,
      composeColor,
      ready,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used within PreferencesProvider');
  return value;
}
