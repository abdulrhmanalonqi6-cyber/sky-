import { createDebugOverlay } from "./engine/DebugOverlay";

// --- COPYRIGHT WATERMARK ---
const cr = document.createElement('div');
cr.innerHTML = '© 2026 SKY RUNNER. All Rights Reserved.';
cr.style.cssText = 'position:fixed; bottom:10px; left:10px; color:rgba(255,255,255,0.4); font-family:sans-serif; font-size:12px; z-index:9999; pointer-events:none; user-select:none;';
setTimeout(() => document.body.appendChild(cr), 1000);
// ---------------------------
import { createPowerups, type PowerupsHandle } from './powerups';
let powerups: PowerupsHandle | null = null;
import { createSkyShips } from './skyShips';
import './core/TouchAbilities';
import { music } from './core/MusicManager';
import { createChaserCar } from './chaserCar';
import { createCyberCity } from './cyberCity';
import { attachGlbRunner } from './glbCharacter';
import { settings } from './core/Settings';
import { progression } from './core/Progression';
import { applyCharacterSkin } from './character';
import { playerData } from './core/PlayerData';
import './ui/menu.css';
import { gameState } from './core/GameState';
import { UIManager } from './ui/UIManager';
import * as THREE from 'three';
import { createHero } from './character';
import { fx } from './fx';
import * as P from './props';
import { createScenery, applyWorldTheme } from './scenery';
let boardT = 0;

const LANE = 2.2, SEG = 20, SEGS = 8, GRAV = -38, JUMP = 14;
const $ = (id: string) => document.getElementById(id)!;
const sc = $('sc'), co = $('co'), msg = $('msg');

const renderer = new THREE.WebGLRenderer({ antialias: false });
const debugOverlay = createDebugOverlay(renderer);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$('app').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0x8fd3ff, 35, 95);
const cam = new THREE.PerspectiveCamera(65, 1, 0.1, 150);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6f8fb0, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(6, 12, 8);
scene.add(sun);
const scenery = createScenery(scene, sun);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

const W = LANE * 3 + 1.2;
const floorGeo = new THREE.BoxGeometry(W, 1, SEG);
const dirtGeo = new THREE.BoxGeometry(W - 1.5, 3, SEG);
const lowGeo = P.lowGeo;
const barGeo = P.barGeo;
const coinGeo = P.coinGeo;
const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
const mat = (c: number, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
function makeVRGridTex() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#05091a';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(0, 240, 255, 0.45)';
  g.lineWidth = 3;
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = 'rgba(0, 240, 255, 0.75)';
  g.lineWidth = 4;
  [85, 171].forEach((lx) => { g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, 256); g.stroke(); });
  g.fillStyle = '#ff00aa';
  g.fillRect(0, 0, 10, 256);
  g.fillRect(246, 0, 10, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}
const floorMat = new THREE.MeshLambertMaterial({ map: makeVRGridTex(), emissive: 0x061630 });
const dirtMat = mat(0x030612, 0x050a20), lowMat = P.lowMat;
const barMat = P.barMat, goldMat = P.goldMat, cloudMat = mat(0x160a38, 0x220855);

function applyCyanEnergyCoins(matObj: any) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.55, '#00e5ff');
  grad.addColorStop(1, '#0284c7');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 8;
  g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(72, 20); g.lineTo(36, 68); g.lineTo(62, 68);
  g.lineTo(54, 108); g.lineTo(92, 58); g.lineTo(66, 58);
  g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  matObj.map = tex;
  if (matObj.color) matObj.color.setHex(0xffffff);
  if (matObj.emissive) matObj.emissive.setHex(0x005577);
  matObj.needsUpdate = true;
}
applyCyanEnergyCoins(P.goldMat);
function makeLaserBarrierTex() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#180414';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ff0055';
  g.lineWidth = 10;
  for (let i = -128; i < 256; i += 28) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
  }
  g.strokeStyle = '#00f0ff';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 122, 122);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  return t;
}
const laserTex = makeLaserBarrierTex();
if ('map' in lowMat) { (lowMat as THREE.MeshLambertMaterial).map = laserTex; (lowMat as THREE.MeshLambertMaterial).needsUpdate = true; }
if ('map' in barMat) { (barMat as THREE.MeshLambertMaterial).map = laserTex; (barMat as THREE.MeshLambertMaterial).needsUpdate = true; }
if ('color' in lowMat) (lowMat as THREE.MeshLambertMaterial).color.setHex(0xffffff);
if ('emissive' in lowMat) (lowMat as THREE.MeshLambertMaterial).emissive.setHex(0x88002a);
if ('color' in barMat) (barMat as THREE.MeshLambertMaterial).color.setHex(0xff00aa);
if ('emissive' in barMat) (barMat as THREE.MeshLambertMaterial).emissive.setHex(0x770055);

