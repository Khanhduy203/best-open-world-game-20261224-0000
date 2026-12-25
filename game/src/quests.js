// quests.js — the 5-step Lanternroad quest chain, timed delivery, toasts and popups (exports LR.quests).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};

  // Each step: tracker text, objective tile, and the dialogue shown on arrival.
  var STEPS = [
    {
      title: 'A Satchel for the Road',
      text: 'Meet Harbormaster Ines',
      target: { x: 19.2, y: 59.2 }, npc: 'ines',
      dialogue: 'Ines: "Courier! The Ember Isles go dark tonight unless the beacons burn. Take my satchel — first, flour-road to Miller Bram at the Old Windmill."'
    },
    {
      title: 'Flour Road to the Windmill',
      text: 'Deliver the letter to Miller Bram',
      target: { x: 18.6, y: 37.6 }, npc: 'bram',
      dialogue: 'Bram: "My sister\'s letter, at last! Take the Ember scooter keys, courier. You\'ll need speed — and Lantern Oil from Petra\'s Copper Mine."'
    },
    {
      title: 'Lantern Oil',
      text: 'Collect Lantern Oil at Copper Mine',
      target: { x: 57.6, y: 21.6 }, npc: 'petra',
      dialogue: 'Petra: "One barrel of Lantern Oil, fresh from the deep seams. Mind your fuel on the way back — pumps are marked on your minimap."'
    },
    {
      title: 'Rekindle the Beacons',
      text: 'Light the 6 Ember Beacons',
      target: null, npc: null, // target = nearest unlit beacon
      dialogue: 'The beacon roars awake, throwing a pillar of gold into the sky.'
    },
    {
      title: 'The First Lantern',
      text: 'Bring the flame to the Shrine',
      target: { x: 64.6, y: 41.6 }, npc: 'sora',
      dialogue: 'Sora: "Every road you rode tonight now glows. The Ember Isles remember their courier, Lanternroad."'
    }
  ];

  var quests = LR.quests = { STEPS: STEPS };

  quests.newState = function () {
    return {
      step: 0, beaconsLit: 0, shards: 0, letters: 0,
      hasSatchel: false, hasKeys: false, hasOil: false,
      dialogue: null, dialogueTimer: 0,
      toast: null, toastTimer: 0,
      popups: [],
      timed: { active: false, secondsLeft: 0, phase: 'idle' }, // idle | toPickup | delivering | done
      startedAt: 0, finished: false, winShown: false
    };
  };

  quests.current = function (state) {
    return state.step < STEPS.length ? STEPS[state.step] : null;
  };

  // Objective tile for route/minimap/compass; beacons step points at the nearest unlit one.
  quests.objective = function (state, player) {
    if (state.routeOverride) return state.routeOverride;
    if (state.timed.active) {
      return state.timed.phase === 'toPickup' ? { x: 36.5, y: 39.5 } : { x: 27, y: 19 };
    }
    var step = quests.current(state);
    if (!step) return null;
    if (step.target) return step.target;
    var best = null, bestD = Infinity;
    LR.world.beacons.forEach(function (b) {
      if (b.lit) return;
      var d = Math.hypot(b.x - player.x, b.y - player.y);
      if (d < bestD) { bestD = d; best = b; }
    });
    return best ? { x: best.x, y: best.y } : { x: 66, y: 40 };
  };

  quests.say = function (state, text, seconds) {
    state.dialogue = text;
    state.dialogueTimer = seconds || 7;
  };
  quests.toast = function (state, text) {
    state.toast = text;
    state.toastTimer = 4;
  };
  quests.popup = function (state, text, x, y) {
    state.popups.push({ text: text, x: x, y: y, life: 1.8, maxLife: 1.8 });
  };

  // Advance the chain when the player interacts (E) at the right place.
  // Returns true if something happened (so main can re-route + chime).
  quests.interact = function (state, player) {
    var step = quests.current(state);
    // Timed side delivery: postbox at Clocktower Plaza -> Ranger Lookout in 90s.
    if (!state.timed.active && state.timed.phase === 'idle' && state.step >= 1 &&
        Math.hypot(player.x - 36.5, player.y - 39.5) < 2.2) {
      state.timed.active = true; state.timed.phase = 'delivering'; state.timed.secondsLeft = 90;
      quests.say(state, 'Postbox: "URGENT parcel for the Ranger Lookout — 90 seconds, courier. The cyan route is live!"', 5);
      LR.audio.quest();
      return true;
    }
    if (state.timed.active && state.timed.phase === 'delivering' &&
        Math.hypot(player.x - 27, player.y - 19) < 2.6) {
      state.timed.active = false; state.timed.phase = 'done';
      state.shards += 3;
      quests.popup(state, '+3 Ember Shards', player.x, player.y);
      quests.say(state, 'Ranger: "Fastest legs on the Isles! Three Ember Shards for the rush job."', 6);
      LR.audio.quest();
      return true;
    }
    if (step && step.target && Math.hypot(player.x - step.target.x, player.y - step.target.y) <= 2.6) {
      quests.say(state, step.dialogue, 8);
      if (state.step === 0) { state.hasSatchel = true; }
      if (state.step === 1) {
        state.hasKeys = true;
        LR.vehicle.unlocked = true;
        quests.toast(state, 'Scooter keys received! Press F beside the Ember to ride.');
    }
    if (state.step === 2) { state.hasOil = true; }
    if (state.step === 4) { state.finished = true; state.winShown = true; }
    state.step = Math.min(STEPS.length, state.step + 1);
    LR.audio.quest();
    return true;
    }
    // Beacons can be lit during step 4 (index 3); early visits just get a hint.
    var nearBeacon = null;
    LR.world.beacons.forEach(function (b) {
      if (!b.lit && Math.hypot(player.x - b.x, player.y - b.y) < 2.4) nearBeacon = b;
    });
    if (nearBeacon) {
      if (state.step < 3) {
        quests.toast(state, nearBeacon.name + ' needs Lantern Oil first.');
        return true;
      }
      nearBeacon.lit = true;
      state.beaconsLit++;
      quests.popup(state, 'Beacon lit ' + state.beaconsLit + '/6', nearBeacon.x, nearBeacon.y);
      quests.say(state, STEPS[3].dialogue + ' (' + state.beaconsLit + '/6)', 5);
      LR.audio.beacon();
      if (state.beaconsLit >= 6 && state.step === 3) {
        state.step = 4;
        quests.toast(state, 'All beacons burn! Ride to the Shrine of the First Lantern.');
      }
      return true;
    }
    return false;
  };

  quests.update = function (state, dt, player) {
    if (state.dialogueTimer > 0) {
      state.dialogueTimer -= dt;
      if (state.dialogueTimer <= 0) state.dialogue = null;
    }
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) state.toast = null;
    }
    for (var i = state.popups.length - 1; i >= 0; i--) {
      state.popups[i].life -= dt;
      if (state.popups[i].life <= 0) state.popups.splice(i, 1);
    }
    if (state.timed.active) {
      state.timed.secondsLeft -= dt;
      if (state.timed.secondsLeft <= 0) {
        state.timed.active = false; state.timed.phase = 'idle';
        quests.toast(state, 'The urgent parcel went cold. Try again at the Clocktower postbox.');
        LR.audio.thud();
      }
    }
    // Collectibles: walk (or ride) over Ember Shards and Lost Letters.
    LR.world.shards.forEach(function (s) {
      if (!s.taken && Math.hypot(player.x - s.x, player.y - s.y) < 1.1) {
        s.taken = true; state.shards++;
        quests.popup(state, '+1 Ember Shard', s.x, s.y);
        LR.audio.chime();
      }
    });
    LR.world.letters.forEach(function (l) {
      if (!l.taken && Math.hypot(player.x - l.x, player.y - l.y) < 1.1) {
        l.taken = true; state.letters++;
        quests.popup(state, '+1 Lost Letter', l.x, l.y);
        LR.audio.chime();
      }
    });
  };
})();
