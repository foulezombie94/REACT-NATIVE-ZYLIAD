export type SupabaseConfigValues = {
  url: string;
  publishableKey: string;
};

const PLACEHOLDER_MARKERS = ['YOUR_PROJECT', 'YOUR_SUPABASE'];

function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_MARKERS.some((marker) => value.includes(marker));
}

function parseSupabaseValues(rawURL: string, key: string): SupabaseConfigValues | null {
  const url = rawURL.trim();
  const publishableKey = key.trim();
  if (!url || !publishableKey || isPlaceholder(url) || isPlaceholder(publishableKey)) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }
  return { url: parsed.href.replace(/\/$/, ''), publishableKey };
}

export function loadSupabaseConfig(): SupabaseConfigValues | null {
  const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const envKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (envUrl && envKey) {
    const fromEnv = parseSupabaseValues(envUrl, envKey);
    if (fromEnv) return fromEnv;
  }

  try {
    // Metro resolves this only when the gitignored file exists locally.
    const local = require('../../supabase.local.json') as {
      SUPABASE_URL?: string;
      SUPABASE_PUBLISHABLE_KEY?: string;
    };
    if (local.SUPABASE_URL && local.SUPABASE_PUBLISHABLE_KEY) {
      return parseSupabaseValues(local.SUPABASE_URL, local.SUPABASE_PUBLISHABLE_KEY);
    }
  } catch {
    // Missing local config is normal until the developer copies supabase.example.json.
  }
  return null;
}

const DEFAULT_DEV_BASE = 'http://127.0.0.1:8080';
const DEFAULT_RELEASE_BASE = 'https://localhost';

export function isLocalHost(host: string): boolean {
  const lower = host.toLowerCase();
  return lower === '127.0.0.1' || lower === 'localhost' || lower === '::1';
}

export function isAllowedAPIURL(urlString: string): boolean {
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    return false;
  }
  const scheme = url.protocol.replace(':', '').toLowerCase();
  const host = url.hostname.toLowerCase();
  if (!host) return false;
  if (scheme === 'https') return true;
  if (typeof __DEV__ !== 'undefined' && __DEV__ && scheme === 'http' && isLocalHost(host)) {
    return true;
  }
  return false;
}

function parseAPIBase(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('YOUR_')) return null;
  try {
    const url = new URL(trimmed);
    if (!isAllowedAPIURL(url.href)) return null;
    return url.href.replace(/\/$/, '');
  } catch {
    return null;
  }
}

export function baseURL(): string {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) {
    const fromEnv = parseAPIBase(env);
    if (fromEnv) return fromEnv;
  }

  try {
    const local = require('../../api.local.json') as { API_URL?: string };
    if (local.API_URL) {
      const fromFile = parseAPIBase(local.API_URL);
      if (fromFile) return fromFile;
    }
  } catch {
    // Optional override file.
  }

  return typeof __DEV__ !== 'undefined' && __DEV__ ? DEFAULT_DEV_BASE : DEFAULT_RELEASE_BASE;
}

export function supabaseProjectHost(config: SupabaseConfigValues): string | null {
  try {
    return new URL(config.url).host;
  } catch {
    return null;
  }
}