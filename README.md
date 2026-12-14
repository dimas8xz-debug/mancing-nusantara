# Mancing Nusantara

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dimas8xz-debug/mancing-nusantara/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dimas8xz-debug/mancing-nusantara/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Game mancing orisinal bertema Indonesia, dibuat untuk bounty make.fun
**[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)**.

Lempar kailmu di tiga spot — **Danau Toba** yang berkabut, **Pantai Bali**
saat senja emas, dan **Sungai Kalimantan** di hutan hujan. Tunggu ikan
mendekati pelampung, kait tepat saat menyambar, lalu tarik sambil menjaga
tegangan senar: terlalu kencang saat ikan melawan, senarmu putus! Setiap
tangkapan tercatat di log dengan berat dan nilainya; jual di toko untuk
Koin, lalu upgrade joran, umpan, dan senar untuk memburu ikan langka
seperti Arwana Emas, Koi Sakura, dan Hiu Karang — plus ikan langka
spesial bernilai ribuan Koin: Ikan Dewa, Koi Emas, Pari Manta, Ikan
Napoleon, Belida Lopis, dan Arwana Super Red. Lempar jauh dengan umpan
bagus untuk peluang terbaik! Capai target tangkapan 650 Koin dalam sehari!

## Cara main (PC & Android)

Di **PC**: tahan **SPASI / klik** untuk mengatur tenaga lemparan, **lepas**
untuk melempar (makin jauh lemparan, makin besar dan langka ikannya);
**SPASI / klik saat tanda ❗** untuk mengait ikan yang menyambar; **tahan
untuk menarik, lepas saat ikan melawan** supaya senar tidak putus;
**T** buka toko & log tangkapan; **1 / 2 / 3** pindah spot; **M** bisukan
suara; **Enter** mulai / hari berikutnya.

Di **Android**: semua bisa sentuh — **tahan layar** untuk mengatur tenaga
dan menarik ikan, **lepas** untuk melempar/mengendurkan, **tap cepat** saat
tanda ❗ untuk mengait, dan semua tombol (Mulai, Toko, tab spot, jual,
upgrade) besar dan bisa disentuh. Layout menyesuaikan layar portrait
maupun landscape.

## Isi game

- 18 spesies ikan Indonesia (Nila, Ikan Mas, Lele Dumbo, Gurame, Patin,
  Kakap Merah, Kerapu, Tuna Sirip Kuning, Arwana Emas, Hiu Karang,
  Koi Sakura, Belut Sawah, plus 6 ikan langka spesial: Ikan Dewa, Koi
  Emas, Pari Manta, Ikan Napoleon, Belida Lopis, Arwana Super Red)
  dengan kelangkaan, berat, dan nilai sendiri; koleksi ikan langka
  tercatat di log toko
- 3 spot dengan palet langit/air dan tabel ikan berbeda, terbuka bertahap
- Siklus hari dengan timer dan target nilai tangkapan
- Toko: jual tangkapan, 3 jalur upgrade × 4 tingkat (joran, umpan, senar)
- Log tangkapan harian, rekor hari terbaik, progres tersimpan (localStorage)
- Dunia **3D** Three.js (vendored offline): pemancing chibi bertopi caping
  di dermaga kayu, air transparan berombak dengan kilau matahari, ikan 3D
  prosedural bersisik, senar melengkung + pelampung beriak, tiga spot
  berpalet beda (kabut Danau Toba, senja Pantai Bali, kunang-kunang
  Sungai Kalimantan) — tanpa aset eksternal
- Efek suara synth WebAudio, jalan offline dari file statis

## Menjalankan

```sh
node serve.ts        # lalu buka http://localhost:8080
```

Atau buka `game/index.html` langsung di browser desktop.

Dibuat untuk [bounty game mancing](https://make.fun/bounty/best-fishing-game-20261213-1200)
di make.fun.
