export type MossPetName =
  | 'ducky' | 'midnight' | 'snorlax' | 'moss' | 'pip' | 'lark' | 'inky' | 'clover' | 'puck' | 'waffle'
  | 'maple' | 'ember' | 'boba' | 'soot' | 'skipper' | 'ayush' | 'pipkin' | 'bramble'
  | 'tiger' | 'lion' | 'wolf' | 'capybara' | 'persian' | 'sphynx' | 'bengal' | 'ragdoll'
  | 'munchkin' | 'shorthair' | 'bobtail' | 'fold' | 'spitz' | 'collie' | 'terrier' | 'hermit'
  | 'frog' | 'axolotl' | 'pug' | 'dachshund' | 'retriever' | 'hamster';
export type MossVariant = 'original' | 'anime';
export type MossPetGroup = 'cats' | 'dogs' | 'birds' | 'wild' | 'small';
export const petNames: readonly MossPetName[];
export const petLabels: Readonly<Record<MossPetName, string>>;
export const petGroups: Readonly<Record<MossPetGroup, readonly MossPetName[]>>;
export type MossAction = 'wave' | 'pat' | 'dizzy' | 'dance' | 'sleep' | 'idle' | 'roll'
  | 'jump' | 'speak' | 'busy';

/** Colours use #rrggbb. Each size is a multiplier from 0.75 to 1.25. */
export interface MossLook {
  coatColor?: string;
  eyeColor?: string;
  earColor?: string;
  eyeSize?: number;
  earSize?: number;
}
export interface MossLookAttributes {
  'coat-color'?: string;
  'eye-color'?: string;
  'ear-color'?: string;
  'eye-size'?: number | `${number}`;
  'ear-size'?: number | `${number}`;
}
export type NormalizedMossLook = MossLook & { eyeSize: number; earSize: number };
/** Validate colours and clamp each supplied size. Missing sizes default to 1. */
export function normalizeLook(input?: {
  [K in keyof MossLook]?: MossLook[K] | string | null;
} | null): NormalizedMossLook;

export interface MossPetEventMap extends HTMLElementEventMap {
  'moss-ready': CustomEvent<{ pet: MossPetName; variant: MossVariant; src: string }>;
  'moss-error': CustomEvent<{ pet: string; variant: string; src: string; message: string }>;
  'moss-yarn': CustomEvent<{ event: 'grab' | 'throw' | 'bat' | 'rest' }>;
  'moss-action': CustomEvent<{ action: MossAction }>;
  'moss-sleep': CustomEvent<{ sleeping: boolean }>;
}

export class MossPet extends HTMLElement {
  static readonly observedAttributes: readonly string[];
  /** Read the current settings or replace them together. Assign null to reset. */
  get look(): NormalizedMossLook;
  set look(value: MossLook | null);
  setAttribute<K extends keyof MossLookAttributes>(name: K, value: NonNullable<MossLookAttributes[K]>): void;
  setAttribute(name: string, value: string): void;
  /** Whether the pet is asleep, including automatic naps. */
  readonly sleeping: boolean;
  /** Play a gesture. Sleep, idle and busy stay in effect until follow() or another action. */
  play(action: MossAction): void;
  /** Clear the current action and follow the pointer again. */
  follow(): void;
  /** Bring the pet and its toy back to their initial positions. */
  home(): void;
  /** Launch the ball if the yarn attribute is present and motion is enabled. */
  toss(): void;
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
