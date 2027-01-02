import {
  createClient,
  isAuthApiError,
  isAuthRetryableFetchError,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { usePreferences } from '../preferences';
import type { ZyliadMe } from '../types';
import { loadSupabaseConfig, supabaseProjectHost, type SupabaseConfigValues } from './config';
import { createZyliadAPI, type ZyliadAPI } from './client';
import { secureSessionStorage } from './secureSessionStorage';

export type SessionStatus = 'checking' | 'missingConfig' | 'unreachable' | 'connected';

type SessionSnapshot = {
  status: SessionStatus;
  projectHost: string | null;
  email: string | null;
  displayName: string | null;
  credits: number | null;
  authMessage: string | null;
};

let localize: (french: string, english: string) => string = (french) => french;

export function setSessionLocalize(fn: (french: string, english: string) => string): void {
  localize = fn;
}

function text(french: string, english: string): string {
  return localize(french, english);
}

/** Set only while the server is known to be reachable. */
let supabaseClient: SupabaseClient | null = null;
let sharedClient: SupabaseClient | null = null;
let refreshInFlight: Promise<string | null> | null = null;

const refreshBridge = {
  onExpired: () => {},
  refreshWithMessage: async (): Promise<string | null> => refreshAccessToken(),
};

let snapshot: SessionSnapshot = {
  status: 'checking',
  projectHost: null,
  email: null,
  displayName: null,
  credits: null,
  authMessage: null,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function patchSession(update: Partial<SessionSnapshot>) {
  snapshot = { ...snapshot, ...update };
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SessionSnapshot {
  return snapshot;
}

/** The signed-in client, or null while offline or not configured. */
export function getSupabase(): SupabaseClient | null {
  return supabaseClient;
}

export function sessionIsSignedIn(): boolean {
  return snapshot.email != null;
}

function isSessionExpired(session: Session): boolean {
  if (!session.expires_at) return false;
  const expiresMs = session.expires_at * 1000;
  return Date.now() >= expiresMs - 30_000;
}

export async function accessToken(): Promise<string | null> {
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) return null;
    const session = data.session;
    if (!session) return null;
    if (isSessionExpired(session)) {
      return refreshBridge.refreshWithMessage();
    }
    const token = session.access_token;
    return token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

async function performTokenRefresh(): Promise<string | null> {
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient.auth.refreshSession();
    if (error) throw error;
    const token = data.session?.access_token ?? '';
    return token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = performTokenRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

const zyliadAPI = createZyliadAPI(
  {
    accessToken,
    refreshAccessToken: () => refreshBridge.refreshWithMessage(),
  },
  text,
);

async function pingAuth(supabaseUrl: string, publishableKey: string): Promise<void> {
  const url = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/health`;
  const response = await fetch(url, {
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Auth health HTTP ${response.status}`);
  }
}

function applyMe(me: ZyliadMe) {
  const update: Partial<SessionSnapshot> = {
    displayName: me.displayName ?? null,
    credits: me.credits,
  };
  if (me.email && me.email.length > 0) {
    update.email = me.email;
  }
  patchSession(update);
}

async function refreshAccount() {
  if (!supabaseClient) return;
  const signedInEmail = snapshot.email;
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    const session = data.session;
    if (!session) {
      patchSession({ email: null, displayName: null, credits: null });
      return;
    }
    patchSession({ email: session.user.email ?? null });
    const me = await zyliadAPI.me();
    applyMe(me);
  } catch (error) {
    if (signedInEmail == null) {
      patchSession({ displayName: null, credits: null });
    } else {
      patchSession({ authMessage: error instanceof Error ? error.message : String(error) });
    }
  }
}

/** One client for the app's lifetime: two would race to refresh the same session. */
function getSharedClient(values: SupabaseConfigValues): SupabaseClient {
  if (sharedClient) return sharedClient;
  const client = createClient(values.url, values.publishableKey, {
    auth: {
      storage: secureSessionStorage,
      flowType: 'pkce',
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  sharedClient = client;

  client.auth.onAuthStateChange((event) => {
    // Also fires when the server revokes the session, not only on a manual sign-out.
    if (event === 'SIGNED_OUT') {
      patchSession({ email: null, displayName: null, credits: null });
    }
  });
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void client.auth.startAutoRefresh();
    else void client.auth.stopAutoRefresh();
  });
  return client;
}

export async function connect(): Promise<void> {
  patchSession({ status: 'checking', authMessage: null });
  const values = loadSupabaseConfig();
  if (!values) {
    patchSession({ status: 'missingConfig', projectHost: null });
    supabaseClient = null;
    return;
  }
  patchSession({ projectHost: supabaseProjectHost(values) });
  supabaseClient = getSharedClient(values);

  try {
    await pingAuth(values.url, values.publishableKey);
    patchSession({ status: 'connected' });
  } catch (error) {
    patchSession({
      status: 'unreachable',
      projectHost: null,
      authMessage: error instanceof Error ? error.message : String(error),
    });
    supabaseClient = null;
    return;
  }

  await refreshAccount();
}

function signInErrorMessage(error: unknown): string {
  if (isAuthRetryableFetchError(error)) {
    return text('Connexion impossible. Vérifiez votre réseau et réessayez.', 'Could not connect. Check your network and try again.');
  }
  if (isAuthApiError(error)) {
    if (error.code === 'invalid_credentials') {
      return text('E-mail ou mot de passe incorrect.', 'Incorrect email or password.');
    }
    if (error.code === 'email_not_confirmed') {
      return text('Confirmez votre e-mail avant de vous connecter.', 'Confirm your email before signing in.');
    }
    if (error.status === 429) {
      return text('Trop de tentatives. Réessayez dans quelques minutes.', 'Too many attempts. Try again in a few minutes.');
    }
  }
  return text('Connexion impossible. Réessayez.', 'Could not sign in. Try again.');
}

export async function signIn(email: string, password: string): Promise<void> {
  patchSession({ authMessage: null });
  if (!supabaseClient) {
    patchSession({ authMessage: text('Supabase n’est pas prêt.', 'Supabase is not ready.') });
    return;
  }
  try {
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await refreshAccount();
  } catch (error) {
    patchSession({ authMessage: signInErrorMessage(error) });
  }
}

export async function signOut(): Promise<void> {
  patchSession({ authMessage: null });
  if (!supabaseClient) return;
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    patchSession({ email: null, displayName: null, credits: null });
  } catch (error) {
    patchSession({ authMessage: error instanceof Error ? error.message : String(error) });
  }
}

export async function refreshCredits(): Promise<void> {
  if (snapshot.email == null) {
    patchSession({ credits: null });
    return;
  }
  try {
    const me = await zyliadAPI.me();
    applyMe(me);
  } catch {
    patchSession({ credits: null });
  }
}

export async function updateDisplayName(name: string): Promise<void> {
  patchSession({ authMessage: null });
  const trimmed = name.trim();
  if (trimmed.length === 0) return;
  await refreshAccount();
  if (snapshot.displayName !== trimmed) {
    patchSession({
      authMessage: text(
        'Le nom du compte est lu depuis l’API Zyliad.',
        'The account name is read from the Zyliad API.',
      ),
    });
  }
}

refreshBridge.refreshWithMessage = async () => {
  const token = await refreshAccessToken();
  if (!token) {
    patchSession({
      authMessage: text('La session a expiré. Reconnectez-vous.', 'The session expired. Sign in again.'),
    });
  }
  return token;
};

export type SessionStore = SessionSnapshot & {
  isSignedIn: boolean;
  connect: typeof connect;
  signIn: typeof signIn;
  signOut: typeof signOut;
  accessToken: typeof accessToken;
  refreshAccessToken: () => Promise<string | null>;
  refreshCredits: typeof refreshCredits;
  updateDisplayName: typeof updateDisplayName;
  zyliadAPI: ZyliadAPI;
};

function buildStore(state: SessionSnapshot): SessionStore {
  return {
    ...state,
    isSignedIn: state.email != null,
    connect,
    signIn,
    signOut,
    accessToken,
    refreshAccessToken: refreshBridge.refreshWithMessage,
    refreshCredits,
    updateDisplayName,
    zyliadAPI,
  };
}

export function useSession(): SessionStore {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return buildStore(state);
}

/** Call from a screen under PreferencesProvider so session errors follow the user locale. */
export function useBindSessionPreferences(): void {
  const { text: prefText } = usePreferences();
  useEffect(() => {
    setSessionLocalize(prefText);
    refreshBridge.refreshWithMessage = async () => {
      const token = await refreshAccessToken();
      if (!token) {
        patchSession({
          authMessage: prefText(
            'La session a expiré. Reconnectez-vous.',
            'The session expired. Sign in again.',
          ),
        });
      }
      return token;
    };
  }, [prefText]);
}

export { zyliadAPI };