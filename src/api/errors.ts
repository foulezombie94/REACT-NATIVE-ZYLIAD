import { ZyliadAPIError, type ZyliadErrorKind } from './models';

export type AppErrorKind = ZyliadErrorKind;

export type AppIssue = {
  kind: AppErrorKind;
  /** Safe, user-facing detail from the server, used only for invalid requests. */
  detail?: string;
  context?: ErrorContext;
};

export type ErrorContext = 'projects' | 'createProject' | 'chat' | 'openChat' | 'saveChat';

export type AppErrorAction = 'retry' | 'signIn' | 'none';

type TextFn = (french: string, english: string) => string;

const TECHNICAL =
  /^(failed to fetch|network request failed|load failed|api error \d+|erreur api \d+|unexpected token|json parse)/i;

export function kindFromStatus(status: number): AppErrorKind {
  if (status === 401) return 'sessionExpired';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 429) return 'rateLimited';
  if (status === 400 || status === 422) return 'invalid';
  if (status >= 500) return 'server';
  return 'unknown';
}

/** Pull a short message out of a JSON or plain-text API body. Drops HTML and dumps. */
export function publicApiDetail(body: string): string | undefined {
  const trimmed = body.trim();
  if (!trimmed || trimmed.startsWith('<') || trimmed.length > 180) return undefined;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: unknown; message?: unknown; detail?: unknown };
      const value = parsed.error ?? parsed.message ?? parsed.detail;
      if (typeof value === 'string' && value.trim() && value.trim().length <= 180) {
        return value.trim();
      }
    } catch {
      return undefined;
    }
    return undefined;
  }
  if (TECHNICAL.test(trimmed)) return undefined;
  return trimmed;
}

export function classifyError(error: unknown): AppIssue {
  if (error instanceof ZyliadAPIError) {
    if (error.kind) {
      return {
        kind: error.kind,
        detail: error.kind === 'invalid' ? safeDetail(error.message) : undefined,
      };
    }
    if (error.statusCode != null) {
      const kind = kindFromStatus(error.statusCode);
      return { kind, detail: kind === 'invalid' ? safeDetail(error.message) : undefined };
    }
    if (error.isNetwork) return { kind: networkKindFromMessage(error.message) };
    return { kind: 'unknown', detail: safeDetail(error.message) };
  }

  const message = error instanceof Error ? error.message : String(error);
  if (/abort/i.test(message)) return { kind: 'interrupted' };
  if (/timed out|timeout/i.test(message)) return { kind: 'timeout' };
  if (/not connected|offline|internet/i.test(message)) return { kind: 'offline' };
  if (/network|failed to fetch|cannot connect|unable to reach|dns|host/i.test(message)) {
    return { kind: 'unreachable' };
  }
  return { kind: 'unknown' };
}

function networkKindFromMessage(message: string): AppErrorKind {
  if (/trop de temps|too long|timed out|timeout/i.test(message)) return 'timeout';
  if (/pas de connexion|no network|offline/i.test(message)) return 'offline';
  if (/interrompue|interrupted/i.test(message)) return 'interrupted';
  return 'unreachable';
}

function safeDetail(message: string): string | undefined {
  const trimmed = message.trim();
  if (!trimmed || TECHNICAL.test(trimmed) || trimmed.startsWith('{') || trimmed.startsWith('<')) {
    return undefined;
  }
  return trimmed.length <= 180 ? trimmed : undefined;
}

export function errorAction(kind: AppErrorKind): AppErrorAction {
  if (kind === 'sessionExpired') return 'signIn';
  if (kind === 'invalid' || kind === 'https') return 'none';
  return 'retry';
}

export function errorTitle(kind: AppErrorKind, context: ErrorContext, text: TextFn): string {
  switch (kind) {
    case 'offline':
      return text('Pas de connexion', 'No connection');
    case 'timeout':
      return text('Délai dépassé', 'Timed out');
    case 'unreachable':
      return text('Serveur injoignable', 'Can’t reach the server');
    case 'interrupted':
      return text('Connexion interrompue', 'Connection interrupted');
    case 'sessionExpired':
      return text('Session expirée', 'Session expired');
    case 'forbidden':
      return text('Accès refusé', 'Access denied');
    case 'notFound':
      return context === 'openChat'
        ? text('Discussion introuvable', 'Chat not found')
        : text('Introuvable', 'Not found');
    case 'rateLimited':
      return text('Trop de tentatives', 'Too many attempts');
    case 'invalid':
      return context === 'createProject'
        ? text('Projet non créé', 'Project not created')
        : text('Demande refusée', 'Request refused');
    case 'server':
      return text('Service indisponible', 'Service unavailable');
    case 'unreadable':
      return text('Réponse illisible', 'Unreadable response');
    case 'https':
      return text('Connexion non sécurisée', 'Insecure connection');
    default:
      return contextTitle(context, text);
  }
}

