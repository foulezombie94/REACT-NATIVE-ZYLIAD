import { statusLabel } from './sidebar';
import type { AppTab, TabRecentItem, ZyliadProject } from '../types';

export const appTabs: AppTab[] = ['chat', 'projects', 'explore'];

export function tabTitle(tab: AppTab, text: (french: string, english: string) => string): string {
  switch (tab) {
    case 'chat':
      return text('Chat', 'Chat');
    case 'projects':
      return text('Projets', 'Projects');
    case 'explore':
      return text('Explorer', 'Explore');
  }
}

export function tabRecentItems(
  tab: AppTab,
  text: (french: string, english: string) => string,
  projects: ZyliadProject[] = [],
): TabRecentItem[] {
  switch (tab) {
    case 'chat':
    case 'projects':
      return projects.map((project) => ({
        title: project.title,
        subtitle: tab === 'chat' ? text('Projet', 'Project') : statusLabel(project.status, text),
      }));
    case 'explore':
      return [];
  }
}

export function tabNewItemTitle(tab: AppTab, text: (french: string, english: string) => string): string {
  switch (tab) {
    case 'chat':
      return text('Nouvelle discussion', 'New chat');
    case 'projects':
      return text('Nouveau projet', 'New project');
    case 'explore':
      return text('Explorer', 'Explore');
  }
}

export function tabPlaceholderCopy(
  tab: AppTab,
  text: (french: string, english: string) => string,
): string {
  switch (tab) {
    case 'chat':
      return text('Comment puis-je vous aider aujourd’hui ?', 'How can I help you today?');
    case 'projects':
      return text(
        'Vos projets Zyliad apparaîtront ici.',
        'Your Zyliad projects will appear here.',
      );
    case 'explore':
      return text('Rien à explorer pour le moment.', 'Nothing to explore yet.');
  }
}