import type { SupabaseClient } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { getSupabase } from '../api/session';
import type { ZyliadAskMessage } from '../types';

/**
 * Conversations stored in Supabase. Row level security limits every query to the signed-in
 * account, so none of them filters by user here.
 */
export type SavedChat = {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  projectId: string | null;
};

type Row = {
  id: string;
  title: string;
  pinned: boolean;
  updated_at: string;
  project_id?: string | null;
};

const COLUMNS = 'id, title, pinned, updated_at';
const COLUMNS_WITH_PROJECT = 'id, title, pinned, updated_at, project_id';
const LIST_LIMIT = 200;
const MAX_TITLE = 60;

const listeners = new Set<() => void>();
let account: string | null = null;
let chats: SavedChat[] = [];
let hasProjectColumn = true;

const fromRow = (row: Row): SavedChat => ({
  id: row.id,
  title: row.title,
  pinned: row.pinned,
  updatedAt: row.updated_at,
  projectId: row.project_id ?? null,
});

function missingProjectColumn(error: { message?: string } | null): boolean {
  return Boolean(error?.message?.includes('project_id'));
}

function publish(next: SavedChat[]) {
  chats = [...next].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
  listeners.forEach((listener) => listener());
}

function client(): SupabaseClient {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not connected');
  return supabase;
}

/** Switches to another account's conversations. Returns false when the account didn't change. */
export function setChatAccount(email: string | null): boolean {
  if (email === account) return false;
  account = email;
  publish([]);
  void refreshChats();
  return true;
}

async function listRows() {
  if (hasProjectColumn) {
    const withProject = await client()
      .from('chat_conversations')
      .select(COLUMNS_WITH_PROJECT)
      .order('pinned', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(LIST_LIMIT);
    if (!withProject.error || !missingProjectColumn(withProject.error)) return withProject;
    hasProjectColumn = false;
  }
  return client()
    .from('chat_conversations')
    .select(COLUMNS)
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(LIST_LIMIT);
}

/** Reloads the list, keeping the current one when offline. */
export async function refreshChats(): Promise<void> {
  const owner = account;
  if (!owner) return;
  try {
    const { data, error } = await listRows();
    if (error) throw error;
    if (account === owner) publish((data as Row[]).map(fromRow));
  } catch {
    // The next refresh retries; the list already on screen stays usable.
  }
}

export async function fetchMessages(id: string): Promise<ZyliadAskMessage[]> {
  const { data, error } = await client()
    .from('chat_messages')
    .select('role, content')
    .eq('conversation_id', id)
    .order('id');
  if (error) throw error;
  return data as ZyliadAskMessage[];
}

function titleFrom(message: string): string {
  const line = message.trim().replace(/\s+/g, ' ');
  return line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE - 1).trimEnd()}…` : line;
}

async function insertChat(title: string) {
  if (hasProjectColumn) {
    const withProject = await client()
      .from('chat_conversations')
      .insert({ title })
      .select(COLUMNS_WITH_PROJECT)
      .single();
    if (!withProject.error || !missingProjectColumn(withProject.error)) return withProject;
    hasProjectColumn = false;
  }
  return client().from('chat_conversations').insert({ title }).select(COLUMNS).single();
}

export async function createChat(firstMessage: string): Promise<string> {
  const owner = account;
  const { data, error } = await insertChat(titleFrom(firstMessage));
  if (error) throw error;
  const chat = fromRow(data as Row);
  if (account === owner) publish([chat, ...chats]);
  return chat.id;
}

export async function addMessage(id: string, message: ZyliadAskMessage): Promise<void> {
  const { error } = await client()
    .from('chat_messages')
    .insert({ conversation_id: id, role: message.role, content: message.content });
  if (error) throw error;
  const now = new Date().toISOString();
  publish(chats.map((chat) => (chat.id === id ? { ...chat, updatedAt: now } : chat)));
}

async function updateChat(
  id: string,
  payload: { title?: string; pinned?: boolean; project_id?: string | null },
) {
  if (hasProjectColumn) {
    const withProject = await client()
      .from('chat_conversations')
      .update(payload)
      .eq('id', id)
      .select(COLUMNS_WITH_PROJECT)
      .single();
    if (!withProject.error || !missingProjectColumn(withProject.error) || payload.project_id !== undefined) {
      return withProject;
    }
    hasProjectColumn = false;
  }
  return client().from('chat_conversations').update(payload).eq('id', id).select(COLUMNS).single();
}

export async function editChat(
  id: string,
  change: Partial<Pick<SavedChat, 'title' | 'pinned' | 'projectId'>>,
): Promise<void> {
  const payload: { title?: string; pinned?: boolean; project_id?: string | null } = {};
  if (change.title !== undefined) payload.title = change.title;
  if (change.pinned !== undefined) payload.pinned = change.pinned;
  if (change.projectId !== undefined) {
    if (!hasProjectColumn) throw new Error('project_id is not available');
    payload.project_id = change.projectId;
  }
  // select() makes a row hidden by access rules an error instead of a silent no-op.
  const { data, error } = await updateChat(id, payload);
  if (error) throw error;
  const updated = fromRow(data as Row);
  publish(chats.map((chat) => (chat.id === id ? updated : chat)));
}

export async function deleteChat(id: string): Promise<void> {
  const { error } = await client().from('chat_conversations').delete().eq('id', id);
  if (error) throw error;
  publish(chats.filter((chat) => chat.id !== id));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getChats = () => chats;

export function useSavedChats(): SavedChat[] {
  return useSyncExternalStore(subscribe, getChats, getChats);
}
