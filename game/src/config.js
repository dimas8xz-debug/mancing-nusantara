// Mancing Nusantara — data ikan, spot mancing, dan upgrade toko.
// Semua nama dan harga dalam Bahasa Indonesia; nilai ikan dalam Koin.

export const W = 1280;
export const H = 800;
export const WATER_Y = 452;          // garis permukaan air
export const DOCK_X = 118;           // ujung dermaga tempat pemancing berdiri
export const DAY_SECONDS = 210;      // satu hari mancing
export const DAY_TARGET = 650;       // target nilai tangkapan per hari (Koin)

// Kelangkaan: label, warna badge, pengali nilai.
// Tier teratas (Secret) tidak diumumkan di menu/bantuan — pemain hanya
// menemukannya sendiri; nama & syarat munculnya sengaja tidak ditulis di UI.
export const RARITY = [
  { name: 'Biasa', color: '#9fd8e8' },
  { name: 'Langka', color: '#7ee787' },
  { name: 'Epik', color: '#c792ff' },
  { name: 'Legendaris', color: '#ffd24d' },
  { name: 'Secret', color: '#e879ff' },
];

// Spesies ikan Indonesia. shape: 'round' | 'long' | 'flat' | 'shark'
// body/belly/fin: warna gambar; stripes: pola garis; kg: rentang berat;
// base: nilai dasar per kg; fight: kekuatan melawan saat ditarik (0..1).
export const SPECIES = [
  { id: 'nila',    name: 'Ikan Nila',    shape: 'round', body: '#8fb8c9', belly: '#e8f4f8', fin: '#5d8fa8', stripes: 4, kg: [0.3, 1.4],  base: 14, fight: 0.25, rarity: 0 },
  { id: 'mas',     name: 'Ikan Mas',     shape: 'round', body: '#f2a541', belly: '#ffe3b3', fin: '#d97b26', stripes: 0, kg: [0.4, 2.2],  base: 20, fight: 0.35, rarity: 0 },
  { id: 'lele',    name: 'Lele Dumbo',   shape: 'long',  body: '#5a6b7a', belly: '#c9d4dc', fin: '#42525f', stripes: 0, kg: [0.5, 3.0],  base: 18, fight: 0.45, rarity: 0 },
  { id: 'gurame',  name: 'Gurame',       shape: 'flat',  body: '#a8b56b', belly: '#eef2d4', fin: '#7d8c46', stripes: 3, kg: [0.6, 3.4],  base: 34, fight: 0.5,  rarity: 1 },
  { id: 'patin',   name: 'Patin',        shape: 'long',  body: '#b9cdd6', belly: '#f4f9fb', fin: '#8aa7b5', stripes: 0, kg: [0.8, 4.5],  base: 30, fight: 0.55, rarity: 1 },
  { id: 'kakap',   name: 'Kakap Merah',  shape: 'round', body: '#e4573d', belly: '#ffd9c9', fin: '#b93a26', stripes: 2, kg: [0.7, 4.0],  base: 46, fight: 0.62, rarity: 1 },
  { id: 'kerapu',  name: 'Kerapu',       shape: 'flat',  body: '#7a5c3e', belly: '#e6d3ae', fin: '#5c4429', stripes: 5, kg: [0.9, 5.0],  base: 55, fight: 0.68, rarity: 2 },
  { id: 'tuna',    name: 'Tuna Sirip Kuning', shape: 'long', body: '#2e6fb7', belly: '#eaf4ff', fin: '#f7c948', stripes: 0, kg: [2.0, 9.0], base: 62, fight: 0.8, rarity: 2 },
  { id: 'arwana',  name: 'Arwana Emas',  shape: 'long',  body: '#f7c948', belly: '#fff3cf', fin: '#e09f1f', stripes: 6, kg: [0.8, 2.6],  base: 180, fight: 0.72, rarity: 3 },
  { id: 'hiu',     name: 'Hiu Karang',   shape: 'shark', body: '#6b7f8f', belly: '#eef4f7', fin: '#4c5e6d', stripes: 0, kg: [6.0, 18.0], base: 48, fight: 0.95, rarity: 3 },
  { id: 'koi',     name: 'Koi Sakura',   shape: 'round', body: '#fdf6ec', belly: '#ffffff', fin: '#f28bb4', stripes: 0, kg: [0.5, 1.8],  base: 140, fight: 0.4,  rarity: 3, spots: '#f2668b' },
  { id: 'belut',   name: 'Belut Sawah',  shape: 'long',  body: '#6f7d4f', belly: '#d8dfae', fin: '#525e38', stripes: 0, kg: [0.2, 0.9],  base: 26, fight: 0.38, rarity: 0 },
  // ---- Ikan langka spesial (rare): bobot tabel sangat kecil, nilai besar.
  // Peluang dasar per lemparan ~0,5-1,2% per spesies di spotnya; lemparan
  // jauh + umpan bagus menaikkannya sampai total ~4-5% per lemparan.
  { id: 'dewa',    name: 'Ikan Dewa',    shape: 'round', body: '#c98a2d', belly: '#ffe9b8', fin: '#d99a2b', stripes: 3, kg: [2.0, 8.0],  base: 150, fight: 0.78, rarity: 2, rare: true, size: 1.25, spots: '#ffe9a8' },
  { id: 'koi-emas', name: 'Koi Emas',    shape: 'round', body: '#ffb703', belly: '#fff6d8', fin: '#fb8500', stripes: 0, kg: [0.6, 2.4],  base: 380, fight: 0.45, rarity: 3, rare: true, spots: '#fff3cf' },
  { id: 'manta',   name: 'Pari Manta',   shape: 'ray',   body: '#26313d', belly: '#f4f8fb', fin: '#3d5266', stripes: 0, kg: [15.0, 45.0], base: 55, fight: 0.9,  rarity: 3, rare: true, size: 1.65, spots: '#dfeaf2' },
  { id: 'napoleon', name: 'Ikan Napoleon', shape: 'flat', body: '#1b9aaa', belly: '#c8f2e8', fin: '#0f6f7d', stripes: 0, kg: [5.0, 18.0], base: 95, fight: 0.85, rarity: 2, rare: true, size: 1.3 },
  { id: 'belida',  name: 'Belida Lopis', shape: 'long',  body: '#cfd8dc', belly: '#ffffff', fin: '#90a4ae', stripes: 5, kg: [1.0, 6.0],  base: 170, fight: 0.7,  rarity: 2, rare: true, size: 1.15 },
  { id: 'super-red', name: 'Arwana Super Red', shape: 'long', body: '#d90429', belly: '#ffd6d6', fin: '#8d0801', stripes: 6, kg: [0.8, 3.0], base: 320, fight: 0.8, rarity: 3, rare: true },
  // ---- Ikan Secret: bobot tabel 0 (tidak pernah muncul dari tabel biasa
  // maupun ambient); hanya dari lemparan istimewa di spot rumahnya
  // (lihat pickSpecies di main.js). Nilai ~5.000-10.000 Koin.
  { id: 'raja-toba', name: 'Raja Danau Toba', shape: 'long', body: '#7b2ff7', belly: '#ffe9a8', fin: '#ffd24d', stripes: 0, kg: [8.0, 24.0], base: 220, fight: 0.98, rarity: 4, secret: true, spot: 'toba', size: 1.7 },
  { id: 'naga-bali', name: 'Naga Laut Bali', shape: 'shark', body: '#0e7c86', belly: '#f3e8ff', fin: '#e879ff', stripes: 0, kg: [20.0, 60.0], base: 95, fight: 0.99, rarity: 4, secret: true, spot: 'bali', size: 1.85 },
  { id: 'siluman-kalimantan', name: 'Siluman Sungai Kalimantan', shape: 'long', body: '#3b1d5e', belly: '#d8b4fe', fin: '#ffd24d', stripes: 0, kg: [6.0, 20.0], base: 300, fight: 0.97, rarity: 4, secret: true, spot: 'kalimantan', size: 1.6 },
];

