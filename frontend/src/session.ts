import { disconnect } from './push';

export type Session = { accessCode: string; userId: number; userName: string };

const STORAGE_KEY = 'fridge-session';
const listeners = new Set<() => void>();

function readSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
  } catch {
    return null;
  }
}

let current: Session | null = readSession();

function notify() {
  listeners.forEach((listener) => listener());
}

export const session = {
  get: () => current,
  set: (value: Session) => {
    current = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    notify();
  },
  clear: (expired = false) => {
    if (current) void disconnect(current, expired, true).catch(() => undefined);
    current = null;
    localStorage.removeItem(STORAGE_KEY);
    notify();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  current = readSession();
  notify();
});
