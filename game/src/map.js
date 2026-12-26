// map.js — parchment full-map overlay: zones, 12 named landmarks, route, legend (exports LR.map).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};
  var VIEW_W = 1280;

  // Per-landmark label offsets (px) so names never collide on the parchment.
  var LABEL_OFFSETS = {
    lighthouse: [-16, -20], clocktower: [-34, -20], windmill: [-8, 24], bridge: [-6, -20],
    observatory: [-16, -16], springs: [-34, 18], stones: [-6, -16], shrine: [0, -18],
    mine: [30, 24], lookout: [-14, -14], obelisk: [0, -22], arch: [36, 16]
  };

  function draw(ctx, view, state) {
    // Parchment covers the top of the screen; the live world stays visible below.
    var px = 56, py = 30, pw = VIEW_W - 112, ph = 452;
    ctx.save();
    ctx.shadowColor = 'rgba(10,16,34,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 18); else ctx.rect(px, py, pw, ph);
    var grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
    grad.addColorStop(0, '#F3E2B8'); grad.addColorStop(0.55, '#EAD3A0'); grad.addColorStop(1, '#DEC48E');
    ctx.fillStyle = grad; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 18); else ctx.rect(px, py, pw, ph);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(138,90,51,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px + 10, py + 10, pw - 20, ph - 20, 13); else ctx.rect(px + 10, py + 10, pw - 20, ph - 20);
    ctx.stroke();

    LR.hud.text(ctx, 'THE EMBER ISLES', px + 36, py + 48, 'bold 32px Georgia, serif', '#5C3D2E');
    var exploredPct = 0;
    if (state.explored) {
      var seen = 0;
      for (var i = 0; i < state.explored.length; i++) if (state.explored[i]) seen++;
      exploredPct = Math.round((seen / state.explored.length) * 100);
    }
    LR.hud.text(ctx, exploredPct + '% explored · Beacons ' + state.quest.beaconsLit + '/6 · M to close',
      px + pw - 36, py + 46, 'bold 19px Georgia, serif', '#8A5A33', 'right');

    // Map plotting area.
    var mx = px + 40, my = py + 66, mw = 760, mh = 356;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, mw, mh, 12); else ctx.rect(mx, my, mw, mh);
    ctx.clip();
    ctx.fillStyle = '#7FB6C9';
    ctx.fillRect(mx, my, mw, mh);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LR.hud.miniImage(), mx, my, mw, mh);
    ctx.imageSmoothingEnabled = true;
    // unexplored dimming (cached fog overlay from the HUD)
    var fog = LR.hud.fogImage(state);
    if (fog) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(fog, mx, my, mw, mh);
      ctx.imageSmoothingEnabled = true;
    }
    ctx.restore();
    ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, mw, mh, 12); else ctx.rect(mx, my, mw, mh);
    ctx.stroke();

    function mp(tx, ty) { return { x: mx + (tx / LR.W) * mw, y: my + (ty / LR.H) * mh }; }

    // Zone names in faded cartographer ink.
    ctx.save();
    ctx.globalAlpha = 0.85;
    var zoneLabels = [
      ['Harbor Town', 21, 52], ['Old Town', 31, 45], ['Farmlands', 17, 47.5],
      ['Whisperwood', 38, 4.2], ['Frostpeak', 65, 5.6], ['Ember Dunes', 70, 59], ['Lantern Marsh', 53, 68]
    ];
    zoneLabels.forEach(function (z) {
      var p = mp(z[1], z[2]);
      ctx.font = 'italic bold 21px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(243,226,184,0.85)'; ctx.lineJoin = 'round';
      ctx.strokeText(z[0], p.x, p.y);
      ctx.fillStyle = '#5C3D2E';
      ctx.fillText(z[0], p.x, p.y);
    });
    ctx.restore();

    // Full cyan route across the parchment.
    if (state.routePath && state.routePath.length > 1) {
      ctx.strokeStyle = 'rgba(20,60,80,0.55)'; ctx.lineWidth = 8.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      traceRoute(ctx, state.routePath, mp); ctx.stroke();
      ctx.strokeStyle = '#14B8C9'; ctx.lineWidth = 5.6;
      ctx.setLineDash([15, 8]);
      ctx.lineDashOffset = -view.time * 40;
      traceRoute(ctx, state.routePath, mp); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Landmarks: gold star now, name labels after all icons so nothing covers the text.
    var labelJobs = [];
    LR.LANDMARKS.forEach(function (lm) {
      var p = mp(lm.x, lm.y);
      ctx.fillStyle = '#C8553D';
      ctx.strokeStyle = '#FFF8E6'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, lm.major ? 6 : 4.6, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFC857';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 6.29); ctx.fill();
      labelJobs.push({ lm: lm, p: p });
    });

    // Beacons + fuel pumps.
    LR.world.beacons.forEach(function (b) {
      var p = mp(b.x, b.y);
      ctx.fillStyle = b.lit ? '#E86E2E' : 'rgba(61,43,35,0.75)';
      ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 8); ctx.lineTo(p.x + 5.5, p.y + 4); ctx.lineTo(p.x - 5.5, p.y + 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    LR.world.pumps.forEach(function (pump) {
      var p = mp(pump.x, pump.y);
      ctx.fillStyle = '#C8553D'; ctx.fillRect(p.x - 4.5, p.y - 4.5, 9, 9);
      ctx.strokeStyle = '#FFF8E6'; ctx.lineWidth = 1.4; ctx.strokeRect(p.x - 4.5, p.y - 4.5, 9, 9);
    });

    // Markets, sailboats and the balloon, inked on the parchment too.
    LR.life.stalls.forEach(function (stall) {
      var sp = mp(stall.x, stall.y);
      ctx.fillStyle = stall.awning;
      ctx.beginPath();
      ctx.moveTo(sp.x - 8, sp.y + 3); ctx.lineTo(sp.x, sp.y - 7); ctx.lineTo(sp.x + 8, sp.y + 3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(sp.x - 6, sp.y + 3, 12, 5);
    });
    LR.life.boats.forEach(function (boat) {
      var bp = mp(boat.x, boat.y);
      ctx.fillStyle = '#FFF8E6'; ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bp.x, bp.y - 10); ctx.lineTo(bp.x + 7, bp.y + 3); ctx.lineTo(bp.x, bp.y + 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(bp.x - 8, bp.y + 3, 16, 4);
    });
    var balloonTile = state.balloon || { x: 40 + Math.sin(view.time * 0.021) * 24, y: 40 + Math.cos(view.time * 0.017) * 22 };
    var balloonP = mp(balloonTile.x, balloonTile.y);
    ctx.fillStyle = '#C8553D';
    ctx.beginPath(); ctx.ellipse(balloonP.x, balloonP.y - 6, 8, 9.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#FFF8E6';
    ctx.beginPath(); ctx.ellipse(balloonP.x, balloonP.y - 6, 3.4, 9.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8A5A33'; ctx.fillRect(balloonP.x - 3.5, balloonP.y + 5, 7, 5);

    labelJobs.forEach(function (job) {
      var lm = job.lm, p = job.p;
      var off = LABEL_OFFSETS[lm.id] || [10, -8];
      ctx.font = lm.major ? 'bold 18px Georgia, serif' : 'bold 16.5px Georgia, serif';
      ctx.textAlign = off[0] < -20 ? 'right' : 'left';
      if (Math.abs(off[0]) <= 20) ctx.textAlign = 'center';
      ctx.lineWidth = 4.4; ctx.strokeStyle = 'rgba(243,226,184,0.92)'; ctx.lineJoin = 'round';
      var lx = p.x + off[0], ly = p.y + off[1];
      ctx.strokeText(lm.name, lx, ly);
      ctx.fillStyle = '#3D2B23';
      ctx.fillText(lm.name, lx, ly);
    });

    // Objective diamond + player arrow.
    var objective = LR.quests.objective(state.quest, state.player);
    if (objective) {
      var op = mp(objective.x, objective.y);
      var pulse = 11 + Math.sin(view.time * 5) * 2.6;
      ctx.fillStyle = '#FFC857'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(op.x, op.y - pulse); ctx.lineTo(op.x + pulse * 0.68, op.y);
      ctx.lineTo(op.x, op.y + pulse); ctx.lineTo(op.x - pulse * 0.68, op.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    var pp = mp(state.player.x, state.player.y);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(Math.atan2(state.player.dirY, state.player.dirX) + Math.PI / 2);
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    LR.hud.text(ctx, 'You', pp.x + 14, pp.y + 5, 'bold 15px Georgia, serif', '#14213D');

    // Compass rose.
    var roseX = mx + mw - 44, roseY = my + 46;
    ctx.save(); ctx.translate(roseX, roseY);
    ctx.fillStyle = 'rgba(243,226,184,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 2; ctx.stroke();
    for (var d = 0; d < 4; d++) {
      ctx.save(); ctx.rotate(d * Math.PI / 2);
      ctx.fillStyle = d === 0 ? '#C8553D' : '#8A5A33';
      ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    LR.hud.text(ctx, 'N', 0, -30, 'bold 17px Georgia, serif', '#5C3D2E', 'center');
    ctx.restore();

    // Legend column on the parchment's right side.
    var lx2 = mx + mw + 34, ly2 = my + 20;
    LR.hud.text(ctx, 'LEGEND', lx2, ly2, 'bold 21px Georgia, serif', '#5C3D2E');
    var legend = [
      ['route', 'Your route (A*)'],
      ['objective', 'Objective'],
      ['landmark', 'Landmark (12)'],
      ['beaconLit', 'Beacon lit'],
      ['beaconDark', 'Beacon dark'],
      ['pump', 'Fuel pump'],
      ['shard', 'Ember Shard'],
      ['letter', 'Lost Letter'],
      ['market', 'Market stall'],
      ['balloon', 'Hot-air balloon']
    ];
    legend.forEach(function (entry, i) {
      var ey = ly2 + 32 + i * 29;
      drawLegendIcon(ctx, entry[0], lx2 + 14, ey - 6);
      LR.hud.text(ctx, entry[1], lx2 + 40, ey, 'bold 17.5px Georgia, serif', '#3D2B23');
    });
    LR.hud.text(ctx, 'Click the world to', lx2, ly2 + 32 + legend.length * 29 + 2,
      'italic 16px Georgia, serif', '#8A5A33');
    LR.hud.text(ctx, 'plot a new route.', lx2, ly2 + 32 + legend.length * 29 + 20,
      'italic 16px Georgia, serif', '#8A5A33');
  }

  function traceRoute(ctx, path, mp) {
    ctx.beginPath();
    path.forEach(function (p, i) {
      var q = mp(p.x + 0.5, p.y + 0.5);
      if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    });
  }

  function drawLegendIcon(ctx, kind, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'route') {
      ctx.strokeStyle = '#14B8C9'; ctx.lineWidth = 5.6; ctx.setLineDash([7, 5]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(14, -4); ctx.stroke();
    } else if (kind === 'objective') {
      ctx.fillStyle = '#FFC857'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(7.5, 0); ctx.lineTo(0, 11); ctx.lineTo(-7.5, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (kind === 'landmark') {
      ctx.fillStyle = '#C8553D'; ctx.strokeStyle = '#FFF8E6'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 6.29); ctx.fill();
    } else if (kind === 'beaconLit' || kind === 'beaconDark') {
      ctx.fillStyle = kind === 'beaconLit' ? '#E86E2E' : 'rgba(61,43,35,0.75)';
      ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 6); ctx.lineTo(-7, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (kind === 'pump') {
      ctx.fillStyle = '#C8553D'; ctx.fillRect(-6, -8, 12, 16);
      ctx.fillStyle = '#FFF8E6'; ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('F', 0, 3);
    } else if (kind === 'shard') {
      ctx.fillStyle = '#FFC857';
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(7, 0); ctx.lineTo(0, 11); ctx.lineTo(-7, 0);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'market') {
      ctx.fillStyle = '#C8553D';
      ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(0, -10); ctx.lineTo(11, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFF8E6';
      ctx.beginPath(); ctx.moveTo(-4, -3.4); ctx.lineTo(0, -10); ctx.lineTo(4, -3.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(-8, 2, 16, 7);
    } else if (kind === 'balloon') {
      ctx.fillStyle = '#C8553D';
      ctx.beginPath(); ctx.ellipse(0, -4, 9, 10.5, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFF8E6';
      ctx.beginPath(); ctx.ellipse(0, -4, 3.8, 10.5, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(-4, 8, 8, 6);
    } else if (kind === 'letter') {
      ctx.fillStyle = '#FFF8E6'; ctx.fillRect(-11, -7, 22, 14);
      ctx.strokeStyle = '#C8553D'; ctx.lineWidth = 1.8; ctx.strokeRect(-11, -7, 22, 14);
      ctx.beginPath(); ctx.moveTo(-11, -7); ctx.lineTo(0, 2); ctx.lineTo(11, -7); ctx.stroke();
    }
    ctx.restore();
  }

  LR.map = { draw: draw };
})();
