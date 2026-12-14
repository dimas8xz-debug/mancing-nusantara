// Mancing Nusantara 3D — dunia Three.js (vendored offline di game/vendor).
// Gameplay tetap di main.js (koordinat virtual 1280x800); modul ini hanya
// menggambar dunia 3D: pemancing di dermaga, air transparan, ikan 3D,
// senar+pelampung, dan lingkungan tiga spot dengan palet berbeda.

import { W, H, WATER_Y, RARITY, SPECIES } from './config.js';

const T = window.THREE;

// Pemetaan koordinat gameplay 2D -> dunia 3D.
export function worldX(x2d) { return -7 + (x2d / W) * 27; }
function worldY(y2d) { return (WATER_Y - y2d) / 62; }
function depthY(y2d) { return Math.max(-4.3, Math.min(-0.7, -(y2d - WATER_Y) / 78)); }

// ---------- tekstur canvas prosedural ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 8;
  if (repeat) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  return tex;
}

let seed = 7;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

function woodTexture(base = '#8a5a33', dark = '#6b4223') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(60,34,14,${0.12 + rnd() * 0.25})`;
      g.lineWidth = 1 + rnd() * 2.4;
      const y = rnd() * h;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3);
      g.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.strokeStyle = dark; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, 4 + rnd() * 6, 2.5 + rnd() * 3, 0, 0, Math.PI * 2); g.stroke();
    }
  }, [1, 1]);
}

function noiseTexture(base, flecks, n = 2600, size = 256) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.fillStyle = flecks[Math.floor(rnd() * flecks.length)];
      g.globalAlpha = 0.25 + rnd() * 0.6;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    g.globalAlpha = 1;
  }, [6, 6]);
}

function leafTexture(base, light) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rnd() > 0.5 ? light : base;
      g.globalAlpha = 0.35 + rnd() * 0.6;
      const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 9;
      g.beginPath(); g.ellipse(x, y, r, r * 0.45, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }, [2, 2]);
}

function sandTexture(base) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = ['#ffffff', '#c9a86a', '#a8895a', '#7d6540', '#ffe9bd'][Math.floor(rnd() * 5)];
      g.globalAlpha = 0.25 + rnd() * 0.65;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.6, 1 + rnd() * 2.6);
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(150,116,66,0.35)'; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const y = rnd() * h;
      g.beginPath();
      for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.045 + i * 2) * 5);
      g.stroke();
    }
    g.fillStyle = 'rgba(122,92,52,0.4)';
    for (let i = 0; i < 22; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.ellipse(x, y, 7, 13, rnd() * 3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x + 16, y + 20, 7, 13, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, [7, 7]);
}

function glowTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
}

const fishTexCache = new Map();
function fishTexture(sp) {
  if (fishTexCache.has(sp.id)) return fishTexCache.get(sp.id);
  const tex = canvasTex(256, 128, (g, w, h) => {
    // CanvasTexture flipY: baris atas canvas = punggung ikan.
    const dark = new T.Color(sp.body).multiplyScalar(0.62).getStyle();
    const side = new T.Color(sp.body).lerp(new T.Color(sp.fin), 0.22).getStyle();
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, dark);
    grad.addColorStop(0.34, sp.body);
    grad.addColorStop(0.62, side);
    grad.addColorStop(0.84, sp.belly);
    grad.addColorStop(1, sp.belly);
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // pola khas per spesies
    if (sp.id === 'tuna') {
      g.fillStyle = 'rgba(10,45,95,0.85)'; g.fillRect(0, 0, w, h * 0.30);
      g.fillStyle = '#f7c948';
      for (let i = 0; i < 9; i++) { // finlet kuning khas tuna
        const x = 18 + i * 15;
        g.beginPath(); g.moveTo(x, h * 0.30); g.lineTo(x + 8, h * 0.16); g.lineTo(x + 13, h * 0.31); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(70,170,230,0.55)'; g.fillRect(0, h * 0.34, w, 9);
    }
    if (sp.id === 'kakap') {
      g.fillStyle = 'rgba(255,210,160,0.5)';
      for (let i = 0; i < 6; i++) g.fillRect(0, 14 + i * 17, w, 5);
    }
    if (sp.id === 'arwana') {
      g.strokeStyle = 'rgba(146,84,0,0.75)'; g.lineWidth = 3;
      for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) {
        g.beginPath(); g.arc(col * 30 + (row % 2) * 15, 16 + row * 22, 17, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      }
    }
    if (sp.id === 'hiu') {
      g.fillStyle = 'rgba(35,55,70,0.55)'; g.fillRect(0, 0, w, h * 0.42);
    }
    // pola ikan langka spesial
    if (sp.id === 'dewa') { // sisik emas besar + punggung zaitun gelap
      g.fillStyle = 'rgba(90,70,20,0.65)'; g.fillRect(0, 0, w, h * 0.34);
      g.strokeStyle = 'rgba(255,230,150,0.9)'; g.lineWidth = 4;
      for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) {
        g.beginPath(); g.arc(col * 38 + (row % 2) * 19, 26 + row * 26, 21, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      }
    }
    if (sp.id === 'super-red') { // sisik merah berbingkai emas
      g.strokeStyle = 'rgba(255,190,80,0.95)'; g.lineWidth = 4;
      for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) {
        g.beginPath(); g.arc(col * 30 + (row % 2) * 15, 16 + row * 22, 17, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      }
      g.fillStyle = 'rgba(120,0,10,0.55)'; g.fillRect(0, 0, w, h * 0.22);
    }
    if (sp.id === 'koi-emas') {
      g.strokeStyle = 'rgba(180,110,0,0.8)'; g.lineWidth = 3;
      for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) {
        g.beginPath(); g.arc(col * 30 + (row % 2) * 15, 16 + row * 22, 16, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      }
    }
    if (sp.id === 'manta') { // punggung hitam + bintik putih khas manta
      g.fillStyle = 'rgba(18,26,36,0.92)'; g.fillRect(0, 0, w, h * 0.58);
      g.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 26; i++) {
        g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.5, 2.5 + rnd() * 4.5, 0, Math.PI * 2); g.fill();
      }
    }
    if (sp.id === 'napoleon') { // garis wajah + bintik toska
      g.strokeStyle = 'rgba(6,70,80,0.8)'; g.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.arc(w * 0.86, h * 0.5, 18 + i * 15, -1.2, 1.2); g.stroke();
      }
      g.fillStyle = 'rgba(190,255,235,0.75)';
      for (let i = 0; i < 30; i++) {
        g.beginPath(); g.arc(rnd() * w * 0.75, rnd() * h * 0.8, 2 + rnd() * 3.5, 0, Math.PI * 2); g.fill();
      }
    }
    if (sp.id === 'belida') { // pita perak vertikal
      g.fillStyle = 'rgba(120,145,160,0.55)';
      for (let i = 0; i < 7; i++) g.fillRect(24 + i * 34, 0, 10, h);
    }
    // pola ikan Secret: gradien ungu-emas + bintang (tidak diumumkan di UI)
    if (sp.secret) {
      const sg = g.createLinearGradient(0, 0, w, h);
      sg.addColorStop(0, 'rgba(59,16,130,0.95)');
      sg.addColorStop(0.5, 'rgba(147,51,234,0.85)');
      sg.addColorStop(1, 'rgba(217,119,6,0.85)');
      g.fillStyle = sg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff7d6';
      for (let i = 0; i < 34; i++) {
        const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 6;
        g.beginPath();
        g.moveTo(x, y - r); g.lineTo(x + r * 0.35, y - r * 0.35); g.lineTo(x + r, y);
        g.lineTo(x + r * 0.35, y + r * 0.35); g.lineTo(x, y + r); g.lineTo(x - r * 0.35, y + r * 0.35);
        g.lineTo(x - r, y); g.lineTo(x - r * 0.35, y - r * 0.35);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(255,210,77,0.95)'; g.lineWidth = 4;
      for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) {
        g.beginPath(); g.arc(col * 34 + (row % 2) * 17, 20 + row * 26, 19, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      }
    }
    // sisik: busur gelap + highlight, terbaca dari jauh
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 15; col++) {
        const x = col * 18 + (row % 2) * 9, y = 8 + row * 15;
        g.strokeStyle = 'rgba(10,35,50,0.30)'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, 10, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.38)'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(x, y - 2, 10, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      }
    }
    if (sp.stripes) {
      g.fillStyle = 'rgba(15,35,50,0.5)';
      for (let i = 0; i < sp.stripes; i++) {
        const x = 34 + i * (190 / sp.stripes);
        g.save(); g.translate(x, 0); g.rotate(0.16);
        g.fillRect(-6, -12, 12, h + 24); g.restore();
      }
    }
    // garis lateral warna sirip menyala + insang tegas
    g.fillStyle = sp.fin; g.globalAlpha = 0.9;
    g.fillRect(0, h * 0.50, w, 8);
    g.globalAlpha = 0.55; g.fillStyle = '#ffffff';
    g.fillRect(0, h * 0.43, w, 4);
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(10,30,42,0.65)'; g.lineWidth = 5;
    g.beginPath(); g.arc(w * 0.80, h * 0.52, h * 0.36, -1.15, 1.15); g.stroke();
    const sheen = g.createLinearGradient(0, 0, 0, h * 0.45);
    sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(0, 0, w, h * 0.45);
    if (sp.spots) {
      g.fillStyle = sp.spots;
      for (let i = 0; i < 20; i++) {
        g.globalAlpha = 0.9;
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h * 0.85, 7 + rnd() * 17, 5 + rnd() * 10, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  });
  fishTexCache.set(sp.id, tex);
  return tex;
}

function std(color, opts = {}) {
  return new T.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
}

// ---------- ikan 3D prosedural ----------
function finGeometry(points, L) {
  const shape = new T.Shape();
  shape.moveTo(points[0][0] * L, points[0][1] * L);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0] * L, points[i][1] * L);
  shape.closePath();
  return new T.ShapeGeometry(shape, 6);
}

export function buildFish(sp, length, { silhouette = false } = {}) {
  const group = new T.Group();
  const shapeScale = {
    round: [1, 0.56, 0.32], long: [1.28, 0.36, 0.25],
    flat: [0.94, 0.72, 0.21], shark: [1.34, 0.44, 0.36],
    ray: [1.05, 0.20, 1.35],
  }[sp.shape] || [1, 0.52, 0.3];
  const L = length;
  const bodyMat = silhouette
    ? new T.MeshBasicMaterial({ color: new T.Color(sp.body).lerp(new T.Color(sp.fin), 0.25).multiplyScalar(0.66), transparent: true, opacity: 0.66 })
    : std(0xffffff, {
      map: fishTexture(sp), roughness: 0.28, metalness: sp.secret ? 0.55 : 0.22,
      emissive: new T.Color(sp.secret ? '#a855f7' : sp.body),
      emissiveIntensity: sp.secret ? 0.32 : sp.rare ? 0.30 : 0.16,
    });
  const finMat = silhouette ? bodyMat : new T.MeshBasicMaterial({
    color: new T.Color(sp.fin).lerp(new T.Color(sp.body), 0.10)
      .multiplyScalar(sp.secret ? 0.62 : sp.rare ? 0.85 : 0.30),
    side: T.DoubleSide, transparent: true, opacity: 0.96,
  });

  // badan meruncing ke ekor (vertex sphere ditarik)
  const bodyGeo = new T.SphereGeometry(0.5, 28, 20);
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const k = x + 0.5; // 0 ekor -> 1 kepala
    const taper = 0.38 + 0.72 * Math.pow(k, 0.62);
    pos.setY(i, pos.getY(i) * taper);
    pos.setZ(i, pos.getZ(i) * (0.55 + 0.5 * k));
  }
  bodyGeo.computeVertexNormals();
  const body = new T.Mesh(bodyGeo, bodyMat);
  body.scale.set(L * shapeScale[0], L * shapeScale[1], L * shapeScale[2]);
  body.castShadow = !silhouette;
  group.add(body);

  // ekor bercabang (forked) di pivot belakang, berkibas
  const tailPivot = new T.Group();
  tailPivot.position.x = -L * shapeScale[0] * 0.47;
  const tailH = sp.shape === 'shark' ? 0.40 : 0.28;
  const tail = new T.Mesh(finGeometry([
    [0.02, 0.05], [-0.34, tailH], [-0.46, tailH * 1.05], [-0.24, 0.0],
    [-0.46, -tailH * 0.95], [-0.34, -tailH * 0.92], [0.02, -0.05],
  ], L), finMat);
  tail.castShadow = !silhouette;
  tailPivot.add(tail);
  group.add(tailPivot);

  // sirip punggung melengkung + sirip anal
  const dorsal = new T.Mesh(finGeometry([
    [0.20, 0], [0.04, 0.19], [-0.16, 0.15], [-0.34, 0],
  ], L), finMat);
  dorsal.position.set(-L * 0.02, L * shapeScale[1] * 0.40, 0);
  if (sp.shape === 'shark') dorsal.scale.set(0.8, 1.45, 1);
  group.add(dorsal);
  const anal = new T.Mesh(finGeometry([
    [0.08, 0], [-0.14, -0.19], [-0.34, -0.12], [-0.30, 0],
  ], L), finMat);
  anal.position.set(-L * 0.10, -L * shapeScale[1] * 0.42, 0);
  group.add(anal);

  // sirip dada dua sisi (tetes air)
  const pecs = [];
  for (const side of [1, -1]) {
    const pecPivot = new T.Group();
    pecPivot.position.set(L * 0.20, -L * 0.13, side * L * shapeScale[2] * 0.42);
    const pec = new T.Mesh(finGeometry([
      [0, 0.04], [-0.22, 0.12], [-0.34, -0.02], [-0.20, -0.11], [0, -0.04],
    ], L), finMat);
    pecPivot.add(pec);
    pecPivot.rotation.y = side * 0.85;
    pecPivot.userData.side = side;
    group.add(pecPivot);
    pecs.push(pecPivot);
  }

  if (!silhouette) {
    // mata besar + highlight, mulut, lubang hidung
    for (const side of [1, -1]) {
      const eyeW = new T.Mesh(new T.SphereGeometry(L * 0.042, 14, 12), std(0x14202a, { roughness: 0.18 }));
      eyeW.position.set(L * shapeScale[0] * 0.33, L * 0.065, side * L * shapeScale[2] * 0.36);
      const pupil = new T.Mesh(new T.SphereGeometry(L * 0.013, 12, 10), new T.MeshBasicMaterial({ color: 0xffffff }));
      pupil.position.set(L * shapeScale[0] * 0.365, L * 0.085, side * L * shapeScale[2] * 0.40);
      const spark = new T.Mesh(new T.SphereGeometry(L * 0.010, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }));
      spark.position.set(L * shapeScale[0] * 0.41, L * 0.13, side * L * shapeScale[2] * 0.46);
      group.add(eyeW, pupil, spark);
    }
    const mouth = new T.Mesh(
      new T.TorusGeometry(L * 0.052, L * 0.016, 8, 16),
      std(new T.Color(sp.fin).multiplyScalar(0.75), { roughness: 0.6 }),
    );
    mouth.position.set(L * shapeScale[0] * 0.50, -L * 0.06, 0);
    mouth.rotation.y = Math.PI / 2;
    group.add(mouth);
    // kumis lele/patin/belut/belida/siluman
    if (['lele', 'patin', 'belut', 'belida', 'siluman-kalimantan'].includes(sp.id)) {
      const whiskerMat = new T.LineBasicMaterial({ color: 0xe8f2f5, transparent: true, opacity: 0.9 });
      for (const side of [1, -1]) for (const dy of [0, -0.07]) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const k = i / 8;
          pts.push(new T.Vector3(
            L * shapeScale[0] * 0.48 + k * L * 0.38,
            (-L * 0.06 + dy * L) - Math.sin(k * 2.2) * L * 0.10,
            side * (L * 0.06 + k * L * 0.22),
          ));
        }
        group.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), whiskerMat));
      }
    }
    // glow kelangkaan epik/legendaris; ikan langka spesial lebih kuat,
    // ikan Secret aura emas-ungu berlapis + partikel bintang berputar
    if (sp.rarity >= 2 || sp.rare || sp.secret) {
      const glow = new T.Sprite(new T.SpriteMaterial({
        map: glowTexture(),
        color: new T.Color(sp.secret ? '#9333ea' : sp.rare ? '#ffd24d' : RARITY[sp.rarity].color),
        transparent: true, opacity: sp.secret ? 0.85 : 0.6,
        blending: T.AdditiveBlending, depthWrite: false,
      }));
      glow.scale.set(L * (sp.secret ? 2.8 : 2.7), L * (sp.secret ? 2.0 : 1.9), 1);
      glow.name = 'glow';
      group.add(glow);
      if (sp.secret) {
        const gold = new T.Sprite(new T.SpriteMaterial({
          map: glowTexture(), color: new T.Color('#d97706'),
          transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false,
        }));
        gold.scale.set(L * 2.0, L * 1.45, 1);
        gold.name = 'glowGold';
        group.add(gold);
      }
      if (sp.rare || sp.secret) {
        const n = sp.secret ? 70 : 36;
        const pts = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2, r = L * (0.55 + rnd() * 0.75);
          pts[i * 3] = Math.cos(a) * r * 1.25;
          pts[i * 3 + 1] = Math.sin(a) * r * 0.55;
          pts[i * 3 + 2] = (rnd() - 0.5) * L * 0.7;
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pts, 3));
        const sparkles = new T.Points(geo, new T.PointsMaterial({
          color: sp.secret ? 0xffe9ff : 0xffd24d, size: sp.secret ? 0.22 : 0.16,
          map: glowTexture(), transparent: true, opacity: 0.95,
          blending: T.AdditiveBlending, depthWrite: false,
        }));
        sparkles.name = 'sparkles';
        group.add(sparkles);
      }
    }
  }
  group.userData = { tailPivot, pecs, body };
  return group;
}

function animateFish(group, t, wag = 1) {
  const { tailPivot, pecs, body } = group.userData;
  if (tailPivot) tailPivot.rotation.y = Math.sin(t * 9 * wag) * 0.55;
  if (body) body.rotation.y = Math.sin(t * 9 * wag - 0.7) * 0.10;
  pecs?.forEach((p) => { p.rotation.x = Math.sin(t * 7 * wag) * 0.45 * p.userData.side; });
  const glow = group.getObjectByName('glow');
  if (glow) glow.material.opacity = 0.5 + Math.sin(t * 5) * 0.22;
  const glowGold = group.getObjectByName('glowGold');
  if (glowGold) glowGold.material.opacity = 0.55 + Math.cos(t * 4.2) * 0.25;
  const sparkles = group.getObjectByName('sparkles');
  if (sparkles) {
    sparkles.rotation.z = t * 0.9;
    sparkles.rotation.y = Math.sin(t * 1.3) * 0.4;
    sparkles.material.opacity = 0.7 + Math.sin(t * 7) * 0.3;
  }
}

// ---------- lingkungan ----------
const SPOT3D = {
  toba: {
    skyTop: '#2f9fd8', skyMid: '#a8e2f5', skyBot: '#fdf3d8', sun: '#fff3b0',
    sunDir: [22, 18, -34], fog: '#cfe9f0', fogNear: 50, fogFar: 135,
    hemiSky: 0xbfe6f2, hemiGround: 0x4a6b57, hemiInt: 0.88,
    sunColor: 0xfff2cf, sunInt: 1.75, exposure: 1.10,
    hills: ['#5b8a72', '#3f6b57', '#2c5042'], tree: 'pine', treeColor: '#2e6b4f',
    waterDeep: '#0d4358', waterShallow: '#3fa7c4', sand: '#dcc491', mist: true,
  },
  bali: {
    skyTop: '#1d2560', skyMid: '#e83e7d', skyBot: '#ffab52', sun: '#ffd98a',
    sunDir: [19, 8, -36], fog: '#e8a37e', fogNear: 52, fogFar: 140,
    hemiSky: 0xf2b18c, hemiGround: 0x4c3355, hemiInt: 0.95,
    sunColor: 0xffbe78, sunInt: 1.9, exposure: 1.12,
    hills: ['#7d5585', '#5b3a66', '#3d2749'], tree: 'palm', treeColor: '#274d3d',
    waterDeep: '#062a45', waterShallow: '#1da8cf', sand: '#eac488', lantern: true,
  },
  kalimantan: {
    skyTop: '#4db877', skyMid: '#b9edba', skyBot: '#fdf8d8', sun: '#fff8c9',
    sunDir: [20, 20, -32], fog: '#b5dfba', fogNear: 40, fogFar: 115,
    hemiSky: 0xcdeec4, hemiGround: 0x1e4d30, hemiInt: 0.92,
    sunColor: 0xfff6cf, sunInt: 1.65, exposure: 1.08,
    hills: ['#3f7d52', '#2a5c3c', '#1b4229'], tree: 'broad', treeColor: '#1e4d30',
    waterDeep: '#123d2a', waterShallow: '#4f9e7a', sand: '#bfa878', fireflies: true,
  },
};

function frondGeometry(len, wid) {
  // daun palem: strip meruncing yang melengkung turun
  const geo = new T.PlaneGeometry(len, wid, 10, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const k = x / len + 0.5;
    pos.setY(i, pos.getY(i) * (1 - k * 0.85) - Math.pow(k, 2) * len * 0.30);
    pos.setZ(i, Math.abs(pos.getY(i)) * 0.55);
  }
  geo.computeVertexNormals();
  geo.translate(len / 2, 0, 0);
  return geo;
}

function makeTree(kind, color, s = 1) {
  const g = new T.Group();
  const trunkMat = std(0x6b4a2e, { map: woodTexture('#7a5230', '#54371c'), roughness: 0.95 });
  if (kind === 'palm') {
    let x = 0, y = 0;
    for (let i = 0; i < 5; i++) {
      const seg = new T.Mesh(new T.CylinderGeometry(0.18 * s, 0.25 * s, 1.15 * s, 8), trunkMat);
      seg.position.set(x, y + 0.55 * s, 0);
      seg.rotation.z = -0.16;
      x += 0.18 * s; y += 1.08 * s;
      seg.castShadow = true;
      g.add(seg);
    }
    const frondMat = std(0xeaffea, { map: leafTexture(color, '#46a86a'), side: T.DoubleSide, roughness: 0.85 });
    const frondGeo = frondGeometry(4.3 * s, 1.05 * s);
    for (let layer = 0; layer < 2; layer++) {
      const count = layer === 0 ? 11 : 8;
      for (let i = 0; i < count; i++) {
        const frond = new T.Mesh(frondGeo, frondMat);
        const a = (i / count) * Math.PI * 2 + layer * 0.42;
        frond.position.set(x, y + (0.62 - layer * 0.28) * s, 0);
        frond.rotation.order = 'YZX';
        frond.rotation.y = -a;
        frond.rotation.z = (layer === 0 ? 0.52 : 0.16) + (rnd() - 0.5) * 0.14;
        frond.castShadow = true;
        g.add(frond);
      }
    }
    for (let i = 0; i < 3; i++) {
      const nut = new T.Mesh(new T.SphereGeometry(0.21 * s, 10, 8), std(0x8a6a35));
      nut.position.set(x + (rnd() - 0.5) * 0.5 * s, y - 0.12 * s, (rnd() - 0.5) * 0.5 * s);
      g.add(nut);
    }
  } else if (kind === 'pine') {
    const trunk = new T.Mesh(new T.CylinderGeometry(0.16 * s, 0.24 * s, 1.7 * s, 7), trunkMat);
    trunk.position.y = 0.85 * s; trunk.castShadow = true;
    g.add(trunk);
    const leafMat = std(0xe2ffe2, { map: leafTexture(color, '#4c9468'), roughness: 0.95, flatShading: true });
    for (let i = 0; i < 4; i++) {
      const cone = new T.Mesh(new T.ConeGeometry((1.85 - i * 0.38) * s, 2.2 * s, 11), leafMat);
      cone.position.y = (1.95 + i * 1.08) * s;
      cone.castShadow = true;
      g.add(cone);
    }
  } else {
    const trunk = new T.Mesh(new T.CylinderGeometry(0.22 * s, 0.38 * s, 2.6 * s, 8), trunkMat);
    trunk.position.y = 1.3 * s; trunk.castShadow = true;
    g.add(trunk);
    const leafMat = std(0xe2ffe2, { map: leafTexture(color, '#4c9468'), roughness: 0.95, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const blob = new T.Mesh(new T.IcosahedronGeometry((1.15 + rnd() * 0.7) * s, 1), leafMat);
      blob.position.set((rnd() - 0.5) * 2.2 * s, (3.1 + rnd() * 1.3) * s, (rnd() - 0.5) * 2.2 * s);
      blob.castShadow = true;
      g.add(blob);
    }
    const vineMat = std(0x2e7d4f, { roughness: 0.9 });
    for (let i = 0; i < 5; i++) {
      const len = (1.2 + rnd() * 1.6) * s;
      const vine = new T.Mesh(new T.CylinderGeometry(0.035 * s, 0.02 * s, len, 5), vineMat);
      vine.position.set((rnd() - 0.5) * 2.6 * s, (3.4 * s) - len / 2, (rnd() - 0.5) * 2.6 * s);
      g.add(vine);
      const leafBall = new T.Mesh(new T.IcosahedronGeometry(0.24 * s, 0), leafMat);
      leafBall.position.set(vine.position.x, vine.position.y - len / 2, vine.position.z);
      g.add(leafBall);
    }
  }
  return g;
}

function buildEnvironment(spotId) {
  const cfg = SPOT3D[spotId];
  const env = new T.Group();
  env.name = `env-${spotId}`;

  // bukit/gunung latar berlapis: vertex-color + tekstur, tidak flat
  const hillTex = noiseTexture('#dedede', ['#b8b8b8', '#9a9a9a', '#f4f4f4'], 3200);
  const hills = [
    [-26, -36, 30, 16, cfg.hills[2]], [2, -40, 40, 21, cfg.hills[1]],
    [30, -36, 34, 15, cfg.hills[0]], [54, -32, 27, 12, cfg.hills[1]],
    [-46, -28, 25, 12, cfg.hills[1]], [14, -30, 22, 10, cfg.hills[2]],
  ];
  for (const [x, z, r, h, col] of hills) {
    const geo = new T.ConeGeometry(r, h, 30, 6);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const base = new T.Color(col);
    const rock = new T.Color(0x8a7f8f).lerp(base, 0.35);
    const peak = new T.Color(0xffffff).lerp(base, spotId === 'bali' ? 0.45 : 0.72);
    const cTmp = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const k = (py + h / 2) / h;
      const ang = Math.atan2(pz, px);
      const ridge = 1 + Math.sin(ang * 7 + x) * 0.055 + Math.sin(ang * 13 + z) * 0.035;
      if (k > 0.02 && k < 0.98) { pos.setX(i, px * ridge); pos.setZ(i, pz * ridge); }
      cTmp.copy(base).lerp(rock, Math.max(0, Math.sin(ang * 9 + x * 2)) * 0.62 * k);
      const green = new T.Color(spotId === 'bali' ? '#3d6b4f' : '#2e7d4f');
      if (k < 0.42) cTmp.lerp(green, (0.42 - k) / 0.42 * 0.72);
      if (k > 0.74) cTmp.lerp(peak, (k - 0.74) / 0.26 * 0.85);
      cTmp.multiplyScalar(0.78 + k * 0.42);
      colors.set([cTmp.r, cTmp.g, cTmp.b], i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const hill = new T.Mesh(geo, new T.MeshBasicMaterial({ map: hillTex, vertexColors: true, fog: false }));
    hill.position.set(x, h / 2 - 2.4, z);
    hill.scale.z = 0.55;
    env.add(hill);
  }

  // pantai/pinggir danau di kiri + belakang
  const sandMat = std(0xffffff, { map: sandTexture(cfg.sand), roughness: 1 });
  const shore = new T.Mesh(new T.PlaneGeometry(36, 12), sandMat);
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(-21, 0.16, -10);
  shore.receiveShadow = true;
  env.add(shore);
  const shoreBack = new T.Mesh(new T.PlaneGeometry(130, 13), sandMat);
  shoreBack.rotation.x = -Math.PI / 2;
  shoreBack.position.set(12, 0.1, -17.5);
  shoreBack.receiveShadow = true;
  env.add(shoreBack);

  // pulau jauh + perahu layar di horizon kanan
  for (const [ix, iz, ir] of [[44, -25, 7], [60, -29, 10], [-40, -26, 8]]) {
    const isle = new T.Mesh(new T.ConeGeometry(ir, ir * 0.34, 22, 3),
      std(0xffffff, { map: leafTexture(cfg.treeColor, '#4c9468'), roughness: 1, flatShading: true }));
    isle.position.set(ix, ir * 0.10, iz);
    isle.scale.z = 0.55;
    env.add(isle);
    const isleTree = makeTree(cfg.tree, cfg.treeColor, 0.9);
    isleTree.position.set(ix - ir * 0.3, ir * 0.22, iz);
    env.add(isleTree);
  }
  const farBoat = new T.Group();
  const farHull = new T.Mesh(new T.BoxGeometry(2.6, 0.5, 0.8), std(0x5c3a22, { roughness: 0.9 }));
  const farMast = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3.2, 6), std(0x4a3421, { roughness: 0.9 }));
  farMast.position.y = 1.7;
  const farSail = new T.Mesh(finGeometry([[0, 0], [0, 2.7], [1.9, 0.3]], 1),
    std(0xfff2d8, { roughness: 0.85, side: T.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.25 }));
  farSail.position.set(0.1, 0.35, 0);
  farBoat.add(farHull, farMast, farSail);
  farBoat.position.set(39, 0.12, -23.5);
  farBoat.scale.setScalar(0.72);
  farBoat.rotation.y = -0.5;
  farBoat.name = 'farBoat';
  env.add(farBoat);

  // pepohonan di pantai
  const treeSpots = [
    [-13.5, -4.5, 1.15], [-16, -9, 1.4], [-11, -12, 1.0], [-19, -3, 0.95],
    [-8, -14.5, 1.25], [16, -15.5, 1.1], [26, -14, 1.3], [36, -16, 1.0],
    [-24, -10, 1.5], [6, -16, 0.9], [46, -15, 1.2],
    [-14.8, -6.2, 0.9], [21, -16.5, 0.95], [31, -15, 1.15], [-6.5, -15.8, 1.05],
    [11, -14.8, 0.85], [41, -16.2, 1.05], [-21.5, -13, 1.2], [52, -15.5, 1.25],
  ];
  for (const [x, z, s] of treeSpots) {
    const tree = makeTree(cfg.tree, cfg.treeColor, s);
    tree.position.set(x, 0.1, z);
    tree.rotation.y = rnd() * Math.PI * 2;
    env.add(tree);
  }
  // semak, rumput, bunga di pantai
  const bushMat = std(0xeaffea, { map: leafTexture(cfg.treeColor, '#4c9468'), roughness: 0.95, flatShading: true });
  for (let i = 0; i < 20; i++) {
    const bush = new T.Mesh(new T.IcosahedronGeometry(0.34 + rnd() * 0.42, 1), bushMat);
    bush.position.set(-20 + rnd() * 62, 0.34, -14.6 + rnd() * 3.2);
    bush.scale.y = 0.72;
    bush.castShadow = true;
    env.add(bush);
  }
  const grassMat = std(0x3fae62, { roughness: 0.9, side: T.DoubleSide });
  for (let i = 0; i < 130; i++) {
    const tuft = new T.Mesh(new T.ConeGeometry(0.16, 0.55 + rnd() * 0.5, 5), grassMat);
    const onLeft = rnd() > 0.45;
    tuft.position.set(onLeft ? -19 + rnd() * 12 : -6 + rnd() * 52, 0.42, onLeft ? -12 + rnd() * 13 : -13.8 + rnd() * 3.4);
    tuft.scale.z = 0.4;
    tuft.rotation.z = (rnd() - 0.5) * 0.5;
    env.add(tuft);
  }
  const flowerCols = [0xff6b9d, 0xffd24d, 0xff8a5c, 0xc792ff, 0xffffff];
  for (let i = 0; i < 56; i++) {
    const fl = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), std(flowerCols[i % 5], { roughness: 0.6, emissive: flowerCols[i % 5], emissiveIntensity: 0.18 }));
    fl.position.set(-19 + rnd() * 60, 0.38 + rnd() * 0.25, -13.2 + rnd() * 4.2);
    env.add(fl);
  }
  // kerang & bintang laut di pasir
  for (let i = 0; i < 24; i++) {
    const shell = new T.Mesh(new T.SphereGeometry(0.14 + rnd() * 0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      std([0xfff1dd, 0xffc9d6, 0xffe3a8][i % 3], { roughness: 0.5 }));
    shell.position.set(-16 + rnd() * 46, 0.22, -11.6 + rnd() * 2.2);
    env.add(shell);
  }
  if (spotId === 'kalimantan') {
    for (let i = 0; i < 9; i++) {
      const tree = makeTree('broad', cfg.treeColor, 1.2 + rnd() * 0.7);
      tree.position.set(-22 + i * 9 + rnd() * 3, 0.1, -19 - rnd() * 4);
      env.add(tree);
    }
  }

  // payung pantai + tikar
  if (spotId !== 'kalimantan') {
    const umb = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.6, 8), std(0x8a6a45, { roughness: 0.9 }));
    pole.position.y = 1.3;
    pole.rotation.z = 0.16;
    const canopyTex = canvasTex(256, 64, (g, w, h) => {
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e83a2e'; g.fillRect(i * w / 12, 0, w / 12, h); }
    }, [1, 1]);
    const canopy = new T.Mesh(new T.ConeGeometry(1.85, 0.62, 18, 1, true),
      std(0xffffff, { map: canopyTex, roughness: 0.85, side: T.DoubleSide }));
    canopy.position.set(0.42, 2.62, 0);
    canopy.rotation.z = 0.16;
    canopy.castShadow = true;
    const towel = new T.Mesh(new T.PlaneGeometry(2.1, 1.15),
      std(0xffffff, { map: noiseTexture('#2e9ec9', ['#ffffff', '#ffd24d'], 500, 128), roughness: 0.95 }));
    towel.rotation.x = -Math.PI / 2;
    towel.rotation.z = 0.4;
    towel.position.set(0.3, 0.05, 1.15);
    umb.add(pole, canopy, towel);
    umb.position.set(-8.0, 0.18, -9.6);
    env.add(umb);
  }

  // batu pantai + bawah air
  const rockMat = std(0x7d8a91, { map: noiseTexture('#7d8a91', ['#5c686f', '#a7b4ba', '#48545b'], 1800), roughness: 1, flatShading: true });
  const rocks = [[-9.5, -2.5, 0.9], [14, -13.5, 1.3], [30, -12, 1.0], [-15, 2.5, 0.7]];
  for (const [x, z, s] of rocks) {
    const rock = new T.Mesh(new T.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, s * 0.32, z);
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    rock.castShadow = true; rock.receiveShadow = true;
    env.add(rock);
  }

  // dasar air + rumput laut + karang
  const floor = new T.Mesh(
    new T.PlaneGeometry(130, 70),
    std(0xbfe0e2, { map: noiseTexture(cfg.sand, ['#8a7a52', '#5f7a6a', '#ffffff'], 2400), roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(12, -5.1, -6);
  env.add(floor);

  const weedMats = ['#1f9e6e', '#12b5a5', '#57c84d'].map((c) => std(0xffffff, {
    map: leafTexture(c, '#a8f0c0'), roughness: 0.7, side: T.DoubleSide,
    transparent: true, opacity: 0.82, emissive: new T.Color(c), emissiveIntensity: 0.22,
  }));
  const weeds = new T.Group();
  weeds.name = 'weeds';
  for (let i = 0; i < 44; i++) {
    const hgt = 1.0 + rnd() * 2.3;
    const weedGeo = new T.PlaneGeometry(1.05, hgt, 1, 6);
    const wp = weedGeo.attributes.position;
    for (let j = 0; j < wp.count; j++) {
      const k = wp.getY(j) / hgt + 0.5;
      wp.setX(j, wp.getX(j) * (1 - k * 0.55) + Math.sin(k * 4.2) * 0.16);
    }
    weedGeo.computeVertexNormals();
    const weed = new T.Mesh(weedGeo, weedMats[i % 3]);
    weed.position.set(-8 + rnd() * 42, -5.1 + hgt / 2, -11 + rnd() * 14);
    weed.rotation.y = rnd() * Math.PI;
    weed.userData.phase = rnd() * 9;
    weeds.add(weed);
  }
  env.add(weeds);

  {
    const coralCols = [0xff5c8a, 0xff8a3d, 0xb46bff, 0xffd24d, 0x2ed3c6];
    for (let i = 0; i < 18; i++) {
      const coral = new T.Group();
      const mat = std(coralCols[i % 5], { roughness: 0.65, emissive: coralCols[i % 5], emissiveIntensity: 0.28 });
      for (let b = 0; b < 4; b++) {
        const branch = new T.Mesh(new T.CylinderGeometry(0.05, 0.1, 0.7 + rnd() * 0.6, 6), mat);
        branch.position.set((rnd() - 0.5) * 0.5, 0.35, (rnd() - 0.5) * 0.5);
        branch.rotation.set((rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9);
        coral.add(branch);
      }
      coral.position.set(-4 + rnd() * 34, -5.05, -9 + rnd() * 13);
      env.add(coral);
    }
  }

  // foreground bawah air: batu + kelp besar + karang dekat kamera
  for (const [x, z, sc] of [[15, 6.5, 0.85], [25, 8.5, 1.05], [-6, 7.5, 0.7], [34, 5.5, 0.8]]) {
    const rock = new T.Mesh(new T.DodecahedronGeometry(sc, 0), rockMat);
    rock.position.set(x, -5.1 + sc * 0.4, z);
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    env.add(rock);
  }
  // sinar matahari menembus air (god rays)
  const rays = new T.Group();
  rays.name = 'godrays';
  for (let i = 0; i < 7; i++) {
    const ray = new T.Mesh(new T.PlaneGeometry(1.1 + rnd() * 1.6, 6.4),
      new T.MeshBasicMaterial({
        color: 0xfff3c0, transparent: true, opacity: 0.05 + rnd() * 0.04,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
      }));
    ray.position.set(-4 + i * 6.2 + rnd() * 2, -2.4, -6.5 + rnd() * 5);
    ray.rotation.z = 0.42;
    ray.renderOrder = 3;
    rays.add(ray);
  }
  env.add(rays);

  // awan
  const clouds = new T.Group();
  clouds.name = 'clouds';
  const cloudMat = new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, transparent: true, opacity: spotId === 'bali' ? 0.82 : 0.92,
    emissive: spotId === 'bali' ? 0xcc7a5c : 0x8899aa, emissiveIntensity: 0.25,
  });
  for (let i = 0; i < 6; i++) {
    const cloud = new T.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new T.Mesh(new T.SphereGeometry(1.1 + rnd() * 1.1, 14, 10), cloudMat);
      puff.position.set(j * 1.5 - 2.2, rnd() * 0.5, rnd() * 0.8);
      puff.scale.y = 0.52;
      cloud.add(puff);
    }
    cloud.position.set(-30 + i * 15 + rnd() * 6, 9.6 + rnd() * 3.2, -29 - rnd() * 7);
    cloud.scale.setScalar(1.25);
    cloud.userData.speed = 0.14 + rnd() * 0.2;
    clouds.add(cloud);
  }
  env.add(clouds);
  for (let i = 0; i < 8; i++) {
    const puff = new T.Sprite(new T.SpriteMaterial({
      map: glowTexture(), color: spotId === 'bali' ? 0xffb0c8 : 0xffffff,
      transparent: true, opacity: 0.34, depthWrite: false, fog: false,
    }));
    puff.scale.set(13 + rnd() * 10, 3.4 + rnd() * 2, 1);
    puff.position.set(-34 + i * 13 + rnd() * 5, 11.5 + rnd() * 4.5, -34 - rnd() * 8);
    env.add(puff);
  }

  // burung melintas
  const birds = new T.Group();
  birds.name = 'birds';
  const birdMat = new T.LineBasicMaterial({ color: spotId === 'bali' ? 0x33223e : 0x2c4a55, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 7; i++) {
    const pts = [new T.Vector3(-0.55, 0.16, 0), new T.Vector3(0, 0, 0), new T.Vector3(0.55, 0.16, 0)];
    const bird = new T.Line(new T.BufferGeometry().setFromPoints(pts), birdMat);
    bird.position.set(-26 + i * 6.5 + rnd() * 3, 11.5 + rnd() * 3.4, -26 - rnd() * 6);
    bird.userData.phase = rnd() * 9;
    birds.add(bird);
  }
  env.add(birds);

  // kabut pagi Danau Toba: sprite putih lembut rendah di atas air
  if (cfg.mist) {
    for (let i = 0; i < 7; i++) {
      const mist = new T.Sprite(new T.SpriteMaterial({
        map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0.20, depthWrite: false,
      }));
      mist.scale.set(17, 3.4, 1);
      mist.position.set(-12 + i * 8, 1.15, -13 - (i % 3) * 3);
      env.add(mist);
    }
  }

  // kunang-kunang Sungai Kalimantan
  if (cfg.fireflies) {
    const n = 70;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = -16 + rnd() * 46;
      pos[i * 3 + 1] = 0.6 + rnd() * 4.2;
      pos[i * 3 + 2] = -15 + rnd() * 19;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const flies = new T.Points(geo, new T.PointsMaterial({
      color: 0xd8ff8a, size: 0.22, map: glowTexture(), transparent: true,
      opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false,
    }));
    flies.name = 'fireflies';
    env.add(flies);
  }
  return env;
}

// ---------- dermaga + pemancing ----------
function buildDock() {
  const dock = new T.Group();
  const plankTex = woodTexture('#96683c', '#6f4825');
  const plankMat = std(0xffffff, { map: plankTex, roughness: 0.92 });
  const darkWood = std(0x6f4a2a, { map: woodTexture('#75502e', '#4e3319'), roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const tint = [0xffffff, 0xf2ddc4, 0xe3c9a8, 0xfff4e0][i % 4];
    const plank = new T.Mesh(new T.BoxGeometry(1.02, 0.16, 3.5), std(tint, { map: plankTex, roughness: 0.92 }));
    for (const nz of [-1.55, 1.55]) {
      const nail = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 8), std(0x4a4038, { roughness: 0.5, metalness: 0.5 }));
      nail.position.set(-13.4 + i * 1.1, 1.11, nz);
      dock.add(nail);
    }
    plank.position.set(-13.4 + i * 1.1, 1.02, 0);
    plank.rotation.y = (rnd() - 0.5) * 0.02;
    plank.castShadow = true; plank.receiveShadow = true;
    dock.add(plank);
  }
  for (const sx of [-13.2, -9.6, -6.0, -4.1]) {
    for (const sz of [-1.45, 1.45]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 2.9, 9), darkWood);
      post.position.set(sx, -0.25, sz);
      post.castShadow = true;
      dock.add(post);
    }
    const beam = new T.Mesh(new T.BoxGeometry(0.22, 0.22, 3.3), darkWood);
    beam.position.set(sx, 0.78, 0);
    dock.add(beam);
  }
  // ember + kotak umpan + gulungan tali
  const bucket = new T.Group();
  const bucketBody = new T.Mesh(
    new T.CylinderGeometry(0.42, 0.33, 0.62, 16, 1, true),
    std(0xd94f3d, { roughness: 0.5, side: T.DoubleSide }),
  );
  bucketBody.position.y = 0.31; bucketBody.castShadow = true;
  const bucketWater = new T.Mesh(new T.CircleGeometry(0.39, 16), std(0x3fa7c4, { roughness: 0.15 }));
  bucketWater.rotation.x = -Math.PI / 2; bucketWater.position.y = 0.55;
  bucket.add(bucketBody, bucketWater);
  const bucketRim = new T.Mesh(new T.TorusGeometry(0.42, 0.035, 8, 22), std(0x8c2f22, { roughness: 0.5 }));
  bucketRim.rotation.x = Math.PI / 2; bucketRim.position.y = 0.62;
  bucket.add(bucketRim);
  for (const [spId, bx, bz, ry] of [['mas', -0.12, 0.05, 0.7], ['nila', 0.16, -0.12, -2.2]]) {
    const bf = buildFish(SPECIES.find((x) => x.id === spId), 0.62);
    bf.position.set(bx, 0.60, bz);
    bf.rotation.set(0.5, ry, 0.9);
    bucket.add(bf);
  }
  bucket.position.set(-7.3, 1.1, 1.05);
  dock.add(bucket);
  const crate = new T.Mesh(new T.BoxGeometry(0.85, 0.55, 0.85), std(0xffffff, { map: woodTexture('#2e7d5b', '#1e5c40'), roughness: 0.9 }));
  crate.position.set(-7.25, 1.38, -1.05);
  crate.rotation.y = 0.3; crate.castShadow = true;
  dock.add(crate);
  const rope = new T.Mesh(new T.TorusGeometry(0.34, 0.09, 8, 22), std(0xc9a86a, { roughness: 1 }));
  rope.rotation.x = Math.PI / 2;
  rope.position.set(-4.7, 1.16, -1.25);
  dock.add(rope);
  // lilitan tali di tiang + peti bertumpuk + jaring
  for (const sx of [-9.6, -4.1]) {
    for (let i = 0; i < 3; i++) {
      const wrap = new T.Mesh(new T.TorusGeometry(0.21, 0.045, 7, 16), std(0xc9a86a, { roughness: 1 }));
      wrap.rotation.x = Math.PI / 2;
      wrap.position.set(sx, 0.72 + i * 0.11, 1.45);
      dock.add(wrap);
    }
  }
  const crate2 = new T.Mesh(new T.BoxGeometry(0.72, 0.46, 0.72), std(0xffffff, { map: woodTexture('#b97e46', '#7d5427'), roughness: 0.92 }));
  crate2.position.set(-8.35, 1.33, -1.15);
  crate2.rotation.y = -0.18; crate2.castShadow = true;
  const crate3 = new T.Mesh(new T.BoxGeometry(0.58, 0.4, 0.58), std(0xffffff, { map: woodTexture('#96683c', '#6f4825'), roughness: 0.92 }));
  crate3.position.set(-8.3, 1.76, -1.12);
  crate3.rotation.y = 0.24; crate3.castShadow = true;
  dock.add(crate2, crate3);
  for (const [cx, cy, cz, cw] of [[-7.25, 1.38, -1.05, 0.87], [-8.35, 1.33, -1.15, 0.74]]) {
    for (const dy of [-0.16, 0.02, 0.20]) {
      const slat = new T.Mesh(new T.BoxGeometry(cw, 0.055, cw), darkWood);
      slat.position.set(cx, cy + dy, cz);
      dock.add(slat);
    }
  }
  const netMat = new T.LineBasicMaterial({ color: 0xe8f2f5, transparent: true, opacity: 0.55 });
  const netPts = [];
  for (let i = 0; i <= 6; i++) {
    netPts.push(new T.Vector3(-6.2 + i * 0.22, 1.85, -1.72), new T.Vector3(-6.2 + i * 0.22, 0.75, -1.72));
    netPts.push(new T.Vector3(-6.2, 0.75 + i * 0.18, -1.72), new T.Vector3(-4.9, 0.75 + i * 0.18, -1.72));
  }
  dock.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(netPts), netMat));
  // perahu kecil berlabuh di kanan dermaga
  const boat = new T.Group();
  const hullMat = std(0xffffff, { map: woodTexture('#1d7fa8', '#145a78'), roughness: 0.7 });
  const hull = new T.Mesh(new T.CylinderGeometry(0.85, 0.42, 3.6, 12, 1, false, 0, Math.PI), hullMat);
  hull.rotation.set(0, 0, Math.PI / 2);
  hull.rotation.y = Math.PI / 2;
  hull.scale.set(1, 1, 0.75);
  hull.castShadow = true;
  const rim = new T.Mesh(new T.BoxGeometry(3.7, 0.14, 1.55), std(0xffffff, { map: woodTexture('#96683c', '#6f4825'), roughness: 0.9 }));
  rim.position.y = 0.42;
  const mast = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 2.9, 8), darkWood);
  mast.position.y = 1.8;
  const sail = new T.Mesh(finGeometry([[0, 0], [0, 2.3], [1.65, 0.25]], 1),
    std(0xfff6e0, { roughness: 0.85, side: T.DoubleSide }));
  sail.position.set(0.08, 0.62, 0);
  boat.add(hull, rim, mast, sail);
  boat.position.set(-11.8, -0.28, -7.6);
  boat.rotation.y = 0.95;
  boat.name = 'boat';
  dock.add(boat);
  // tiang lentera
  const lampPost = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 2.7, 8), darkWood);
  lampPost.position.set(-4.15, 2.45, -1.5);
  lampPost.castShadow = true;
  const lampBall = new T.Mesh(
    new T.SphereGeometry(0.24, 14, 12),
    new T.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb84d, emissiveIntensity: 1.6, roughness: 0.4 }),
  );
  lampBall.position.set(-4.15, 3.92, -1.5);
  const lampGlow = new T.Sprite(new T.SpriteMaterial({
    map: glowTexture(), color: 0xffc978, transparent: true, opacity: 0.55,
    blending: T.AdditiveBlending, depthWrite: false,
  }));
  lampGlow.scale.set(2.4, 2.4, 1);
  lampGlow.position.copy(lampBall.position);
  lampGlow.name = 'lampGlow';
  dock.add(lampPost, lampBall, lampGlow);
  for (const dy of [-0.30, 0.30]) {
    const cage = new T.Mesh(new T.TorusGeometry(0.27, 0.028, 7, 18), std(0x33302c, { roughness: 0.5, metalness: 0.5 }));
    cage.rotation.x = Math.PI / 2;
    cage.position.set(-4.15, 3.92 + dy, -1.5);
    dock.add(cage);
  }
  const lampCap = new T.Mesh(new T.ConeGeometry(0.42, 0.30, 14), std(0xb93a26, { roughness: 0.6 }));
  lampCap.position.set(-4.15, 4.42, -1.5);
  lampCap.castShadow = true;
  dock.add(lampCap);
  return dock;
}

function buildFisherman() {
  const man = new T.Group();
  const skin = std(0xc98a5e, { roughness: 0.65 });
  const shirtTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f07d18'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd24d'; g.fillRect(0, h * 0.30, w, 9);
    g.fillStyle = '#2e8a5f'; g.fillRect(0, h * 0.62, w, 13);
    g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(0, h * 0.12, w, 5);
    g.fillStyle = 'rgba(255,240,200,0.85)';
    for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) {
      const x = 16 + rx * 32 + (ry % 2) * 16, y = 14 + ry * 32;
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore();
    }
  }, [2, 1]);
  const shirt = std(0xffffff, { map: shirtTex, roughness: 0.8 });
  const pants = std(0x2c4a6e, { roughness: 0.9 });

  // kaki + sepatu (menghadap +x)
  for (const side of [1, -1]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.17, 0.20, 0.95, 10), pants);
    leg.position.set(side > 0 ? 0.14 : -0.20, 0.48, side * 0.24);
    leg.rotation.z = side > 0 ? -0.10 : 0.14;
    leg.castShadow = true;
    const shoe = new T.Mesh(new T.BoxGeometry(0.52, 0.16, 0.30), std(0x33302c, { roughness: 0.7 }));
    shoe.position.set((side > 0 ? 0.30 : -0.10), 0.08, side * 0.24);
    shoe.castShadow = true;
    man.add(leg, shoe);
  }
  // badan chibi
  const torso = new T.Mesh(new T.CapsuleGeometry(0.52, 0.55, 6, 14), shirt);
  torso.position.y = 1.42;
  torso.scale.set(0.92, 1, 0.86);
  torso.castShadow = true;
  man.add(torso);
  const backpack = new T.Mesh(new T.BoxGeometry(0.34, 0.78, 0.62), std(0x1d7fa8, { roughness: 0.75 }));
  backpack.position.set(-0.52, 1.48, 0);
  backpack.castShadow = true;
  man.add(backpack);
  const stripe = new T.Mesh(new T.CylinderGeometry(0.535, 0.55, 0.17, 16, 1, true), std(0x2e8a5f, { roughness: 0.8, side: T.DoubleSide }));
  stripe.position.y = 1.24;
  stripe.scale.set(0.92, 1, 0.86);
  man.add(stripe);

  // kepala + caping
  const headGroup = new T.Group();
  headGroup.position.y = 2.28;
  const head = new T.Mesh(new T.SphereGeometry(0.47, 22, 18), skin);
  head.castShadow = true;
  headGroup.add(head);
  for (const side of [1, -1]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), std(0x1d242c, { roughness: 0.3 }));
    eye.position.set(0.42, 0.05, side * 0.17);
    const cheek = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), std(0xe89a7a, { roughness: 0.8 }));
    cheek.position.set(0.40, -0.12, side * 0.30);
    cheek.scale.set(0.4, 0.7, 1);
    headGroup.add(eye, cheek);
  }
  const nose = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), skin);
  nose.position.set(0.47, -0.02, 0);
  const hair = new T.Mesh(new T.SphereGeometry(0.485, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), std(0x2c2018, { roughness: 0.9 }));
  hair.position.y = 0.045;
  headGroup.add(nose, hair);
  const smile = new T.Mesh(
    new T.TorusGeometry(0.13, 0.028, 8, 14, Math.PI * 0.8),
    std(0x7a3b2e, { roughness: 0.7 }),
  );
  smile.position.set(0.44, -0.13, 0);
  smile.rotation.set(0, Math.PI / 2, Math.PI * 1.08);
  headGroup.add(smile);
  const capingTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#e3c078'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = i % 2 ? 'rgba(160,116,44,0.65)' : 'rgba(244,220,158,0.8)';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(i * 10, 0); g.lineTo(i * 10 - 18, h); g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = 'rgba(140,100,38,0.55)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, i * 22); g.lineTo(w, i * 22); g.stroke();
    }
  }, [3, 1]);
  const caping = new T.Mesh(
    new T.ConeGeometry(0.90, 0.46, 26, 1, true),
    std(0xffffff, { map: capingTex, roughness: 0.95, side: T.DoubleSide }),
  );
  const capingTip = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), std(0xc9a24f, { roughness: 0.8 }));
  capingTip.position.y = 0.58;
  headGroup.add(capingTip);
  caping.position.y = 0.34;
  caping.castShadow = true;
  headGroup.add(caping);
  headGroup.rotation.y = -1.02; // wajah agak ke kamera
  man.add(headGroup);

  // lengan memegang joran (grup bahu supaya bisa berayun)
  const arms = new T.Group();
  arms.position.set(0.18, 1.78, 0.10);
  for (const side of [1, -1]) {
    const arm = new T.Mesh(new T.CapsuleGeometry(0.145, 0.62, 5, 10), shirt);
    arm.position.set(0.34, -0.22, side * 0.30);
    arm.rotation.z = -1.05;
    arm.rotation.y = side * -0.35;
    arm.castShadow = true;
    const hand = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), skin);
    hand.position.set(0.68, -0.42, side * 0.17);
    arms.add(arm, hand);
  }
  man.add(arms);
  man.userData = { headGroup, arms, torso };
  return man;
}

// ---------- air shader ----------
function buildWater() {
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new T.Color('#0d4358') },
    uShallow: { value: new T.Color('#3fa7c4') },
    uSunDir: { value: new T.Vector3(0.55, 0.35, -0.75).normalize() },
    uSunColor: { value: new T.Color('#fff3b0') },
    uOpacity: { value: 0.74 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorld;
      varying float vWave;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w = sin(wp.x * 0.55 + uTime * 1.7) * 0.055
                + sin(wp.z * 0.9 - uTime * 1.25) * 0.045
                + sin((wp.x + wp.z) * 0.32 + uTime * 0.8) * 0.05;
        wp.y += w;
        vWave = w;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uOpacity;
      varying vec3 vWorld;
      varying float vWave;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(viewDir.y, 0.0), 2.0);
        float depthMix = clamp(0.62 - (vWorld.z + 14.0) * 0.016, 0.08, 0.85);
        vec3 col = mix(uDeep, uShallow, clamp(depthMix + vWave * 3.4 + fres * 0.5, 0.0, 1.0));
        vec2 p = vWorld.xz;
        // kaustik: pola cahaya menari di permukaan
        float ca = sin(p.x * 2.1 + uTime * 1.9 + sin(p.y * 2.6 - uTime * 1.4) * 2.0)
                 * sin(p.y * 2.4 - uTime * 1.6 + sin(p.x * 1.8 + uTime) * 2.0);
        col += vec3(0.055, 0.10, 0.11) * smoothstep(0.45, 1.0, ca);
        // jalur pantulan matahari + sparkle
        float sparkle = hash(floor(p * 16.0) + floor(uTime * 2.4));
        float sunPath = smoothstep(11.0, 0.0, abs(p.x - 13.0 + p.y * 0.55));
        float spec = pow(max(0.0, 1.0 - abs(vWave) * 9.0), 3.0);
        col += uSunColor * (spec * 0.30 + step(0.992, sparkle) * 0.45 * (0.3 + sunPath)
               + sunPath * 0.17 * (0.5 + 0.5 * sin(p.y * 3.2 - uTime * 2.6)));
        float ripple = sin(p.x * 1.15 + uTime * 1.6 + sin(p.y * 1.7 + uTime * 0.7) * 1.6) * 0.5 + 0.5;
        col += vec3(0.02, 0.04, 0.045) * smoothstep(0.84, 1.0, ripple);
        // buih di tepi pantai belakang & kiri, bergerak
        float foamBack = smoothstep(2.6, 0.0, abs(p.y + 11.4 + sin(p.x * 0.8 + uTime * 1.3) * 0.35));
        float foamLeft = smoothstep(2.2, 0.0, abs(p.x + 12.6 + sin(p.y * 0.9 + uTime * 1.1) * 0.3)) * step(p.y, -2.0);
        float foam = max(foamBack, foamLeft) * (0.45 + 0.55 * smoothstep(0.3, 1.0, sin(p.x * 2.6 + p.y * 2.2 - uTime * 2.2) * 0.5 + 0.5));
        col = mix(col, vec3(1.0), foam * 0.9);
        gl_FragColor = vec4(col, uOpacity + fres * 0.16 + foam * 0.25);
      }`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(150, 84, 96, 48), mat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(12, 0, -6);
  water.renderOrder = 4;
  return water;
}

