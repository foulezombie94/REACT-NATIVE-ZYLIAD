import { AppState, type AppStateStatus } from 'react-native';
import { baseURL, isAllowedAPIURL } from './config';
import { kindFromStatus, publicApiDetail } from './errors';
import {
  AskBody,
  ZyliadAPIError,
  generationToProgressEvent,
  mapEventsTicket,
  mapGeneration,
  mapMe,
  mapProgressEvent,
  mapProject,
  progressEventDedupeKey,
  progressEventIsTerminal,
  type SnakeEventsTicket,
  type SnakeGeneration,
  type SnakeMe,
  type SnakeProgressPayload,
  type SnakeProject,
  type ZyliadAskResult,
  type ZyliadEventsTicket,
  type ZyliadGeneration,
  type ZyliadMe,
  type ZyliadProgressEvent,
  type ZyliadProject,
} from './models';
import type { ZyliadAskMessage } from '../types';

export type TextFn = (french: string, english: string) => string;

export type TokenProvider = {
  accessToken: () => Promise<string | null>;
  refreshAccessToken: () => Promise<string | null>;
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

function mergeSignals(a: AbortSignal, b: AbortSignal): AbortSignal {
  if (a.aborted) return a;
  if (b.aborted) return b;
  const controller = new AbortController();
  const abort = () => controller.abort(a.reason ?? b.reason);
  a.addEventListener('abort', abort, { once: true });
  b.addEventListener('abort', abort, { once: true });
  return controller.signal;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const parent = init.signal;
  const signal = parent ? mergeSignals(parent, controller.signal) : controller.signal;
  try {
    return await fetch(url, { ...init, signal });
  } finally {
    clearTimeout(timer);
  }
}

function isTransientNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /network|timed out|timeout|connection|fetch failed|aborted/i.test(message);
}

function mappedNetworkError(error: unknown, text: TextFn): ZyliadAPIError {
  if (error instanceof ZyliadAPIError) return error;
  const message = error instanceof Error ? error.message : String(error);
  if (/not connected|offline/i.test(message)) {
    return new ZyliadAPIError(text('Pas de connexion réseau.', 'No network connection.'), {
      isNetwork: true,
      kind: 'offline',
    });
  }
  if (/timed out|timeout/i.test(message)) {
    return new ZyliadAPIError(text('Le serveur met trop de temps à répondre.', 'The server took too long to respond.'), {
      isNetwork: true,
      kind: 'timeout',
    });
  }
  if (/interrupted|connection lost|abort/i.test(message)) {
    return new ZyliadAPIError(text('La connexion a été interrompue.', 'The connection was interrupted.'), {
      isNetwork: true,
      kind: 'interrupted',
    });
  }
  return new ZyliadAPIError(text('Impossible de joindre l’API Zyliad.', 'Unable to reach the Zyliad API.'), {
    isNetwork: true,
    kind: 'unreachable',
  });
}

export type ZyliadAPI = ReturnType<typeof createZyliadAPI>;

