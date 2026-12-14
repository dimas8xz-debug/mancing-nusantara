// Mancing Nusantara — game mancing orisinal bertema Indonesia.
// Lempar kail (tahan-lepas), tunggu sambaran, tarik ikan sambil menjaga
// tegangan senar, catat tangkapan, jual di toko, upgrade peralatan,
// pindah spot dari Danau Toba ke Pantai Bali dan Sungai Kalimantan.

import { W, H, WATER_Y, SPOTS, SPECIES, UPGRADES, DAY_SECONDS, speciesById, SECRET_SPECIES } from './config.js';
import { Rng } from './random.js';
import { sfx, unlockAudio, setMuted, isMuted } from './sound.js';
import { Scene3D } from './render3d.js';
import {
  drawTopHud, drawHint, drawPowerMeter, drawTension, drawBiteAlert,
  drawCatchCard, drawMenu, drawShop, drawDayEnd, text,
  UI, setViewport, beginHud, pointerToHud,
  shopButtonRect, spotTabRect, menuButtonRect, dayEndButtonRect, shopRects,
} from './hud.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261214);
const shotName = params.get('shot');
const rng = new Rng(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const isTouchDevice = params.get('touch') === '1'
  || window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
let scene3d = null;
try {
  scene3d = new Scene3D(document.getElementById('gl'));
} catch (err) {
  console.warn('WebGL tidak tersedia, HUD tetap jalan:', err);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  setViewport(innerWidth, innerHeight, isTouchDevice);
  if (scene3d) scene3d.resize();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 60));
resize();

const SAVE_KEY = 'mancing-nusantara-v1';

class Game {
  constructor() {
    this.t = 0;
    this.phase = 'menu';       // menu idle charging casting waiting bite reeling caught message dayend
    this.phaseT = 0;
    this.overlay = null;       // 'shop' | null
    this.spot = SPOTS[0];
    this.coins = 60;
    this.day = 1;
    this.timeLeft = DAY_SECONDS;
    this.dayCatches = [];
    this.upgrades = { rod: 0, bait: 0, line: 0 };
    this.unlocked = ['toba'];
    this.bestDay = 0;
    this.collection = { rare: [], secret: [] }; // id spesies langka/secret yang pernah tertangkap
    this.forceSpeciesId = params.get('force') || null; // hook uji: paksa spesies berikutnya
    this.charge = 0;
    this.chargeDir = 1;
    this.holding = false;
    this.bobber = { x: 0, y: WATER_Y, active: false };
    this.castFrom = { x: 0, y: 0 };
    this.castToX = 700;
    this.castPower = 0;
    this.hooked = null;        // { species, kg, value }
    this.shadow = null;        // ikan yang mendekati pelampung
    this.waitT = 0;
    this.biteWindow = 0;
    this.tension = 0;
    this.fishDist = 0.6;
    this.struggling = false;
    this.struggleT = 0;
    this.lastCatch = null;
    this.message = '';
    this.messageSub = '';
    this.particles = [];
    this.floaters = [];
    this.ambient = [];
    this.reelTickT = 0;
    this.load();
    this.spawnAmbient();
  }

