// vehicle.js — the Ember scooter: mount/dismount, fuel, dust trail, headlight (exports LR.vehicle).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};

  var vehicle = LR.vehicle = {
    x: 20.6, y: 60.4,          // parked beside Harbormaster Ines at spawn
    angle: 0.5,                // screen-space heading for the side-profile drawing
    tileDirX: 1, tileDirY: 0,
    speed: 0, maxSpeed: 8,     // tiles per second
    fuel: 100, maxFuel: 100,
    mounted: false, unlocked: false,
    dust: []
  };

  vehicle.reset = function (x, y) {
    vehicle.x = x; vehicle.y = y; vehicle.speed = 0; vehicle.mounted = false; vehicle.dust.length = 0;
  };

  // Burn 1 fuel/second while actually moving; empty tank = push at walking pace.
  vehicle.update = function (dt, moving, state) {
    if (vehicle.mounted && moving && vehicle.fuel > 0) {
      vehicle.fuel = Math.max(0, vehicle.fuel - dt * 1);
      if (vehicle.fuel === 0 && state) LR.quests.toast(state, 'Out of fuel — pushing the Ember. Find a fuel pump!');
    }
    // Dust puffs behind the rear wheel, faster = denser.
    if (vehicle.mounted && moving && vehicle.speed > 2.5) {
      if (Math.random() < dt * 22) {
        vehicle.dust.push({
          x: vehicle.x - vehicle.tileDirX * 0.5 + (Math.random() - 0.5) * 0.4,
          y: vehicle.y - vehicle.tileDirY * 0.5 + (Math.random() - 0.5) * 0.4,
          life: 0.7, maxLife: 0.7, r: 5 + Math.random() * 7
        });
      }
    }
    for (var i = vehicle.dust.length - 1; i >= 0; i--) {
      vehicle.dust[i].life -= dt;
      vehicle.dust[i].r += dt * 16;
      if (vehicle.dust[i].life <= 0) vehicle.dust.splice(i, 1);
    }
    LR.audio.setEngine(vehicle.mounted && moving, vehicle.speed / vehicle.maxSpeed);
  };

  // Side-profile Ember scooter, rotated to its screen heading. Feet point = (sx, sy).
  vehicle.draw = function (ctx, sx, sy, time) {
    ctx.save();
    ctx.translate(sx, sy);
    // ground shadow stays unrotated-ish
    ctx.fillStyle = 'rgba(20,33,61,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 2, 30, 8, 0, 0, 6.29); ctx.fill();
    ctx.rotate(vehicle.angle);
    var bounce = vehicle.mounted && vehicle.speed > 0.5 ? Math.sin(time * 26) * 1.1 : 0;
    ctx.translate(0, bounce);
    // wheels
    function wheel(wx) {
      ctx.fillStyle = '#22252D';
      ctx.beginPath(); ctx.arc(wx, -9, 10, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8A8D93';
      ctx.beginPath(); ctx.arc(wx, -9, 4.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFC857';
      ctx.beginPath(); ctx.arc(wx, -9, 1.8, 0, 6.29); ctx.fill();
    }
    wheel(-19); wheel(20);
    // rear body cowl
    ctx.fillStyle = '#C8553D';
    ctx.beginPath();
    ctx.moveTo(-28, -12); ctx.quadraticCurveTo(-30, -28, -14, -29);
    ctx.lineTo(-2, -27); ctx.quadraticCurveTo(2, -18, -4, -12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E07856';
    ctx.beginPath(); ctx.ellipse(-16, -23, 10, 4.5, -0.15, 0, 6.29); ctx.fill();
    // floorboard + leg shield
    ctx.fillStyle = '#A63E2A'; ctx.fillRect(-6, -14, 18, 5);
    ctx.fillStyle = '#C8553D';
    ctx.beginPath();
    ctx.moveTo(10, -12); ctx.quadraticCurveTo(13, -30, 20, -38);
    ctx.lineTo(26, -36); ctx.quadraticCurveTo(22, -22, 20, -12);
    ctx.closePath(); ctx.fill();
    // seat
    ctx.fillStyle = '#3D2B23';
    ctx.beginPath(); ctx.ellipse(-9, -31, 13, 4.6, -0.06, 0, 6.29); ctx.fill();
    // handlebar + mirror
    ctx.strokeStyle = '#22252D'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(22, -37); ctx.lineTo(19, -46); ctx.lineTo(13, -47); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -44); ctx.lineTo(24, -53); ctx.stroke();
    ctx.fillStyle = '#BFE9F2';
    ctx.beginPath(); ctx.ellipse(25, -55, 4.4, 3.2, 0.4, 0, 6.29); ctx.fill();
    // headlight
    ctx.fillStyle = '#14213D';
    ctx.beginPath(); ctx.arc(25, -38, 5.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath(); ctx.arc(26.4, -38, 3.8, 0, 6.29); ctx.fill();
    // lantern crate on the back — it is a courier scooter, after all
    ctx.fillStyle = '#8A5A33'; ctx.fillRect(-32, -40, 13, 12);
    ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 1.6; ctx.strokeRect(-32, -40, 13, 12);
    ctx.fillStyle = '#FFC857'; ctx.fillRect(-28.5, -37, 6, 6);
    ctx.fillStyle = '#FFF3C4'; ctx.fillRect(-27.2, -35.8, 3.4, 3.6);
    ctx.restore();
  };

  // Headlight cone drawn additively after the night tint.
  vehicle.drawHeadlight = function (ctx, sx, sy, darkness) {
    if (!vehicle.mounted || darkness < 0.15) return;
    ctx.save();
    ctx.translate(sx, sy - 34);
    ctx.rotate(vehicle.angle);
    var grad = ctx.createRadialGradient(24, 0, 4, 24, 0, 210);
    grad.addColorStop(0, 'rgba(255,220,140,' + (0.5 * darkness) + ')');
    grad.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(215, -62); ctx.lineTo(215, 62);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
})();