export const RARE_SPECIES = SPECIES.filter((s) => s.rare);
export const SECRET_SPECIES = SPECIES.filter((s) => s.secret);

// Tiga spot mancing dengan palet langit/air sendiri dan tabel ikan sendiri.
// weights sejajar urutan SPECIES di atas (0 = tidak ada di spot itu).
export const SPOTS = [
  {
    id: 'toba', name: 'Danau Toba', sub: 'Pagi berkabut di Sumatera Utara',
    unlockCoins: 0,
    sky: ['#7ec8e3', '#bfe6f2', '#fdf3d8'], sun: '#fff3b0', sunPos: [1010, 128],
    hills: ['#5b8a72', '#3f6b57', '#2c5042'], water: ['#3fa7c4', '#1d6f8e', '#0d4358'],
    sand: '#e8d9ae', tree: '#2e6b4f', fog: 'rgba(255,255,255,0.20)',
    weights: [26, 24, 16, 14, 8, 0, 0, 0, 2, 0, 3, 7, 1.2, 0.5, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'bali', name: 'Pantai Bali', sub: 'Senja emas di Pulau Dewata',
    unlockCoins: 400,
    sky: ['#3a4a8c', '#c65d7b', '#ffb36b'], sun: '#ffd98a', sunPos: [980, 300],
    hills: ['#6b4a6e', '#4c3355', '#33223e'], water: ['#2e7fa8', '#175a80', '#0a3550'],
    sand: '#f2d8a0', tree: '#274d3d', fog: 'rgba(255,190,140,0.16)',
    weights: [10, 6, 0, 4, 0, 26, 16, 14, 1, 4, 2, 0, 0, 0, 0.7, 1.0, 0, 0, 0, 0, 0],
  },
  {
    id: 'kalimantan', name: 'Sungai Kalimantan', sub: 'Hutan hujan dan air gambut',
    unlockCoins: 1000,
    sky: ['#9fd8b4', '#d8f2c8', '#fdf8d8'], sun: '#fff8c9', sunPos: [1060, 110],
    hills: ['#3f7d52', '#2a5c3c', '#1b4229'], water: ['#4f9e7a', '#2a6b4c', '#123d2a'],
    sand: '#cbb98a', tree: '#1e4d30', fog: 'rgba(220,255,225,0.22)',
    weights: [14, 10, 22, 12, 16, 0, 3, 0, 5, 0, 1, 12, 0, 0.3, 0, 0, 1.2, 0.6, 0, 0, 0],
  },
];

// Upgrade toko: 4 tingkat tiap jalur.
export const UPGRADES = [
  {
    id: 'rod', name: 'Joran', icon: '🎣',
    desc: ['Joran bambu', 'Joran fiberglass', 'Joran karbon', 'Joran master'],
    prices: [0, 180, 450, 950],
    note: 'Tarik cepat, senar kuat',
  },
  {
    id: 'bait', name: 'Umpan', icon: '🪱',
    desc: ['Cacing tanah', 'Umpan udang', 'Umpan racikan', 'Umpan legendaris'],
    prices: [0, 150, 400, 850],
    note: 'Ikan cepat & langka datang',
  },
  {
    id: 'line', name: 'Senar', icon: '🧵',
    desc: ['Senar biasa', 'Senar kuat', 'Senar baja tipis', 'Senar anti putus'],
    prices: [0, 160, 420, 900],
    note: 'Tegangan aman, jarang putus',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
