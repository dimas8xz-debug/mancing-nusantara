// Panggung screenshot deterministik (?shot=start|play|catch|end&seed=1):
// keadaan game diatur persis supaya tiap screenshot menunjukkan bagian
// terpentingnya — menu, ikan di ujung senar, kartu tangkapan, toko+log.

import { SPOTS, speciesById } from './config.js';

function stageCatch(game, id, kg, sold = false) {
  const species = speciesById(id);
  const value = Math.max(5, Math.round(species.base * kg * (1 + species.rarity * 0.25)));
  const entry = { species, kg, value, sold };
  game.dayCatches.push(entry);
  return entry;
}

function stageDay(game) {
  game.coins = 735;
  game.day = 2;
  game.timeLeft = 96;
  game.upgrades = { rod: 1, bait: 1, line: 0 };
  game.unlocked = ['toba', 'bali'];
  game.bestDay = 812;
  game.collection = { rare: ['dewa', 'napoleon'], secret: [] };
}

export function applyShot(game, name) {
  game.t = 4.2;
  if (name === 'start') {
    stageDay(game);
    game.spot = SPOTS[1]; // Pantai Bali senja untuk sampul
    game.spawnAmbient();
    game.phase = 'menu';
  } else if (name === 'play') {
    stageDay(game);
    game.spot = SPOTS[1];
    game.spawnAmbient();
    stageCatch(game, 'kakap', 2.35);
    stageCatch(game, 'nila', 0.92);
    stageCatch(game, 'kerapu', 3.1);
    game.phase = 'reeling';
    game.hooked = { species: speciesById('tuna'), kg: 5.6, value: 434 };
    game.fishDist = 0.52;
    game.tension = 57;
    game.struggling = false;
    game.bobber.active = true;
    game.splash(735, 456, 22, '#ffffff');
  } else if (name === 'catch') {
    stageDay(game);
    game.spot = SPOTS[0];
    game.spawnAmbient();
    stageCatch(game, 'mas', 1.6);
    stageCatch(game, 'gurame', 2.4);
    game.lastCatch = stageCatch(game, 'dewa', 4.6);
    game.phase = 'caught';
    game.phaseT = 0.9;
    game.confetti(640, 290, 46);
  } else if (name === 'secret') {
    // Panggung cek visual ikan Secret saja (bukan screenshot bounty).
    stageDay(game);
    game.spot = SPOTS[0];
    game.spawnAmbient();
    game.phase = 'reeling';
    game.hooked = { species: speciesById('raja-toba'), kg: 14.2, value: 6248 };
    game.fishDist = 0.45;
    game.tension = 64;
    game.bobber.active = true;
  } else if (name === 'end') {
    stageDay(game);
    game.spot = SPOTS[1];
    game.spawnAmbient();
    stageCatch(game, 'kakap', 2.35);
    stageCatch(game, 'tuna', 5.6);
    stageCatch(game, 'kerapu', 3.1);
    stageCatch(game, 'nila', 0.92);
    stageCatch(game, 'napoleon', 9.8);
    stageCatch(game, 'hiu', 9.4);
    game.phase = 'idle';
    game.overlay = 'shop';
  }
}