const hero = createHero(scene);
fx.init(scene);

interface Seg { g: THREE.Group; items: THREE.Mesh[]; cloud: THREE.Mesh }
const segs: Seg[] = [];
for (let i = 0; i < SEGS; i++) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(floorGeo, floorMat); f.position.y = -0.5;
  const d = new THREE.Mesh(dirtGeo, dirtMat); d.position.y = -2.5;
  g.add(f, d);
  const items: THREE.Mesh[] = [];
  for (let j = 0; j < 8; j++) {
    const m = new THREE.Mesh(j % 2 ? coinGeo : lowGeo, j % 2 ? goldMat : lowMat);
    m.visible = false; m.userData.k = 0; g.add(m); items.push(m);
  }
  const cloud = new THREE.Mesh(cloudGeo, cloudMat);
  cloud.scale.set(4, 1.3, 2.6); g.add(cloud);
  scene.add(g); segs.push({ g, items, cloud });
}

const rnd = (n: number) => Math.floor(Math.random() * n);
function place(s: Seg, zc: number, safe: boolean) {
  s.g.position.z = zc;
  s.cloud.position.set((rnd(2) ? 1 : -1) * (12 + rnd(10)), -4 - rnd(4), rnd(14) - 7);
  [-7.5, -2.5, 2.5, 7.5].forEach((rz, r) => {
    const ob = s.items[r * 2], c = s.items[r * 2 + 1];
    let used = -1;
    ob.visible = false; c.visible = false;
    if (!safe && Math.random() < 0.55) {
      used = rnd(3);
      const bar = Math.random() < 0.35;
      ob.userData.k = bar ? 2 : 1;
      ob.geometry = bar ? barGeo : lowGeo;
      ob.material = bar ? barMat : lowMat;
      ob.position.set((used - 1) * LANE, bar ? 1.45 : 0.5, rz);
      ob.visible = true;
    }
    if (Math.random() < 0.6) {
      let l = rnd(3);
      if (l === used) l = (l + 1) % 3;
      c.userData.k = 3;
      c.position.set((l - 1) * LANE, 1, rz);
      c.visible = true;
    }
  });
}

let lane = 1, x = 0, y = 0, vy = 0, slide = 0, z = 0, coins = 0;
let jumpsLeft = 2, shieldT = 0, magnetT = 0, boostT = 0, combo = 1, comboT = 0, bonusPts = 0;
const visorEl = document.createElement('div'); visorEl.id = 'sr-visor'; document.body.appendChild(visorEl);
const juiceEl = document.createElement('div'); juiceEl.id = 'sr-juice'; document.body.appendChild(juiceEl);
let juiceTimer = 0;
function showJuice(txt: string) {
  juiceEl.textContent = txt;
  juiceEl.classList.add('show');
  window.clearTimeout(juiceTimer);
  juiceTimer = window.setTimeout(() => juiceEl.classList.remove('show'), 550);
}
const pwrEl = document.createElement("div");
pwrEl.id = "sr-powers";
document.body.appendChild(pwrEl);
let onGround = true, dead = false, started = false, deadAt = 0, nextZ = 0;
let best = playerData.data.bestScore;
const score = () => Math.floor(-z / 2) + coins * 10 + bonusPts;
let currentStage = 1;
// شريط التقدم الإدماني للمرحلة 2 (0 -> 2000)
const stageWrap = document.createElement('div');
stageWrap.id = 'sr-stage-wrap';
stageWrap.style.display = 'none';
stageWrap.innerHTML = '<div id="sr-stage-label">⚡ STAGE 1 • 0 / 2000</div><div id="sr-stage-track"><div id="sr-stage-fill"></div></div>';
document.body.appendChild(stageWrap);
const stageLabelEl = document.getElementById('sr-stage-label')!;
const stageFillEl = document.getElementById('sr-stage-fill')!;
// مربع صغير لصورة الشخصية المفعّلة أثناء اللعب فقط
const playHeroBox = document.createElement('div');
playHeroBox.id = 'sr-play-hero-box';
playHeroBox.style.display = 'none';
const playHeroImg = document.createElement('img');
playHeroBox.appendChild(playHeroImg);
document.body.appendChild(playHeroBox);
const syncPlayHeroImg = () => {
  playHeroImg.src = `${import.meta.env.BASE_URL}characters/${playerData.data.selectedChar}.png`;
};


