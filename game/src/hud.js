// HUD Mancing Nusantara: bar atas, meter tenaga/tegangan, kartu tangkapan,
// menu utama, panel toko + log tangkapan, ringkasan akhir hari.
// Responsif dua mode: "wide" (desktop/landscape, koordinat virtual 1280)
// dan "compact" (HP portrait, koordinat CSS px, layout disusun ulang).

import { RARITY, SPOTS, UPGRADES, DAY_TARGET, RARE_SPECIES, SECRET_SPECIES } from './config.js';
import { drawFish } from './fish.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const UI = {
  w: 1280, h: 800, compact: false, touch: false,
  scale: 1, ox: 0, oy: 0, vw: 1280, vh: 800,
};

export function setViewport(w, h, touch) {
  UI.w = w; UI.h = h; UI.touch = touch;
  UI.compact = w < 760 || w / h < 0.95;
  // HP landscape (layar lebar tapi pendek): virtual height lebih kecil
  // supaya HUD tidak mengecil; panel menyesuaikan vh.
  UI.vh = (!UI.compact && w / h > 1.85) ? 600 : 800;
  UI.vw = 1280;
  UI.scale = Math.min(w / UI.vw, h / UI.vh);
  UI.ox = (w - UI.vw * UI.scale) / 2;
  UI.oy = (h - UI.vh * UI.scale) / 2;
}

export function beginHud(ctx) {
  if (!UI.compact) {
    ctx.translate(UI.ox, UI.oy);
    ctx.scale(UI.scale, UI.scale);
  }
}

export function pointerToHud(x, y) {
  if (UI.compact) return { x, y };
  return { x: (x - UI.ox) / UI.scale, y: (y - UI.oy) / UI.scale };
}

const VW = () => (UI.compact ? UI.w : UI.vw);
const VH = () => (UI.compact ? UI.h : UI.vh);

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, r = 18, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,30,44,0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, `rgba(10,54,74,${alpha})`);
  grad.addColorStop(1, `rgba(6,36,54,${alpha})`);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,225,245,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

export function drawButton(ctx, rect, label, { primary = false, disabled = false, size = 19 } = {}) {
  const [x, y, w, h] = rect;
  ctx.save();
  if (!disabled) {
    ctx.shadowColor = 'rgba(4,30,44,0.4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
  }
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (disabled) { grad.addColorStop(0, '#5a6b74'); grad.addColorStop(1, '#42525b'); }
  else if (primary) { grad.addColorStop(0, '#ffb03a'); grad.addColorStop(1, '#f07d18'); }
  else { grad.addColorStop(0, '#1d7fa8'); grad.addColorStop(1, '#12607f'); }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#c9d4da' : '#ffffff', 'center', 900);
}

function pill(ctx, x, y, w, h, label, value, accent, labelSize = 15, valueSize = 21) {
  ctx.fillStyle = 'rgba(6,36,54,0.78)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,225,245,0.45)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  text(ctx, label, x + 14, y + h / 2, labelSize, '#a8d8ea', 'left', 700);
  text(ctx, value, x + w - 14, y + h / 2, valueSize, accent, 'right', 900);
}

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---- geometri tombol (dipakai gambar + klik/sentuh) ----
export function shopButtonRect() {
  return UI.compact ? [UI.w - 108, 10, 98, 44] : [1160, 14, 104, 46];
}
export function spotTabRect(i) {
  if (UI.compact) {
    const w = (UI.w - 20 - 16) / 3;
    return [10 + i * (w + 8), 148, w, 36];
  }
  return [820 + i * 148, 70, 140, 30];
}
function menuGeom() {
  if (UI.compact) {
    const w = UI.w - 24, h = Math.min(640, UI.h - 24);
    return { x: 12, y: Math.max(12, (UI.h - h) / 2), w, h };
  }
  const w = 760, h = 560;
  return { x: 372, y: Math.max(8, (UI.vh - h) / 2), w, h };
}
export function menuButtonRect() {
  const m = menuGeom();
  return UI.compact
    ? [m.x + 30, m.y + m.h - 118, m.w - 60, 60]
    : [m.x + m.w / 2 - 170, m.y + 442, 340, 64];
}
function dayEndGeom() {
  if (UI.compact) {
    const w = UI.w - 24, h = Math.min(540, UI.h - 24);
    return { x: 12, y: Math.max(12, (UI.h - h) / 2), w, h };
  }
  const w = 680, h = 500;
  return { x: (UI.vw - w) / 2, y: Math.max(8, (UI.vh - h) / 2), w, h };
}
export function dayEndButtonRect() {
  const d = dayEndGeom();
  return [d.x + d.w / 2 - (UI.compact ? (d.w - 60) / 2 : 190), d.y + d.h - 92,
    UI.compact ? d.w - 60 : 380, 62];
}
function shopGeom() {
  if (UI.compact) return { x: 8, y: 8, w: UI.w - 16, h: UI.h - 16 };
  const w = 1020, h = Math.min(620, UI.vh - 16);
  return { x: (UI.vw - w) / 2, y: Math.max(8, (UI.vh - h) / 2), w, h };
}
export function shopRects() {
  const s = shopGeom();
  if (UI.compact) {
    const k = Math.min(1, s.h / 828);
    return {
      panel: s,
      sell: [s.x + 16, s.y + 410 * k, s.w - 32, Math.max(46, 52 * k)],
      close: [s.x + 16, s.y + s.h - 62, s.w - 32, 50],
      upgrades: [0, 1, 2].map((i) => [s.x + s.w - 140, s.y + (500 + i * 88) * k, 124, 46]),
    };
  }
  const lx = s.x + 36, lw = 470, rx = s.x + 548, rw = s.w - 548 - 36;
  return {
    panel: s,
    sell: [lx, s.y + s.h - 84, lw, 56],
    close: [rx, s.y + s.h - 84, rw, 56],
    upgrades: [0, 1, 2].map((i) => [rx + rw - 168, s.y + 126 + i * 118 + 34, 150, 44]),
  };
}

