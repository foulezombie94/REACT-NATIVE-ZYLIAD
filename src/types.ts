export type AppLanguage = 'fr' | 'en';
export type AppAppearance = 'system' | 'light' | 'dark';
export type VideoFormat = 'vertical' | 'horizontal' | 'square';
export type AppTab = 'chat' | 'projects' | 'code' | 'artifacts';

export type SidebarTimestamp =
  | { kind: 'hoursAgo'; hours: number }
  | { kind: 'yesterday' }
  | { kind: 'weekday'; day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday' }
  | { kind: 'pinned' };

export type SidebarRecentChat = {
  id: string;
  title: string;
  timestamp: SidebarTimestamp;
};

export type SidebarProject = {
  id: string;
  name: string;
};

export type TabRecentItem = {
  title: string;
  subtitle: string;
};

export type ZyliadAskMessage = {
  role: string;
  content: string;
};

export type ZyliadMe = {
  userId: string;
  email?: string | null;
  displayName?: string | null;
  workspaceId: string;
  credits: number;
};

export type ZyliadProject = {
  id: string;
  title: string;
  prompt: string;
  status: string;
  updatedAt: string;
};

export type ZyliadAskResult = {
  reply: string;
  suggestions: string[];
};