const STAGE1_BG = 0x090b1a;
const height = () => (slide > 0 ? 1 : 1.8);

function reset() {
  powerups?.reset(); lane = 1; x = 0; y = 0; vy = 0; slide = 0; z = 0; coins = 0; jumpsLeft = 2; shieldT = 0; magnetT = 0; boostT = 0; boardT = 0; currentStage = 1; if (scene.background instanceof THREE.Color) scene.background.setHex(STAGE1_BG); if (scene.fog) scene.fog.color.setHex(STAGE1_BG); sun.color.setHex(0xffffff); combo = 1; comboT = 0; bonusPts = 0; pwrEl.innerHTML = "";
  onGround = true; dead = false;
  segs.forEach((s, i) => place(s, SEG - i * SEG, i < 3));
  nextZ = SEG - SEGS * SEG;
  cam.position.set(0, 4.2, 7.5);
}
function die() {
  dead = true; deadAt = performance.now(); music.fadeOutAndStop();
  fx.hit(x, y + 1, z);
  const s = score();
  const prevBest = playerData.data.bestScore;
  const res = playerData.recordRun(s, coins);
  progression.onRunFinished(s, coins);
  settings.playCrash();
  gameState.lastRun = { score: s, coins, xpGained: res.xpGained, leveledUp: res.leveledUp, isBest: s > prevBest };
  const hEl = document.getElementById('hud');
  const mEl = document.getElementById('msg');
  if (hEl) hEl.style.display = 'none';
  if (mEl) mEl.style.display = 'none';
  pwrEl.innerHTML = '';
  gameState.setScreen('results');
  if (s > best) {
    best = s;
    try { localStorage.setItem('sr_best', String(best)); } catch { /* ignore */ }
  }
  msg.textContent = `انتهت الجولة\nالنقاط: ${s}\nالأفضل: ${best}\nالمس للمحاولة مجدداً`;
}