  load() {
    if (shotName) return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      this.coins = s.coins ?? this.coins;
      this.upgrades = { ...this.upgrades, ...s.upgrades };
      this.unlocked = s.unlocked?.length ? s.unlocked : this.unlocked;
      this.bestDay = s.bestDay ?? 0;
      this.day = s.day ?? 1;
      if (s.collection) {
        this.collection = {
          rare: Array.isArray(s.collection.rare) ? s.collection.rare : [],
          secret: Array.isArray(s.collection.secret) ? s.collection.secret : [],
        };
      }
    } catch { /* simpanan rusak: mulai baru */ }
  }

  save() {
    if (shotName) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        coins: this.coins, upgrades: this.upgrades,
        unlocked: this.unlocked, bestDay: this.bestDay, day: this.day,
        collection: this.collection,
      }));
    } catch { /* localStorage penuh/nonaktif: abaikan */ }
  }

  dayValue() { return this.dayCatches.reduce((s, c) => s + c.value, 0); }

  spawnAmbient() {
    this.ambient = [];
    for (let i = 0; i < 10; i++) {
      const sp = SPECIES[rng.weighted(this.spot.weights)];
      const dir = rng.chance(0.5) ? 1 : -1;
      this.ambient.push({
        species: sp,
        x: rng.range(60, W - 60),
        y: rng.range(WATER_Y + 70, H - 90),
        size: rng.range(17, 34),
        dir,
        speed: rng.range(14, 38),
        phase: rng.range(0, 9),
        silhouette: i % 3 !== 0,
      });
    }
  }

  setPhase(phase) { this.phase = phase; this.phaseT = 0; }

  startDay() {
    this.dayCatches = [];
    this.timeLeft = DAY_SECONDS;
    this.overlay = null;
    this.bobber.active = false;
    this.hooked = null;
    this.setPhase('idle');
  }

  nextDay() {
    this.bestDay = Math.max(this.bestDay, this.dayValue());
    this.day += 1;
    this.save();
    this.startDay();
  }

  switchSpot(index) {
    const spot = SPOTS[index];
    if (!spot || spot.id === this.spot.id) return;
    if (!this.unlocked.includes(spot.id)) {
      if (this.coins >= spot.unlockCoins) {
        this.unlocked.push(spot.id);
        this.save();
      } else {
        this.showMessage(`🔒 ${spot.name} terkunci`, `Kumpulkan ${spot.unlockCoins} Koin untuk membukanya (koinmu ${this.coins})`);
        return;
      }
    }
    if (!['menu', 'idle', 'message'].includes(this.phase)) return;
    this.spot = spot;
    this.bobber.active = false;
    this.spawnAmbient();
    sfx.click();
    if (this.phase !== 'menu') this.showMessage(`📍 ${spot.name}`, spot.sub, 1.6);
  }

  showMessage(main, sub = '', dur = 1.7) {
    this.message = main;
    this.messageSub = sub;
    this.messageDur = dur;
    this.setPhase('message');
  }

  // ---- Aksi utama (SPASI / klik) ----
  pressAction() {
    unlockAudio();
    if (this.overlay) return;
    if (this.phase === 'menu') { sfx.click(); this.startDay(); return; }
    if (this.phase === 'dayend') { sfx.click(); this.nextDay(); return; }
    if (this.phase === 'idle') {
      this.charge = 0;
      this.chargeDir = 1;
      this.holding = true;
      this.setPhase('charging');
    } else if (this.phase === 'bite') {
      this.hookFish();
    } else if (this.phase === 'reeling') {
      this.holding = true;
    } else if (this.phase === 'caught' && this.phaseT > 0.7) {
      this.setPhase('idle');
    }
  }

  releaseAction() {
    if (this.phase === 'charging') {
      this.holding = false;
      this.castPower = this.charge;
      this.castToX = 450 + this.charge * 700;
      const rod = this.rod;
      this.castFrom = { x: rod ? rod.tipX : 430, y: rod ? rod.tipY : 240 };
      this.bobber = { x: this.castFrom.x, y: this.castFrom.y, active: true };
      sfx.cast();
      this.setPhase('casting');
    } else if (this.phase === 'reeling') {
      this.holding = false;
    }
  }

  pickSpecies() {
    if (this.forceSpeciesId) {
      const forced = speciesById(this.forceSpeciesId);
      this.forceSpeciesId = null;
      return forced;
    }
    const bait = this.upgrades.bait;
    // Ikan Secret (sengaja TIDAK diumumkan di menu/bantuan): hanya dari
    // lemparan sangat jauh (>=88% tenaga) dengan umpan tingkat 2+ di spot
    // rumahnya. Peluang 0,6% (umpan racikan) sampai 1,2% (umpan
    // legendaris) per lemparan yang memenuhi syarat — jauh di bawah
    // legendaris biasa. Nilai ~5.000-10.000 Koin.
    const secret = SECRET_SPECIES.find((sp) => sp.spot === this.spot.id);
    if (secret && this.castPower >= 0.88 && bait >= 2) {
      const chance = (bait >= 3 ? 0.012 : 0.006) * (0.7 + (this.castPower - 0.88) * 2.5);
      if (rng.chance(chance)) return secret;
    }
    const weights = this.spot.weights.map((w, i) => {
      const sp = SPECIES[i];
      // Ikan langka spesial: boost lemparan jauh/umpan lebih landai supaya
      // tetap langka (total ~1,7% dasar, ~4-5% dengan upgrade penuh).
      if (sp.rare) return w * (1 + this.castPower * 0.9 * sp.rarity + bait * 0.25 * sp.rarity);
      return w * (1 + this.castPower * 1.5 * sp.rarity + bait * 0.4 * sp.rarity);
    });
    return SPECIES[rng.weighted(weights)];
  }

  landBobber() {
    this.bobber.y = WATER_Y;
    sfx.plop();
    this.splash(this.bobber.x, WATER_Y + 4, 16, '#dff6ff');
    const species = this.pickSpecies();
    const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(rng.next(), 1.7);
    const value = Math.max(5, Math.round(species.base * kg * (1 + species.rarity * 0.25)));
    this.hooked = { species, kg, value };
    this.shadow = {
      species, x: Math.min(W - 70, this.bobber.x + rng.range(240, 380)),
      y: WATER_Y + rng.range(90, 170), size: (24 + Math.min(kg, 14) * 6) * (species.size || 1), dir: -1, phase: rng.range(0, 9),
    };
    const baitSpeed = 1 + this.upgrades.bait * 0.22;
    this.waitT = rng.range(1.7, 3.8) / baitSpeed;
    this.nibbleT = rng.range(0.7, 1.4);
    this.setPhase('waiting');
  }

  hookFish() {
    sfx.bite();
    this.splash(this.bobber.x, WATER_Y + 2, 26, '#ffffff');
    this.fishDist = Math.min(1, Math.max(0.28, (this.bobber.x - 330) / 820));
    this.tension = 24;
    this.struggling = false;
    this.struggleT = rng.range(0.9, 1.6);
    this.holding = false;
    this.setPhase('reeling');
  }

  landCatch() {
    const c = { ...this.hooked, sold: false };
    this.dayCatches.push(c);
    this.lastCatch = c;
    this.bobber.active = false;
    this.hooked = null;
    this.shadow = null;
    if (c.species.rare && !this.collection.rare.includes(c.species.id)) {
      this.collection.rare.push(c.species.id);
    }
    if (c.species.secret && !this.collection.secret.includes(c.species.id)) {
      this.collection.secret.push(c.species.id);
    }
    this.save();
    sfx.catchFanfare(c.species.rarity);
    this.splash(360, WATER_Y, c.species.secret ? 70 : c.species.rare ? 50 : 34,
      c.species.secret ? '#e879ff' : '#ffe9a8');
    this.confetti(640, 300, c.species.secret ? 150 : c.species.rare ? 95 : c.species.rarity >= 2 ? 60 : 34);
    this.floaters.push({ x: 640, y: 150, text: `+${c.value} Koin`, t: 0, color: '#ffd24d' });
    this.setPhase('caught');
  }

  loseFish(reason) {
    this.bobber.active = false;
    this.hooked = null;
    this.shadow = null;
    this.holding = false;
    if (reason === 'snap') {
      sfx.snap();
      this.showMessage('💥 SENAR PUTUS!', 'Tegangan terlalu tinggi — lepas tarikan saat ikan melawan');
    } else {
      sfx.escape();
      this.showMessage('🐟 Yah, ikannya kabur…', 'Tekan SPASI / klik tepat saat tanda ❗ muncul');
    }
  }

  sellAll() {
    const unsold = this.dayCatches.filter((c) => !c.sold);
    if (!unsold.length) return 0;
    const total = unsold.reduce((s, c) => s + c.value, 0);
    unsold.forEach((c) => { c.sold = true; });
    this.coins += total;
    sfx.coin();
    this.floaters.push({ x: 640, y: 210, text: `+${total} Koin`, t: 0, color: '#ffd24d' });
    for (const spot of SPOTS) {
      if (!this.unlocked.includes(spot.id) && this.coins >= spot.unlockCoins) {
        this.unlocked.push(spot.id);
        this.floaters.push({ x: 640, y: 258, text: `🔓 Spot ${spot.name} terbuka!`, t: 0, color: '#8ef0c8' });
      }
    }
    this.save();
    return total;
  }

  buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    const lvl = this.upgrades[id];
    if (!up || lvl >= 3) return false;
    const price = up.prices[lvl + 1];
    if (this.coins < price) return false;
    this.coins -= price;
    this.upgrades[id] += 1;
    sfx.buy();
    this.save();
    return true;
  }

  splash(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y, vx: rng.range(-130, 130), vy: rng.range(-260, -60),
        life: rng.range(0.4, 0.9), t: 0, size: rng.range(2, 5.5), color, gravity: 620,
      });
    }
  }

  confetti(x, y, n) {
    const colors = ['#ffd24d', '#2ecc8f', '#3fc1e8', '#ff8fa3', '#c792ff'];
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + rng.range(-160, 160), y: y + rng.range(-40, 40),
        vx: rng.range(-90, 90), vy: rng.range(-190, -30),
        life: rng.range(0.9, 1.7), t: 0, size: rng.range(3, 6.5),
        color: colors[i % colors.length], gravity: 330,
      });
    }
  }

  update(dt) {
    this.t += dt;
    this.phaseT += dt;

    // Ikan ambient selalu berenang
    for (const f of this.ambient) {
      f.x += f.dir * f.speed * dt;
      if (f.x < -90) { f.x = -90; f.dir = 1; }
      if (f.x > W + 90) { f.x = W + 90; f.dir = -1; }
    }
    // Partikel & teks melayang
    for (const p of this.particles) {
      p.t += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.t < p.life);
    for (const f of this.floaters) { f.t += dt; f.y -= 42 * dt; }
    this.floaters = this.floaters.filter((f) => f.t < 1.8);

    const timed = ['idle', 'charging', 'casting', 'waiting', 'bite', 'reeling', 'message'].includes(this.phase);
    if (timed && !this.overlay) this.timeLeft -= dt;

    switch (this.phase) {
      case 'charging': {
        this.charge += this.chargeDir * dt * 0.95;
        if (this.charge >= 1) { this.charge = 1; this.chargeDir = -1; }
        if (this.charge <= 0) { this.charge = 0; this.chargeDir = 1; }
        break;
      }
      case 'casting': {
        const k = Math.min(1, this.phaseT / 0.78);
        this.bobber.x = this.castFrom.x + (this.castToX - this.castFrom.x) * k;
        const arc = Math.sin(k * Math.PI) * (150 + this.castPower * 130);
        this.bobber.y = this.castFrom.y + (WATER_Y - this.castFrom.y) * k - arc;
        if (k >= 1) this.landBobber();
        break;
      }
      case 'waiting': {
        // Bayangan ikan mendekati pelampung
        const s = this.shadow;
        if (s) {
          const tx = this.bobber.x + 26, ty = WATER_Y + 58;
          s.x += (tx - s.x) * Math.min(1, dt * 1.15);
          s.y += (ty - s.y) * Math.min(1, dt * 1.15);
          s.dir = tx >= s.x ? 1 : -1;
        }
        this.nibbleT -= dt;
        if (this.nibbleT <= 0 && this.waitT > 0.35) {
          sfx.nibble();
          this.splash(this.bobber.x, WATER_Y + 3, 5, '#dff6ff');
          this.nibbleT = rng.range(0.55, 1.15);
        }
        this.waitT -= dt;
        if (this.waitT <= 0) {
          this.biteWindow = 0.95;
          sfx.bite();
          this.splash(this.bobber.x, WATER_Y + 2, 20, '#ffffff');
          this.setPhase('bite');
        }
        break;
      }
      case 'bite': {
        this.biteWindow -= dt;
        if (this.biteWindow <= 0) this.loseFish('escape');
        break;
      }
      case 'reeling': {
        const fight = this.hooked ? this.hooked.species.fight : 0.5;
        this.struggleT -= dt;
        if (this.struggleT <= 0) {
          this.struggling = !this.struggling;
          this.struggleT = this.struggling
            ? rng.range(0.75, 1.25) * (0.7 + fight * 0.6)
            : rng.range(0.95, 1.7);
          if (this.struggling) sfx.splash();
        }
        const rodBonus = 1 + this.upgrades.rod * 0.16;
        const lineBonus = 1 - this.upgrades.line * 0.13;
        if (this.holding) {
          const pull = 0.155 * rodBonus * (this.struggling ? 0.42 : 1) * (1.12 - fight * 0.35);
          this.fishDist -= pull * dt;
          this.tension += (this.struggling ? 30 + fight * 34 : 12.5) * lineBonus * dt;
          this.reelTickT -= dt;
          if (this.reelTickT <= 0) { sfx.reelTick(); this.reelTickT = 0.09; }
          if (rng.chance(dt * 7)) {
            const fx = 340 + this.fishDist * 760;
            this.splash(fx, WATER_Y + 2, 4, '#eaf9ff');
          }
        } else {
          this.tension -= 40 * dt;
          if (this.struggling) this.fishDist += 0.028 * fight * dt;
        }
        this.tension = Math.max(0, this.tension);
        if (this.tension >= 100) { this.loseFish('snap'); break; }
        if (this.fishDist <= 0) { this.landCatch(); break; }
        break;
      }
      case 'caught': {
        if (this.phaseT > 3.0) this.setPhase('idle');
        break;
      }
      case 'message': {
        if (this.phaseT > (this.messageDur || 1.7)) this.setPhase('idle');
        break;
      }
      default: break;
    }

    if (this.timeLeft <= 0 && ['idle', 'message'].includes(this.phase) && !this.overlay) {
      this.timeLeft = 0;
      sfx.dayEnd();
      this.bestDay = Math.max(this.bestDay, this.dayValue());
      this.save();
      this.setPhase('dayend');
    }
  }

  hintText() {
    const touch = UI.touch;
    if (this.overlay) return touch
      ? 'Tap JUAL SEMUA untuk menjual • TUTUP untuk kembali'
      : 'Klik JUAL SEMUA untuk menjual tangkapan • T / Esc untuk tutup';
    switch (this.phase) {
      case 'idle': return touch
        ? 'Tahan layar untuk mengatur tenaga lemparan 🎣'
        : 'Tahan SPASI / klik untuk mengatur tenaga lemparan 🎣';
      case 'charging': return 'Lepas untuk melempar! Makin jauh, makin besar & langka ikannya ⭐';
      case 'casting': return 'Kail meluncur…';
      case 'waiting': return 'Menunggu ikan… perhatikan pelampungnya 👀';
      case 'bite': return touch ? 'SAMBAR! TAP LAYAR SEKARANG!' : 'SAMBAR! Tekan SPASI / KLIK SEKARANG!';
      case 'reeling': return this.struggling
        ? 'Ikan melawan — LEPAS tarikan biar senar tidak putus!'
        : touch ? 'TAHAN layar untuk menarik ikan!' : 'TAHAN SPASI / klik untuk menarik ikan!';
      case 'caught': return touch ? 'Tap untuk lanjut mancing' : 'Klik / SPASI untuk lanjut mancing';
      default: return '';
    }
  }

  draw() {
    // Dunia 3D di canvas bawah, HUD 2D transparan di atasnya.
    if (scene3d) scene3d.render(this);
    else {
      const grad = ctx.createLinearGradient(0, 0, 0, innerHeight);
      grad.addColorStop(0, this.spot.sky[0]);
      grad.addColorStop(0.56, this.spot.sky[2]);
      grad.addColorStop(0.57, this.spot.water[1]);
      grad.addColorStop(1, this.spot.water[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, innerWidth, innerHeight);
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!scene3d) {
      const grad = ctx.createLinearGradient(0, 0, 0, innerHeight);
      grad.addColorStop(0, this.spot.sky[0]);
      grad.addColorStop(0.56, this.spot.sky[2]);
      grad.addColorStop(0.57, this.spot.water[1]);
      grad.addColorStop(1, this.spot.water[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, innerWidth, innerHeight);
    }
    ctx.save();
    beginHud(ctx);
    const vw = UI.compact ? UI.w : UI.vw;

    if (this.phase === 'bite' && scene3d) {
      const p = scene3d.project(scene3d.bobberWorld);
      const hp = pointerToHud(p.x, p.y);
      drawBiteAlert(ctx, hp.x, hp.y + 92, this.t);
    }
    // teks melayang (+Koin dll) di tengah layar
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.8);
      text(ctx, f.text, vw / 2, UI.compact ? 205 + (f.y - 150) : f.y, UI.compact ? 25 : 30, f.color, 'center', 900);
    }
    ctx.globalAlpha = 1;

    if (this.phase !== 'menu') drawTopHud(ctx, this);
    if (this.phase === 'charging') drawPowerMeter(ctx, this.charge);
    if (this.phase === 'reeling') drawTension(ctx, this);
    if (this.phase === 'caught') drawCatchCard(ctx, this);
    if (this.phase === 'message') {
      const my = UI.compact ? 250 : 210;
      text(ctx, this.message, vw / 2, my, UI.compact ? 30 : 40, '#ffffff', 'center', 900);
      if (this.messageSub) text(ctx, this.messageSub, vw / 2, my + 46, UI.compact ? 16.5 : 21, '#c9ecf7', 'center', 700);
    }
    const hint = this.hintText();
    if (hint && this.phase !== 'menu' && this.phase !== 'dayend') drawHint(ctx, hint);
    if (this.phase === 'menu') drawMenu(ctx, this);
    if (this.phase === 'dayend') drawDayEnd(ctx, this);
    if (this.overlay === 'shop') drawShop(ctx, this);

    ctx.restore();
  }
}

