import type { AppLanguage } from '../../types';

export function languageNativeName(language: AppLanguage): string {
  return language === 'fr' ? 'Français' : 'English';
}