// Bar atas: spot, koin, tangkapan terhitung, nilai hari ini, waktu, target.
export function drawTopHud(ctx, g) {
  const lowTime = g.timeLeft < 30 && g.phase !== 'menu';
  if (UI.compact) {
    const w = UI.w;
    pill(ctx, 10, 10, w - 128, 44, '📍 SPOT', g.spot.name.replace('Sungai ', ''), '#ffffff', 13, 17);
    drawButton(ctx, shopButtonRect(), '🛒 Toko', { size: 17 });
    const pw = (w - 20 - 16) / 3;
    pill(ctx, 10, 62, pw, 40, '🪙', String(g.coins), '#ffd24d', 14, 17);
    pill(ctx, 10 + pw + 8, 62, pw, 40, '🐟', `${g.dayCatches.length} ekor`, '#8ef0c8', 14, 16);
    pill(ctx, 10 + (pw + 8) * 2, 62, pw, 40, '⏰', formatTime(g.timeLeft), lowTime ? '#ff8a7a' : '#ffffff', 14, 17);
    // bar target + nilai hari ini
    const tx = 10, ty = 110, tw = w - 20;
    ctx.fillStyle = 'rgba(6,36,54,0.72)';
    roundRect(ctx, tx, ty, tw, 30, 15);
    ctx.fill();
    const frac = Math.min(1, g.dayValue() / DAY_TARGET);
    const barGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty);
    barGrad.addColorStop(0, '#2ecc8f');
    barGrad.addColorStop(1, '#ffd24d');
    ctx.fillStyle = barGrad;
    if (frac > 0.015) { roundRect(ctx, tx + 3, ty + 3, (tw - 6) * frac, 24, 12); ctx.fill(); }
    text(ctx, `🎯 Hari ${g.day}: ${g.dayValue()} / ${DAY_TARGET} Koin`, tx + tw / 2, ty + 16, 15, '#ffffff', 'center', 900);
    SPOTS.forEach((spot, i) => drawSpotTab(ctx, g, spot, i));
    return;
  }
  pill(ctx, 16, 14, 252, 46, '📍 SPOT', g.spot.name.replace('Sungai ', ''), '#ffffff');
  pill(ctx, 280, 14, 196, 46, '🪙 KOIN', String(g.coins), '#ffd24d');
  pill(ctx, 488, 14, 224, 46, '🐟 TANGKAPAN', `${g.dayCatches.length} ekor`, '#8ef0c8');
  pill(ctx, 724, 14, 252, 46, '💰 HARI INI', `${g.dayValue()} Koin`, '#ffd24d');
  pill(ctx, 984, 14, 168, 46, '⏰ WAKTU', formatTime(g.timeLeft), lowTime ? '#ff8a7a' : '#ffffff');
  drawButton(ctx, shopButtonRect(), '🛒 Toko', { size: 18 });
  const tx = 16, ty = 70, tw = 470;
  ctx.fillStyle = 'rgba(6,36,54,0.72)';
  roundRect(ctx, tx, ty, tw, 30, 15);
  ctx.fill();
  const frac = Math.min(1, g.dayValue() / DAY_TARGET);
  const barGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  barGrad.addColorStop(0, '#2ecc8f');
  barGrad.addColorStop(1, '#ffd24d');
  ctx.fillStyle = barGrad;
  if (frac > 0.015) { roundRect(ctx, tx + 3, ty + 3, (tw - 6) * frac, 24, 12); ctx.fill(); }
  text(ctx, `🎯 Target hari ${g.day}: ${g.dayValue()} / ${DAY_TARGET} Koin`, tx + tw / 2, ty + 16, 16, '#ffffff', 'center', 900);
  SPOTS.forEach((spot, i) => drawSpotTab(ctx, g, spot, i));
}

