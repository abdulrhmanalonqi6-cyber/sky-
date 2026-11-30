import { music } from '../core/MusicManager';
import { gameState, GameMode, ScreenId } from '../core/GameState';
import { WORLDS } from '../core/Worlds';
import { CHARACTERS } from '../core/Characters';
import { playerData } from '../core/PlayerData';
import { progression, ACHIEVEMENTS } from '../core/Progression';
import { settings } from '../core/Settings';

interface UICallbacks {
  onStartGame: (mode: GameMode) => void;
  onReturnToMenu: () => void;
  onSelectWorld: (worldId: string) => void;
  onSelectCharacter: (charId: string) => void;
  onApplyGraphics: () => void;
}

const TEXT = {
  ar: {
    sub: 'مغامرة الجري ثلاثية الأبعاد',
    play: '▶ ابدأ اللعب',
    playAgain: '↻ العب مجدداً',
    backMenu: '☰ القائمة الرئيسية',
    endless: '♾ اللعب اللانهائي',
    adventure: '🗺 وضع المغامرة',
    worlds: '🌍 العوالم',
    characters: '👤 الشخصيات',
    missions: '📋 المهام',
    achievements: '🏆 الإنجازات',
    profile: '📊 الملف الشخصي',
    settings: '⚙ الإعدادات',
    back: '← رجوع',
    menuBtn: '☰ القائمة',
    best: 'أفضل نتيجة',
    newBest: '🔥 رقم قياسي جديد!',
    lvlUp: '⭐ ارتقيت لمستوى جديد!',
    runOver: 'انتهت الجولة',
    score: 'النقاط',
    coins: 'العملات',
    lvl: 'مستوى',
    runs: 'إجمالي الجولات',
    totalCoins: 'إجمالي العملات',
    unlocked: 'الشخصيات المفتوحة',
    dailyReward: '🎁 استلم المكافأة اليومية',
    claimed: '✓ تم الاستلام',
    claim: 'استلام',
    dailyTag: 'يومية',
    weeklyTag: 'أسبوعية',
    sound: '🔊 المؤثرات الصوتية',
    graphics: '📱 جودة الرسومات',
    language: '🌐 اللغة',
    on: 'مفعّل',
    off: 'متوقف',
    high: 'عالية',
    low: 'متوسطة (توفير البطارية)',
    langBtn: 'EN',
  },
  en: {
    sub: '3D Mobile Endless & Adventure Runner',
    play: '▶ PLAY NOW',
    playAgain: '↻ PLAY AGAIN',
    backMenu: '☰ MAIN MENU',
    endless: '♾ ENDLESS',
    adventure: '🗺 ADVENTURE',
    worlds: '🌍 WORLDS',
    characters: '👤 HEROES',
    missions: '📋 MISSIONS',
    achievements: '🏆 AWARDS',
    profile: '📊 PROFILE',
    settings: '⚙ SETTINGS',
    back: '← Back',
    menuBtn: '☰ Menu',
    best: 'Best',
    newBest: '🔥 NEW HIGH SCORE!',
    lvlUp: '⭐ LEVEL UP!',
    runOver: 'RUN COMPLETE',
    score: 'Score',
    coins: 'Coins',
    lvl: 'LVL',
    runs: 'Total Runs',
    totalCoins: 'Lifetime Coins',
    unlocked: 'Heroes Unlocked',
    dailyReward: '🎁 Claim Daily Reward',
    claimed: '✓ CLAIMED',
    claim: 'CLAIM',
    dailyTag: 'DAILY',
    weeklyTag: 'WEEKLY',
    sound: '🔊 Sound Effects',
    graphics: '📱 Graphics Quality',
    language: '🌐 Language',
    on: 'ON',
    off: 'OFF',
    high: 'HIGH',
    low: 'PERFORMANCE',
    langBtn: 'عربي',
  },
};

export class UIManager {
  private root: HTMLDivElement;
  private cb: UICallbacks;

  constructor(cb: UICallbacks) {
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.id = 'ui-root';
    document.body.appendChild(this.root);
    gameState.subscribe(() => this.render());
    this.render();
  }