// ---------- scene utama ----------
export class Scene3D {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.outputEncoding = T.sRGBEncoding;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(46, 1.6, 0.1, 260);
    this.camera.position.set(-8.7, 6.9, 18.2);

    // langit gradien
    this.skyUniforms = {
      uTop: { value: new T.Color('#5fb6dd') },
      uMid: { value: new T.Color('#bfe6f2') },
      uBot: { value: new T.Color('#fdf3d8') },
      uSunDir: { value: new T.Vector3(0.5, 0.3, -0.8).normalize() },
      uSunCol: { value: new T.Color('#fff3b0') },
      uDusk: { value: 0 },
    };
    const sky = new T.Mesh(
      new T.SphereGeometry(190, 24, 16),
      new T.ShaderMaterial({
        uniforms: this.skyUniforms, side: T.BackSide, depthWrite: false, fog: false,
        vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot;
          uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uDusk;
          varying vec3 vPos;
          float hash3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
          void main(){
            vec3 dir = normalize(vPos);
            float h = dir.y;
            vec3 col = h > 0.14 ? mix(uMid, uTop, smoothstep(0.14, 0.85, h))
                                : mix(uBot, uMid, smoothstep(-0.14, 0.14, h));
            float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
            col += uSunCol * (pow(sunAmt, 10.0) * 0.30 + pow(sunAmt, 24.0) * 0.5 + pow(sunAmt, 220.0) * 0.95);
            col += uBot * pow(1.0 - abs(h), 7.0) * 0.30;
            float star = step(0.9985, hash3(floor(dir * 220.0)));
            col += vec3(1.0) * star * uDusk * smoothstep(0.25, 0.7, h);
            col += (hash3(vec3(gl_FragCoord.xy, 7.0)) - 0.5) * 0.016;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    );
    this.scene.add(sky);

    // matahari: cakram + glow
    this.sunDisc = new T.Mesh(
      new T.CircleGeometry(3.4, 28),
      new T.MeshBasicMaterial({ color: 0xfff3b0, fog: false }),
    );
    this.sunGlow = new T.Sprite(new T.SpriteMaterial({
      map: glowTexture(), color: 0xffe9a8, transparent: true, opacity: 0.85,
      blending: T.AdditiveBlending, depthWrite: false, fog: false,
    }));
    this.sunGlow.scale.set(34, 34, 1);
    this.scene.add(this.sunDisc, this.sunGlow);
    this.flares = [0.62, 0.45, 0.30].map((k, i) => {
      const f = new T.Sprite(new T.SpriteMaterial({
        map: glowTexture(), color: [0xffd98a, 0xff9ec4, 0x9ed8ff][i],
        transparent: true, opacity: 0.16 - i * 0.035,
        blending: T.AdditiveBlending, depthWrite: false, fog: false,
      }));
      f.userData.k = k;
      f.scale.setScalar(9 - i * 2.2);
      this.scene.add(f);
      return f;
    });

    this.hemi = new T.HemisphereLight(0xbfe6f2, 0x4a6b57, 0.75);
    this.sun = new T.DirectionalLight(0xfff2cf, 1.55);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -26; this.sun.shadow.camera.right = 30;
    this.sun.shadow.camera.top = 24; this.sun.shadow.camera.bottom = -18;
    this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 110;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.sun.target.position.set(4, 0, -2);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    const fill = new T.DirectionalLight(0xbfe0f2, 0.32);
    fill.position.set(-18, 10, 26);
    this.scene.add(fill);
    this.lampLight = new T.PointLight(0xffb84d, 0, 15, 1.8);
    this.lampLight.position.set(-4.15, 3.92, -1.5);
    this.scene.add(this.lampLight);

    // lingkungan tiga spot (toggle visible)
    this.envs = {};
    for (const id of Object.keys(SPOT3D)) {
      this.envs[id] = buildEnvironment(id);
      this.envs[id].visible = false;
      this.scene.add(this.envs[id]);
    }
    this.dock = buildDock();
    this.scene.add(this.dock);
    this.water = buildWater();
    this.scene.add(this.water);

    // pemancing + joran bersegmen (melengkung)
    this.man = buildFisherman();
    this.man.position.set(-5.55, 1.10, 0.15);
    this.man.rotation.y = -0.24;
    this.scene.add(this.man);
    this.rodSegs = [];
    const rodMat = std(0x7a4a26, { roughness: 0.55 });
    const rodMat2 = std(0xd94f3d, { roughness: 0.5 });
    for (let i = 0; i < 9; i++) {
      const seg = new T.Mesh(
        new T.CylinderGeometry(0.045 - i * 0.0035, 0.052 - i * 0.0035, 1, 7),
        i >= 7 ? rodMat2 : rodMat,
      );
      seg.castShadow = true;
      this.scene.add(seg);
      this.rodSegs.push(seg);
    }
    const reel = new T.Group();
    const reelRing = new T.Mesh(new T.TorusGeometry(0.18, 0.055, 8, 20), std(0x2c3844, { roughness: 0.3, metalness: 0.65 }));
    const spool = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.14, 16), std(0xf7c948, { roughness: 0.35, metalness: 0.55 }));
    spool.rotation.x = Math.PI / 2;
    const crank = new T.Mesh(new T.BoxGeometry(0.30, 0.05, 0.05), std(0xb9c9d4, { roughness: 0.3, metalness: 0.7 }));
    crank.position.set(0.15, 0, 0.12);
    const knob = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), std(0xd94f3d, { roughness: 0.5 }));
    knob.position.set(0.30, 0, 0.16);
    reel.add(reelRing, spool, crank, knob);
    reel.name = 'reel';
    this.scene.add(reel);
    this.reel = reel;

    // senar
    this.lineGeo = new T.BufferGeometry();
    this.linePos = new Float32Array(26 * 3);
    this.lineGeo.setAttribute('position', new T.BufferAttribute(this.linePos, 3));
    this.line = new T.Line(this.lineGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    this.line.frustumCulled = false;
    this.scene.add(this.line);

    // pelampung + kail + riak
    this.bobber = new T.Group();
    const bobTop = new T.Mesh(new T.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xe83a2e, { roughness: 0.35 }));
    const bobBot = new T.Mesh(new T.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(0xffffff, { roughness: 0.35 }));
    const antenna = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.42, 8), std(0xffd24d, { roughness: 0.4 }));
    antenna.position.y = 0.34;
    const hook = new T.Mesh(new T.TorusGeometry(0.13, 0.028, 8, 14, Math.PI * 1.35), std(0xb9c9d4, { roughness: 0.3, metalness: 0.7 }));
    hook.position.y = -0.52;
    hook.rotation.z = 2.4;
    const bait = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), std(0xf2a0b5, { roughness: 0.7 }));
    bait.position.y = -0.42;
    bait.scale.set(1.3, 0.75, 0.75);
    this.bobber.add(bobTop, bobBot, antenna, hook, bait);
    this.scene.add(this.bobber);
    this.ripples = [];
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(
        new T.RingGeometry(0.42, 0.52, 36),
        new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      ring.renderOrder = 5;
      this.scene.add(ring);
      this.ripples.push(ring);
    }

    // ikan: ambient pool, bayangan, ikan terkait
    this.ambientGroup = new T.Group();
    this.scene.add(this.ambientGroup);
    this.ambientRef = null;
    this.ambientFish = [];
    this.shadowFish = null;
    this.shadowSpecies = null;
    this.hookedFish = null;
    this.hookedSpecies = null;

    // gelembung bawah air
    const bn = 90;
    this.bubblePos = new Float32Array(bn * 3);
    for (let i = 0; i < bn; i++) {
      this.bubblePos[i * 3] = -8 + rnd() * 40;
      this.bubblePos[i * 3 + 1] = -5 + rnd() * 4.6;
      this.bubblePos[i * 3 + 2] = -11 + rnd() * 17;
    }
    const bubbleGeo = new T.BufferGeometry();
    bubbleGeo.setAttribute('position', new T.BufferAttribute(this.bubblePos, 3));
    this.bubbles = new T.Points(bubbleGeo, new T.PointsMaterial({
      color: 0xdff6ff, size: 0.19, map: glowTexture(), transparent: true, opacity: 0.55, depthWrite: false,
    }));
    this.scene.add(this.bubbles);

    // partikel cipratan/confetti dari gameplay
    const pn = 700;
    this.particlePos = new Float32Array(pn * 3);
    this.particleCol = new Float32Array(pn * 3);
    const pGeo = new T.BufferGeometry();
    pGeo.setAttribute('position', new T.BufferAttribute(this.particlePos, 3));
    pGeo.setAttribute('color', new T.BufferAttribute(this.particleCol, 3));
    this.particlePoints = new T.Points(pGeo, new T.PointsMaterial({
      size: 0.19, map: glowTexture(), transparent: true, opacity: 0.95,
      vertexColors: true, depthWrite: false,
    }));
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // tetesan cipratan 3D di sekitar ikan terkait / sambaran
    const sn = 170;
    this.splashPos = new Float32Array(sn * 3);
    this.splashSeed = Array.from({ length: sn }, () => [rnd() * Math.PI * 2, 0.4 + rnd() * 1.1, rnd()]);
    const splashGeo = new T.BufferGeometry();
    splashGeo.setAttribute('position', new T.BufferAttribute(this.splashPos, 3));
    this.splash = new T.Points(splashGeo, new T.PointsMaterial({
      color: 0xeaf9ff, size: 0.24, map: glowTexture(), transparent: true, opacity: 0.95, depthWrite: false,
    }));
    this.splash.frustumCulled = false;
    this.splash.visible = false;
    this.scene.add(this.splash);

    this.spotId = null;
    this.rodTip = new T.Vector3(-2.6, 4.4, 0.3);
    this.bobberWorld = new T.Vector3(6, 0, 0);
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.aspect = w / h;
  }

  applySpot(spot) {
    if (this.spotId === spot.id) return;
    this.spotId = spot.id;
    const cfg = SPOT3D[spot.id];
    for (const [id, env] of Object.entries(this.envs)) env.visible = id === spot.id;
    this.skyUniforms.uTop.value.set(cfg.skyTop);
    this.skyUniforms.uMid.value.set(cfg.skyMid);
    this.skyUniforms.uBot.value.set(cfg.skyBot);
    this.skyUniforms.uSunDir.value.set(...cfg.sunDir).normalize();
    this.skyUniforms.uSunCol.value.set(cfg.sun);
    this.skyUniforms.uDusk.value = spot.id === 'bali' ? 0.85 : 0;
    this.scene.fog = new T.Fog(new T.Color(cfg.fog), cfg.fogNear, cfg.fogFar);
    this.hemi.color.set(cfg.hemiSky);
    this.hemi.groundColor.set(cfg.hemiGround);
    this.hemi.intensity = cfg.hemiInt;
    this.sun.color.set(cfg.sunColor);
    this.sun.intensity = cfg.sunInt;
    this.sun.position.set(cfg.sunDir[0] * 0.75, cfg.sunDir[1] + 13, 25);
    this.renderer.toneMappingExposure = cfg.exposure;
    this.sunDisc.material.color.set(cfg.sun);
    this.sunGlow.material.color.set(cfg.sun);
    const sd = new T.Vector3(...cfg.sunDir).normalize().multiplyScalar(150);
    this.sunDisc.position.copy(sd);
    this.sunDisc.lookAt(0, 4, 18);
    this.sunGlow.position.copy(sd);
    for (const f of this.flares) {
      f.position.copy(sd).multiplyScalar(f.userData.k);
      f.material.color.set(cfg.sun).lerp(new T.Color(0xffffff), 0.25);
    }
    const wu = this.water.material.uniforms;
    wu.uDeep.value.set(cfg.waterDeep);
    wu.uShallow.value.set(cfg.waterShallow);
    wu.uSunColor.value.set(cfg.sun);
    wu.uSunDir.value.set(...cfg.sunDir).normalize();
    this.lampLight.intensity = cfg.lantern ? 1.15 : 0.25;
    const glow = this.dock.getObjectByName('lampGlow');
    if (glow) glow.material.opacity = cfg.lantern ? 0.75 : 0.22;
  }

  syncAmbient(game) {
    if (this.ambientRef === game.ambient) return;
    this.ambientRef = game.ambient;
    for (const f of this.ambientFish) this.ambientGroup.remove(f);
    this.ambientFish = game.ambient.map((a) => {
      const fish = buildFish(a.species, (1.08 + a.size / 21) * (a.species.size || 1), { silhouette: a.silhouette && !a.species.rare });
      this.ambientGroup.add(fish);
      return fish;
    });
  }

  rodCurve(game) {
    const t = game.t;
    const hand = new T.Vector3(-4.72, 2.62, 0.32);
    let tip;
    let bend = 0.35;
    switch (game.phase) {
      case 'charging':
        tip = new T.Vector3(-3.55 - game.charge * 0.9, 4.75 + game.charge * 0.35, 0.3);
        bend = 0.5 + game.charge * 0.9;
        break;
      case 'casting': {
        const k = Math.min(1, game.phaseT / 0.78);
        const swing = Math.sin(k * Math.PI * 0.85);
        tip = new T.Vector3(-3.4 + swing * 1.9, 4.8 - swing * 1.5, 0.3);
        bend = 0.9 - k * 0.55;
        break;
      }
      case 'waiting': case 'bite':
        tip = new T.Vector3(-2.45, 4.15 + Math.sin(t * 1.8) * 0.05, 0.3);
        bend = game.phase === 'bite' ? 1.15 : 0.55;
        break;
      case 'reeling': {
        const shake = game.struggling ? Math.sin(t * 34) * 0.07 : 0;
        tip = new T.Vector3(-2.25, 3.85 - game.tension / 260 + shake, 0.3);
        bend = 0.7 + game.tension / 95;
        break;
      }
      case 'caught':
        tip = new T.Vector3(-2.9, 4.9 + Math.sin(t * 6) * 0.1, 0.3);
        bend = 0.4;
        break;
      default:
        tip = new T.Vector3(-2.65, 4.45 + Math.sin(t * 1.6) * 0.06, 0.3);
        bend = 0.35;
    }
    const mid = hand.clone().lerp(tip, 0.52);
    mid.y += bend * 0.55;
    mid.x -= bend * 0.28;
    return { hand, mid, tip };
  }

  updateRod(game) {
    const { hand, mid, tip } = this.rodCurve(game);
    this.rodTip.copy(tip);
    const curve = new T.QuadraticBezierCurve3(hand, mid, tip);
    const pts = curve.getPoints(9);
    for (let i = 0; i < 9; i++) {
      const seg = this.rodSegs[i];
      const a = pts[i], b = pts[i + 1];
      seg.position.copy(a).lerp(b, 0.5);
      seg.scale.y = a.distanceTo(b);
      seg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    this.reel.position.set(hand.x + 0.12, hand.y - 0.24, hand.z + 0.10);
    this.reel.rotation.z = game.phase === 'reeling' && game.holding ? game.t * 14 : 0.4;
    // badan condong mengikuti aksi
    const lean = game.phase === 'charging' ? -0.16 - game.charge * 0.14
      : game.phase === 'reeling' ? -0.10 - game.tension / 700
      : game.phase === 'caught' ? Math.sin(game.t * 7) * 0.05 : Math.sin(game.t * 1.6) * 0.02;
    this.man.rotation.z = lean;
    this.man.position.y = 1.10 + (game.phase === 'caught' ? Math.abs(Math.sin(game.t * 7)) * 0.14 : Math.sin(game.t * 2) * 0.015);
    this.man.userData.arms.rotation.z = lean * 0.7;
    this.man.userData.headGroup.rotation.z = lean * 0.4;
  }

  setLine(to, sag) {
    const from = this.rodTip;
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      const x = from.x + (to.x - from.x) * k;
      const y = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * sag;
      const z = from.z + (to.z - from.z) * k;
      this.linePos.set([x, y, z], i * 3);
    }
    this.lineGeo.attributes.position.needsUpdate = true;
    this.line.visible = true;
  }

  project(v3) {
    const v = v3.clone().project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  }

  render(game) {
    const t = game.t;
    this.applySpot(game.spot);
    this.syncAmbient(game);
    this.water.material.uniforms.uTime.value = t;
    this.updateRod(game);

    // kamera: samping-belakang pemancing, menyesuaikan aspect (HP portrait mundur)
    const portrait = this.aspect < 0.85;
    const landscapePhone = this.aspect > 1.9;
    let camPos = portrait ? new T.Vector3(-11.8, 10.8, 34.5)
      : landscapePhone ? new T.Vector3(-9.6, 6.2, 17.5)
      : new T.Vector3(-8.7, 6.9, 18.2);
    let look = portrait ? new T.Vector3(1.2, 0.1, -1.5) : new T.Vector3(3.6, 0.5, -1.4);
    if (game.phase === 'reeling') {
      const fx = worldX(340 + game.fishDist * 760);
      look.x += Math.min(4.5, Math.max(0, fx - 6) * 0.32);
      camPos.x += Math.min(2.4, Math.max(0, fx - 6) * 0.16);
    }
    camPos.y += Math.sin(t * 0.55) * 0.14;
    camPos.x += Math.sin(t * 0.4) * 0.18;
    this.camera.position.lerp(camPos, 0.08);
    if (this.camera.position.lengthSq() === 0) this.camera.position.copy(camPos);
    this.camera.lookAt(look);
    this.camera.fov = portrait ? 68 : 46;
    this.camera.updateProjectionMatrix();

    // lingkungan hidup: awan, rumput laut, kunang-kunang
    const env = this.envs[this.spotId];
    const clouds = env.getObjectByName('clouds');
    if (clouds) for (const c of clouds.children) {
      c.position.x += c.userData.speed * 0.016;
      if (c.position.x > 62) c.position.x = -52;
    }
    const weeds = env.getObjectByName('weeds');
    if (weeds) for (const w of weeds.children) w.rotation.z = Math.sin(t * 1.3 + w.userData.phase) * 0.13;
    const birds = env.getObjectByName('birds');
    if (birds) for (const b of birds.children) {
      b.position.x += 0.028;
      b.position.y += Math.sin(t * 2.2 + b.userData.phase) * 0.006;
      b.scale.y = 0.65 + Math.abs(Math.sin(t * 7 + b.userData.phase)) * 0.9;
      if (b.position.x > 58) b.position.x = -48;
    }
    const boat = this.dock.getObjectByName('boat');
    if (boat) {
      boat.position.y = -0.28 + Math.sin(t * 1.15) * 0.09;
      boat.rotation.z = Math.sin(t * 0.9) * 0.045;
    }
    const farBoat = env.getObjectByName('farBoat');
    if (farBoat) {
      farBoat.position.y = 0.12 + Math.sin(t * 0.9 + 2) * 0.08;
      farBoat.rotation.z = Math.sin(t * 0.8) * 0.04;
      farBoat.position.x = 39 + Math.sin(t * 0.05) * 2.5;
    }
    const rays = env.getObjectByName('godrays');
    if (rays) rays.children.forEach((r, i) => {
      r.material.opacity = 0.04 + Math.abs(Math.sin(t * 0.7 + i * 1.3)) * 0.05;
    });
    const flies = env.getObjectByName('fireflies');
    if (flies) {
      flies.position.y = Math.sin(t * 1.7) * 0.35;
      flies.material.opacity = 0.65 + Math.sin(t * 3.1) * 0.3;
    }

    // ikan ambient
    game.ambient.forEach((a, i) => {
      const fish = this.ambientFish[i];
      if (!fish) return;
      fish.position.set(
        worldX(a.x),
        depthY(a.y) * 0.82 + Math.sin(t * 1.4 + a.phase) * 0.14,
        -6.4 + (i % 5) * 1.9 + Math.sin(t * 0.5 + a.phase) * 0.5,
      );
      fish.rotation.y = (a.dir > 0 ? 0 : Math.PI) + Math.sin(t * 2 + a.phase) * 0.08;
      animateFish(fish, t + a.phase, 0.85);
    });

    // gelembung naik
    for (let i = 0; i < this.bubblePos.length / 3; i++) {
      this.bubblePos[i * 3 + 1] += 0.008 + (i % 5) * 0.0016;
      if (this.bubblePos[i * 3 + 1] > -0.25) this.bubblePos[i * 3 + 1] = -5;
    }
    this.bubbles.geometry.attributes.position.needsUpdate = true;

    // pelampung, senar, ikan terkait per fase
    const phase = game.phase;
    this.bobber.visible = false;
    this.line.visible = false;
    for (const r of this.ripples) r.visible = false;
    if (this.shadowFish) this.shadowFish.visible = false;
    if (this.hookedFish) this.hookedFish.visible = false;

    if (phase === 'casting' && game.bobber.active) {
      const k = Math.min(1, game.phaseT / 0.78);
      const from = this.rodTip.clone();
      const to = new T.Vector3(worldX(game.castToX), 0, 0);
      const pos = from.lerp(to, k);
      pos.y += Math.sin(k * Math.PI) * (2.1 + game.castPower * 1.9);
      this.bobber.position.copy(pos);
      this.bobber.rotation.z = Math.sin(t * 9) * 0.4;
      this.bobber.visible = true;
      this.bobberWorld.copy(pos);
      this.setLine(pos, 0.35 + k * 0.5);
    } else if ((phase === 'waiting' || phase === 'bite') && game.bobber.active) {
      const dip = phase === 'bite' ? -0.30 : Math.sin(t * 2.6) * 0.07;
      const pos = new T.Vector3(worldX(game.bobber.x), dip, 0);
      this.bobber.position.copy(pos);
      this.bobber.rotation.z = Math.sin(t * 3.2) * (phase === 'bite' ? 0.5 : 0.16);
      this.bobber.visible = true;
      this.bobberWorld.copy(pos);
      this.setLine(new T.Vector3(pos.x, pos.y + 0.5, pos.z), phase === 'bite' ? 0.06 : 0.55);
      this.ripples.forEach((ring, i) => {
        const k = ((t * 0.55 + i / 3) % 1);
        ring.visible = true;
        ring.position.set(pos.x, 0.06, pos.z);
        const s = 0.7 + k * (phase === 'bite' ? 3.4 : 2.2);
        ring.scale.set(s, s, 1);
        ring.material.opacity = (1 - k) * (phase === 'bite' ? 0.85 : 0.5);
      });
      if (game.shadow) {
        if (this.shadowSpecies !== game.shadow.species.id) {
          if (this.shadowFish) this.scene.remove(this.shadowFish);
          // ikan langka/secret terlihat berwarna + bercahaya saat mendekat
          this.shadowFish = buildFish(game.shadow.species, 1.5 * (game.shadow.species.size || 1), { silhouette: !(game.shadow.species.rare || game.shadow.species.secret) });
          this.shadowSpecies = game.shadow.species.id;
          this.scene.add(this.shadowFish);
        }
        const s = game.shadow;
        this.shadowFish.visible = true;
        this.shadowFish.position.set(worldX(s.x), -1.05 + Math.sin(t * 2.2) * 0.1, 0);
        this.shadowFish.rotation.y = s.dir > 0 ? 0 : Math.PI;
        animateFish(this.shadowFish, t, 1.35);
      }
    } else if (phase === 'reeling' && game.hooked) {
      if (this.hookedSpecies !== game.hooked.species.id) {
        if (this.hookedFish) this.scene.remove(this.hookedFish);
        const size = Math.min(80, 30 + game.hooked.kg * 7);
        this.hookedFish = buildFish(game.hooked.species, Math.min(5.4, (1.85 + size / 27) * (game.hooked.species.size || 1)));
        this.hookedSpecies = game.hooked.species.id;
        this.scene.add(this.hookedFish);
      }
      const fx = worldX(340 + game.fishDist * 760);
      const jump = Math.abs(Math.sin(t * 3.4)) * (game.struggling ? 2.35 : 1.55);
      const fy = 0.05 + jump;
      this.hookedFish.visible = true;
      this.hookedFish.position.set(fx, fy, 0);
      this.hookedFish.rotation.order = 'YZX';
      this.hookedFish.rotation.set(
        Math.sin(t * 9) * 0.10,
        Math.PI - 0.38 + Math.sin(t * 5) * 0.18,
        -0.20 + Math.sin(t * 9) * 0.14,
      );
      animateFish(this.hookedFish, t, 2.1);
      this.bobberWorld.set(fx, fy, 0);
      this.setLine(new T.Vector3(fx + 0.7, fy + 0.25, 0), Math.max(0.03, 0.75 - game.tension / 130));
      this.ripples.forEach((ring, i) => {
        const k = ((t * 0.9 + i / 3) % 1);
        ring.visible = true;
        ring.position.set(fx, 0.06, 0);
        const s = 0.9 + k * 3.6;
        ring.scale.set(s, s, 1);
        ring.material.opacity = (1 - k) * 0.75;
      });
    } else {
      // kail menggantung di ujung joran
      const sway = Math.sin(t * 2.4) * 0.22;
      const pos = new T.Vector3(this.rodTip.x + 0.35 + sway, this.rodTip.y - 1.55, 0.3);
      this.bobber.position.copy(pos);
      this.bobber.rotation.z = sway * 0.8;
      this.bobber.visible = true;
      this.bobberWorld.copy(pos);
      this.setLine(new T.Vector3(pos.x, pos.y + 0.5, pos.z), 0.05);
    }

    // cipratan 3D mengikuti ikan terkait / pelampung saat sambaran
    const splashAt = phase === 'reeling' && game.hooked ? this.bobberWorld
      : phase === 'bite' ? this.bobberWorld : null;
    this.splash.visible = !!splashAt;
    if (splashAt) {
      for (let i = 0; i < this.splashSeed.length; i++) {
        const [ang, spd, off] = this.splashSeed[i];
        const k = (t * 1.35 + off) % 1;
        const r = spd * k * 2.1;
        this.splashPos.set([
          splashAt.x + Math.cos(ang) * r,
          0.08 + Math.sin(k * Math.PI) * (1.0 + spd * 0.95),
          splashAt.z + Math.sin(ang) * r * 0.7,
        ], i * 3);
      }
      this.splash.geometry.attributes.position.needsUpdate = true;
    }

    // partikel gameplay -> titik 3D
    const col = new T.Color();
    const n = Math.min(game.particles.length, 700);
    for (let i = 0; i < n; i++) {
      const p = game.particles[i];
      this.particlePos.set([worldX(p.x), Math.max(-0.4, worldY(p.y)), 0.4], i * 3);
      col.set(p.color);
      this.particleCol.set([col.r, col.g, col.b], i * 3);
    }
    this.particlePoints.geometry.setDrawRange(0, n);
    this.particlePoints.geometry.attributes.position.needsUpdate = true;
    this.particlePoints.geometry.attributes.color.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }
}
