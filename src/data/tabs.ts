import { statusLabel } from './sidebar';
import type { AppTab, TabRecentItem, ZyliadProject } from '../types';

export const appTabs: AppTab[] = ['chat', 'projects', 'code', 'artifacts'];

export function tabTitle(tab: AppTab, text: (french: string, english: string) => string): string {
  switch (tab) {
    case 'chat':
      return text('Chat', 'Chat');
    case 'projects':
      return text('Projets', 'Projects');
    case 'code':
      return text('Code', 'Code');
    case 'artifacts':
      return text('Artéfacts', 'Artifacts');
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
    case 'code':
    case 'artifacts':
      return [];
  }
}

export function tabNewItemTitle(tab: AppTab, text: (french: string, english: string) => string): string {
  switch (tab) {
    case 'chat':
      return text('Nouvelle discussion', 'New chat');
    case 'projects':
      return text('Nouveau projet', 'New project');
    case 'code':
      return text('Nouvelle session', 'New session');
    case 'artifacts':
      return text('Nouvel artéfact', 'New artifact');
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
    case 'code':
      return text(
        'Les sessions Code ne sont pas encore reliées au backend.',
        'Code sessions are not connected to the backend yet.',
      );
    case 'artifacts':
      return text(
        'Les artéfacts ne sont pas encore reliés au backend.',
        'Artifacts are not connected to the backend yet.',
      );
  }
}