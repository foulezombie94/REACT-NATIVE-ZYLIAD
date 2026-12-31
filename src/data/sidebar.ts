import type { SidebarProject, SidebarRecentChat, SidebarTimestamp, ZyliadProject } from '../types';

export function statusLabel(
  status: string,
  text: (french: string, english: string) => string,
): string {
  switch (status) {
    case 'draft':
      return text('Brouillon', 'Draft');
    case 'generating':
      return text('Génération', 'Generating');
    case 'ready':
      return text('Prêt', 'Ready');
    case 'failed':
      return text('Échec', 'Failed');
    default:
      return status;
  }
}

export function sidebarProjectsFrom(projects: ZyliadProject[]): SidebarProject[] {
  return projects.map((project) => ({ id: project.id, name: project.title }));
}

export function sidebarRecentsFrom(projects: ZyliadProject[], now = new Date()): SidebarRecentChat[] {
  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    timestamp: timestampFrom(project.updatedAt, now),
  }));
}

function timestampFrom(updatedAt: string, now: Date): SidebarTimestamp {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) {
    return { kind: 'hoursAgo', hours: 1 };
  }
  const hours = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 3_600_000));
  if (hours < 24 && isSameDay(date, now)) {
    return { kind: 'hoursAgo', hours: Math.max(hours, 1) };
  }
  if (isYesterday(date, now)) {
    return { kind: 'yesterday' };
  }
  const days: Array<Extract<SidebarTimestamp, { kind: 'weekday' }>['day']> = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return { kind: 'weekday', day: days[date.getDay()] ?? 'monday' };
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isYesterday(date: Date, now: Date) {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return isSameDay(date, yesterday);
}
