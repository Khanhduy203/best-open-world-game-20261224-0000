// life.js — the living isle layer: sailboats, hot-air balloon, market stalls,
// string lights, pet fox and proper grey wolves (exports LR.life).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};

  // Sailboats on fixed lanes: harbor sea, the river under the Great Bridge,
  // and the south shallows. They bob, heel and trail a foam wake.
  var boats = [
    { x: 11.5, y: 63.5, dir: 1, speed: 0.55, range: 3.2, phase: 0.4, sail: '#FFF8E6', stripe: '#C8553D' },
    { x: 45.2, y: 35.4, dir: -1, speed: 0.4, range: 1.6, phase: 2.1, sail: '#F6ECD4', stripe: '#2E8B8B' },
    { x: 24.5, y: 69.5, dir: 1, speed: 0.45, range: 4.0, phase: 4.0, sail: '#FFF8E6', stripe: '#E9C46A' },
    { x: 70.5, y: 33.5, dir: -1, speed: 0.5, range: 3.0, phase: 1.2, sail: '#F6ECD4', stripe: '#5B7DB1' }
  ];
  boats.forEach(function (b) { b.homeX = b.x; b.homeY = b.y; });

  // Market stalls: striped awnings, crates of goods, barrels. Harbor + Old Town.
  var stalls = [
    { x: 21.6, y: 57.2, awning: '#C8553D', goods: ['#FF8FAB', '#FFC857', '#7DB35A'] },
    { x: 23.4, y: 58.6, awning: '#2E8B8B', goods: ['#E9C46A', '#C77DFF', '#FF8FAB'] },
    { x: 20.4, y: 55.4, awning: '#E9C46A', goods: ['#7DB35A', '#C8553D', '#FFF8E6'] },
    { x: 33.2, y: 40.4, awning: '#B56576', goods: ['#FFC857', '#2E8B8B', '#FF8FAB'] },
    { x: 37.8, y: 35.2, awning: '#5B7DB1', goods: ['#E9C46A', '#7DB35A', '#C8553D'] },
    { x: 63.2, y: 44.6, awning: '#C8553D', goods: ['#FFC857', '#E9C46A', '#2E8B8B'] }
  ];

  // String-light swags between poles over the harbor lane and plaza.
  var swags = [
    [[19.4, 57.4], [22.6, 56.2]], [[22.6, 56.2], [25.2, 57.8]],
    [[19.8, 60.6], [22.8, 59.6]], [[33.6, 38.8], [36.8, 37.6]],
    [[36.8, 37.6], [39.4, 39.0]]
  ];

  // The courier's pet fox: trails the player, sits when they stop.
  var pet = { x: 17.4, y: 61.6, facing: 1, phase: 0, moving: false };

  function update(dt, state) {
    boats.forEach(function (b) {
      b.phase += dt * b.speed;
      b.x = b.homeX + Math.sin(b.phase) * b.range * b.dir;
      b.y = b.homeY + Math.cos(b.phase * 0.7) * b.range * 0.35;
    });
    var p = state.player;
    var tx = p.x - p.dirX * 1.15 - p.dirY * 0.55;
    var ty = p.y - p.dirY * 1.15 + p.dirX * 0.55;
    var dx = tx - pet.x, dy = ty - pet.y;
    var dist = Math.hypot(dx, dy);
    if (dist > 6) { pet.x = tx; pet.y = ty; pet.moving = false; }
    else if (dist > 0.18) {
      var step = Math.min(dist, dt * (dist > 2.2 ? 7.5 : 4.2));
      pet.x += (dx / dist) * step; pet.y += (dy / dist) * step;
      pet.facing = (dx - dy) >= 0 ? 1 : -1;
      pet.moving = true; pet.phase += dt * 13;
    } else pet.moving = false;
  }

  function drawBoat(ctx, sx, sy, boat, time) {
    var bob = Math.sin(time * 1.7 + boat.phase * 3) * 3;
    var heel = Math.sin(time * 1.1 + boat.phase * 2) * 0.045;
    ctx.save(); ctx.translate(sx, sy + bob); ctx.rotate(heel);
    ctx.scale(boat.dir, 1);
    // wake
    ctx.strokeStyle = 'rgba(233,251,255,0.65)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (var w = 0; w < 3; w++) {
      ctx.beginPath();
      ctx.moveTo(-26 - w * 16, 8 + w * 3);
      ctx.quadraticCurveTo(-40 - w * 16, 4 + w * 3, -54 - w * 16, 9 + w * 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,33,61,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 10, 38, 9, 0, 0, 6.29); ctx.fill();
    // hull
    ctx.fillStyle = '#8A5A33';
    ctx.beginPath();
    ctx.moveTo(-36, -4); ctx.lineTo(38, -4); ctx.lineTo(27, 11); ctx.lineTo(-24, 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = boat.stripe; ctx.fillRect(-36, -8, 74, 5);
    ctx.fillStyle = '#5C3D2E'; ctx.fillRect(-30, -12, 60, 5);
    // mast + striped sail
    ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -78); ctx.stroke();
    var billow = 7 + Math.sin(time * 2 + boat.phase) * 2.5;
    ctx.fillStyle = boat.sail;
    ctx.beginPath();
    ctx.moveTo(2, -76);
    ctx.quadraticCurveTo(30 + billow, -48, 30, -14);
    ctx.lineTo(2, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = boat.stripe;
    ctx.beginPath();
    ctx.moveTo(2, -58); ctx.quadraticCurveTo(24 + billow, -46, 28, -34);
    ctx.lineTo(2, -34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(246,236,212,0.92)';
    ctx.beginPath();
    ctx.moveTo(-2, -72); ctx.quadraticCurveTo(-24 - billow * 0.6, -44, -26, -14);
    ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
    // pennant + stern lantern
    ctx.fillStyle = '#D64545';
    var wave = Math.sin(time * 5 + boat.phase) * 2.4;
    ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(17, -74 + wave); ctx.lineTo(0, -69); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14213D'; ctx.fillRect(-38, -24, 8, 11);
    ctx.fillStyle = '#FFC857'; ctx.fillRect(-36.4, -22.4, 4.8, 7.6);
    ctx.restore();
  }

  function drawStall(ctx, sx, sy, stall, time) {
    ctx.save(); ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(20,33,61,0.26)';
    ctx.beginPath(); ctx.ellipse(0, 3, 42, 13, 0, 0, 6.29); ctx.fill();
    // counter + posts
    ctx.fillStyle = '#8A5A33'; ctx.fillRect(-34, -24, 68, 24);
    ctx.fillStyle = '#6E4A2F'; ctx.fillRect(-34, -24, 68, 7);
    ctx.fillStyle = '#5C3D2E';
    ctx.fillRect(-36, -62, 5, 62); ctx.fillRect(31, -62, 5, 62);
    // goods: three heaped crates
    for (var c = 0; c < 3; c++) {
      var cx = -22 + c * 22;
      ctx.fillStyle = '#A9713F'; ctx.fillRect(cx - 10, -38, 20, 14);
      ctx.strokeStyle = 'rgba(92,61,46,0.8)'; ctx.lineWidth = 1.6; ctx.strokeRect(cx - 10, -38, 20, 14);
      ctx.fillStyle = stall.goods[c];
      for (var g = 0; g < 5; g++) {
        ctx.beginPath();
        ctx.arc(cx - 6 + (g % 3) * 6, -40 - ((g / 3) | 0) * 6, 4.2, 0, 6.29); ctx.fill();
      }
    }
    // striped awning with scalloped edge
    for (var s = 0; s < 6; s++) {
      ctx.fillStyle = s % 2 === 0 ? stall.awning : '#FFF8E6';
      ctx.beginPath();
      var ax = -42 + s * 14;
      ctx.moveTo(ax, -58); ctx.lineTo(ax + 7, -76); ctx.lineTo(ax + 21, -76); ctx.lineTo(ax + 14, -58);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(ax + 7, -58, 7, 0, Math.PI); ctx.fill();
    }
    // hanging lanterns under the awning
    [-24, 0, 24].forEach(function (lx, li) {
      var sway = Math.sin(time * 2.2 + li * 2 + stall.x) * 2;
      ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(lx, -56); ctx.lineTo(lx + sway, -46); ctx.stroke();
      ctx.fillStyle = '#FFC857';
      ctx.beginPath(); ctx.ellipse(lx + sway, -41, 5.5, 7, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath(); ctx.ellipse(lx + sway, -41, 2.6, 4, 0, 0, 6.29); ctx.fill();
    });
    // barrels beside the stall
    ctx.fillStyle = '#7A5230';
    ctx.beginPath(); ctx.ellipse(44, -8, 9, 12, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(44, -13, 9, 3.4, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(44, -4, 9, 3.4, 0, 0, 6.29); ctx.stroke();
    ctx.restore();
  }

  function drawSwags(ctx, time) {
    swags.forEach(function (swag, si) {
      var a = LR.iso(swag[0][0], swag[0][1]);
      var b = LR.iso(swag[1][0], swag[1][1]);
      var topY = -74;
      ctx.strokeStyle = 'rgba(20,33,61,0.55)'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + topY);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + topY + 30, b.x, b.y + topY);
      ctx.stroke();
      var cols = ['#FFC857', '#FF8FAB', '#3DF5FF', '#E9C46A', '#7DB35A'];
      for (var i = 1; i < 9; i++) {
        var t = i / 9;
        var x = a.x + (b.x - a.x) * t;
        var y = a.y + (b.y - a.y) * t + topY + Math.sin(t * Math.PI) * 26;
        var tw = 0.65 + 0.35 * Math.sin(time * 3.4 + si * 5 + i * 1.7);
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = tw;
        ctx.beginPath(); ctx.arc(x, y + 5, 3.6, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 1;
      }
      [a, b].forEach(function (p) {
        ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + topY); ctx.stroke();
        ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(p.x, p.y + topY - 3, 3.4, 0, 6.29); ctx.fill();
      });
    });
  }

  // Hot-air balloon drifting over the isle; staged shots pin it via state.balloon.
  function balloonTile(state, time) {
    if (state.balloon) return state.balloon;
    return {
      x: 40 + Math.sin(time * 0.021) * 24,
      y: 40 + Math.cos(time * 0.017) * 22
    };
  }
  function drawBalloon(ctx, view, state) {
    var tile = balloonTile(state, view.time);
    var p = LR.iso(tile.x, tile.y);
    var bob = Math.sin(view.time * 0.8) * 7;
    var x = p.x, y = p.y - 215 + (tile.alt || 0) + bob;
    // ground shadow so it reads as flying, not pasted on
    ctx.fillStyle = 'rgba(20,33,61,0.20)';
    ctx.beginPath(); ctx.ellipse(p.x + 26, p.y + 8, 34, 11, 0, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(x, y);
    var stripes = ['#C8553D', '#FFF8E6', '#2E8B8B', '#FFF8E6', '#E9C46A', '#FFF8E6'];
    for (var s = 0; s < stripes.length; s++) {
      ctx.fillStyle = stripes[s];
      ctx.beginPath();
      var x0 = -46 + s * (92 / stripes.length), x1 = x0 + 92 / stripes.length;
      ctx.moveTo(x0 * 0.32, 34);
      ctx.quadraticCurveTo(x0 * 1.18, -6, x0 * 0.72, -44);
      ctx.quadraticCurveTo((x0 + x1) / 2 * 0.72, -54, x1 * 0.72, -44);
      ctx.quadraticCurveTo(x1 * 1.18, -6, x1 * 0.32, 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(92,61,46,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 34, 17, 5.5, 0, 0, 6.29); ctx.stroke();
    // burner flame + rigging + basket with a tiny pilot
    var flick = Math.sin(view.time * 11) * 2;
    ctx.fillStyle = '#FFC857';
    ctx.beginPath(); ctx.moveTo(-5, 48); ctx.lineTo(0, 34 - flick); ctx.lineTo(5, 48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 36); ctx.lineTo(-11, 54); ctx.moveTo(14, 36); ctx.lineTo(11, 54);
    ctx.stroke();
    ctx.fillStyle = '#8A5A33'; ctx.fillRect(-13, 54, 26, 18);
    ctx.strokeStyle = 'rgba(92,61,46,0.85)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(-13, 54, 26, 18);
    ctx.beginPath(); ctx.moveTo(-13, 60); ctx.lineTo(13, 60); ctx.moveTo(-13, 66); ctx.lineTo(13, 66); ctx.stroke();
    ctx.fillStyle = '#F1C27D'; ctx.beginPath(); ctx.arc(0, 50, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14213D'; ctx.beginPath(); ctx.arc(0, 47.5, 6.2, Math.PI, 0); ctx.fill();
    // banner trailing from the basket
    var wave = Math.sin(view.time * 2.6) * 4;
    ctx.fillStyle = '#14213D';
    ctx.beginPath();
    ctx.moveTo(-12, 72); ctx.quadraticCurveTo(-46, 80 + wave, -78, 74 + wave);
    ctx.lineTo(-74, 92 + wave); ctx.quadraticCurveTo(-42, 96 + wave, -12, 86);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#FFC857';
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('EMBER ISLES', -44, 87 + wave * 0.7);
    ctx.restore();
  }

  function drawPet(ctx, sx, sy, time) {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(pet.facing, 1);
    ctx.fillStyle = 'rgba(20,33,61,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1, 15, 5, 0, 0, 6.29); ctx.fill();
    var bob = pet.moving ? Math.abs(Math.sin(pet.phase)) * 2.6 : Math.sin(time * 2.4) * 0.7;
    var wag = Math.sin(time * (pet.moving ? 10 : 5)) * 5;
    // bushy tail with white tip
    ctx.strokeStyle = '#D96C33'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, -13 - bob);
    ctx.quadraticCurveTo(-24, -18 - bob + wag * 0.4, -27, -8 - bob + wag);
    ctx.stroke();
    ctx.strokeStyle = '#FFF8E6'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-25, -10 - bob + wag * 0.8); ctx.lineTo(-27, -8 - bob + wag); ctx.stroke();
    // legs
    ctx.strokeStyle = '#B3541E'; ctx.lineWidth = 4;
    var sw = pet.moving ? Math.sin(pet.phase) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(-9, -9); ctx.lineTo(-9 + sw, 0); ctx.moveTo(-5, -9); ctx.lineTo(-5 - sw, 0);
    ctx.moveTo(8, -9); ctx.lineTo(8 - sw, 0); ctx.moveTo(12, -9); ctx.lineTo(12 + sw, 0);
    ctx.stroke();
    // body + white chest
    ctx.fillStyle = '#E87E3D';
    ctx.beginPath(); ctx.ellipse(0, -14 - bob, 16, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#FFF3E0';
    ctx.beginPath(); ctx.ellipse(10, -12 - bob, 7, 6.5, 0, 0, 6.29); ctx.fill();
    // head: pointed ears, white muzzle, black nose
    ctx.fillStyle = '#E87E3D';
    ctx.beginPath(); ctx.ellipse(17, -22 - bob, 8.5, 7, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -27 - bob); ctx.lineTo(12, -37 - bob); ctx.lineTo(16, -29 - bob);
    ctx.moveTo(18, -29 - bob); ctx.lineTo(21, -38 - bob); ctx.lineTo(24, -28 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7A3B14';
    ctx.beginPath();
    ctx.moveTo(12.6, -30 - bob); ctx.lineTo(13, -34.5 - bob); ctx.lineTo(15, -30.5 - bob);
    ctx.moveTo(19.6, -31 - bob); ctx.lineTo(21, -35.5 - bob); ctx.lineTo(22.6, -30.5 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFF3E0';
    ctx.beginPath(); ctx.ellipse(23, -19 - bob, 6, 4, 0.25, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14213D';
    ctx.beginPath(); ctx.arc(28, -20.5 - bob, 2.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(19, -24 - bob, 1.9, 0, 6.29); ctx.fill();
    // matching red scarf
    ctx.fillStyle = '#D64545';
    ctx.fillRect(9, -19 - bob, 9, 4.6);
    var flap = Math.sin(time * 6) * 2;
    ctx.beginPath();
    ctx.moveTo(10, -15 - bob); ctx.lineTo(2, -10 - bob + flap); ctx.lineTo(4, -6 - bob + flap);
    ctx.lineTo(11, -11 - bob); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // A proper grey wolf: layered fur, white chest, bushy tail, amber eyes.
  function drawWolf(ctx, sx, sy, wolf, time, index) {
    var facing = wolf.facing || 1;
    var breathe = Math.sin(time * 1.8 + index * 2.2) * 1.1;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(facing, 1);
    ctx.fillStyle = 'rgba(8,12,28,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 2, 30, 8, 0, 0, 6.29); ctx.fill();
    // tail, low and bushy
    ctx.strokeStyle = '#4A5266'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, -22 + breathe);
    ctx.quadraticCurveTo(-40, -16 + breathe, -44, -4);
    ctx.stroke();
    ctx.strokeStyle = '#39415A'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-38, -12 + breathe); ctx.lineTo(-44, -4); ctx.stroke();
    // legs with pale paws
    ctx.strokeStyle = '#454E63'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-18, -14); ctx.lineTo(-19, 0); ctx.moveTo(-11, -14); ctx.lineTo(-10, 0);
    ctx.moveTo(15, -14); ctx.lineTo(16, 0); ctx.moveTo(22, -14); ctx.lineTo(21, 0);
    ctx.stroke();
    ctx.fillStyle = '#C9D2DE';
    [[-22, -3], [-13, -3], [13, -3], [18, -3]].forEach(function (paw) {
      ctx.fillRect(paw[0], paw[1], 7, 3.4);
    });
    // body: dark saddle over grey flank, white chest ruff
    ctx.fillStyle = '#5B6579';
    ctx.beginPath(); ctx.ellipse(0, -24 + breathe, 29, 14.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#39415A';
    ctx.beginPath(); ctx.ellipse(-3, -31 + breathe, 26, 9.5, -0.06, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#C9D2DE';
    ctx.beginPath(); ctx.ellipse(22, -22 + breathe, 5, 6.5, 0.35, 0, 6.29); ctx.fill();
    // hackle spikes along the neck
    ctx.fillStyle = '#39415A';
    for (var h = 0; h < 4; h++) {
      var hx = 8 + h * 6;
      ctx.beginPath();
      ctx.moveTo(hx, -36 + breathe); ctx.lineTo(hx + 3, -44 + breathe); ctx.lineTo(hx + 6, -35 + breathe);
      ctx.closePath(); ctx.fill();
    }
    // head: broad skull, pointed ears, long muzzle
    ctx.fillStyle = '#5B6579';
    ctx.beginPath(); ctx.ellipse(31, -34 + breathe, 12.5, 10, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(23, -41 + breathe); ctx.lineTo(24, -54 + breathe); ctx.lineTo(30, -44 + breathe);
    ctx.moveTo(32, -44 + breathe); ctx.lineTo(36, -56 + breathe); ctx.lineTo(40, -43 + breathe);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2E3548';
    ctx.beginPath();
    ctx.moveTo(25, -45 + breathe); ctx.lineTo(25.6, -51 + breathe); ctx.lineTo(28.4, -45.6 + breathe);
    ctx.moveTo(34.4, -46.6 + breathe); ctx.lineTo(36, -52.6 + breathe); ctx.lineTo(38, -45.4 + breathe);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8A94A8';
    ctx.beginPath();
    ctx.moveTo(38, -38 + breathe); ctx.lineTo(56, -31 + breathe);
    ctx.lineTo(55, -26 + breathe); ctx.lineTo(39, -27 + breathe);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#141A2A';
    ctx.beginPath(); ctx.ellipse(55, -30 + breathe, 3.4, 2.8, 0, 0, 6.29); ctx.fill();
    // amber eyes, blinking, with a lantern rim-light on the muzzle
    var blink = Math.sin(time * 0.8 + index * 2.7) > -0.93 ? 1 : 0.15;
    ctx.fillStyle = 'rgba(255,190,70,' + blink + ')';
    ctx.beginPath(); ctx.arc(36, -37 + breathe, 2.7, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(44, -36 + breathe, 2.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,110,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(40, -39 + breathe); ctx.lineTo(54, -32 + breathe); ctx.stroke();
    ctx.restore();
  }

  LR.life = {
    boats: boats, stalls: stalls, pet: pet,
    update: update, drawBoat: drawBoat, drawStall: drawStall,
    drawSwags: drawSwags, drawBalloon: drawBalloon,
    drawPet: drawPet, drawWolf: drawWolf
  };
})();