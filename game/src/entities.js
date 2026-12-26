// entities.js — villagers, quest NPCs, animals, seagulls and character drawing (exports LR.entities).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};
  var rng = LR.mulberry32(777001);

  // Isometric projection: tile (x east, y south) -> world pixels.
  LR.iso = function (x, y) { return { x: (x - y) * (LR.TW / 2), y: (x + y) * (LR.TH / 2) }; };

  var TUNICS = ['#2E8B8B', '#C8553D', '#E9C46A', '#7DB35A', '#5B7DB1', '#B56576', '#F2E6C9', '#6D597A'];
  var SKIN = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC'];
  var HAIR = ['#3B2A20', '#6B4226', '#B07D4F', '#222222', '#8A8D93', '#C8553D'];

  // The five story NPCs the quest chain runs through.
  var questNpcs = [
    { id: 'ines', name: 'Harbormaster Ines', x: 19.2, y: 59.2, tunic: '#2E8B8B', hat: 'cap', marker: '!' },
    { id: 'bram', name: 'Miller Bram', x: 18.6, y: 37.6, tunic: '#E9C46A', hat: 'straw', marker: '?' },
    { id: 'petra', name: 'Foreman Petra', x: 57.6, y: 21.6, tunic: '#C8553D', hat: 'cap', marker: '!' },
    { id: 'wren', name: 'Beacon Keeper Wren', x: 39.6, y: 16.6, tunic: '#6D597A', hat: 'hood', marker: '!' },
    { id: 'sora', name: 'Shrine Keeper Sora', x: 64.6, y: 41.6, tunic: '#F2E6C9', hat: 'hood', marker: '?' }
  ];
  questNpcs.forEach(function (n, i) {
    n.homeX = n.x; n.homeY = n.y; n.phase = i * 1.7; n.facing = 1; n.moving = false;
    n.skin = SKIN[i % SKIN.length]; n.hair = HAIR[i % HAIR.length]; n.quest = true;
  });

  // Sixteen villagers wandering waypoint loops around their home cluster.
  var clusters = [
    { x: 20, y: 58 }, { x: 35, y: 38 }, { x: 19, y: 41 }, { x: 62, y: 44 }, { x: 38, y: 18 }
  ];
  var villagers = [];
  for (var i = 0; i < 16; i++) {
    var c = clusters[i % clusters.length];
    var v = {
      id: 'villager' + i, name: 'Villager',
      x: c.x + (rng() * 6 - 3), y: c.y + (rng() * 6 - 3),
      homeX: c.x, homeY: c.y, tx: c.x, ty: c.y,
      tunic: TUNICS[(rng() * TUNICS.length) | 0],
      skin: SKIN[(rng() * SKIN.length) | 0], hair: HAIR[(rng() * HAIR.length) | 0],
      hat: rng() > 0.6 ? 'straw' : (rng() > 0.5 ? 'cap' : 'none'),
      phase: rng() * 6.28, facing: 1, moving: false, pause: rng() * 3, speed: 1.1 + rng() * 0.7
    };
    villagers.push(v);
  }

  // Deer by the river, sheep in the Farmlands, goats on Frostpeak.
  var animals = [];
  var animalSpots = [
    ['deer', 45, 33], ['deer', 47, 31], ['deer', 36, 22], ['deer', 30, 27],
    ['sheep', 15, 46], ['sheep', 16.5, 47], ['sheep', 22, 45], ['sheep', 14, 35],
    ['goat', 58, 14], ['goat', 60, 24], ['goat', 55, 17]
  ];
  animalSpots.forEach(function (s, i) {
    animals.push({
      kind: s[0], x: s[1], y: s[2], homeX: s[1], homeY: s[2], tx: s[1], ty: s[2],
      phase: i * 2.3, facing: i % 2 ? 1 : -1, moving: false, pause: rng() * 4
    });
  });

  // Seagulls circling the harbor and lighthouse.
  var gulls = [];
  for (var g = 0; g < 9; g++) {
    gulls.push({
      cx: 15 + rng() * 8, cy: 60 + rng() * 6, r: 2.5 + rng() * 4,
      speed: 0.25 + rng() * 0.3, phase: rng() * 6.28, height: 70 + rng() * 60
    });
  }

  function wander(e, dt, radius, speed) {
    if (e.pause > 0) { e.pause -= dt; e.moving = false; return; }
    var dx = e.tx - e.x, dy = e.ty - e.y;
    var dist = Math.hypot(dx, dy);
    if (dist < 0.25) {
      e.tx = e.homeX + (rng() * 2 - 1) * radius;
      e.ty = e.homeY + (rng() * 2 - 1) * radius;
      if (LR.world.isWater(e.tx, e.ty) || LR.world.isBlocked(e.tx, e.ty)) { e.tx = e.homeX; e.ty = e.homeY; }
      e.pause = 1 + rng() * 3.5;
      e.moving = false;
      return;
    }
    var step = Math.min(dist, speed * dt);
    var nx = e.x + (dx / dist) * step, ny = e.y + (dy / dist) * step;
    if (!LR.world.isBlocked(nx, ny)) { e.x = nx; e.y = ny; }
    else { e.pause = 0.5; e.tx = e.homeX; e.ty = e.homeY; }
    e.facing = (dx - dy) >= 0 ? 1 : -1;
    e.moving = true;
    e.phase += dt * 9;
  }

  function update(dt) {
    villagers.forEach(function (v) { wander(v, dt, 5, v.speed); });
    animals.forEach(function (a) { wander(a, dt, 3.5, a.kind === 'deer' ? 1.5 : 0.8); });
    questNpcs.forEach(function (n) { n.phase += dt * 2; });
  }

  // Draw a little iso character standing at screen point (sx, sy) = feet.
  // opts: tunic, skin, hair, hat, facing, moving, phase, scarf, lantern, satchel, scale
  function drawPerson(ctx, sx, sy, opts) {
    var s = opts.scale || 1;
    var bob = opts.moving ? Math.abs(Math.sin(opts.phase)) * 3 * s : Math.sin(opts.phase) * 0.8 * s;
    var legSwing = opts.moving ? Math.sin(opts.phase) * 6 * s : 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale((opts.facing || 1) * s, s);
    // shadow
    ctx.fillStyle = 'rgba(20,33,61,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1, 13, 5, 0, 0, 6.29); ctx.fill();
    // legs
    ctx.strokeStyle = '#3D405B'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, -14 - bob); ctx.lineTo(-3 + legSwing, -1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -14 - bob); ctx.lineTo(3 - legSwing, -1); ctx.stroke();
    // boots
    ctx.fillStyle = '#5C3D2E';
    ctx.fillRect(-6 + legSwing, -3, 7, 3.5); ctx.fillRect(0 - legSwing, -3, 7, 3.5);
    // tunic body
    ctx.fillStyle = opts.tunic;
    ctx.beginPath();
    ctx.moveTo(-8, -14 - bob); ctx.lineTo(-6.5, -32 - bob); ctx.lineTo(6.5, -32 - bob); ctx.lineTo(8, -14 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,33,61,0.25)'; ctx.fillRect(-7.4, -20 - bob, 14.8, 3); // belt
    // arms
    ctx.strokeStyle = opts.tunic; ctx.lineWidth = 5;
    var armSwing = opts.moving ? Math.sin(opts.phase) * 5 : 1.5;
    ctx.beginPath(); ctx.moveTo(-6, -30 - bob); ctx.lineTo(-10, -18 - bob + armSwing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -30 - bob); ctx.lineTo(10, -18 - bob - armSwing); ctx.stroke();
    // satchel (oversized on the hero so the courier reads at a glance)
    if (opts.satchel) {
      var sw2 = opts.hero ? 13 : 9, sh2 = opts.hero ? 14 : 10;
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(-8 - sw2, -26 - bob, sw2, sh2);
      ctx.fillStyle = '#6E4A2F'; ctx.fillRect(-8 - sw2, -26 - bob, sw2, 4.5);
      ctx.fillStyle = '#FFF8E6'; ctx.fillRect(-6 - sw2, -20 - bob, 7, 5);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-11, -21 - bob, 3.4, 3.4);
    }
    // head
    ctx.fillStyle = opts.skin || '#F1C27D';
    ctx.beginPath(); ctx.arc(0, -39 - bob, 7.5, 0, 6.29); ctx.fill();
    // hair / hat
    if (opts.hat === 'straw') {
      ctx.fillStyle = '#E9C46A';
      ctx.beginPath(); ctx.ellipse(0, -44 - bob, 11, 3.6, 0, 0, 6.29); ctx.fill();
      ctx.fillRect(-6, -50 - bob, 12, 6);
    } else if (opts.hat === 'cap') {
      ctx.fillStyle = '#14213D';
      ctx.beginPath(); ctx.arc(0, -41 - bob, 7.6, Math.PI, 0); ctx.fill();
      ctx.fillRect(2, -43 - bob, 9, 3);
    } else if (opts.hat === 'hood') {
      ctx.strokeStyle = opts.tunic; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -39 - bob, 8.6, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    } else {
      ctx.fillStyle = opts.hair || '#3B2A20';
      ctx.beginPath(); ctx.arc(0, -41.5 - bob, 7.4, Math.PI, 0); ctx.fill();
    }
    // eyes
    ctx.fillStyle = '#14213D';
    ctx.fillRect(2.5, -40 - bob, 1.8, 2.4); ctx.fillRect(-4.5, -40 - bob, 1.8, 2.4);
    // courier scarf (the player's signature): long, bright, always flowing
    if (opts.scarf) {
      var flap = Math.sin(opts.phase * 1.6) * 3.2;
      var tail = opts.hero ? 26 : 15;
      ctx.fillStyle = '#B02A2A';
      ctx.beginPath();
      ctx.moveTo(-6, -30 - bob);
      ctx.quadraticCurveTo(-tail, -28 - bob + flap, -tail - 4, -19 - bob + flap);
      ctx.lineTo(-tail + 3, -15 - bob + flap);
      ctx.quadraticCurveTo(-14, -20 - bob, -5, -24 - bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E23B3B';
      ctx.fillRect(-8, -35.5 - bob, 16, 6.5);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-8, -30.5 - bob, 16, 1.8);
    }
    // lantern held high on a short pole (hero) or on the back
    if (opts.lantern) {
      var lx = opts.hero ? 13 : -15, ly = opts.hero ? -46 : -30;
      if (opts.hero) {
        ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(8, -26 - bob); ctx.lineTo(lx + 3, ly + 2 - bob); ctx.stroke();
      }
      var lw = opts.hero ? 11 : 7, lh = opts.hero ? 15 : 10;
      ctx.fillStyle = '#14213D'; ctx.fillRect(lx, ly - bob, lw, lh);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(lx + 1.8, ly + 1.8 - bob, lw - 3.6, lh - 3.6);
      ctx.fillStyle = '#FFF3C4'; ctx.fillRect(lx + lw / 2 - 1.6, ly + 3.4 - bob, 3.2, lh - 6.8);
      ctx.fillStyle = '#C8553D';
      ctx.beginPath();
      ctx.moveTo(lx - 2, ly - bob); ctx.lineTo(lx + lw + 2, ly - bob);
      ctx.lineTo(lx + lw / 2, ly - 5 - bob); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawAnimal(ctx, sx, sy, a) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(a.facing, 1);
    ctx.fillStyle = 'rgba(20,33,61,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 1, 15, 5, 0, 0, 6.29); ctx.fill();
    var bob = a.moving ? Math.abs(Math.sin(a.phase)) * 2 : 0;
    var graze = !a.moving && Math.sin(a.phase * 0.4) > 0.2;
    if (a.kind === 'sheep') {
      ctx.strokeStyle = '#3D405B'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(-7, 0); ctx.moveTo(7, -8); ctx.lineTo(7, 0); ctx.stroke();
      ctx.fillStyle = '#F6ECD4';
      for (var i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-11 + i * 3.6, -15 - bob + (i % 2) * 3, 6.5, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = '#3D405B';
      ctx.beginPath(); ctx.ellipse(15, graze ? -8 : -15 - bob, 5, 4, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(16.5, (graze ? -10 : -17 - bob), 1.8, 1.8);
    } else {
      var body = a.kind === 'deer' ? '#B07D4F' : '#D8CFC0';
      ctx.strokeStyle = body; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      var sw = a.moving ? Math.sin(a.phase) * 4 : 0;
      ctx.beginPath();
      ctx.moveTo(-9, -12); ctx.lineTo(-9 + sw, 0); ctx.moveTo(-5, -12); ctx.lineTo(-5 - sw, 0);
      ctx.moveTo(8, -12); ctx.lineTo(8 - sw, 0); ctx.moveTo(11, -12); ctx.lineTo(11 + sw, 0);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, -17 - bob, 15, 8, 0, 0, 6.29); ctx.fill();
      if (a.kind === 'deer') {
        ctx.fillStyle = '#F6ECD4';
        ctx.beginPath(); ctx.arc(-6, -19 - bob, 2.2, 0, 6.29); ctx.arc(1, -15 - bob, 2, 0, 6.29); ctx.fill();
      }
      // neck + head
      var hy = graze ? -12 : -27 - bob;
      ctx.strokeStyle = body; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(12, -20 - bob); ctx.lineTo(18, hy + 4); ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(20, hy, 6, 4, 0.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#14213D'; ctx.fillRect(21, hy - 2, 2, 2);
      if (a.kind === 'deer') {
        ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(17, hy - 3); ctx.lineTo(13, hy - 13); ctx.moveTo(15, hy - 8); ctx.lineTo(10, hy - 11);
        ctx.moveTo(19, hy - 3); ctx.lineTo(18, hy - 14); ctx.moveTo(18.5, hy - 9); ctx.lineTo(14, hy - 13);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#8A8D93'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(16, hy - 4, 4.5, Math.PI * 0.7, Math.PI * 1.7); ctx.stroke();
        ctx.fillStyle = '#8A8D93'; ctx.fillRect(22, hy + 2, 3, 5); // beard
      }
      ctx.fillStyle = '#F6ECD4';
      ctx.beginPath(); ctx.ellipse(-15, -20 - bob, 3.5, 4.5, 0.5, 0, 6.29); ctx.fill(); // tail
    }
    ctx.restore();
  }

  // A gull is two flapping arcs; pos already includes its circling offset.
  function drawGull(ctx, sx, sy, phase) {
    var flap = Math.sin(phase) * 7;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, flap); ctx.quadraticCurveTo(-6, -4, 0, 0);
    ctx.quadraticCurveTo(6, -4, 13, flap);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(0, 1, 5, 2.6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#FFC857'; ctx.fillRect(4.5, -0.5, 4, 1.8);
    ctx.restore();
  }

  LR.entities = {
    questNpcs: questNpcs, villagers: villagers, animals: animals, gulls: gulls,
    update: update, drawPerson: drawPerson, drawAnimal: drawAnimal, drawGull: drawGull
  };
})();
