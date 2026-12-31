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
  clear: () => {
    current = null;
    localStorage.removeItem(STORAGE_KEY);
    notify();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
