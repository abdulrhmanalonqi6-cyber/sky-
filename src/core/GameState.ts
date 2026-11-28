export type ScreenId =
  | 'menu'
  | 'playing'
  | 'worlds'
  | 'characters'
  | 'missions'
  | 'achievements'
  | 'profile'
  | 'settings'
  | 'results';

export type GameMode = 'endless' | 'adventure';
export type Lang = 'ar' | 'en';

type Listener = (screen: ScreenId) => void;

class GameState {
  public screen: ScreenId = 'menu';
  public mode: GameMode = 'endless';
  public lang: Lang = (localStorage.getItem('sr_lang') as Lang) || 'ar';
  public worldId: string = localStorage.getItem('sr_world') || 'cyber_neon';
  public lastRun = { score: 0, coins: 0, xpGained: 0, leveledUp: false, isBest: false };
  private listeners: Listener[] = [];

  constructor() {
    this.applyDir();
  }

  public setScreen(next: ScreenId): void {
    this.screen = next;
    this.listeners.forEach((fn) => fn(next));
  }

  public setWorld(id: string): void {
    this.worldId = id;
    try { localStorage.setItem('sr_world', id); } catch { /* ignore */ }
    this.listeners.forEach((fn) => fn(this.screen));
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
  }

  public toggleLang(): void {
    this.lang = this.lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('sr_lang', this.lang); } catch { /* ignore */ }
    this.applyDir();
    this.listeners.forEach((fn) => fn(this.screen));
  }

  private applyDir(): void {
    document.documentElement.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = this.lang;
  }

  public subscribe(fn: Listener): void {
    this.listeners.push(fn);
  }
}

export const gameState = new GameState();