function drawSpotTab(ctx, g, spot, i) {
  const [x, y, w, h] = spotTabRect(i);
  const locked = g.coins < spot.unlockCoins && !g.unlocked.includes(spot.id);
  const active = g.spot.id === spot.id;
  ctx.fillStyle = active ? 'rgba(240,125,24,0.92)' : 'rgba(6,36,54,0.72)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  text(ctx, locked ? `🔒 ${spot.unlockCoins}🪙` : `${i + 1} ${spot.name.replace('Sungai ', '').replace('Pantai ', '')}`,
    x + w / 2, y + h / 2 + 1, UI.compact ? 14 : 15, '#ffffff', 'center', 800);
}

export function drawHint(ctx, str) {
  const vw = VW(), vh = VH();
  let size = UI.compact ? 15.5 : 19;
  ctx.font = `800 ${size}px ${FONT}`;
  while (ctx.measureText(str).width > vw - 72 && size > 11) {
    size -= 1;
    ctx.font = `800 ${size}px ${FONT}`;
  }
  const w = Math.min(vw - 16, ctx.measureText(str).width + 52);
  const x = (vw - w) / 2, y = vh - (UI.compact ? 62 : 58);
  ctx.fillStyle = 'rgba(6,36,54,0.82)';
  roundRect(ctx, x, y, w, 44, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,225,245,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, 44, 22);
  ctx.stroke();
  text(ctx, str, vw / 2, y + 23, size, '#ffffff', 'center', 800);
}

// Meter tenaga lemparan dengan zona warna.
export function drawPowerMeter(ctx, power) {
  const vw = VW(), vh = VH();
  const w = Math.min(520, vw - 64);
  const x = vw / 2 - w / 2, y = vh - (UI.compact ? 138 : 128), h = 34;
  panel(ctx, x - 18, y - 44, w + 36, 96, 18, 0.85);
  text(ctx, 'TENAGA LEMPARAN — lepas untuk melempar!', vw / 2, y - 22, UI.compact ? 15 : 18, '#ffd24d', 'center', 900);
  const zones = [[0, 0.35, '#2ecc8f'], [0.35, 0.7, '#ffd24d'], [0.7, 0.92, '#ff9a3d'], [0.92, 1, '#ff5a4d']];
  for (const [a, b, col] of zones) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
  }
  ctx.globalAlpha = 1;
  const fill = ctx.createLinearGradient(x, y, x + w, y);
  fill.addColorStop(0, '#2ecc8f');
  fill.addColorStop(0.6, '#ffd24d');
  fill.addColorStop(1, '#ff5a4d');
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(10, power * w), h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  text(ctx, power > 0.92 ? 'KEJAUHAN?!' : power > 0.7 ? 'Jauh — ikan besar!' : power > 0.35 ? 'Sedang' : 'Dekat',
    vw / 2, y + h / 2 + 1, 17, '#12303f', 'center', 900);
}