function update(dt: number) {
  cyberCity.update(dt, z);
  skyShips.update(dt, z);
  const pickedPwr = powerups?.update(dt, x, y, z, started && !dead);
  if (pickedPwr === 'magnet') { magnetT = 12; settings.playCoin(); showJuice('🧲 مغناطيس 12s!'); }
  else if (pickedPwr === 'shield') { shieldT = 10; settings.playCoin(); showJuice('🛡️ درع حماية 10s!'); }
  else if (pickedPwr === 'board') { boardT = 25; settings.playCoin(); showJuice('🛹 زلاجة سايبر 25s!'); }
  chaserCar.update(dt, x, z, boostT > 0, dead);
  if (nearMissCd > 0) nearMissCd -= dt;
  shieldSphere.visible = shieldT > 0;
  if (shieldSphere.visible) {
    shieldSphere.position.set(x, y + 1.0, z);
    shieldSphere.rotation.y += dt * 3;
    shieldSphere.rotation.x += dt * 1.5;
  }
  for (const st of streaks) {
    st.position.z += dt * (boostT > 0 ? 55 : 24);
    if (st.position.z > z + 8) st.position.z = z - 65 - Math.random() * 35;
  }
  const targetTilt = (x - (lane - 1) * 2.2) * 0.045;
  cam.rotation.z += (targetTilt - cam.rotation.z) * Math.min(1, dt * 8);
  if (shakeT > 0) {
    shakeT = Math.max(0, shakeT - dt);
    cam.position.x += (Math.random() - 0.5) * 0.25;
  }
  glbRunner.update(dt, started && !dead, onGround, slide > 0);
  const targetFov = boostT > 0 ? 78 : 65;
  if (Math.abs(cam.fov - targetFov) > 0.1) {
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 6);
    cam.updateProjectionMatrix();
  }
  if (onGround) jumpsLeft = 2;
  if (shieldT > 0) shieldT = Math.max(0, shieldT - dt);
  if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
  if (boardT > 0) boardT = Math.max(0, boardT - dt);
  if (boostT > 0) { boostT = Math.max(0, boostT - dt); z -= dt * 11; }
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 1; }
  const pills: string[] = [];
  if (magnetT > 0) pills.push('<span class="sr-pwr-pill">🧲 ' + Math.ceil(magnetT) + 's</span>');
  if (shieldT > 0) pills.push('<span class="sr-pwr-pill" style="border-color:#00ff88;color:#00ff88">🛡️ ' + Math.ceil(shieldT) + 's</span>');
  if (boostT > 0) pills.push('<span class="sr-pwr-pill" style="border-color:#fde047;color:#fde047">⚡ ' + Math.ceil(boostT) + 's</span>');
  if (combo > 1) pills.unshift('<span class="sr-pwr-pill" style="border-color:#ff00aa;color:#ff99dd">🔥 x' + combo + '</span>');
  pwrEl.innerHTML = pills.join('');
  z -= Math.min(28 + currentStage * 3, 14 + -z * 0.01) * dt;
  x += ((lane - 1) * LANE - x) * Math.min(1, dt * 12);
  vy += GRAV * dt; y += vy * dt;
  if (y <= 0) { y = 0; vy = 0; onGround = true; }
  if (slide > 0) slide -= dt;
  const h = height();
  for (const s of segs) {
    const sz = s.g.position.z;
    if (Math.abs(sz - z) > SEG / 2 + 2) continue;
    for (const it of s.items) {
      if (!it.visible) continue;
      if (magnetT > 0 && it.visible && (it.userData.k) === 3) {
        if (!it.userData.op) it.userData.op = it.position.clone();
        const _dz = z - (sz + it.position.z);
        if (_dz > -2 && _dz < 26) {
          const _pull = Math.min(1, dt * 16);
          it.position.x += (x - it.position.x) * _pull;
          it.position.z += ((z - sz) - it.position.z) * _pull;
          it.position.y += ((y + 1.0) - it.position.y) * _pull;
        }
      }
      if (Math.abs(sz + it.position.z - z) > 1.0) continue;
      const dx = Math.abs(it.position.x - x), k = it.userData.k;
      if (k === 3) {
        if (dx < (magnetT > 0 ? 3.6 : 0.8) && (magnetT > 0 || (y < 1.4 && y + h > 0.6))) {
        it.visible = false; if (it.userData.op) it.position.copy(it.userData.op); coins++; combo = Math.min(10, combo + 1); comboT = 3.2; bonusPts += combo * 5; if (combo >= 3) showJuice("🔥 COMBO x" + combo + "  +" + (combo * 5)); settings.playCoin(); fx.sparkle(it.position.x, 1, sz + it.position.z);
        
      }
      } else if (dx >= 1.2 && dx < 2.35 && nearMissCd <= 0 && !dead && started) {
        nearMissCd = 0.9; bonusPts += 40; combo = Math.min(10, combo + 1); comboT = 3.2;
        showJuice('⚡ NEAR MISS +40');
      } else if (dx < 1.2) {
        const lo = k === 1 ? 0 : 1.2, hi = k === 1 ? 1.0 : 1.7;
        if (y < hi && y + h > lo) {
        if (boostT > 0) { it.visible = false; shakeT = 0.16; showJuice('⚡ SMASH +30'); bonusPts += 30; fx.sparkle(x, 1, z); }
        else if (shieldT > 0) { shieldT = 0; it.visible = false; shakeT = 0.22; showJuice('🛡️ SHIELD SAVED!'); fx.sparkle(x, 1, z); } else if (boardT > 0) {
          boardT = 0;
          it.visible = false;
          fx.sparkle(x, y + 1, z);
          showJuice('🛹 الزلاجة أنقذتك!');
        }
        else { die(); return; }
      }
      }
    }
  }
  for (const s of segs) {
    if (s.g.position.z > z + SEG / 2 + 10) { place(s, nextZ, false); nextZ -= SEG; }
  }
}

