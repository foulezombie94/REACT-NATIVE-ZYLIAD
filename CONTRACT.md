# Zyliad React Native contract

This app is a visual and behavioral copy of the iOS SwiftUI Zyliad AI client.

Shared files already exist and must not be rewritten:
- `src/theme.ts`
- `src/types.ts`
- `src/preferences.tsx`

UI strings default to French through `usePreferences().text(fr, en)`.
No Claude branding. Product name is Zyliad AI. Home mark is a serif `Z`.
Do not commit secrets. Do not read or print `Supabase.local.plist`.

Expected module exports:
- `src/components/GlassCircleButton.tsx` → `GlassCircleButton`
- `src/components/ZyliadMark.tsx` → `ZyliadMark`
- `src/screens/RootScreen.tsx` → `RootScreen`
- `src/screens/ChatHomeScreen.tsx` → `ChatHomeScreen`
- `src/screens/SettingsScreen.tsx` → `SettingsScreen`
- `src/components/ChatHeader.tsx` → `ChatHeader`
- `src/components/Composer.tsx` → `Composer`
- `src/components/AddToChatSheet.tsx` → `AddToChatSheet`
- `src/components/Sidebar.tsx` → `Sidebar`
- `src/components/TabBar.tsx` → `TabBar`
- `src/components/TabPlaceholder.tsx` → `TabPlaceholder`
- `src/components/TabRecentsOverlay.tsx` → `TabRecentsOverlay`
- `src/data/tabs.ts` → tab helpers
- `src/data/sidebar.ts` → sidebar project mapping
- `src/api/session.ts` → `useSession` / session store
- `src/api/client.ts` → Zyliad API client