// Meter tegangan senar + jarak ikan saat menarik.
export function drawTension(ctx, g) {
  const vw = VW();
  const w = Math.min(560, vw - 64);
  const x = vw / 2 - w / 2, y = UI.compact ? 202 : 118;
  const labelW = UI.compact ? 96 : 130;
  panel(ctx, x - 18, y - 14, w + 36, 104, 18, 0.85);
  text(ctx, g.struggling ? '⚠️ IKAN MELAWAN! Lepas sebentar!' : 'TAHAN untuk menarik ikan!',
    vw / 2, y + 12, UI.compact ? 16.5 : 20, g.struggling ? '#ff8a7a' : '#8ef0c8', 'center', 900);
  text(ctx, UI.compact ? 'Tegangan' : 'Tegangan senar', x, y + 42, UI.compact ? 13 : 15, '#a8d8ea', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + labelW, y + 32, w - labelW, 20, 10);
  ctx.fill();
  const tGrad = ctx.createLinearGradient(x + labelW, y, x + w, y);
  tGrad.addColorStop(0, '#2ecc8f');
  tGrad.addColorStop(0.62, '#ffd24d');
  tGrad.addColorStop(0.85, '#ff5a4d');
  ctx.fillStyle = tGrad;
  roundRect(ctx, x + labelW, y + 32, Math.max(8, (w - labelW) * Math.min(1, g.tension / 100)), 20, 10);
  ctx.fill();
  if (g.tension > 78) {
    ctx.strokeStyle = `rgba(255,90,77,${0.6 + Math.sin(g.t * 18) * 0.4})`;
    ctx.lineWidth = 3;
    roundRect(ctx, x + labelW, y + 32, w - labelW, 20, 10);
    ctx.stroke();
  }
  text(ctx, 'Jarak ikan', x, y + 74, UI.compact ? 13 : 15, '#a8d8ea', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + labelW, y + 64, w - labelW, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#3fc1e8';
  roundRect(ctx, x + labelW, y + 64, Math.max(8, (w - labelW) * (1 - g.fishDist)), 16, 8);
  ctx.fill();
  text(ctx, `${Math.max(0, (g.fishDist * 42)).toFixed(1)} m`, x + w, y + 42, 15, '#ffffff', 'right', 800);
}

// Tanda seru besar saat ikan menyambar (x,y dalam koordinat HUD).
export function drawBiteAlert(ctx, x, y, t) {
  const vw = VW();
  x = Math.max(70, Math.min(vw - 70, x));
  y = Math.max(215, y);
  const pop = 1 + Math.sin(t * 16) * 0.12;
  ctx.save();
  ctx.translate(x, y - 92);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#ff5a4d';
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  text(ctx, '!', 0, 2, 46, '#ffffff', 'center', 900);
  ctx.restore();
  text(ctx, UI.touch ? 'SAMBAR! TAP SEKARANG!' : 'SAMBAR! Tekan SPASI / KLIK!',
    x, y - 142, UI.compact ? 20 : 24, '#ffd24d', 'center', 900);
}

// Kartu hasil tangkapan.
export function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const vw = VW(), vh = VH();
  const pop = Math.min(1, g.phaseT * 3.2);
  const ease = 1 - Math.pow(1 - pop, 3);
  const w = Math.min(560, vw - 28), h = 348;
  const x = (vw - w) / 2;
  const y = Math.min(UI.compact ? 210 : 168, vh - h - 76) + (1 - ease) * 46;
  ctx.save();
  ctx.globalAlpha = ease;
  panel(ctx, x, y, w, h, 24, 0.94);
  const rare = RARITY[c.species.rarity];
  const special = c.species.secret || c.species.rare || c.species.rarity >= 2;
  if (special) { // bingkai emas (secret: emas-ungu berdenyut)
    const pulse = 0.75 + Math.sin(g.t * 6) * 0.25;
    ctx.strokeStyle = c.species.secret ? `rgba(232,121,255,${pulse})` : `rgba(255,210,77,${pulse})`;
    ctx.lineWidth = c.species.secret ? 7 : 5;
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 22);
    ctx.stroke();
    if (c.species.secret) {
      ctx.strokeStyle = 'rgba(255,210,77,0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, x + 11, y + 11, w - 22, h - 22, 18);
      ctx.stroke();
    }
  }
  const banner = c.species.secret ? '🔮 IKAN SECRET! 🔮'
    : c.species.rarity >= 3 ? '👑 IKAN LEGENDARIS! 👑'
      : c.species.rare ? '⭐ IKAN LANGKA! ⭐'
        : c.species.rarity >= 2 ? '🌟 TANGKAPAN LUAR BIASA! 🌟'
          : c.species.rarity === 1 ? '✨ IKAN LANGKA! ✨' : '🎉 DAPAT IKAN!';
  text(ctx, banner, vw / 2, y + 40, UI.compact ? 24 : 30,
    c.species.secret ? '#f0abfc' : '#ffd24d', 'center', 900);
  const cx = vw / 2, cy = y + 148;
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 128);
  halo.addColorStop(0, c.species.secret ? 'rgba(232,121,255,0.8)'
    : special ? 'rgba(255,210,77,0.75)' : 'rgba(90,200,235,0.75)');
  halo.addColorStop(1, 'rgba(90,200,235,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, c.species, cx, cy + Math.sin(g.t * 5) * 5,
    (UI.compact ? 62 : 74) * Math.min(1.25, c.species.size || 1), 1, g.t, { wag: 1.6 });
  text(ctx, c.species.name, vw / 2, y + 242, UI.compact ? 29 : 34, '#ffffff', 'center', 900);
  ctx.font = `900 16px ${FONT}`;
  const bw = ctx.measureText(rare.name).width + 30;
  ctx.fillStyle = rare.color;
  roundRect(ctx, vw / 2 - bw / 2, y + 262, bw, 28, 14);
  ctx.fill();
  text(ctx, rare.name, vw / 2, y + 277, 16, '#12303f', 'center', 900);
  text(ctx, `Berat ${c.kg.toFixed(2)} kg   •   Nilai ${c.value} Koin   •   Tangkapan ke-${g.dayCatches.length}`,
    vw / 2, y + 318, UI.compact ? 16.5 : 20, '#a8e6f5', 'center', 800);
  ctx.restore();
}

