import { getCharacter } from './Characters';

export interface SaveData {
  coins: number;
  xp: number;
  level: number;
  bestScore: number;
  totalRuns: number;
  totalCoins: number;
  selectedChar: string;
  unlockedChars: string[];
}

const KEY = 'sr_player_v1';

class PlayerData {
  public data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    let legacyBest = 0;
    try { legacyBest = Number(localStorage.getItem('sr_best') || 0); } catch { /* ignore */ }
    const def: SaveData = {
      coins: 0,
      xp: 0,
      level: 1,
      bestScore: legacyBest,
      totalRuns: 0,
      totalCoins: 0,
      selectedChar: 'cyber_zero',
      unlockedChars: ['cyber_zero'],
    };
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        bestScore: Math.max(def.bestScore, Number(parsed.bestScore || 0)),
        unlockedChars: Array.isArray(parsed.unlockedChars) && parsed.unlockedChars.length
          ? parsed.unlockedChars
          : ['cyber_zero'],
      };
    } catch {
      return def;
    }
  }

  public save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
      localStorage.setItem('sr_best', String(this.data.bestScore));
    } catch { /* ignore */ }
  }

  public recordRun(runScore: number, runCoins: number): { xpGained: number; leveledUp: boolean } {
    this.data.totalRuns += 1;
    this.data.coins += runCoins;
    this.data.totalCoins += runCoins;
    if (runScore > this.data.bestScore) this.data.bestScore = runScore;

    const xpGained = Math.max(10, Math.floor(runScore / 10) + runCoins * 2);
    this.data.xp += xpGained;
    let leveledUp = false;
    while (this.data.xp >= this.xpForNextLevel()) {
      this.data.xp -= this.xpForNextLevel();
      this.data.level += 1;
      leveledUp = true;
    }
    this.save();
    return { xpGained, leveledUp };
  }

  public xpForNextLevel(): number {
    return this.data.level * 150;
  }

  public isUnlocked(charId: string): boolean {
    return this.data.unlockedChars.includes(charId);
  }

  public buyOrSelectCharacter(charId: string): boolean {
    const ch = getCharacter(charId);
    if (this.isUnlocked(ch.id)) {
      this.data.selectedChar = ch.id;
      this.save();
      return true;
    }
    if (this.data.coins >= ch.price) {
      this.data.coins -= ch.price;
      this.data.unlockedChars.push(ch.id);
      this.data.selectedChar = ch.id;
      this.save();
      return true;
    }
    return false;
  }
}

export const playerData = new PlayerData();