  public refresh(): void {
    this.render();
  }

  private render(): void {
    const t = TEXT[gameState.lang];
    const screen = gameState.screen;
    const pd = playerData.data;

    if (screen === 'playing') {
      this.root.innerHTML = `<button id="sr-ingame-menu">${t.menuBtn}</button>`;
      const btn = this.root.querySelector('#sr-ingame-menu') as HTMLButtonElement;
      btn.addEventListener('touchstart', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        settings.playClick();
        this.cb.onReturnToMenu();
      });
      return;
    }

    if (screen === 'results') {
      const r = gameState.lastRun;
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <div class="sr-pill">🪙 ${pd.coins}</div>
            <div class="sr-pill">${t.lvl} ${pd.level}</div>
          </div>
          <div class="sr-card" style="margin:auto 0">
            <h2>${t.runOver}</h2>
            ${r.isBest ? `<p style="color:#fde047;font-weight:800;margin-bottom:6px">${t.newBest}</p>` : ''}
            ${r.leveledUp ? `<p style="color:#00ff88;font-weight:800;margin-bottom:6px">${t.lvlUp}</p>` : ''}
            <div class="sr-stats-grid" style="margin-top:12px">
              <div class="sr-stat-box"><div class="sr-stat-val">${r.score}</div><div class="sr-stat-lbl">${t.score}</div></div>
              <div class="sr-stat-box"><div class="sr-stat-val">🪙 +${r.coins}</div><div class="sr-stat-lbl">${t.coins}</div></div>
              <div class="sr-stat-box"><div class="sr-stat-val">+${r.xpGained}</div><div class="sr-stat-lbl">XP</div></div>
              <div class="sr-stat-box"><div class="sr-stat-val">🏆 ${pd.bestScore}</div><div class="sr-stat-lbl">${t.best}</div></div>
            </div>
          </div>
          <div class="sr-actions">
            <button class="sr-btn-primary" data-act="play-again">${t.playAgain}</button>
            <button class="sr-btn" data-act="go-menu" style="padding:14px">${t.backMenu}</button>
          </div>
        </div>
      `;
    } else if (screen === 'menu') {
      const canDaily = progression.canClaimDailyReward();
      const dailyBtn = canDaily
        ? `<button class="sr-btn" data-act="claim-daily" style="border-color:#fde047;color:#fde047;background:rgba(250,204,21,0.12)">${t.dailyReward} (+${progression.nextDailyRewardCoins()} 🪙)</button>`
        : '';
      const xpPct = Math.min(100, Math.max(12, (((pd as any).xp ?? 65) % 100)));
      const cleanLbl = (s: string) => s.replace(/^\S+\s*/, '');
      this.root.innerHTML = `
        <div class="sr-overlay sr-aaa-menu">
          <div class="sr-topbar sr-aaa-top">
            <div class="sr-hud-badge">
              <div class="sr-hud-row">
                <span class="sr-coin-glow">🪙</span>
                <span class="sr-coin-num">${pd.coins}</span>
                <span class="sr-lvl-tag">${t.lvl} ${pd.level}</span>
              </div>
              <div class="sr-xp-track"><div class="sr-xp-fill" style="width:${xpPct}%"></div></div>
            </div>
            <div class="sr-top-icons">
              <button class="sr-circle-btn" data-nav="profile" title="Profile">👤</button>
              <button class="sr-circle-btn" data-nav="settings" title="Settings">⚙️</button>
              <button class="sr-circle-btn sr-lang-pill" data-act="lang">🌐 ${t.langBtn}</button>
            </div>
          </div>

          <div class="sr-hero sr-aaa-hero">
            <h1 class="sr-title sr-aaa-logo">SKY RUNNER</h1>
            <div class="sr-best-chip">🏆 ${pd.bestScore}</div>
            <div class="sr-best-chip">🪙 ${pd.coins} · 🏃 ${pd.totalRuns}</div>
          </div>

          <div class="sr-aaa-bottom">
            ${dailyBtn}
            <div class="sr-mode-tabs">
              <button class="sr-mode-tab active" data-act="play-endless">${t.endless}</button>
              <button class="sr-mode-tab" data-act="play-adventure">${t.adventure}</button>
            </div>
            <button class="sr-btn-primary sr-aaa-play" data-act="play-endless">${t.play}</button>
            <div class="sr-dock">
              <button class="sr-dock-item" data-nav="worlds">
                <span class="sr-dock-ico">🌍</span>
                <span class="sr-dock-lbl">${cleanLbl(t.worlds)}</span>
              </button>
              <button class="sr-dock-item" data-nav="characters">
                <span class="sr-dock-ico">👤</span>
                <span class="sr-dock-lbl">${cleanLbl(t.characters)}</span>
              </button>
              <button class="sr-dock-item" data-nav="missions">
                <span class="sr-dock-dot"></span>
                <span class="sr-dock-ico">📋</span>
                <span class="sr-dock-lbl">${cleanLbl(t.missions)}</span>
              </button>
              <button class="sr-dock-item" data-nav="achievements">
                <span class="sr-dock-dot"></span>
                <span class="sr-dock-ico">🏆</span>
                <span class="sr-dock-lbl">${cleanLbl(t.achievements)}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (screen === 'worlds') {
      const cards = WORLDS.map((w) => {
        const active = gameState.worldId === w.id;
        const name = gameState.lang === 'ar' ? w.nameAr : w.nameEn;
        const desc = gameState.lang === 'ar' ? w.descAr : w.descEn;
        const badge = active
          ? (gameState.lang === 'ar' ? '✓ مفعّل' : '✓ ACTIVE')
          : (gameState.lang === 'ar' ? 'اختيار' : 'SELECT');
        return `
          <button class="sr-world-card ${active ? 'active' : ''}" data-world="${w.id}" style="border-color:${active ? w.accent : 'rgba(148,163,184,0.3)'}">
            <div>
              <div class="sr-world-name" style="color:${w.accent}">${name}</div>
              <div class="sr-world-desc">${desc}</div>
            </div>
            <span class="sr-world-badge" style="background:${active ? w.accent : 'rgba(255,255,255,0.08)'};color:${active ? '#020617' : '#e2e8f0'}">${badge}</span>
          </button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">${t.worlds}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-worlds-list">${cards}</div>
        </div>
      `;
    } else if (screen === 'characters') {
      const cards = CHARACTERS.map((ch) => {
        const unlocked = playerData.isUnlocked(ch.id);
        const active = pd.selectedChar === ch.id;
        const canAfford = pd.coins >= ch.price;
        const name = gameState.lang === 'ar' ? ch.nameAr : ch.nameEn;
        const role = gameState.lang === 'ar' ? ch.roleAr : ch.roleEn;
        const badge = active
          ? (gameState.lang === 'ar' ? '✓ مفعّل' : '✓ EQUIPPED')
          : unlocked
            ? (gameState.lang === 'ar' ? 'تفعيل' : 'EQUIP')
            : `🔒 ${ch.price} 🪙`;
        const badgeBg = active
          ? ch.accent
          : unlocked
            ? 'rgba(255,255,255,0.12)'
            : canAfford
              ? '#f59e0b'
              : 'rgba(100,116,139,0.25)';
        const badgeColor = active || (!unlocked && canAfford) ? '#020617' : '#e2e8f0';
        const jHex = '#' + ch.jacket.toString(16).padStart(6, '0');
        const sHex = '#' + ch.scarf.toString(16).padStart(6, '0');
        return `
          <button class="sr-world-card ${active ? 'active' : ''}" data-char="${ch.id}" style="border-color:${active ? ch.accent : 'rgba(148,163,184,0.28)'}">
            <div class="sr-char-left">
              <div class="sr-char-swatch" style="background:url(${import.meta.env.BASE_URL}characters/${ch.id}.png) center top/cover no-repeat,linear-gradient(135deg,${jHex} 40%,${ch.accent} 70%,${sHex} 100%)"></div>
              <div>
                <div class="sr-world-name" style="color:${ch.accent}">${name}</div>
                <div class="sr-world-desc">${role}</div>
              </div>
            </div>
            <span class="sr-world-badge" style="background:${badgeBg};color:${badgeColor}">${badge}</span>
          </button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">🪙 ${pd.coins}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-worlds-list">${cards}</div>
        </div>
      `;
    } else if (screen === 'missions') {
      const cards = progression.state.missions.map((m) => {
        const title = gameState.lang === 'ar' ? m.titleAr : m.titleEn;
        const tag = m.type === 'daily' ? t.dailyTag : t.weeklyTag;
        const done = m.progress >= m.target;
        const badge = m.claimed
          ? t.claimed
          : done
            ? `${t.claim} +${m.reward} 🪙`
            : `${m.progress}/${m.target}`;
        const bg = m.claimed ? 'rgba(34,197,94,0.2)' : done ? '#00ff88' : 'rgba(255,255,255,0.08)';
        const col = done && !m.claimed ? '#020617' : '#e2e8f0';
        return `
          <button class="sr-world-card" data-mission="${m.id}" style="border-color:${done && !m.claimed ? '#00ff88' : 'rgba(148,163,184,0.28)'}">
            <div>
              <div class="sr-world-name" style="color:${m.type === 'daily' ? '#00f0ff' : '#c77dff'}">[${tag}] ${title}</div>
              <div class="sr-world-desc">🪙 +${m.reward}</div>
            </div>
            <span class="sr-world-badge" style="background:${bg};color:${col}">${badge}</span>
          </button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">🪙 ${pd.coins}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-worlds-list">${cards}</div>
        </div>
      `;
    } else if (screen === 'achievements') {
      const cards = ACHIEVEMENTS.map((a) => {
        const val = Math.min(a.target, a.getValue());
        const claimed = progression.isAchievementClaimed(a.id);
        const done = val >= a.target;
        const title = gameState.lang === 'ar' ? a.titleAr : a.titleEn;
        const desc = gameState.lang === 'ar' ? a.descAr : a.descEn;
        const badge = claimed ? t.claimed : done ? `${t.claim} +${a.reward} 🪙` : `${val}/${a.target}`;
        const bg = claimed ? 'rgba(34,197,94,0.2)' : done ? '#fde047' : 'rgba(255,255,255,0.08)';
        const col = done && !claimed ? '#020617' : '#e2e8f0';
        return `
          <button class="sr-world-card" data-ach="${a.id}" style="border-color:${done && !claimed ? '#fde047' : 'rgba(148,163,184,0.28)'}">
            <div>
              <div class="sr-world-name" style="color:#fde047">🏆 ${title}</div>
              <div class="sr-world-desc">${desc}</div>
            </div>
            <span class="sr-world-badge" style="background:${bg};color:${col}">${badge}</span>
          </button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">🪙 ${pd.coins}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-worlds-list">${cards}</div>
        </div>
      `;
    } else if (screen === 'profile') {
      const nextXp = playerData.xpForNextLevel();
      const pct = Math.min(100, Math.round((pd.xp / nextXp) * 100));
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">${t.profile}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-card" style="margin:14px 0 0">
            <h2>${t.lvl} ${pd.level}</h2>
            <p>XP: ${pd.xp} / ${nextXp} (${pct}%)</p>
            <div class="sr-xp-bar"><div class="sr-xp-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="sr-stats-grid">
            <div class="sr-stat-box"><div class="sr-stat-val">${pd.bestScore}</div><div class="sr-stat-lbl">${t.best}</div></div>
            <div class="sr-stat-box"><div class="sr-stat-val">🪙 ${pd.coins}</div><div class="sr-stat-lbl">${t.totalCoins}: ${pd.totalCoins}</div></div>
            <div class="sr-stat-box"><div class="sr-stat-val">${pd.totalRuns}</div><div class="sr-stat-lbl">${t.runs}</div></div>
            <div class="sr-stat-box"><div class="sr-stat-val">${pd.unlockedChars.length} / ${CHARACTERS.length}</div><div class="sr-stat-lbl">${t.unlocked}</div></div>
          </div>
          <div style="margin-top:auto"></div>
        </div>
      `;
    } else {
      const sndOn = settings.data.sound;
      const gfxHigh = settings.data.graphics === 'high';
      this.root.innerHTML = `
        <div class="sr-overlay">
          <div class="sr-topbar">
            <button class="sr-back-btn" data-nav="menu">${t.back}</button>
            <div class="sr-pill">${t.settings}</div>
            <button class="sr-lang-btn" data-act="lang">🌐 ${t.langBtn}</button>
          </div>
          <div class="sr-worlds-list">
            <button class="sr-world-card" data-act="toggle-sound">
              <div class="sr-world-name">${t.sound}</div>
              <span class="sr-world-badge" style="background:${sndOn ? '#00ff88' : 'rgba(255,255,255,0.1)'};color:${sndOn ? '#020617' : '#e2e8f0'}">${sndOn ? t.on : t.off}</span>
            </button>
        <button class="sr-btn" data-act="toggle-music">${music.isEnabled() ? "🎵 أغنية اللعبة: تشغيل" : "🔇 أغنية اللعبة: إيقاف"}</button>
            <button class="sr-world-card" data-act="toggle-gfx">
              <div class="sr-world-name">${t.graphics}</div>
              <span class="sr-world-badge" style="background:${gfxHigh ? '#00f0ff' : '#f59e0b'};color:#020617">${gfxHigh ? t.high : t.low}</span>
            </button>
            <button class="sr-world-card" data-act="lang">
              <div class="sr-world-name">${t.language}</div>
              <span class="sr-world-badge" style="background:#ff00aa;color:#fff">${gameState.lang === 'ar' ? 'العربية (RTL)' : 'English (LTR)'}</span>
            </button>
          </div>
        </div>
      `;
    }

    this.bindEvents();
  }

  private bindEvents(): void {
    this.root.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.playClick();
        const target = el.getAttribute('data-nav') as ScreenId;
        if (target) gameState.setScreen(target);
      });
    });
    this.root.querySelectorAll('[data-act="lang"]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.playClick();
        gameState.toggleLang();
      });
    });
    this.root.querySelectorAll('[data-act="toggle-sound"]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.toggleSound();
        this.render();
      });
    });
    this.root.querySelectorAll('[data-act="toggle-gfx"]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.playClick();
        settings.toggleGraphics();
        this.cb.onApplyGraphics();
        this.render();
      });
    });
    this.root.querySelectorAll('[data-act="claim-daily"]').forEach((el) => {
      el.addEventListener('click', () => {
        if (progression.claimDailyReward() > 0) { settings.playCoin(); this.render(); }
      });
    });
    this.root.querySelectorAll('[data-mission]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-mission');
        if (id && progression.claimMission(id) > 0) { settings.playCoin(); this.render(); }
      });
    });
    this.root.querySelectorAll('[data-ach]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-ach');
        if (id && progression.claimAchievement(id) > 0) { settings.playCoin(); this.render(); }
      });
    });
    this.root.querySelectorAll('[data-world]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.playClick();
        const id = el.getAttribute('data-world');
        if (id) this.cb.onSelectWorld(id);
      });
    });
    this.root.querySelectorAll('[data-char]').forEach((el) => {
      el.addEventListener('click', () => {
        settings.playClick();
        const id = el.getAttribute('data-char');
        if (id) this.cb.onSelectCharacter(id);
      });
    });
    this.root.querySelectorAll('[data-act="play-endless"]').forEach((el) => {
      el.addEventListener('click', () => { settings.playClick(); this.cb.onStartGame('endless'); });
    });
    this.root.querySelectorAll('[data-act="play-adventure"]').forEach((el) => {
      el.addEventListener('click', () => { settings.playClick(); this.cb.onStartGame('adventure'); });
    });
    this.root.querySelectorAll('[data-act="play-again"]').forEach((el) => {
      el.addEventListener('click', () => { settings.playClick(); this.cb.onStartGame(gameState.mode); });
    });
    this.root.querySelectorAll('[data-act="go-menu"]').forEach((el) => {
      el.addEventListener('click', () => { settings.playClick(); this.cb.onReturnToMenu(); });
    });
  }
}