const game = new Game();
window.__game = game;
if (shotName) applyShot(game, shotName);

// ---- Input: PC (mouse + keyboard) dan Android (sentuh penuh) ----
function inRect(p, [x, y, w, h]) { return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }

// Tombol-tombol klik/sentuh; mengembalikan true kalau tertangani tombol.
function handleClick(p) {
  if (game.overlay === 'shop') {
    const r = shopRects();
    if (inRect(p, r.sell)) { game.sellAll(); return true; }
    if (inRect(p, r.close)) { game.overlay = null; sfx.click(); return true; }
    UPGRADES.forEach((up, i) => {
      if (inRect(p, r.upgrades[i])) game.buyUpgrade(up.id);
    });
    return true;
  }
  if (game.phase === 'menu') {
    if (inRect(p, menuButtonRect())) { unlockAudio(); sfx.click(); game.startDay(); }
    return true;
  }
  if (game.phase === 'dayend') {
    if (inRect(p, dayEndButtonRect())) { sfx.click(); game.nextDay(); }
    return true;
  }
  if (inRect(p, shopButtonRect())) {
    if (['idle', 'message', 'caught'].includes(game.phase)) { game.overlay = 'shop'; sfx.click(); }
    return true;
  }
  for (let i = 0; i < SPOTS.length; i++) {
    if (inRect(p, spotTabRect(i))) { game.switchSpot(i); return true; }
  }
  return false;
}