// Menu utama.
export function drawMenu(ctx, g) {
  const vw = VW(), vh = VH();
  ctx.fillStyle = 'rgba(4,26,40,0.38)';
  ctx.fillRect(0, 0, vw, vh);
  const m = menuGeom();
  const cx = m.x + m.w / 2;
  panel(ctx, m.x, m.y, m.w, m.h, 28, 0.9);
  if (UI.compact) {
    text(ctx, '🎣 MANCING', cx, m.y + 52, 40, '#ffd24d', 'center', 900);
    text(ctx, 'NUSANTARA', cx, m.y + 98, 40, '#ffd24d', 'center', 900);
    text(ctx, 'Tangkap ikan Indonesia, jual di toko,', cx, m.y + 140, 16.5, '#c9ecf7', 'center', 700);
    text(ctx, 'upgrade joranmu!', cx, m.y + 164, 16.5, '#c9ecf7', 'center', 700);
    text(ctx, '⭐ Ikan langka bernilai ribuan Koin menanti!', cx, m.y + 190, 15, '#ffd24d', 'center', 800);
    const lines = UI.touch ? [
      '👆 Tahan layar — atur tenaga, lepas melempar',
      '❗ Saat menyambar — tap cepat mengait ikan',
      '🎣 Tahan & lepas — tarik, jaga tegangan senar',
      '🛒 Tombol Toko — jual ikan, beli upgrade',
      '📍 Tab spot — pindah Toba · Bali · Kalimantan',
    ] : [
      '🖱️ Tahan klik/SPASI — atur tenaga lemparan',
      '❗ Saat menyambar — tekan cepat mengait ikan',
      '🎣 Tahan & lepas — tarik, jaga tegangan senar',
      '🛒 Tombol Toko — jual ikan, beli upgrade',
      '📍 Tab spot — pindah Toba · Bali · Kalimantan',
    ];
    lines.forEach((line, i) => {
      const ly = m.y + 228 + i * 46;
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      roundRect(ctx, m.x + 18, ly - 20, m.w - 36, 42, 12);
      ctx.fill();
      text(ctx, line, cx, ly + 1, 13.5, '#ffffff', 'center', 700);
    });
    text(ctx, `🎯 Target: tangkapan ${DAY_TARGET} Koin sehari!`, cx, m.y + m.h - 142, 17, '#8ef0c8', 'center', 900);
    drawButton(ctx, menuButtonRect(), '▶  MULAI MANCING', { primary: true, size: 24 });
    if (g.bestDay > 0) {
      text(ctx, `Rekor sehari: ${g.bestDay} Koin`, cx, m.y + m.h - 30, 15, '#a8d8ea', 'center', 700);
    }
    return;
  }
  text(ctx, '🎣 MANCING NUSANTARA', cx, m.y + 66, 54, '#ffd24d', 'center', 900);
  text(ctx, 'Tangkap ikan Indonesia, jual di toko, upgrade joranmu!', cx, m.y + 108, 21, '#c9ecf7', 'center', 700);
  text(ctx, '⭐ Ada ikan langka bernilai ribuan Koin — lempar jauh + umpan bagus!', cx, m.y + 136, 17, '#ffd24d', 'center', 800);
  const lines = UI.touch ? [
    ['👆 tahan layar', 'Atur tenaga lemparan, lepas untuk melempar'],
    ['❗ saat menyambar', 'Tap cepat untuk mengait ikan'],
    ['🎣 tahan & lepas', 'Tarik ikan — jaga tegangan, senar bisa putus!'],
    ['🛒 tombol Toko', 'Jual tangkapan, beli joran, umpan & senar'],
    ['tab spot di atas', 'Pindah spot: Toba · Bali · Kalimantan'],
  ] : [
    ['🖱️ / SPASI tahan', 'Atur tenaga lemparan, lepas untuk melempar'],
    ['❗ saat menyambar', 'Tekan SPASI / klik cepat untuk mengait ikan'],
    ['🎣 tahan & lepas', 'Tarik ikan — jaga tegangan, senar bisa putus!'],
    ['🛒 tombol T / Toko', 'Jual tangkapan, beli joran, umpan & senar'],
    ['1 · 2 · 3', 'Pindah spot: Toba · Bali · Kalimantan'],
  ];
  lines.forEach(([key, desc], i) => {
    const ly = m.y + 176 + i * 44;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, m.x + 52, ly - 19, 218, 38, 12);
    ctx.fill();
    text(ctx, key, m.x + 161, ly + 1, 17, '#ffd24d', 'center', 900);
    text(ctx, desc, m.x + 290, ly + 1, 18, '#ffffff', 'left', 700);
  });
  text(ctx, `🎯 Target: kumpulkan tangkapan senilai ${DAY_TARGET} Koin dalam sehari!`,
    cx, m.y + 412, 20, '#8ef0c8', 'center', 900);
  drawButton(ctx, menuButtonRect(), '▶  MULAI MANCING', { primary: true, size: 26 });
  if (g.bestDay > 0) {
    text(ctx, `Rekor nilai tangkapan sehari: ${g.bestDay} Koin`, cx, m.y + 532, 16, '#a8d8ea', 'center', 700);
  }
}

