// Gambar ikan prosedural di canvas: badan bergradien, ekor bergoyang,
// sirip, garis/spots khas spesies, mata berkilau. Tanpa gambar eksternal.

// Bentuk badan per tipe: [panjang, tinggi] relatif terhadap ukuran.
const BODY = {
  round: [1.9, 1.05],
  long: [2.7, 0.72],
  flat: [1.55, 1.35],
  shark: [3.1, 0.95],
  ray: [2.5, 0.62],
};

function bodyPath(ctx, len, hgt) {
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);                                   // hidung
  ctx.bezierCurveTo(len * 0.28, -hgt * 0.52, -len * 0.18, -hgt * 0.5, -len * 0.42, -hgt * 0.16);
  ctx.lineTo(-len * 0.46, 0);
  ctx.lineTo(-len * 0.42, hgt * 0.16);
  ctx.bezierCurveTo(-len * 0.18, hgt * 0.5, len * 0.28, hgt * 0.52, len * 0.5, 0);
  ctx.closePath();
}

// Gambar satu ikan berpusat di (x, y). size = setengah panjang badan kira-kira.
// dir: 1 menghadap kanan, -1 kiri. opts: { silhouette, alpha, wag }
export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const [lenF, hgtF] = BODY[sp.shape] || BODY.round;
  const len = size * lenF;
  const hgt = size * hgtF;
  const wag = Math.sin(t * 9 + x * 0.02) * (opts.wag ?? 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(t * 3 + x * 0.01) * 0.05);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const body = opts.silhouette ? 'rgba(8,38,54,0.55)' : sp.body;
  const belly = opts.silhouette ? 'rgba(8,38,54,0.35)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(8,38,54,0.5)' : sp.fin;

  // Aura bintang ikan langka/secret (emas; secret tambah ungu)
  if (!opts.silhouette && (sp.rare || sp.secret)) {
    const halo = ctx.createRadialGradient(0, 0, size * 0.2, 0, 0, size * 2.1);
    halo.addColorStop(0, sp.secret ? 'rgba(232,121,255,0.55)' : 'rgba(255,210,77,0.45)');
    halo.addColorStop(1, 'rgba(255,210,77,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, size * 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    for (let i = 0; i < (sp.secret ? 14 : 8); i++) {
      const a = (i / (sp.secret ? 14 : 8)) * Math.PI * 2 + t * 1.7;
      const r = size * (1.25 + 0.35 * Math.sin(t * 3 + i * 2.1));
      const sx = Math.cos(a) * r * 1.25, sy = Math.sin(a) * r * 0.62;
      const sr = size * 0.07 * (0.7 + 0.5 * Math.sin(t * 6 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.35, sy - sr * 0.35);
      ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.35, sy + sr * 0.35);
      ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.35, sy + sr * 0.35);
      ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.35, sy - sr * 0.35);
      ctx.closePath(); ctx.fill();
    }
  }

  // Ekor bergoyang
  ctx.save();
  ctx.translate(-len * 0.42, 0);
  ctx.rotate(wag * 0.35);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-size * 0.55, -hgt * 0.55, -size * 0.78, -hgt * 0.62);
  ctx.quadraticCurveTo(-size * 0.55, 0, -size * 0.78, hgt * 0.62);
  ctx.quadraticCurveTo(-size * 0.55, hgt * 0.55, 0, 0);
  ctx.fill();
  ctx.restore();

  // Sirip punggung (hiu: segitiga tinggi khas)
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (sp.shape === 'shark') {
    ctx.moveTo(-len * 0.05, -hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 1.05, len * 0.16, -hgt * 0.4);
  } else {
    ctx.moveTo(-len * 0.22, -hgt * 0.4);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.78, len * 0.2, -hgt * 0.42);
  }
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.22, -hgt * 0.4);
  ctx.fill();

  // Badan bergradien punggung -> perut
  const grad = ctx.createLinearGradient(0, -hgt * 0.55, 0, hgt * 0.55);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, hgt);
  ctx.fillStyle = grad;
  ctx.fill();

  if (!opts.silhouette) {
    // Pola garis / spots, dipotong mengikuti bentuk badan
    ctx.save();
    bodyPath(ctx, len, hgt);
    ctx.clip();
    if (sp.stripes) {
      ctx.fillStyle = 'rgba(20,40,55,0.28)';
      for (let i = 0; i < sp.stripes; i++) {
        const sx = len * 0.24 - i * len * 0.15;
        ctx.beginPath();
        ctx.ellipse(sx, 0, size * 0.09, hgt * 0.62, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (sp.spots) {
      ctx.fillStyle = sp.spots;
      const spots = [[0.22, -0.14, 0.22], [-0.05, 0.16, 0.27], [-0.3, -0.1, 0.18], [0.05, -0.3, 0.14]];
      for (const [fx, fy, fr] of spots) {
        ctx.beginPath();
        ctx.ellipse(len * fx, hgt * fy, size * fr, size * fr * 0.75, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Kilau sisik di punggung
    const shine = ctx.createLinearGradient(0, -hgt * 0.55, 0, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0.45)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(-len * 0.5, -hgt * 0.55, len, hgt * 0.55);
    ctx.restore();

    // Garis insang
    ctx.strokeStyle = 'rgba(20,40,55,0.35)';
    ctx.lineWidth = Math.max(1.5, size * 0.045);
    ctx.beginPath();
    ctx.arc(len * 0.2, 0, hgt * 0.34, -1.15, 1.15);
    ctx.stroke();
  }

  // Sirip dada berdenyut
  ctx.save();
  ctx.translate(len * 0.08, hgt * 0.18);
  ctx.rotate(0.5 + Math.sin(t * 7) * 0.35);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(size * 0.22, 0, size * 0.3, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!opts.silhouette) {
    // Mata berkilau
    const ex = len * 0.34, ey = -hgt * 0.14, er = Math.max(2.2, size * 0.11);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12242f';
    ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.3, er * 0.22, 0, Math.PI * 2); ctx.fill();
    // Mulut
    ctx.strokeStyle = 'rgba(20,40,55,0.55)';
    ctx.lineWidth = Math.max(1.5, size * 0.04);
    ctx.beginPath();
    ctx.arc(len * 0.46, hgt * 0.08, size * 0.12, 0.4, 2.2);
    ctx.stroke();
    // Kumis lele / belut / belida / siluman
    if (['lele', 'belut', 'belida', 'siluman-kalimantan'].includes(sp.id)) {
      ctx.strokeStyle = 'rgba(240,248,250,0.85)';
      ctx.lineWidth = Math.max(1.2, size * 0.035);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.47, hgt * 0.05);
        ctx.quadraticCurveTo(len * 0.62, hgt * 0.22 * s + Math.sin(t * 6) * 2, len * 0.58, hgt * 0.48 * s);
        ctx.stroke();
      }
    }
    // Gigi hiu
    if (sp.shape === 'shark') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const tx = len * 0.47 - i * size * 0.09;
        ctx.beginPath();
        ctx.moveTo(tx, hgt * 0.1);
        ctx.lineTo(tx - size * 0.04, hgt * 0.24);
        ctx.lineTo(tx - size * 0.08, hgt * 0.1);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