let lastTouchAt = 0;
let activeTouchId = null;

canvas.addEventListener('mousedown', (e) => {
  if (performance.now() - lastTouchAt < 700) return; // abaikan mouse sintetis setelah sentuh
  unlockAudio();
  if (handleClick(pointerToHud(e.clientX, e.clientY))) return;
  game.pressAction();
});
addEventListener('mouseup', () => {
  if (performance.now() - lastTouchAt < 700) return;
  game.releaseAction();
});

// Sentuh: tahan = atur tenaga / tarik ikan, lepas = lempar / kendurkan,
// tap cepat saat sambaran = mengait. Semua tombol UI bisa disentuh.
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  lastTouchAt = performance.now();
  unlockAudio();
  const t0 = e.changedTouches[0];
  if (activeTouchId !== null) return;
  activeTouchId = t0.identifier;
  if (handleClick(pointerToHud(t0.clientX, t0.clientY))) return;
  game.pressAction();
}, { passive: false });
function endTouch(e) {
  e.preventDefault();
  lastTouchAt = performance.now();
  for (const t0 of e.changedTouches) {
    if (t0.identifier === activeTouchId) {
      activeTouchId = null;
      game.releaseAction();
    }
  }
}
canvas.addEventListener('touchend', endTouch, { passive: false });
canvas.addEventListener('touchcancel', endTouch, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) { unlockAudio(); game.pressAction(); }
  } else if (e.code === 'KeyT') {
    if (game.overlay === 'shop') game.overlay = null;
    else if (['idle', 'message', 'caught'].includes(game.phase)) game.overlay = 'shop';
  } else if (e.code === 'Escape') {
    game.overlay = null;
  } else if (e.code === 'KeyM') {
    setMuted(!isMuted());
  } else if (e.code === 'Digit1') game.switchSpot(0);
  else if (e.code === 'Digit2') game.switchSpot(1);
  else if (e.code === 'Digit3') game.switchSpot(2);
  else if (e.code === 'Enter') {
    if (game.phase === 'menu') game.startDay();
    else if (game.phase === 'dayend') game.nextDay();
  }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') game.releaseAction();
});

