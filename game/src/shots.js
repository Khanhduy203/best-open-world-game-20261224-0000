// shots.js — deterministic ?shot=1..4 staging for screenshots (also keys 1-4 in game).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};

  function markExploredDisc(state, cx, cy, r) {
    for (var y = 0; y < LR.H; y++) {
      for (var x = 0; x < LR.W; x++) {
        if (Math.hypot(x - cx, y - cy) <= r) state.explored[y * LR.W + x] = 1;
      }
    }
  }

  function resetStage(state) {
    LR.world.beacons.forEach(function (b) { b.lit = false; });
    LR.world.shards.forEach(function (s) { s.taken = false; });
    LR.world.letters.forEach(function (l) { l.taken = false; });
    state.quest = LR.quests.newState();
    state.quest.routeOverride = null;
    state.wolves = null;
    state.balloon = null;
    state.bubble = null;
    state.mapOpen = false;
    state.prompt = null;
    state.zoneBanner = null;
    state.zoneBannerTimer = 0;
    state.showControls = false;
    state.explored = new Uint8Array(LR.W * LR.H);
    LR.vehicle.fuel = 100;
    LR.vehicle.mounted = false;
    LR.vehicle.speed = 0;
    LR.vehicle.dust.length = 0;
  }

  function placePlayer(state, x, y, dirX, dirY) {
    state.player.x = x; state.player.y = y;
    state.player.dirX = dirX; state.player.dirY = dirY;
    state.player.facing = (dirX - dirY) >= 0 ? 1 : -1;
    state.player.moving = false;
    state.clickTarget = null;
    state.pathQueue = [];
  }

  // applyShot(n, state) — pose the whole game for one marketing frame.
  // Returns the camera centre tile; main snaps the camera and re-routes after.
  function applyShot(n, state) {
    resetStage(state);
    var q = state.quest;
    if (n === 1) {
      // Harbor golden hour: Ines, the scooter, cyan route out toward the Great Bridge.
      LR.day.setTime(16, 40); LR.day.weather = 'clear';
      placePlayer(state, 19.0, 60.3, 0.7, -0.7);
      LR.life.pet.x = 17.9; LR.life.pet.y = 61.5; LR.life.pet.facing = 1;
      state.balloon = { x: 18.3, y: 54.7 };
      LR.vehicle.reset(20.6, 61.6);
      LR.vehicle.angle = 0.45;
      q.step = 0; q.shards = 2; q.letters = 1;
      q.routeOverride = { x: 42, y: 38 }; // Great Bridge
      LR.quests.say(q, LR.quests.STEPS[0].dialogue, 999);
      state.bubble = { x: 19.2, y: 59.2, text: 'Courier! Over here!' };
      state.prompt = 'E  Talk to Harbormaster Ines';
      state.zoneBanner = 'Harbor Town';
      state.zoneBannerTimer = 999;
      state.showControls = true;
      markExploredDisc(state, 20, 58, 13);
      markExploredDisc(state, 26, 50, 8);
      return { x: 16.4, y: 58.3, zoom: 1.16 };
    }
    if (n === 2) {
      // Parchment map over the live Old Town; route plotted to the Copper Mine.
      LR.day.setTime(10, 20); LR.day.weather = 'clear';
      placePlayer(state, 35.6, 39.6, 1, 0.2);
      LR.life.pet.x = 34.5; LR.life.pet.y = 40.6; LR.life.pet.facing = 1;
      state.balloon = { x: 30, y: 24 };
      LR.vehicle.reset(37.4, 40.6);
      LR.vehicle.angle = 0.4;
      LR.vehicle.fuel = 78;
      q.step = 2; q.hasSatchel = true; q.hasKeys = true;
      q.shards = 9; q.letters = 3; q.beaconsLit = 2;
      LR.world.beacons[0].lit = true;
      LR.world.beacons[1].lit = true;
      state.mapOpen = true;
      // Explored: harbor, farmlands, old town, whisperwood edge (~43%).
      markExploredDisc(state, 20, 58, 17);
      markExploredDisc(state, 19, 41, 15);
      markExploredDisc(state, 35, 38, 17);
      markExploredDisc(state, 38, 20, 14);
      markExploredDisc(state, 27, 30, 12);
      markExploredDisc(state, 46, 39, 10);
      return { x: 31.2, y: 31.2, zoom: 1.08 };
    }
    if (n === 3) {
      // Riding the Ember across the Great Bridge at rainy dusk, fuel at 62%.
      LR.day.setTime(18, 35); LR.day.weather = 'rain';
      placePlayer(state, 41.6, 38.4, 1, 0.12);
      state.player.moving = true;
      LR.life.pet.x = 40.2; LR.life.pet.y = 39.7; LR.life.pet.facing = 1;
      state.balloon = { x: 49.2, y: 34.0 };
      LR.vehicle.reset(41.6, 38.4);
      LR.vehicle.mounted = true;
      LR.vehicle.unlocked = true;
      LR.vehicle.speed = 7.2;
      LR.vehicle.fuel = 62;
      LR.vehicle.tileDirX = 1; LR.vehicle.tileDirY = 0.12;
      LR.vehicle.angle = Math.atan2(16 + 0.12 * 16, 32 - 0.12 * 32);
      q.step = 3; q.hasSatchel = true; q.hasKeys = true; q.hasOil = true;
      q.shards = 12; q.letters = 4; q.beaconsLit = 2;
      q.routeOverride = { x: 63, y: 37 }; // cyan ribbon crosses the bridge to the Shrine beacon
      LR.world.beacons[0].lit = true;
      LR.world.beacons[1].lit = true;
      // Deer on the far bank, watching the courier pass.
      LR.entities.animals[0].x = 42.8; LR.entities.animals[0].y = 43.2;
      LR.entities.animals[0].homeX = 42.8; LR.entities.animals[0].homeY = 43.2;
      LR.entities.animals[0].facing = 1; LR.entities.animals[0].pause = 99;
      LR.entities.animals[1].x = 50.6; LR.entities.animals[1].y = 32.4;
      LR.entities.animals[1].homeX = 50.6; LR.entities.animals[1].homeY = 32.4;
      LR.entities.animals[1].facing = -1; LR.entities.animals[1].pause = 99;
      // A dust trail already streaming behind the rear wheel.
      for (var i = 0; i < 16; i++) {
        LR.vehicle.dust.push({
          x: 41.6 - i * 0.42, y: 38.4 - i * 0.05 + (i % 3 - 1) * 0.22,
          life: 0.7 - i * 0.03, maxLife: 0.7, r: 6 + i * 1.5
        });
      }
      state.zoneBanner = null;
      state.zoneBannerTimer = 0;
      markExploredDisc(state, 20, 58, 14);
      markExploredDisc(state, 35, 38, 15);
      markExploredDisc(state, 46, 39, 12);
      return { x: 43.9, y: 37.3, zoom: 1.14 };
    }
    // Shot 4 — night at the Stone Circle, fourth beacon just lit.
    LR.day.setTime(21, 35); LR.day.weather = 'clear';
    placePlayer(state, 36.8, 19.4, 0.7, -0.7);
    LR.life.pet.x = 35.6; LR.life.pet.y = 20.7; LR.life.pet.facing = -1;
    state.balloon = { x: 30, y: 6 };
    LR.vehicle.reset(38.4, 20.9);
    LR.vehicle.angle = 2.6;
    LR.vehicle.fuel = 54;
    q.step = 3; q.hasSatchel = true; q.hasKeys = true; q.hasOil = true;
    q.shards = 17; q.letters = 5; q.beaconsLit = 4;
    LR.world.beacons[0].lit = true;
    LR.world.beacons[1].lit = true;
    LR.world.beacons[2].lit = true; // Stone Circle beacon, beam up
    LR.world.beacons[3].lit = true;
    LR.quests.popup(q, '+1 Ember Shard', 38.6, 18.2);
    q.popups[0].life = 999; q.popups[0].maxLife = 999;
    LR.quests.say(q, 'Wren: "Four beacons burn, courier. The wolves keep their distance from a lit lantern."', 999);
    state.wolves = [
      { x: 33.4, y: 11.2, facing: 1 }, { x: 45.6, y: 12.4, facing: -1 },
      { x: 32.2, y: 19.4, facing: 1 }
    ];
    state.zoneBanner = 'Whisperwood';
    state.zoneBannerTimer = 999;
    markExploredDisc(state, 20, 58, 14);
    markExploredDisc(state, 35, 38, 15);
    markExploredDisc(state, 38, 18, 14);
    markExploredDisc(state, 56, 20, 11);
    return { x: 37.8, y: 14.6, zoom: 1.16 };
  }

  LR.shots = { applyShot: applyShot };
})();
