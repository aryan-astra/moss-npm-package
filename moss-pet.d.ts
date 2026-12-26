export type MossPetName =
  | 'snorlax' | 'moss' | 'pip' | 'lark' | 'inky' | 'clover' | 'puck' | 'waffle'
  | 'maple' | 'ember' | 'boba' | 'soot' | 'skipper' | 'ayush' | 'pipkin' | 'bramble';
export type MossVariant = 'original' | 'anime';
export type MossAction = 'wave' | 'pat' | 'dizzy' | 'dance' | 'sleep' | 'idle';

export interface MossPetEventMap extends HTMLElementEventMap {
  'moss-ready': CustomEvent<{ pet: MossPetName; variant: MossVariant; src: string }>;
  'moss-error': CustomEvent<{ pet: string; variant: string; src: string; message: string }>;
  'moss-action': CustomEvent<{ action: MossAction }>;
}

export class MossPet extends HTMLElement {
  static readonly observedAttributes: readonly string[];
  /** Play a gesture. Sleep and idle stay in effect until follow() or another action. */
  play(action: MossAction): void;
  /** Clear the current action and follow the pointer again. */
  follow(): void;
  pause(): void;
  resume(): void;
  addEventListener<K extends keyof MossPetEventMap>(
    type: K,
    listener: (this: MossPet, event: MossPetEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof MossPetEventMap>(
    type: K,
    listener: (this: MossPet, event: MossPetEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'moss-pet': MossPet;
  }
}