// ---- Uji otomatis headless (?autotest=1): mainkan satu siklus penuh ----
function runAutotest() {
  const log = [];
  const step = (seconds) => {
    const steps = Math.ceil(seconds * 60);
    for (let i = 0; i < steps; i++) game.update(1 / 60);
  };
  game.startDay();
  log.push(`mulai fase=${game.phase}`);
  game.pressAction();               // tahan: charge
  step(0.62);                       // tenaga ~0.59
  log.push(`charge=${game.charge.toFixed(2)}`);
  game.releaseAction();             // lempar
  step(0.85);
  log.push(`setelah lempar fase=${game.phase} ikan=${game.hooked?.species.name}`);
  let guard = 0;
  while (game.phase === 'waiting' && guard++ < 600) game.update(1 / 60);
  log.push(`sambaran fase=${game.phase}`);
  game.pressAction();               // kait!
  log.push(`mengait fase=${game.phase}`);
  guard = 0;
  while (game.phase === 'reeling' && guard++ < 3600) {
    game.holding = !game.struggling && game.tension < 72;
    game.update(1 / 60);
  }
  log.push(`selesai tarik fase=${game.phase} tangkapan=${game.dayCatches.length} nilai=${game.dayValue()}`);
  const sold = game.sellAll();
  log.push(`jual=${sold} koin=${game.coins}`);
  game.coins += 500;                // modal uji untuk jalur beli + buka spot
  const bought = game.buyUpgrade('bait');
  log.push(`beli umpan=${bought} level=${game.upgrades.bait} koin=${game.coins}`);
  game.setPhase('idle');
  game.switchSpot(1);
  log.push(`spot=${game.spot.name} terbuka=${game.unlocked.join(',')} viewport=${innerWidth}x${innerHeight}`);
  const el = document.getElementById('status');
  if (el) el.textContent = `AUTOTEST ${log.join(' | ')}`;
  document.title = `AUTOTEST tangkapan=${game.dayCatches.length}`;
  return log;
}
if (params.get('autotest')) runAutotest();