export function createZyliadAPI(tokens: TokenProvider, text: TextFn) {
  let isForeground = AppState.currentState === 'active';
  const foregroundWaiters: Array<() => void> = [];
  let sseAbort: AbortController | null = null;

  const appStateSub = AppState.addEventListener('change', (next: AppStateStatus) => {
    if (next === 'active') {
      isForeground = true;
      const waiters = foregroundWaiters.splice(0, foregroundWaiters.length);
      waiters.forEach((resume) => resume());
    } else if (next === 'inactive' || next === 'background') {
      isForeground = false;
      sseAbort?.abort();
      sseAbort = null;
    }
  });

  const dispose = () => {
    appStateSub.remove();
    sseAbort?.abort();
  };

  async function waitUntilForeground(signal?: AbortSignal): Promise<void> {
    if (isForeground) return;
    await new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
        return;
      }
      const resume = () => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      };
      const onAbort = () => {
        const index = foregroundWaiters.indexOf(resume);
        if (index >= 0) foregroundWaiters.splice(index, 1);
        reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      foregroundWaiters.push(resume);
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  async function send(path: string, method: string, body: unknown | null, authorized: boolean): Promise<string> {
    const base = baseURL();
    if (!isAllowedAPIURL(base)) {
      throw new ZyliadAPIError(text('L’API doit utiliser HTTPS.', 'The API must use HTTPS.'), { kind: 'https' });
    }
    const url = new URL(path, `${base}/`).href;

    const retries = method === 'GET' ? 2 : 0;
    let attempt = 0;
    let didRefresh = false;

    while (true) {
      const headers: Record<string, string> = { Accept: 'application/json' };
      let payload: string | undefined;
      if (body != null) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
      }
      if (authorized) {
        const token = await tokens.accessToken();
        if (!token) {
          throw new ZyliadAPIError(text('Connectez-vous pour continuer.', 'Sign in to continue.'), {
            statusCode: 401,
            kind: 'sessionExpired',
          });
        }
        headers.Authorization = `Bearer ${token}`;
      }

      let response: Response;
      try {
        response = await fetchWithTimeout(url, { method, headers, body: payload }, 30_000);
      } catch (error) {
        if (attempt < retries && isTransientNetworkError(error)) {
          attempt += 1;
          await sleep(250 * attempt);
          continue;
        }
        throw mappedNetworkError(error, text);
      }

      if (response.status === 401 && authorized && !didRefresh) {
        didRefresh = true;
        if ((await tokens.refreshAccessToken()) != null) {
          continue;
        }
      }

      const data = await response.text();
      if (response.status < 200 || response.status >= 300) {
        const kind = kindFromStatus(response.status);
        const detail = kind === 'invalid' ? publicApiDetail(data) : undefined;
        throw new ZyliadAPIError(
          detail ?? text('La demande n’a pas pu aboutir.', 'The request could not be completed.'),
          { statusCode: response.status, kind },
        );
      }
      return data;
    }
  }

  function decodeJson<T>(raw: string): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new ZyliadAPIError(text('Réponse API illisible.', 'Unreadable API response.'), { kind: 'unreadable' });
    }
  }

  async function health(): Promise<void> {
    await send('/health', 'GET', null, false);
  }

  async function me(): Promise<ZyliadMe> {
    const data = await send('/v1/me', 'GET', null, true);
    return mapMe(decodeJson<SnakeMe>(data));
  }

  async function listProjects(): Promise<ZyliadProject[]> {
    const data = await send('/v1/projects', 'GET', null, true);
    const list = decodeJson<SnakeProject[]>(data);
    return list.map(mapProject);
  }

  async function createProject(title: string, prompt: string): Promise<ZyliadProject> {
    const data = await send('/v1/projects', 'POST', { title, prompt }, true);
    return mapProject(decodeJson<SnakeProject>(data));
  }

  async function ask(messages: ZyliadAskMessage[], locale: string): Promise<ZyliadAskResult> {
    const payload: AskBody = { messages, locale };
    const data = await send('/v1/ask', 'POST', payload, true);
    return decodeJson<ZyliadAskResult>(data);
  }

  async function generation(id: string): Promise<ZyliadGeneration> {
    const lower = id.toLowerCase();
    const data = await send(`/v1/generations/${lower}`, 'GET', null, true);
    return mapGeneration(decodeJson<SnakeGeneration>(data));
  }

  async function generationEventsTicket(id: string): Promise<ZyliadEventsTicket> {
    const lower = id.toLowerCase();
    const data = await send(`/v1/generations/${lower}/events-ticket`, 'GET', null, true);
    return mapEventsTicket(decodeJson<SnakeEventsTicket>(data));
  }

  function eventsURL(ticket: ZyliadEventsTicket): string {
    const base = baseURL();
    const raw = ticket.url.trim();
    let resolved: URL;
    try {
      if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw)) {
        resolved = new URL(raw);
      } else {
        resolved = new URL(raw, `${base}/`);
      }
    } catch {
      throw new ZyliadAPIError(text('URL de suivi de génération invalide.', 'Invalid generation tracking URL.'));
    }
    if (!isAllowedAPIURL(resolved.href)) {
      throw new ZyliadAPIError(text('URL de suivi de génération invalide.', 'Invalid generation tracking URL.'));
    }
    const params = resolved.searchParams;
    if (params.has('access_token')) {
      throw new ZyliadAPIError(
        text('Le jeton de session ne doit pas passer dans l’URL.', 'The session token must not be sent in the URL.'),
      );
    }
    const ticketValue = params.get('ticket');
    if (!ticketValue || ticketValue.length === 0) {
      throw new ZyliadAPIError(text('Ticket de suivi manquant.', 'Missing tracking ticket.'));
    }
    return resolved.href;
  }

  function fieldValue(line: string, prefix: string): string {
    let value = line.slice(prefix.length);
    if (value.startsWith(' ')) value = value.slice(1);
    return value;
  }

  function decodeProgressEvent(name: string, id: string | null, dataLines: string[]): ZyliadProgressEvent | null {
    if (dataLines.length === 0) return null;
    if (name !== 'message' && name !== 'generation.progress') return null;
    const payload = dataLines.join('\n');
    try {
      const parsed = decodeJson<SnakeProgressPayload>(payload);
      return mapProgressEvent(parsed, id);
    } catch (error) {
      if (error instanceof ZyliadAPIError) throw error;
      throw new ZyliadAPIError(text('Événement de génération illisible.', 'Unreadable generation event.'));
    }
  }

  async function recoverProgress(id: string): Promise<ZyliadProgressEvent | null> {
    try {
      const snap = await generation(id);
      return generationToProgressEvent(snap);
    } catch (error) {
      if (error instanceof ZyliadAPIError && error.statusCode === 404) throw error;
      return null;
    }
  }

  async function readSSE(
    url: string,
    lastKey: { value: string | null },
    onEvent: (event: ZyliadProgressEvent) => void,
    outerSignal?: AbortSignal,
  ): Promise<boolean> {
    sseAbort?.abort();
    const controller = new AbortController();
    sseAbort = controller;
    const signal = outerSignal ? mergeSignals(outerSignal, controller.signal) : controller.signal;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'text/event-stream' },
        signal,
      });
    } catch (error) {
      throw mappedNetworkError(error, text);
    }

    if (!response.ok) {
      const kind = kindFromStatus(response.status);
      throw new ZyliadAPIError(
        text('La demande n’a pas pu aboutir.', 'The request could not be completed.'),
        { statusCode: response.status, kind },
      );
    }

    const body = response.body;
    if (!body) {
      throw mappedNetworkError(new Error('No response body'), text);
    }

    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let eventName = 'message';
    let eventId: string | null = null;
    let dataLines: string[] = [];

    const flush = (): boolean => {
      const event = decodeProgressEvent(eventName, eventId, dataLines);
      eventName = 'message';
      eventId = null;
      dataLines = [];
      if (!event) return false;
      const key = progressEventDedupeKey(event);
      if (key !== lastKey.value) {
        lastKey.value = key;
        onEvent(event);
      }
      return progressEventIsTerminal(event);
    };

    try {
      while (true) {
        if (signal.aborted) {
          if (!isForeground) {
            throw new DOMException('Background', 'AbortError');
          }
          throw signal.reason ?? new DOMException('Aborted', 'AbortError');
        }
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline = buffer.indexOf('\n');
        while (newline >= 0) {
          let line = buffer.slice(0, newline);
          buffer = buffer.slice(newline + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);

          if (!isForeground) {
            throw new DOMException('Background', 'AbortError');
          }

          if (line.length === 0) {
            if (flush()) return true;
            continue;
          }
          if (line.startsWith(':')) continue;
          if (line.startsWith('id:')) {
            eventId = fieldValue(line, 'id:');
            continue;
          }
          if (line.startsWith('event:')) {
            eventName = fieldValue(line, 'event:');
            continue;
          }
          if (line.startsWith('data:')) {
            dataLines.push(fieldValue(line, 'data:'));
          }
          newline = buffer.indexOf('\n');
        }
      }
      if (dataLines.length > 0 || eventId != null) {
        return flush();
      }
      return false;
    } finally {
      reader.releaseLock();
      if (sseAbort === controller) sseAbort = null;
    }
  }

  async function streamOnce(
    id: string,
    lastKey: { value: string | null },
    onEvent: (event: ZyliadProgressEvent) => void,
    signal?: AbortSignal,
  ): Promise<boolean> {
    const ticket = await generationEventsTicket(id);
    const url = eventsURL(ticket);
    return readSSE(url, lastKey, onEvent, signal);
  }

  function generationEvents(
    id: string,
    signal?: AbortSignal,
  ): AsyncGenerator<ZyliadProgressEvent, void, undefined> {
    const lastKey = { value: null as string | null };
    let burstAttempts = 0;

    return (async function* () {
      while (true) {
        if (signal?.aborted) return;
        await waitUntilForeground(signal);
        if (signal?.aborted) return;

        const recoveredBefore = await recoverProgress(id);
        if (recoveredBefore) {
          const key = progressEventDedupeKey(recoveredBefore);
          if (key !== lastKey.value) {
            lastKey.value = key;
            yield recoveredBefore;
          }
          if (progressEventIsTerminal(recoveredBefore)) return;
        }

        const pending: ZyliadProgressEvent[] = [];
        try {
          const finished = await streamOnce(id, lastKey, (event) => {
            pending.push(event);
          }, signal);
          for (const event of pending) {
            yield event;
            if (progressEventIsTerminal(event)) return;
          }
          if (finished) return;
          burstAttempts = 0;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') {
            if (!isForeground) continue;
            if (signal?.aborted) return;
            throw error;
          }
          if (error instanceof ZyliadAPIError && error.statusCode === 404) throw error;
          burstAttempts += 1;
        }

        const recoveredAfter = await recoverProgress(id);
        if (recoveredAfter) {
          const key = progressEventDedupeKey(recoveredAfter);
          if (key !== lastKey.value) {
            lastKey.value = key;
            yield recoveredAfter;
          }
          if (progressEventIsTerminal(recoveredAfter)) return;
        }

        let delay: number;
        if (burstAttempts >= 20) {
          delay = 8000;
          burstAttempts = 0;
        } else {
          const exp = Math.min(Math.max(burstAttempts, 1), 4);
          delay = Math.min(8000, 400 * 2 ** exp);
        }
        await sleep(delay, signal);
      }
    })();
  }

  return {
    dispose,
    health,
    me,
    listProjects,
    createProject,
    ask,
    generation,
    generationEventsTicket,
    generationEvents,
  };
}