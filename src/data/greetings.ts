type HomeGreeting = {
  fr: string;
  en: string;
  /** Inclusive start hour, exclusive end hour. Wraps midnight when start > end. */
  hours?: readonly [number, number];
};

/** A small pool of natural lines. A new chat or a fresh launch picks another one. */
const homeGreetings: readonly HomeGreeting[] = [
  { fr: 'Comment puis-je vous aider ?', en: 'How can I help you?' },
  { fr: 'Qu’avez-vous en tête ?', en: 'What’s on your mind?' },
  { fr: 'Par où commencer ?', en: 'Where should we start?' },
  { fr: 'De quoi voulez-vous parler ?', en: 'What would you like to talk about?' },
  { fr: 'Je vous écoute.', en: 'I’m listening.' },
  { fr: 'Bonjour', en: 'Good morning', hours: [6, 18] },
  { fr: 'Bonsoir', en: 'Good evening', hours: [18, 6] },
];

const listeners = new Set<() => void>();

function hourInRange(hour: number, [start, end]: readonly [number, number]) {
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

function eligibleGreetings(now = new Date()): HomeGreeting[] {
  const hour = now.getHours();
  return homeGreetings.filter((greeting) => !greeting.hours || hourInRange(hour, greeting.hours));
}

function pickGreeting(exclude?: HomeGreeting): HomeGreeting {
  const pool = eligibleGreetings();
  const choices = exclude ? pool.filter((greeting) => greeting !== exclude) : pool;
  const source = choices.length > 0 ? choices : pool;
  return source[Math.floor(Math.random() * source.length)] ?? homeGreetings[0];
}

let current = pickGreeting();
let snapshot: readonly [string, string] = [current.fr, current.en];

function emit() {
  listeners.forEach((listener) => listener());
}

export function currentHomeGreeting(): readonly [string, string] {
  return snapshot;
}

export function subscribeHomeGreeting(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Picks another greeting for this time of day when a new discussion starts. */
export function rotateHomeGreeting() {
  current = pickGreeting(current);
  snapshot = [current.fr, current.en];
  emit();
}
