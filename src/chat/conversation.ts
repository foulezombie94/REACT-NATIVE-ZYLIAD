import { useSyncExternalStore } from 'react';
import { classifyError, type AppIssue } from '../api/errors';
import { zyliadAPI } from '../api/session';
import { ZyliadAPIError } from '../api/models';
import type { ZyliadAskMessage, ZyliadProject } from '../types';
import { addMessage, createChat, fetchMessages } from './savedChats';

export type ChatTurn = {
  id: string;
  role: string;
  content: string;
};

export type ConversationSnapshot = {
  /** Database id, or null until the first message has been saved. */
  chatId: string | null;
  isLoadingMessages: boolean;
  messages: ChatTurn[];
  isSending: boolean;
  chatIssue: AppIssue | null;
  suggestions: string[];
  projects: ZyliadProject[];
  isLoadingProjects: boolean;
  projectsIssue: AppIssue | null;
  didLoadProjects: boolean;
};

type TextFn = (french: string, english: string) => string;

const listeners = new Set<() => void>();

/** Changes whenever another conversation is shown, so late replies never land in the wrong one. */
let conversationKey = 0;

let snapshot: ConversationSnapshot = {
  chatId: null,
  isLoadingMessages: false,
  messages: [],
  isSending: false,
  chatIssue: null,
  suggestions: [],
  projects: [],
  isLoadingProjects: false,
  projectsIssue: null,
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
  return state.messages.length > 0 || state.chatIssue != null || state.isSending || state.isLoadingMessages;
}

export function clearConversation() {
  conversationKey += 1;
  patch({
    chatId: null,
    isLoadingMessages: false,
    messages: [],
    chatIssue: null,
    suggestions: [],
    isSending: false,
  });
}

export async function openConversation(id: string, text: TextFn): Promise<void> {
  clearConversation();
  const key = conversationKey;
  patch({ isLoadingMessages: true });
  try {
    const messages = await fetchMessages(id);
    if (key !== conversationKey) return;
    patch({
      chatId: id,
      messages: messages.map((message) => ({ id: newId(), ...message })),
      isLoadingMessages: false,
    });
  } catch (error) {
    if (key !== conversationKey) return;
    patch({
      chatIssue: { ...classifyError(error), context: 'openChat' },
      isLoadingMessages: false,
    });
  }
}

export async function sendChat(
  raw: string,
  locale: string,
  text: TextFn,
  isSignedIn: boolean,
): Promise<boolean> {
  const content = raw.trim();
  if (!content || snapshot.isSending || snapshot.isLoadingMessages) return false;

  if (!isSignedIn) {
    patch({ chatIssue: { kind: 'sessionExpired', context: 'chat' } });
    return false;
  }

  const key = conversationKey;
  const userTurn: ChatTurn = { id: newId(), role: 'user', content };
  const messages = [...snapshot.messages, userTurn];
  patch({
    messages,
    chatIssue: null,
    suggestions: [],
    isSending: true,
  });

  const history: ZyliadAskMessage[] = messages.map((turn) => ({
    role: turn.role,
    content: turn.content,
  }));

  const savedQuestion = saveQuestion(snapshot.chatId, content, key);
  let update: Partial<ConversationSnapshot>;
  let saved: boolean;

  try {
    const result = await zyliadAPI.ask(history, locale);
    saved = await settled(
      savedQuestion.then((id) => addMessage(id, { role: 'assistant', content: result.reply })),
    );
    update = {
      messages: [...messages, { id: newId(), role: 'assistant', content: result.reply }],
      suggestions: result.suggestions,
    };
  } catch (error) {
    saved = await settled(savedQuestion);
    update = { chatIssue: { ...classifyError(error), context: 'chat' } };
  }

  // Another conversation is on screen now; this one is already in the database.
  if (key !== conversationKey) return true;
  patch({
    isSending: false,
    ...(saved ? null : { chatIssue: { kind: 'unknown', context: 'saveChat' } }),
    ...update,
  });
  return true;
}

async function saveQuestion(chatId: string | null, content: string, key: number): Promise<string> {
  const id = chatId ?? (await createChat(content));
  if (key === conversationKey && snapshot.chatId !== id) patch({ chatId: id });
  await addMessage(id, { role: 'user', content });
  return id;
}

async function settled(work: Promise<unknown>): Promise<boolean> {
  try {
    await work;
    return true;
  } catch {
    return false;
  }
}

export async function createProject(title: string, text: TextFn): Promise<ZyliadProject> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new ZyliadAPIError(text('Donnez un nom au projet.', 'Give the project a name.'), {
      kind: 'invalid',
      statusCode: 400,
    });
  }
  const project = await zyliadAPI.createProject(
    trimmed,
    text(`Projet vidéo : ${trimmed}`, `Video project: ${trimmed}`),
  );
  patch({
    projects: [project, ...snapshot.projects.filter((item) => item.id !== project.id)],
    projectsIssue: null,
    didLoadProjects: true,
  });
  return project;
}

export async function refreshProjects(_text: TextFn, isSignedIn: boolean): Promise<void> {
  if (!isSignedIn) {
    patch({
      projects: [],
      projectsIssue: null,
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
      projectsIssue: null,
      didLoadProjects: true,
      isLoadingProjects: false,
    });
  } catch (error) {
    patch({
      projectsIssue: { ...classifyError(error), context: 'projects' },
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