function jump() {
  if (!started || dead) return;
  if (onGround) { vy = JUMP; onGround = false; jumpsLeft = 1; settings.playJump(); }
  else if (jumpsLeft > 0) { vy = JUMP * 0.92; jumpsLeft = 0; settings.playJump(); fx.sparkle(x, y + 0.4, z); }
}
function dive() { if (started && !dead) { if (!onGround) vy = -22; slide = 0.7; } }
function steer(d: number) { if (started && !dead) lane = Math.max(0, Math.min(2, lane + d)); }
function tap() { if (gameState.screen !== 'playing') return;
  if (!started) { started = true; music.start(); reset(); msg.textContent = ''; }
  else if (dead && performance.now() - deadAt > 600) { reset(); msg.textContent = ''; }
}

let sx = 0, sy = 0, swiped = false;
addEventListener('touchstart', (e) => { if (gameState.screen !== 'playing') return;
  e.preventDefault();
  sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; tap();
}, { passive: false });
addEventListener('touchmove', (e) => { if (gameState.screen !== 'playing') return;
  e.preventDefault();
  if (swiped) return;
  const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  swiped = true;
  if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1);
  else if (dy < 0) jump(); else dive();
}, { passive: false });
addEventListener('keydown', (e) => { if (gameState.screen !== 'playing') return;
  if (e.key === 'ArrowLeft' || e.key === 'a') steer(-1);
  else if (e.key === 'ArrowRight' || e.key === 'd') steer(1);
  else if (e.key === 'ArrowUp' || e.key === 'w') jump();
  else if (e.key === 'ArrowDown' || e.key === 's') dive();
  else tap();
});

reset();
const clock = new THREE.Clock();
let lastS = -1, lastC = -1;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started && !dead) update(dt);
  hero.update(dt, { x, y, z, vy, onGround, sliding: slide > 0, dead, started, speed: Math.min(28 + currentStage * 3, 14 + -z * 0.01), lean: (lane - 1) * LANE - x, magnet: magnetT > 0, shield: shieldT > 0, board: boardT > 0 });
  for (const s of segs) for (const it of s.items) if (it.userData.k === 3) it.rotation.y += dt * 4;
  const spd = Math.min(28 + currentStage * 3, 14 + -z * 0.01);
  const camK = Math.min(1, dt * 5);
  cam.position.x += (x * 0.7 - cam.position.x) * Math.min(1, dt * 6);
  cam.position.y += (3.3 + y * 0.3 - cam.position.y) * camK;
  cam.position.z = z + 6.0;
  cam.up.set(0, 1, 0);
  cam.lookAt(x * 0.45, 1.5 + y * 0.35, z - 7);
  const fovT = 64 + (spd - 14) * 0.3;
  if (Math.abs(cam.fov - fovT) > 0.05) { cam.fov += (fovT - cam.fov) * camK; cam.updateProjectionMatrix(); }
  const s = score();
  const STAGE_THEMES = [
    { name: 'ليل السايبر', bg: 0x090b1a, sun: 0xffffff },
    { name: 'أفق النيون', bg: 0x2b0530, sun: 0xff44cc },
    { name: 'مصفوفة الزمرد', bg: 0x032620, sun: 0x00ffaa },
    { name: 'العاصفة الذهبية', bg: 0x2e1103, sun: 0xffaa22 },
    { name: 'الفضاء الفائق', bg: 0x05021f, sun: 0x38bdf8 },
  ];
  if (started && !dead) {
    const targetStage = Math.floor(s / 2000) + 1;
    if (targetStage > currentStage) {
      currentStage = targetStage;
      const th = STAGE_THEMES[(currentStage - 1) % STAGE_THEMES.length];
      showJuice(`🚀 المرحلة ${currentStage}: ${th.name}!`);
      if (scene.background instanceof THREE.Color) scene.background.setHex(th.bg);
      if (scene.fog) scene.fog.color.setHex(th.bg);
      sun.color.setHex(th.sun);
    }
    stageWrap.style.display = 'flex';
    if (playHeroBox.style.display !== 'block') { syncPlayHeroImg(); playHeroBox.style.display = 'block'; }
    const nextGoal = currentStage * 2000;
    const prevGoal = (currentStage - 1) * 2000;
    const pct = Math.min(100, ((s - prevGoal) / 2000) * 100);
    stageFillEl.style.width = pct.toFixed(1) + '%';
    if (currentStage >= 2) stageWrap.classList.add('stage2');
    else stageWrap.classList.remove('stage2');
    stageLabelEl.textContent = `⚡ STAGE ${currentStage} • ${s} / ${nextGoal}`;
  } else {
    stageWrap.style.display = 'none';
    playHeroBox.style.display = 'none';
  }
  if (s !== lastS) { sc.textContent = String(s); lastS = s; }
  if (coins !== lastC) { co.textContent = '🪙 ' + coins; lastC = coins; }
  fx.update(dt);
  scenery.update(dt, z);
  renderer.render(scene, cam);
  debugOverlay?.tick();
});