// ---- Uji sentuh headless (?touchtest=1): simulasikan tap + tahan/lepas ----
function runTouchtest() {
  const log = [];
  const fire = (type, x, y) => {
    const touch = new Touch({ identifier: 1, target: canvas, clientX: x, clientY: y });
    canvas.dispatchEvent(new TouchEvent(type, {
      bubbles: true, cancelable: true,
      touches: type === 'touchend' ? [] : [touch],
      changedTouches: [touch],
    }));
  };
  const btn = menuButtonRect();
  const bp = UI.compact
    ? { x: btn[0] + btn[2] / 2, y: btn[1] + btn[3] / 2 }
    : { x: UI.ox + (btn[0] + btn[2] / 2) * UI.scale, y: UI.oy + (btn[1] + btn[3] / 2) * UI.scale };
  fire('touchstart', bp.x, bp.y);
  fire('touchend', bp.x, bp.y);
  log.push(`tap-mulai fase=${game.phase}`);
  fire('touchstart', innerWidth / 2, innerHeight / 2);
  log.push(`tahan fase=${game.phase}`);
  for (let i = 0; i < 36; i++) game.update(1 / 60);
  fire('touchend', innerWidth / 2, innerHeight / 2);
  log.push(`lepas fase=${game.phase} tenaga=${game.castPower.toFixed(2)}`);
  const el = document.getElementById('status');
  if (el) el.textContent = `TOUCHTEST ${log.join(' | ')} compact=${UI.compact} touch=${UI.touch} viewport=${innerWidth}x${innerHeight}`;
  document.title = `TOUCHTEST fase=${game.phase}`;
  return log;
}
if (params.get('touchtest')) runTouchtest();