// Panel toko + log tangkapan: nilai hari ini, daftar ikan, jual, upgrade.
export function drawShop(ctx, g) {
  const vw = VW(), vh = VH();
  ctx.fillStyle = 'rgba(4,26,40,0.55)';
  ctx.fillRect(0, 0, vw, vh);
  const s = shopGeom();
  const rects = shopRects();
  panel(ctx, s.x, s.y, s.w, s.h, 26, 0.95);
  const unsold = g.dayCatches.filter((c) => !c.sold);
  const unsoldValue = unsold.reduce((sum, c) => sum + c.value, 0);

  if (UI.compact) {
    const k = Math.min(1, s.h / 828);
    const Y = (v) => s.y + v * k;
    text(ctx, '🛒 TOKO & LOG', s.x + 16, Y(34), 25, '#ffd24d', 'left', 900);
    text(ctx, `🪙 ${g.coins}`, s.x + s.w - 16, Y(34), 22, '#ffd24d', 'right', 900);
    text(ctx, `🐟 Tangkapan hari ini: ${g.dayCatches.length} ekor`, s.x + 16, Y(72), 17, '#8ef0c8', 'left', 900);
    if (g.dayCatches.length === 0) {
      text(ctx, 'Belum ada tangkapan. Ayo lempar kailmu!', s.x + 16, Y(116), 16, '#c9ecf7', 'left', 700);
    }
    const shown = [...g.dayCatches].slice(-6).reverse();
    shown.forEach((c, i) => {
      const ry = Y(104) + i * 42 * k;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
      roundRect(ctx, s.x + 16, ry - 18, s.w - 32, 38, 10);
      ctx.fill();
      drawFish(ctx, c.species, s.x + 58, ry + 1, 15, 1, g.t + i, { wag: 0.7 });
      text(ctx, `${c.species.secret ? '🔮 ' : c.species.rare ? '⭐ ' : ''}${c.species.name}`,
        s.x + 104, ry + 1, 15.5, c.species.secret ? '#f0abfc' : c.species.rare ? '#ffd24d' : '#ffffff', 'left', 800);
      text(ctx, c.sold ? 'terjual ✓' : `${c.value} 🪙`, s.x + s.w - 28, ry + 1, 15.5,
        c.sold ? '#7ee787' : '#ffd24d', 'right', 900);
    });
    text(ctx, `💰 Total hari ini: ${g.dayValue()} Koin`, s.x + 16, Y(368), 17, '#ffd24d', 'left', 900);
    text(ctx, `⭐ Langka ${g.collection.rare.length}/${RARE_SPECIES.length}   🔮 Secret ${g.collection.secret.length}/${SECRET_SPECIES.length}   ${SECRET_SPECIES.map((sp) => (g.collection.secret.includes(sp.id) ? '★' : '???')).join(' ')}`,
      s.x + 16, Y(392), 14.5, '#f0abfc', 'left', 800);
    drawButton(ctx, rects.sell,
      unsold.length ? `JUAL SEMUA (${unsold.length} ekor = ${unsoldValue} Koin)` : 'SUDAH TERJUAL SEMUA',
      { primary: unsold.length > 0, disabled: unsold.length === 0, size: 17 });
    text(ctx, '⬆️ Upgrade peralatan', s.x + 16, Y(482), 17, '#8ef0c8', 'left', 900);
    UPGRADES.forEach((up, i) => {
      const ry = Y(500) + i * 88 * k;
      const lvl = g.upgrades[up.id];
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, s.x + 16, ry - 6, s.w - 32, 80 * k, 14);
      ctx.fill();
      text(ctx, `${up.icon} ${up.name}: ${up.desc[lvl]}`, s.x + 30, ry + 14, 14, '#ffffff', 'left', 900);
      text(ctx, up.note, s.x + 30, ry + 40, 13.5, '#a8d8ea', 'left', 700);
      for (let d = 0; d < 4; d++) {
        ctx.fillStyle = d <= lvl ? '#ffd24d' : 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(s.x + 36 + d * 22, ry + 62, 6, 0, Math.PI * 2); ctx.fill();
      }
      if (lvl < 3) {
        const price = up.prices[lvl + 1];
        drawButton(ctx, rects.upgrades[i], `Beli ${price} 🪙`,
          { primary: g.coins >= price, disabled: g.coins < price, size: 16 });
      } else {
        text(ctx, 'MAKSIMAL ⭐', s.x + s.w - 28, ry + 34, 16, '#ffd24d', 'right', 900);
      }
    });
    drawButton(ctx, rects.close, 'TUTUP — LANJUT MANCING', { size: 17 });
    return;
  }

  text(ctx, '🛒 TOKO & LOG TANGKAPAN', s.x + 36, s.y + 44, 32, '#ffd24d', 'left', 900);
  text(ctx, `🪙 ${g.coins} Koin`, s.x + s.w - 36, s.y + 44, 26, '#ffd24d', 'right', 900);
  const lx = s.x + 36, lw = 470;
  text(ctx, `🐟 Tangkapan hari ini: ${g.dayCatches.length} ekor`, lx, s.y + 92, 20, '#8ef0c8', 'left', 900);
  if (g.dayCatches.length === 0) {
    text(ctx, 'Belum ada tangkapan. Ayo lempar kailmu!', lx, s.y + 140, 18, '#c9ecf7', 'left', 700);
  }
  const shown = [...g.dayCatches].slice(-6).reverse();
  shown.forEach((c, i) => {
    const ry = s.y + 126 + i * 44;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, lx, ry - 19, lw, 40, 10);
    ctx.fill();
    drawFish(ctx, c.species, lx + 52, ry + 1, 17, 1, g.t + i, { wag: 0.7 });
    text(ctx, `${c.species.secret ? '🔮 ' : c.species.rare ? '⭐ ' : ''}${c.species.name}`,
      lx + 108, ry + 1, 18, c.species.secret ? '#f0abfc' : c.species.rare ? '#ffd24d' : '#ffffff', 'left', 800);
    text(ctx, `${c.kg.toFixed(2)} kg`, lx + 300, ry + 1, 16, '#a8d8ea', 'left', 700);
    text(ctx, c.sold ? 'terjual ✓' : `${c.value} 🪙`, lx + lw - 14, ry + 1, 17,
      c.sold ? '#7ee787' : '#ffd24d', 'right', 900);
  });
  const logBottom = s.y + 126 + Math.max(1, shown.length) * 44 + 8;
  text(ctx, `💰 Total nilai hari ini: ${g.dayValue()} Koin`, lx, Math.min(logBottom + 12, s.y + s.h - 150), 20, '#ffd24d', 'left', 900);
  // Koleksi ikan langka + slot Secret (??? sampai pernah tertangkap)
  const colY = Math.min(logBottom + 36, s.y + s.h - 126);
  ctx.fillStyle = 'rgba(255,210,77,0.10)';
  roundRect(ctx, lx, colY, lw, 62, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,77,0.45)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, lx, colY, lw, 62, 12);
  ctx.stroke();
  text(ctx, `⭐ Koleksi ikan langka: ${g.collection.rare.length}/${RARE_SPECIES.length}`,
    lx + 16, colY + 20, 17, '#ffd24d', 'left', 900);
  RARE_SPECIES.forEach((sp, i) => {
    text(ctx, g.collection.rare.includes(sp.id) ? '★' : '☆', lx + 16 + i * 26, colY + 46, 19,
      g.collection.rare.includes(sp.id) ? '#ffd24d' : 'rgba(255,255,255,0.35)', 'left', 900);
  });
  text(ctx, `🔮 Secret: ${g.collection.secret.length}/${SECRET_SPECIES.length}`,
    lx + lw - 16, colY + 20, 17, '#f0abfc', 'right', 900);
  SECRET_SPECIES.forEach((sp, i) => {
    const got = g.collection.secret.includes(sp.id);
    text(ctx, got ? sp.name : '???', lx + lw - 16 - (SECRET_SPECIES.length - 1 - i) * 74, colY + 46, 15,
      got ? '#f0abfc' : 'rgba(255,255,255,0.45)', 'right', 900);
  });
  drawButton(ctx, rects.sell,
    unsold.length ? `JUAL SEMUA (${unsold.length} ekor = ${unsoldValue} Koin)` : 'SUDAH TERJUAL SEMUA',
    { primary: unsold.length > 0, disabled: unsold.length === 0, size: 20 });

  const rx = s.x + 548, rw = s.w - 548 - 36;
  text(ctx, '⬆️ Upgrade peralatan', rx, s.y + 92, 20, '#8ef0c8', 'left', 900);
  UPGRADES.forEach((up, i) => {
    const ry = s.y + 126 + i * 118;
    const lvl = g.upgrades[up.id];
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, rx, ry - 22, rw, 104, 14);
    ctx.fill();
    text(ctx, `${up.icon} ${up.name}: ${up.desc[lvl]}`, rx + 18, ry + 4, 19, '#ffffff', 'left', 900);
    text(ctx, up.note, rx + 18, ry + 32, 15, '#a8d8ea', 'left', 700);
    for (let d = 0; d < 4; d++) {
      ctx.fillStyle = d <= lvl ? '#ffd24d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(rx + 24 + d * 24, ry + 60, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (lvl < 3) {
      const price = up.prices[lvl + 1];
      drawButton(ctx, rects.upgrades[i], `Beli ${price} 🪙`,
        { primary: g.coins >= price, disabled: g.coins < price, size: 17 });
      text(ctx, `→ ${up.desc[lvl + 1]}`, rx + 128, ry + 60, 15, '#c9ecf7', 'left', 700);
    } else {
      text(ctx, 'MAKSIMAL ⭐', rx + rw - 18, ry + 56, 17, '#ffd24d', 'right', 900);
    }
  });
  drawButton(ctx, rects.close, 'TUTUP — LANJUT MANCING', { size: 20 });
}