// === PHASE 1: UI & NAVIGATION HOOK ===
const hudEl = document.getElementById('hud');
const msgEl = document.getElementById('msg');
if (hudEl) hudEl.style.display = 'none';
if (msgEl) msgEl.style.display = 'none';

const cyberCity = createCyberCity(scene);
const skyShips = createSkyShips(scene);
powerups = createPowerups(scene, LANE);
const chaserCar = createChaserCar(scene);
let nearMissCd = 0;
let shakeT = 0;
const shieldSphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.15, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0x00ff88, wireframe: true, transparent: true, opacity: 0.45 })
);
shieldSphere.visible = false;
scene.add(shieldSphere);

const streakGeo = new THREE.BoxGeometry(0.06, 0.06, 4.5);
const streakMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.55 });
const streaks: THREE.Mesh[] = [];
for (let i = 0; i < 18; i++) {
  const st = new THREE.Mesh(streakGeo, streakMat);
  st.position.set((i % 2 === 0 ? -1 : 1) * (4.8 + (i % 4) * 1.4), 1.5 + (i % 5) * 1.3, -i * 6);
  scene.add(st);
  streaks.push(st);
}
const glbRunner = attachGlbRunner(scene);
applyWorldTheme(gameState.worldId);
cyberCity.applyTheme(gameState.worldId);
applyCharacterSkin(playerData.data.selectedChar);
      syncPlayHeroImg();

const applyGraphics = () => {
  renderer.setPixelRatio(settings.data.graphics === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1);
};
applyGraphics();

const ui = new UIManager({
  onApplyGraphics: applyGraphics,
  onSelectCharacter: (id) => {
    if (playerData.buyOrSelectCharacter(id)) {
      applyCharacterSkin(playerData.data.selectedChar);
      syncPlayHeroImg();
      ui.refresh();
    }
  },
  onSelectWorld: (id) => {
    gameState.setWorld(id);
    applyWorldTheme(id);
    cyberCity.applyTheme(id);
  },
  onStartGame: (mode) => {
    gameState.setMode(mode);
    gameState.setScreen('playing');
    if (hudEl) hudEl.style.display = '';
    if (msgEl) msgEl.style.display = '';
    started = true; music.start();
    reset();
    msg.textContent = '';
  },
  onReturnToMenu: () => {
    started = false;
    dead = false;
    reset();
    started = false;
    if (hudEl) hudEl.style.display = 'none';
    if (msgEl) msgEl.style.display = 'none';
    msg.textContent = '';
    gameState.setScreen('menu');
  },
});

;(window as any).__sr = {
  live: () => gameState.screen === 'playing',
  jump, dive,
  board: () => { if (started) { if (!dead) { boardT = 25; dive(); } } },
  magnet: () => { if (started) { if (!dead) magnetT = 8; } },
  bubble: () => { if (started) { if (!dead) shieldT = 6; } },
};