// ---- Uji paksa ikan langka + secret (?forcetest=1) ----
// Memaksa spawn satu ikan langka dan satu ikan Secret lewat siklus penuh
// (lempar -> sambaran -> kait -> tarik -> tercatat -> terjual -> koleksi).
function runForceTest() {
  const log = [];
  const step = (seconds) => {
    const steps = Math.ceil(seconds * 60);
    for (let i = 0; i < steps; i++) game.update(1 / 60);
  };
  game.upgrades = { rod: 3, bait: 3, line: 3 };
  game.coins = 1000;
  game.unlocked = ['toba', 'bali', 'kalimantan'];
  game.startDay();
  for (const id of ['dewa', 'raja-toba']) {
    game.forceSpeciesId = id;
    game.setPhase('idle');
    game.pressAction();
    game.charge = 0.95;
    game.releaseAction();
    step(0.85);
    let guard = 0;
    while (game.phase === 'waiting' && guard++ < 900) game.update(1 / 60);
    game.pressAction(); // kait
    guard = 0;
    while (game.phase === 'reeling' && guard++ < 7200) {
      game.holding = !game.struggling && game.tension < 68;
      game.update(1 / 60);
    }
    const c = game.dayCatches[game.dayCatches.length - 1];
    log.push(`${id}: fase=${game.phase} tertangkap=${c?.species.id} nilai=${c?.value}`);
    game.setPhase('idle');
  }
  const sold = game.sellAll();
  log.push(`jual=${sold} koin=${game.coins} koleksi-langka=${game.collection.rare.join(',')} koleksi-secret=${game.collection.secret.join(',')}`);
  const el = document.getElementById('status');
  if (el) el.textContent = `FORCETEST ${log.join(' | ')}`;
  document.title = `FORCETEST tangkapan=${game.dayCatches.length}`;
  return log;
}
if (params.get('forcetest')) runForceTest();

// ---- Loop utama ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) game.update(dt);
  else { game.t += dt; game.phaseT += dt; }
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { game, speciesById };
