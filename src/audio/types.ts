import type { SoundName } from './manifest';

export type MusicTrack = 'menu' | 'calm' | 'rising' | 'beast' | 'legendary';

export interface AudioBackend {
  init(): Promise<void>;
  /** Make sure these sounds can start with minimal delay. */
  preload(names: readonly SoundName[]): void;
  play(name: SoundName, volume: number, rate?: number): void;
  /** Crossfades to a music track; `layer` adds the legendary extra layer. */
  setMusic(track: MusicTrack | null, volume: number, layer: boolean): void;
  setMusicVolume(volume: number): void;
  /** Web only: browsers need a user gesture before audio may start. */
  unlock(): void;
  /** The app went to the background, or came back. */
  setHidden(hidden: boolean): void;
}