function contextTitle(context: ErrorContext, text: TextFn): string {
  switch (context) {
    case 'projects':
      return text('Projets indisponibles', 'Projects unavailable');
    case 'createProject':
      return text('Projet non créé', 'Project not created');
    case 'chat':
      return text('Réponse impossible', 'Couldn’t get a reply');
    case 'openChat':
      return text('Discussion non ouverte', 'Couldn’t open this chat');
    case 'saveChat':
      return text('Enregistrement impossible', 'Couldn’t save this chat');
  }
}

export function errorMessage(
  issue: AppIssue,
  context: ErrorContext,
  text: TextFn,
): string {
  if (issue.kind === 'invalid' && issue.detail) return issue.detail;

  switch (issue.kind) {
    case 'offline':
      return text(
        'Vérifiez votre réseau, puis réessayez.',
        'Check your network, then try again.',
      );
    case 'timeout':
      return text(
        'Le serveur met trop de temps à répondre. Réessayez.',
        'The server took too long to respond. Try again.',
      );
    case 'unreachable':
      return text(
        'Zyliad ne répond pas. Vérifiez votre connexion, puis réessayez.',
        'Zyliad isn’t responding. Check your connection, then try again.',
      );
    case 'interrupted':
      return text(
        'La connexion s’est coupée avant la fin. Réessayez.',
        'The connection dropped before finishing. Try again.',
      );
    case 'sessionExpired':
      return text(
        'Reconnectez-vous pour continuer.',
        'Sign in again to continue.',
      );
    case 'forbidden':
      return text(
        'Ce compte n’a pas accès à cette action.',
        'This account can’t do that.',
      );
    case 'notFound':
      return context === 'openChat'
        ? text('Cette discussion n’existe plus.', 'This chat is no longer available.')
        : text('Cet élément n’existe plus.', 'This item is no longer available.');
    case 'rateLimited':
      return text(
        'Réessayez dans quelques minutes.',
        'Try again in a few minutes.',
      );
    case 'invalid':
      return context === 'createProject'
        ? text('Vérifiez le nom du projet, puis réessayez.', 'Check the project name, then try again.')
        : text('Cette demande n’a pas pu être traitée.', 'This request couldn’t be processed.');
    case 'server':
      return text(
        'Un problème est survenu de notre côté. Réessayez dans un instant.',
        'Something went wrong on our side. Try again in a moment.',
      );
    case 'unreadable':
      return text(
        'La réponse du serveur n’a pas pu être lue. Réessayez.',
        'The server response couldn’t be read. Try again.',
      );
    case 'https':
      return text(
        'L’API doit utiliser une connexion HTTPS.',
        'The API must use an HTTPS connection.',
      );
    default:
      return contextFallback(context, text);
  }
}

function contextFallback(context: ErrorContext, text: TextFn): string {
  switch (context) {
    case 'projects':
      return text('Les projets n’ont pas pu être chargés. Réessayez.', 'Projects couldn’t be loaded. Try again.');
    case 'createProject':
      return text('Le projet n’a pas pu être créé. Réessayez.', 'The project couldn’t be created. Try again.');
    case 'chat':
      return text('Aucune réponse n’a pu être obtenue. Réessayez.', 'No reply could be fetched. Try again.');
    case 'openChat':
      return text('Cette discussion n’a pas pu être ouverte. Réessayez.', 'This chat couldn’t be opened. Try again.');
    case 'saveChat':
      return text('Cette discussion n’a pas pu être enregistrée.', 'This chat couldn’t be saved.');
  }
}

export function issueMessage(error: unknown, context: ErrorContext, text: TextFn): string {
  return errorMessage(classifyError(error), context, text);
}
