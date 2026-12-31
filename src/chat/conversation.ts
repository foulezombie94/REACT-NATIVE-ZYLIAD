import { useSyncExternalStore } from 'react';
import { zyliadAPI } from '../api/session';
import { ZyliadAPIError } from '../api/models';
import type { ZyliadAskMessage, ZyliadProject } from '../types';

export type ChatTurn = {
  id: string;
  role: string;
  content: string;
};

export type ConversationSnapshot = {
  messages: ChatTurn[];
  isSending: boolean;
  chatError: string | null;
  suggestions: string[];
  projects: ZyliadProject[];
  isLoadingProjects: boolean;
  projectsError: string | null;
  didLoadProjects: boolean;
};

type TextFn = (french: string, english: string) => string;

const listeners = new Set<() => void>();

let snapshot: ConversationSnapshot = {
  messages: [],
  isSending: false,
  chatError: null,
  suggestions: [],
  projects: [],
  isLoadingProjects: false,
  projectsError: null,
  didLoadProjects: false,
};

function emit() {
  listeners.forEach((listener) => listener());
}

function patch(update: Partial<ConversationSnapshot>) {
  snapshot = { ...snapshot, ...update };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

function newId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isConversationActive(state: ConversationSnapshot = snapshot): boolean {
  return state.messages.length > 0 || state.chatError != null || state.isSending;
}

export function clearConversation() {
  patch({
    messages: [],
    chatError: null,
    suggestions: [],
    isSending: false,
  });
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ZyliadAPIError) {
    const message = error.message.trim();
    if (message.length > 0) return message;
  }
  if (error instanceof Error) {
    const described = error.message.trim();
    if (described.length > 0) return described;
  }
  return fallback;
}

export async function sendChat(
  raw: string,
  locale: string,
  text: TextFn,
  isSignedIn: boolean,
): Promise<boolean> {
  const content = raw.trim();
  if (!content || snapshot.isSending) return false;

  if (!isSignedIn) {
    patch({
      chatError: text(
        'Connectez-vous depuis Paramètres pour envoyer un message.',
        'Sign in from Settings to send a message.',
      ),
    });
    return false;
  }

  const userTurn: ChatTurn = { id: newId(), role: 'user', content };
  const messages = [...snapshot.messages, userTurn];
  patch({
    messages,
    chatError: null,
    suggestions: [],
    isSending: true,
  });

  const history: ZyliadAskMessage[] = messages.map((turn) => ({
    role: turn.role,
    content: turn.content,
  }));

  try {
    const result = await zyliadAPI.ask(history, locale);
    patch({
      messages: [...snapshot.messages, { id: newId(), role: 'assistant', content: result.reply }],
      suggestions: result.suggestions,
      isSending: false,
    });
    return true;
  } catch (error) {
    patch({
      chatError: apiErrorMessage(
        error,
        text('Impossible d’obtenir une réponse.', 'Could not get a reply.'),
      ),
      isSending: false,
    });
    return true;
  }
}

export async function refreshProjects(text: TextFn, isSignedIn: boolean): Promise<void> {
  if (!isSignedIn) {
    patch({
      projects: [],
      projectsError: text(
        'Connectez-vous depuis Paramètres pour voir vos projets.',
        'Sign in from Settings to see your projects.',
      ),
      didLoadProjects: true,
      isLoadingProjects: false,
    });
    return;
  }

  patch({ isLoadingProjects: true });
  try {
    const projects = await zyliadAPI.listProjects();
    patch({
      projects,
      projectsError: null,
      didLoadProjects: true,
      isLoadingProjects: false,
    });
  } catch (error) {
    patch({
      projects: [],
      projectsError: apiErrorMessage(
        error,
        text('Impossible de charger les projets.', 'Could not load projects.'),
      ),
      didLoadProjects: true,
      isLoadingProjects: false,
    });
  }
}

export function useConversation(): ConversationSnapshot & {
  isConversationActive: boolean;
  clearConversation: typeof clearConversation;
} {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    ...state,
    isConversationActive: isConversationActive(state),
    clearConversation,
  };
}