// Ringkasan akhir hari.
export function drawDayEnd(ctx, g) {
  const vw = VW(), vh = VH();
  ctx.fillStyle = 'rgba(4,26,40,0.55)';
  ctx.fillRect(0, 0, vw, vh);
  const d = dayEndGeom();
  panel(ctx, d.x, d.y, d.w, d.h, 26, 0.95);
  const value = g.dayValue();
  const won = value >= DAY_TARGET;
  const cx = d.x + d.w / 2;
  text(ctx, won ? '🏆 TARGET TERCAPAI!' : '🌅 HARI SELESAI', cx, d.y + 58, UI.compact ? 30 : 38, '#ffd24d', 'center', 900);
  text(ctx, `Hari ke-${g.day} di ${g.spot.name}`, cx, d.y + 102, 20, '#c9ecf7', 'center', 700);
  const rows = [
    ['🐟 Ikan tertangkap', `${g.dayCatches.length} ekor`],
    ['💰 Nilai tangkapan', `${value} Koin`],
    ['🎯 Target harian', `${DAY_TARGET} Koin ${won ? '✓' : ''}`],
    ['🪙 Koin kamu', `${g.coins} Koin`],
  ];
  if (g.dayCatches.length) {
    const best = [...g.dayCatches].sort((a, b) => b.value - a.value)[0];
    rows.push(['⭐ Tangkapan terbaik', `${best.species.name} ${best.kg.toFixed(2)} kg (${best.value} Koin)`]);
  }
  rows.forEach(([label, val], i) => {
    const ry = d.y + 158 + i * 52;
    const inset = UI.compact ? 18 : 56;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, d.x + inset, ry - 22, d.w - inset * 2, 46, 12);
    ctx.fill();
    text(ctx, label, d.x + inset + 18, ry + 1, UI.compact ? 15.5 : 19, '#c9ecf7', 'left', 700);
    text(ctx, val, d.x + d.w - inset - 18, ry + 1, UI.compact ? 15.5 : 20, '#ffffff', 'right', 900);
  });
  drawButton(ctx, dayEndButtonRect(), '▶  HARI BERIKUTNYA', { primary: true, size: 24 });
}
