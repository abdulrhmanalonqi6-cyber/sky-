import { playerData } from './PlayerData';

export interface Mission {
  id: string;
  type: 'daily' | 'weekly';
  titleAr: string;
  titleEn: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface Achievement {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  reward: number;
  target: number;
  getValue: () => number;
}

interface ProgSave {
  dayKey: string;
  weekKey: string;
  lastDailyClaim: string;
  streak: number;
  missions: Mission[];
  claimedAchievements: string[];
}

const KEY = 'sr_prog_v1';

function getDayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function getWeekKey(): string {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function defaultDaily(): Mission[] {
  return [
    { id: 'd_coins', type: 'daily', titleAr: 'اجمع 25 عملة اليوم', titleEn: 'Collect 25 coins today', target: 25, progress: 0, reward: 60, claimed: false },
    { id: 'd_runs', type: 'daily', titleAr: 'العب 3 جولات اليوم', titleEn: 'Play 3 runs today', target: 3, progress: 0, reward: 50, claimed: false },
    { id: 'd_score', type: 'daily', titleAr: 'حقق 500 نقطة في جولة واحدة', titleEn: 'Reach 500 score in one run', target: 500, progress: 0, reward: 80, claimed: false },
  ];
}

function defaultWeekly(): Mission[] {
  return [
    { id: 'w_coins', type: 'weekly', titleAr: 'اجمع 150 عملة هذا الأسبوع', titleEn: 'Collect 150 coins this week', target: 150, progress: 0, reward: 250, claimed: false },
    { id: 'w_runs', type: 'weekly', titleAr: 'العب 15 جولة هذا الأسبوع', titleEn: 'Play 15 runs this week', target: 15, progress: 0, reward: 200, claimed: false },
    { id: 'w_score', type: 'weekly', titleAr: 'حقق 1500 نقطة في جولة واحدة', titleEn: 'Reach 1500 score in one run', target: 1500, progress: 0, reward: 300, claimed: false },
  ];
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'ach_first', titleAr: 'الانطلاقة الأولى', titleEn: 'First Launch', descAr: 'أكمل أول جولة جري', descEn: 'Complete your first run', reward: 50, target: 1, getValue: () => playerData.data.totalRuns },
  { id: 'ach_coins100', titleAr: 'جامع الطاقة', titleEn: 'Coin Hunter', descAr: 'اجمع 100 عملة إجمالاً', descEn: 'Collect 100 total coins', reward: 100, target: 100, getValue: () => playerData.data.totalCoins },
  { id: 'ach_score1k', titleAr: 'كاسر الحاجز', titleEn: 'Sky Breaker', descAr: 'حقق 1000 نقطة كأفضل نتيجة', descEn: 'Reach 1000 best score', reward: 150, target: 1000, getValue: () => playerData.data.bestScore },
  { id: 'ach_lvl5', titleAr: 'نخبة الواقع الافتراضي', titleEn: 'VR Elite', descAr: 'صل إلى المستوى 5', descEn: 'Reach Level 5', reward: 250, target: 5, getValue: () => playerData.data.level },
  { id: 'ach_chars3', titleAr: 'قائد الفريق', titleEn: 'Squad Leader', descAr: 'افتح 3 شخصيات', descEn: 'Unlock 3 characters', reward: 200, target: 3, getValue: () => playerData.data.unlockedChars.length },
];

class Progression {
  public state: ProgSave;

  constructor() {
    this.state = this.load();
    this.syncResets();
  }

  private load(): ProgSave {
    const def: ProgSave = {
      dayKey: getDayKey(),
      weekKey: getWeekKey(),
      lastDailyClaim: '',
      streak: 0,
      missions: [...defaultDaily(), ...defaultWeekly()],
      claimedAchievements: [],
    };
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return def;
      return { ...def, ...JSON.parse(raw) };
    } catch {
      return def;
    }
  }

  private save(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* ignore */ }
  }

  private syncResets(): void {
    const today = getDayKey();
    const week = getWeekKey();
    let changed = false;
    if (this.state.dayKey !== today) {
      this.state.dayKey = today;
      this.state.missions = [
        ...defaultDaily(),
        ...this.state.missions.filter((m) => m.type === 'weekly'),
      ];
      changed = true;
    }
    if (this.state.weekKey !== week) {
      this.state.weekKey = week;
      this.state.missions = [
        ...this.state.missions.filter((m) => m.type === 'daily'),
        ...defaultWeekly(),
      ];
      changed = true;
    }
    if (changed) this.save();
  }

  public onRunFinished(runScore: number, runCoins: number): void {
    this.syncResets();
    for (const m of this.state.missions) {
      if (m.claimed) continue;
      if (m.id.endsWith('_coins')) m.progress = Math.min(m.target, m.progress + runCoins);
      else if (m.id.endsWith('_runs')) m.progress = Math.min(m.target, m.progress + 1);
      else if (m.id.endsWith('_score')) m.progress = Math.min(m.target, Math.max(m.progress, runScore));
    }
    this.save();
  }

  public canClaimDailyReward(): boolean {
    return this.state.lastDailyClaim !== getDayKey();
  }

  public nextDailyRewardCoins(): number {
    const rewards = [50, 75, 100, 150, 200, 300, 500];
    return rewards[this.state.streak % rewards.length];
  }

  public claimDailyReward(): number {
    if (!this.canClaimDailyReward()) return 0;
    const reward = this.nextDailyRewardCoins();
    this.state.lastDailyClaim = getDayKey();
    this.state.streak += 1;
    playerData.data.coins += reward;
    playerData.data.totalCoins += reward;
    playerData.save();
    this.save();
    return reward;
  }

  public claimMission(id: string): number {
    const m = this.state.missions.find((x) => x.id === id);
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    playerData.data.coins += m.reward;
    playerData.data.totalCoins += m.reward;
    playerData.save();
    this.save();
    return m.reward;
  }

  public isAchievementClaimed(id: string): boolean {
    return this.state.claimedAchievements.includes(id);
  }

  public claimAchievement(id: string): number {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || this.isAchievementClaimed(id) || a.getValue() < a.target) return 0;
    this.state.claimedAchievements.push(id);
    playerData.data.coins += a.reward;
    playerData.data.totalCoins += a.reward;
    playerData.save();
    this.save();
    return a.reward;
  }
}

export const progression = new Progression();
