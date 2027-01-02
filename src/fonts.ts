import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono/500Medium';
import { GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono/600SemiBold';
import { useFonts } from 'expo-font';

export const GEIST = 'Geist';
export const GEIST_MONO = 'Geist Mono';

export function useAppFonts() {
  return useFonts([
    {
      fontFamily: GEIST,
      fontDefinitions: [
        { path: Geist_400Regular, weight: 400, style: 'normal' },
        { path: Geist_500Medium, weight: 500, style: 'normal' },
        { path: Geist_600SemiBold, weight: 600, style: 'normal' },
        { path: Geist_700Bold, weight: 700, style: 'normal' },
      ],
    },
    {
      fontFamily: GEIST_MONO,
      fontDefinitions: [
        { path: GeistMono_400Regular, weight: 400, style: 'normal' },
        { path: GeistMono_500Medium, weight: 500, style: 'normal' },
        { path: GeistMono_600SemiBold, weight: 600, style: 'normal' },
      ],
    },
  ]);
}
