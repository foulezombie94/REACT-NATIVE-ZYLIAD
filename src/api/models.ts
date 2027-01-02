import type { ZyliadAskMessage, ZyliadAskResult, ZyliadMe, ZyliadProject } from '../types';

export type { ZyliadAskMessage, ZyliadAskResult, ZyliadMe, ZyliadProject };

export type ZyliadEventsTicket = {
  ticket: string;
  expiresIn: number;
  url: string;
};

export type ZyliadProgressCount = {
  completed: number;
  total: number;
};

export type ZyliadGeneration = {
  id: string;
  projectId: string;
  status: string;
  currentStep?: string | null;
  progressCompleted: number;
  progressTotal: number;
  errorMessage?: string | null;
};

export type ZyliadProgressEvent = {
  event: string;
  generationId: string;
  status: string;
  progress: ZyliadProgressCount;
  message: string;
  serverEventId?: string | null;
};

export type ZyliadErrorKind =
  | 'offline'
  | 'timeout'
  | 'unreachable'
  | 'interrupted'
  | 'sessionExpired'
  | 'forbidden'
  | 'notFound'
  | 'rateLimited'
  | 'invalid'
  | 'server'
  | 'unreadable'
  | 'https'
  | 'unknown';

export class ZyliadAPIError extends Error {
  statusCode?: number;
  isNetwork: boolean;
  kind?: ZyliadErrorKind;

  constructor(
    message: string,
    options?: { statusCode?: number; isNetwork?: boolean; kind?: ZyliadErrorKind },
  ) {
    super(message);
    this.name = 'ZyliadAPIError';
    this.statusCode = options?.statusCode;
    this.isNetwork = options?.isNetwork ?? false;
    this.kind = options?.kind;
  }
}

export const ZyliadGenerationStatus = {
  isTerminal(status: string): boolean {
    return status === 'completed' || status === 'failed' || status === 'cancelled';
  },
};

export function generationIsTerminal(gen: ZyliadGeneration): boolean {
  return ZyliadGenerationStatus.isTerminal(gen.status);
}

export function generationToProgressEvent(gen: ZyliadGeneration): ZyliadProgressEvent {
  return {
    event: 'generation.progress',
    generationId: gen.id,
    status: gen.status,
    progress: {
      completed: gen.progressCompleted,
      total: Math.max(gen.progressTotal, 1),
    },
    message: gen.errorMessage ?? gen.currentStep ?? gen.status,
  };
}

export function progressEventIsTerminal(event: ZyliadProgressEvent): boolean {
  return ZyliadGenerationStatus.isTerminal(event.status);
}

export function progressEventIsInterrupted(event: ZyliadProgressEvent): boolean {
  return event.status === 'failed' || event.status === 'cancelled';
}

export function progressEventDedupeKey(event: ZyliadProgressEvent): string {
  if (event.serverEventId && event.serverEventId.length > 0) {
    return `id:${event.serverEventId}`;
  }
  const id = event.generationId.toLowerCase();
  return `state:${id}|${event.status}|${event.progress.completed}|${event.progress.total}|${event.message}`;
}

export function creditsDisplay(credits: number): string {
  if (Number.isFinite(credits) && Math.round(credits) === credits) {
    return String(Math.round(credits));
  }
  return credits.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/** Parse API ISO-8601 timestamps (including long fractional seconds). */
export function parseZyliadDate(raw: string): Date | null {
  const direct = Date.parse(raw);
  if (!Number.isNaN(direct)) return new Date(direct);

  const dot = raw.indexOf('.');
  if (dot === -1) return null;
  const before = raw.slice(0, dot + 1);
  const afterDot = raw.slice(dot + 1);
  const match = /^(\d+)(.*)$/.exec(afterDot);
  if (!match) return null;
  const fraction = match[1];
  if (fraction.length <= 3) return null;
  const millis = fraction.slice(0, 3);
  const rest = fraction.slice(3) + match[2];
  const normalized = `${before}${millis}${rest}`;
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? null : new Date(parsed);
}

export type SnakeMe = {
  user_id: string;
  email?: string | null;
  display_name?: string | null;
  workspace_id: string;
  credits: number;
};

export type SnakeProject = {
  id: string;
  title: string;
  prompt: string;
  status: string;
  updated_at: string;
};

export type SnakeGeneration = {
  id: string;
  project_id: string;
  status: string;
  current_step?: string | null;
  progress_completed: number;
  progress_total: number;
  error_message?: string | null;
};

export type SnakeEventsTicket = {
  ticket: string;
  expires_in: number;
  url: string;
};

export type SnakeProgressPayload = {
  event: string;
  generation_id: string;
  status: string;
  progress: ZyliadProgressCount;
  message: string;
};

export function mapMe(raw: SnakeMe): ZyliadMe {
  return {
    userId: raw.user_id,
    email: raw.email,
    displayName: raw.display_name,
    workspaceId: raw.workspace_id,
    credits: raw.credits,
  };
}

export function mapProject(raw: SnakeProject): ZyliadProject {
  return {
    id: raw.id,
    title: raw.title,
    prompt: raw.prompt,
    status: raw.status,
    updatedAt: raw.updated_at,
  };
}

export function mapGeneration(raw: SnakeGeneration): ZyliadGeneration {
  return {
    id: raw.id,
    projectId: raw.project_id,
    status: raw.status,
    currentStep: raw.current_step,
    progressCompleted: raw.progress_completed,
    progressTotal: raw.progress_total,
    errorMessage: raw.error_message,
  };
}

export function mapEventsTicket(raw: SnakeEventsTicket): ZyliadEventsTicket {
  return {
    ticket: raw.ticket,
    expiresIn: raw.expires_in,
    url: raw.url,
  };
}

export function mapProgressEvent(raw: SnakeProgressPayload, serverEventId?: string | null): ZyliadProgressEvent {
  return {
    event: raw.event,
    generationId: raw.generation_id,
    status: raw.status,
    progress: raw.progress,
    message: raw.message,
    serverEventId,
  };
}

export type AskBody = {
  messages: ZyliadAskMessage[];
  locale: string;
};