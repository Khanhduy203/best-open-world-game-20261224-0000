// hud.js — oversized readable HUD: minimap, quest tracker, compass, bars, inventory (exports LR.hud).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};
  var P = LR.PALETTE;
  var VIEW_W = 1280, VIEW_H = 720;

  function panel(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r || 14); else ctx.rect(x, y, w, h);
    ctx.fillStyle = P.panel;
    ctx.fill();
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  function text(ctx, str, x, y, font, color, align) {
    ctx.font = font;
    ctx.textAlign = align || 'left';
    ctx.fillStyle = color || '#FFF8E6';
    ctx.fillText(str, x, y);
  }

  // Pre-rendered 80x80 terrain thumbnail, scaled into the circular minimap / full map.
  var miniCanvas = null;
  function buildMiniCanvas() {
    miniCanvas = document.createElement('canvas');
    miniCanvas.width = LR.W; miniCanvas.height = LR.H;
    var mctx = miniCanvas.getContext('2d');
    var colors = {};
    colors[LR.T.SEA] = '#1E5F74'; colors[LR.T.SHALLOW] = '#5FC1C9'; colors[LR.T.SAND] = '#E8D3A0';
    colors[LR.T.GRASS] = '#5E9845'; colors[LR.T.GRASS2] = '#7DB35A'; colors[LR.T.FOREST] = '#2F6B3F';
    colors[LR.T.SNOW] = '#EEF3F7'; colors[LR.T.MARSH] = '#6B7F4A'; colors[LR.T.DUNE] = '#E4C98C';
    colors[LR.T.FARM] = '#C9A86A'; colors[LR.T.PLAZA] = '#C4B294'; colors[LR.T.COBBLE] = '#B9A88C';
    colors[LR.T.DIRT] = '#A27B52'; colors[LR.T.BRIDGE] = '#9A6B4F'; colors[LR.T.RIVER] = '#2E7FA3';
    colors[LR.T.ROCK] = '#8A8D93';
    for (var y = 0; y < LR.H; y++) {
      for (var x = 0; x < LR.W; x++) {
        mctx.fillStyle = colors[LR.world.terrain[y * LR.W + x]] || '#5E9845';
        mctx.fillRect(x, y, 1, 1);
      }
    }
    return miniCanvas;
  }
  function miniImage() { return miniCanvas || buildMiniCanvas(); }

  // Explored-fog overlay cached on an 80x80 canvas, rebuilt only when exploration grows.
  var fogCanvas = null, fogSeenCount = -1;
  function fogImage(state) {
    if (!state.explored) return null;
    var seen = 0;
    for (var i = 0; i < state.explored.length; i++) if (state.explored[i]) seen++;
    if (fogCanvas && seen === fogSeenCount) return fogCanvas;
    fogSeenCount = seen;
    if (!fogCanvas) {
      fogCanvas = document.createElement('canvas');
      fogCanvas.width = LR.W; fogCanvas.height = LR.H;
    }
    var fctx = fogCanvas.getContext('2d');
    fctx.clearRect(0, 0, LR.W, LR.H);
    fctx.fillStyle = 'rgba(20,33,61,0.42)';
    for (var y = 0; y < LR.H; y++) {
      for (var x = 0; x < LR.W; x++) {
        if (!state.explored[y * LR.W + x]) fctx.fillRect(x, y, 1, 1);
      }
    }
    return fogCanvas;
  }

  // Circular 240px minimap, top-right: terrain, cyan route, landmarks, player arrow.
  function drawMinimap(ctx, view, state) {
    var cx = VIEW_W - 140, cy = 140, r = 118;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, 6.29);
    ctx.fillStyle = P.panel; ctx.fill();
    ctx.strokeStyle = P.gold; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(miniImage(), cx - r, cy - r, r * 2, r * 2);
    ctx.imageSmoothingEnabled = true;
    // explored fog: unexplored tiles stay dimmed (cached overlay)
    var fog = fogImage(state);
    if (fog) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(fog, cx - r, cy - r, r * 2, r * 2);
      ctx.imageSmoothingEnabled = true;
    }
    function mapPoint(tx, ty) {
      return { x: cx - r + (tx / LR.W) * r * 2, y: cy - r + (ty / LR.H) * r * 2 };
    }
    // route
    if (state.routePath && state.routePath.length > 1) {
      ctx.strokeStyle = P.route; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.shadowColor = P.route; ctx.shadowBlur = 7;
      ctx.beginPath();
      state.routePath.forEach(function (p, i) {
        var mp = mapPoint(p.x + 0.5, p.y + 0.5);
        if (i === 0) ctx.moveTo(mp.x, mp.y); else ctx.lineTo(mp.x, mp.y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // landmark icons
    LR.LANDMARKS.forEach(function (lm) {
      var mp = mapPoint(lm.x, lm.y);
      ctx.fillStyle = lm.major ? '#FFC857' : '#FFF8E6';
      ctx.strokeStyle = '#14213D'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(mp.x, mp.y, lm.major ? 5 : 3.6, 0, 6.29); ctx.fill(); ctx.stroke();
    });
    // beacons: flame dot when lit, hollow when not
    LR.world.beacons.forEach(function (b) {
      var mp = mapPoint(b.x, b.y);
      ctx.fillStyle = b.lit ? '#E86E2E' : 'rgba(20,33,61,0.7)';
      ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(mp.x, mp.y, 4.6, 0, 6.29); ctx.fill(); ctx.stroke();
    });
    // fuel pumps
    LR.world.pumps.forEach(function (p) {
      var mp = mapPoint(p.x, p.y);
      ctx.fillStyle = '#C8553D';
      ctx.fillRect(mp.x - 3.4, mp.y - 3.4, 6.8, 6.8);
      ctx.strokeStyle = '#FFF8E6'; ctx.lineWidth = 1.2; ctx.strokeRect(mp.x - 3.4, mp.y - 3.4, 6.8, 6.8);
    });
    // objective diamond
    var objective = LR.quests.objective(state.quest, state.player);
    if (objective) {
      var op = mapPoint(objective.x, objective.y);
      var pulse = 8 + Math.sin(view.time * 5) * 2.4;
      ctx.fillStyle = '#FFC857';
      ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(op.x, op.y - pulse); ctx.lineTo(op.x + pulse * 0.7, op.y);
      ctx.lineTo(op.x, op.y + pulse); ctx.lineTo(op.x - pulse * 0.7, op.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // player arrow
    var pp = mapPoint(state.player.x, state.player.y);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(Math.atan2(state.player.dirY, state.player.dirX) + Math.PI / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-6.5, 7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    // north marker + clock / day / weather under the minimap
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,33,61,0.9)'; ctx.lineJoin = 'round';
    ctx.strokeText('N', cx, cy - r + 26);
    text(ctx, 'N', cx, cy - r + 26, 'bold 19px Georgia, serif', '#FFC857', 'center');
    panel(ctx, cx - 118, cy + r + 14, 236, 44, 12);
    text(ctx, LR.day.clockText() + '  ' + LR.day.phaseName(), cx, cy + r + 34,
      'bold 19px Georgia, serif', '#FFF8E6', 'center');
    text(ctx, 'Day 1 · ' + LR.day.weatherText(), cx, cy + r + 53,
      'bold 15px Georgia, serif', '#BFE9F2', 'center');
  }

  // Quest tracker, top-left, big type.
  function drawTracker(ctx, view, state) {
    var quest = state.quest;
    var step = LR.quests.current(quest);
    panel(ctx, 18, 18, 372, step ? 118 : 92, 16);
    text(ctx, 'LANTERNROAD', 38, 48, 'bold 17px Georgia, serif', '#FFC857');
    text(ctx, 'Courier of the Ember Isles', 196, 48, 'italic 14px Georgia, serif', '#BFE9F2');
    if (!step) {
      text(ctx, 'The Isles glow again. Free roam!', 38, 82, 'bold 19px Georgia, serif');
      return;
    }
    text(ctx, 'Quest ' + (quest.step + 1) + '/5 · ' + step.title, 38, 76, 'bold 20px Georgia, serif');
    var objective = LR.quests.objective(quest, state.player);
    var dist = objective ? Math.round(Math.hypot(objective.x - state.player.x, objective.y - state.player.y) * 10) : 0;
    var line = step.text;
    if (quest.step === 3) line += ' (' + quest.beaconsLit + '/6)';
    text(ctx, line, 38, 104, '18px Georgia, serif', '#EAF2F8');
    // gold objective diamond + distance, right-aligned in the panel
    var dx = 352, dy = 96, pulse = 9 + Math.sin(view.time * 5) * 2;
    ctx.fillStyle = '#FFC857'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx, dy - pulse); ctx.lineTo(dx + pulse * 0.7, dy);
    ctx.lineTo(dx, dy + pulse); ctx.lineTo(dx - pulse * 0.7, dy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, dist + ' m', dx, dy + 30, 'bold 16px Georgia, serif', '#FFC857', 'center');
    if (quest.timed.active) {
      var secs = Math.max(0, Math.ceil(quest.timed.secondsLeft));
      panel(ctx, 18, 146, 372, 44, 12);
      text(ctx, 'URGENT parcel → Ranger Lookout', 38, 175, 'bold 18px Georgia, serif', '#FFB4A2');
      text(ctx, secs + 's', 362, 175, 'bold 22px Georgia, serif',
        secs <= 20 ? '#FF6B6B' : '#FFC857', 'right');
    }
  }

  // Compass strip, top-centre, with the objective marker sliding along it.
  function drawCompass(ctx, view, state) {
    var x = VIEW_W / 2 - 190, y = 18, w = 380, h = 40;
    panel(ctx, x, y, w, h, 20);
    var heading = Math.atan2(state.player.dirX, -state.player.dirY); // 0 = north
    var dirs = [['N', 0], ['NE', Math.PI / 4], ['E', Math.PI / 2], ['SE', 3 * Math.PI / 4],
      ['S', Math.PI], ['SW', -3 * Math.PI / 4], ['W', -Math.PI / 2], ['NW', -Math.PI / 4]];
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x + 4, y + 3, w - 8, h - 6, 17); else ctx.rect(x, y, w, h);
    ctx.clip();
    dirs.forEach(function (d) {
      var rel = d[1] - heading;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      if (Math.abs(rel) > 1.25) return;
      var px = VIEW_W / 2 + rel * 150;
      text(ctx, d[0], px, y + 28, 'bold 18px Georgia, serif',
        d[0] === 'N' ? '#FFC857' : '#EAF2F8', 'center');
      ctx.fillStyle = 'rgba(255,248,230,0.6)';
      ctx.fillRect(px - 1, y + 32, 2, 5);
    });
    var objective = LR.quests.objective(state.quest, state.player);
    if (objective) {
      var bearing = Math.atan2(objective.x - state.player.x, -(objective.y - state.player.y));
      var relO = bearing - heading;
      while (relO > Math.PI) relO -= Math.PI * 2;
      while (relO < -Math.PI) relO += Math.PI * 2;
      var ox = VIEW_W / 2 + Math.max(-1.2, Math.min(1.2, relO)) * 150;
      var pulse = 9 + Math.sin(view.time * 5) * 2;
      ctx.fillStyle = '#FFC857'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, y + 33 - pulse * 0.62); ctx.lineTo(ox + pulse * 0.55, y + 33);
      ctx.lineTo(ox, y + 33 + pulse * 0.62); ctx.lineTo(ox - pulse * 0.55, y + 33);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    // centre notch
    ctx.fillStyle = '#FFC857';
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 - 6, y + 2); ctx.lineTo(VIEW_W / 2 + 6, y + 2); ctx.lineTo(VIEW_W / 2, y + 11);
    ctx.closePath(); ctx.fill();
  }

  function drawBar(ctx, x, y, w, label, frac, color, valueText) {
    text(ctx, label, x, y + 15, 'bold 15px Georgia, serif', '#EAF2F8');
    var bx = x + 78, bw = w - 78;
    ctx.fillStyle = 'rgba(10,16,34,0.85)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, y, bw, 18, 9); else ctx.rect(bx, y, bw, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,87,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
    if (frac > 0.01) {
      ctx.fillStyle = color;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx + 2, y + 2, (bw - 4) * Math.min(1, frac), 14, 7);
      else ctx.rect(bx + 2, y + 2, (bw - 4) * frac, 14);
      ctx.fill();
    }
    if (valueText) {
      ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'right';
      ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(20,33,61,0.85)'; ctx.lineJoin = 'round';
      ctx.strokeText(valueText, bx + bw - 6, y + 15);
      text(ctx, valueText, bx + bw - 6, y + 15, 'bold 13px Georgia, serif', '#FFF8E6', 'right');
    }
  }

  // Health / stamina / fuel bars, bottom-left.
  function drawBars(ctx, state) {
    panel(ctx, 18, VIEW_H - 122, 308, 104, 16);
    drawBar(ctx, 36, VIEW_H - 106, 272, 'Health', state.player.health / 100, '#E86E6E', '');
    drawBar(ctx, 36, VIEW_H - 76, 272, 'Stamina', state.player.stamina / 100, '#7DB35A', '');
    drawBar(ctx, 36, VIEW_H - 46, 272, 'Fuel', LR.vehicle.fuel / LR.vehicle.maxFuel,
      LR.vehicle.fuel < 20 ? '#FF6B6B' : '#FFC857', Math.round(LR.vehicle.fuel) + '%');
  }

  // Six inventory slots, bottom-centre: satchel, letter, keys, oil, lantern, shards.
  function drawInventory(ctx, state) {
    var slot = 58, gap = 8, totalW = slot * 6 + gap * 5;
    var x0 = VIEW_W / 2 - totalW / 2, y0 = VIEW_H - 82;
    var items = [
      { label: 'Satchel', have: state.quest.hasSatchel, draw: function (cx, cy) {
        ctx.fillStyle = '#8A5A33'; ctx.fillRect(cx - 14, cy - 8, 28, 24);
        ctx.fillStyle = '#6E4A2F'; ctx.fillRect(cx - 14, cy - 8, 28, 8);
        ctx.fillStyle = '#FFC857'; ctx.fillRect(cx - 3, cy - 2, 6, 6);
      } },
      { label: 'Letter', have: state.quest.hasSatchel, draw: function (cx, cy) {
        ctx.fillStyle = '#FFF8E6'; ctx.fillRect(cx - 16, cy - 10, 32, 20);
        ctx.strokeStyle = '#C8553D'; ctx.lineWidth = 2; ctx.strokeRect(cx - 16, cy - 10, 32, 20);
        ctx.beginPath(); ctx.moveTo(cx - 16, cy - 10); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx + 16, cy - 10); ctx.stroke();
      } },
      { label: 'Keys', have: state.quest.hasKeys, draw: function (cx, cy) {
        ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx - 7, cy - 4, 8, 0, 6.29); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 1, cy + 2); ctx.lineTo(cx + 14, cy + 13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 9, cy + 8); ctx.lineTo(cx + 14, cy + 3); ctx.stroke();
      } },
      { label: 'Oil', have: state.quest.hasOil, draw: function (cx, cy) {
        ctx.fillStyle = '#2E8B8B'; ctx.fillRect(cx - 10, cy - 14, 20, 30);
        ctx.fillStyle = '#FFC857'; ctx.fillRect(cx - 10, cy - 4, 20, 7);
        ctx.fillStyle = '#14213D'; ctx.fillRect(cx - 4, cy - 19, 8, 6);
      } },
      { label: 'Lantern', have: true, draw: function (cx, cy) {
        ctx.fillStyle = '#14213D'; ctx.fillRect(cx - 10, cy - 14, 20, 28);
        ctx.fillStyle = '#FFC857'; ctx.fillRect(cx - 7, cy - 11, 14, 22);
        ctx.fillStyle = '#FFF3C4'; ctx.fillRect(cx - 3.5, cy - 8, 7, 16);
      } },
      { label: 'Shards', have: state.quest.shards > 0, draw: function (cx, cy) {
        ctx.fillStyle = '#FFC857';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 10, cy);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFF3C4';
        ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
      } }
    ];
    items.forEach(function (item, i) {
      var x = x0 + i * (slot + gap);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y0, slot, slot, 12); else ctx.rect(x, y0, slot, slot);
      ctx.fillStyle = P.panel; ctx.fill();
      ctx.strokeStyle = item.have ? P.gold : 'rgba(255,200,87,0.35)';
      ctx.lineWidth = 2.2; ctx.stroke();
      ctx.save();
      if (!item.have) ctx.globalAlpha = 0.28;
      item.draw(x + slot / 2, y0 + slot / 2 - 4);
      ctx.restore();
      text(ctx, item.label, x + slot / 2, y0 + slot - 5, 'bold 11px Georgia, serif',
        item.have ? '#EAF2F8' : 'rgba(234,242,248,0.45)', 'center');
    });
  }

  // Collectible counters, bottom-right, big.
  function drawCounters(ctx, state) {
    panel(ctx, VIEW_W - 284, VIEW_H - 122, 266, 104, 16);
    // shard icon + count
    ctx.fillStyle = '#FFC857';
    ctx.beginPath();
    ctx.moveTo(VIEW_W - 246, VIEW_H - 104); ctx.lineTo(VIEW_W - 234, VIEW_H - 86);
    ctx.lineTo(VIEW_W - 246, VIEW_H - 68); ctx.lineTo(VIEW_W - 258, VIEW_H - 86);
    ctx.closePath(); ctx.fill();
    text(ctx, 'Ember Shards', VIEW_W - 222, VIEW_H - 90, 'bold 16px Georgia, serif');
    text(ctx, state.quest.shards + ' / 24', VIEW_W - 38, VIEW_H - 84, 'bold 24px Georgia, serif', '#FFC857', 'right');
    // letter icon + count
    ctx.fillStyle = '#FFF8E6'; ctx.fillRect(VIEW_W - 260, VIEW_H - 52, 28, 18);
    ctx.strokeStyle = '#C8553D'; ctx.lineWidth = 2; ctx.strokeRect(VIEW_W - 260, VIEW_H - 52, 28, 18);
    ctx.beginPath();
    ctx.moveTo(VIEW_W - 260, VIEW_H - 52); ctx.lineTo(VIEW_W - 246, VIEW_H - 42); ctx.lineTo(VIEW_W - 232, VIEW_H - 52);
    ctx.stroke();
    text(ctx, 'Lost Letters', VIEW_W - 222, VIEW_H - 38, 'bold 16px Georgia, serif');
    text(ctx, state.quest.letters + ' / 8', VIEW_W - 38, VIEW_H - 32, 'bold 24px Georgia, serif', '#FFC857', 'right');
  }

  // Zone banner, dialogue bar, toast, popups, control chips, interact prompt.
  function drawOverlays(ctx, view, state) {
    if (state.zoneBanner && state.zoneBannerTimer > 0) {
      var alpha = state.zoneBannerTimer > 3.2 ? 1 : Math.min(1, state.zoneBannerTimer / 0.6, (3.2 - state.zoneBannerTimer) / 0.4 + 0.2);
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      text(ctx, state.zoneBanner, VIEW_W / 2, 140, 'bold 44px Georgia, serif', '#FFF8E6', 'center');
      ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 2.4;
      var w = ctx.measureText(state.zoneBanner).width;
      ctx.beginPath();
      ctx.moveTo(VIEW_W / 2 - w / 2, 154); ctx.lineTo(VIEW_W / 2 + w / 2, 154); ctx.stroke();
      ctx.restore();
    }
    if (state.quest.dialogue) {
      var dlgH = state.quest.dialogue.length < 72 ? 52 : 76;
      panel(ctx, 240, VIEW_H - 120 - dlgH, 800, dlgH, 16);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(240, VIEW_H - 120 - dlgH, 8, dlgH);
      wrapText(ctx, state.quest.dialogue, 272, VIEW_H - 88 - dlgH, 740, 26, '20px Georgia, serif', '#FFF8E6');
    }
    if (state.quest.toast) {
      ctx.font = 'bold 19px Georgia, serif';
      var tw = ctx.measureText(state.quest.toast).width + 44;
      panel(ctx, VIEW_W / 2 - tw / 2, 150, tw, 46, 23);
      text(ctx, state.quest.toast, VIEW_W / 2, 180, 'bold 19px Georgia, serif', '#FFD98A', 'center');
    }
    if (state.prompt) {
      ctx.font = 'bold 19px Georgia, serif';
      var pw = ctx.measureText(state.prompt).width + 48;
      panel(ctx, VIEW_W / 2 - pw / 2, VIEW_H - 262, pw, 48, 24);
      text(ctx, state.prompt, VIEW_W / 2, VIEW_H - 231, 'bold 19px Georgia, serif', '#FFF8E6', 'center');
    }
    // floating +1 popups in world space
    state.quest.popups.forEach(function (popup) {
      var s = LR.render.toScreen(view, popup.x, popup.y);
      var rise = (1 - popup.life / popup.maxLife) * 56;
      ctx.save();
      ctx.globalAlpha = Math.min(1, popup.life / 0.5);
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,33,61,0.92)'; ctx.lineJoin = 'round';
      ctx.strokeText(popup.text, s.x, s.y - 70 - rise);
      ctx.fillStyle = '#FFC857';
      ctx.fillText(popup.text, s.x, s.y - 70 - rise);
      ctx.restore();
    });
    // objective diamond in the world (clamped to screen edge when off-screen)
    var objective = LR.quests.objective(state.quest, state.player);
    if (objective && !state.mapOpen) {
      var os = LR.render.toScreen(view, objective.x, objective.y);
      var clampedX = Math.max(64, Math.min(VIEW_W - 64, os.x));
      var clampedY = Math.max(120, Math.min(VIEW_H - 232, os.y - 66));
      if (clampedX > 950 && clampedY < 372) clampedY = 372; // keep clear of minimap/clock
      if (clampedX < 420 && clampedY < 170) clampedY = 170; // keep clear of quest tracker
      var pulse = 15 + Math.sin(view.time * 5) * 3.4;
      ctx.save();
      ctx.shadowColor = '#FFC857'; ctx.shadowBlur = 16;
      ctx.fillStyle = '#FFC857'; ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(clampedX, clampedY - pulse); ctx.lineTo(clampedX + pulse * 0.68, clampedY);
      ctx.lineTo(clampedX, clampedY + pulse); ctx.lineTo(clampedX - pulse * 0.68, clampedY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#14213D';
      ctx.beginPath(); ctx.arc(clampedX, clampedY, 3.6, 0, 6.29); ctx.fill();
    }
    // control chips for the first seconds (and in staged shots)
    if (state.showControls) {
      var chips = ['WASD Move', 'Shift Sprint', 'E Interact', 'F Scooter', 'M Map', 'Click Route'];
      var chipW = 98, gap = 8, totalW = chips.length * chipW + (chips.length - 1) * gap;
      var x0 = VIEW_W / 2 - totalW / 2;
      chips.forEach(function (chip, i) {
        panel(ctx, x0 + i * (chipW + gap), VIEW_H - 120, chipW, 36, 18);
        text(ctx, chip, x0 + i * (chipW + gap) + chipW / 2, VIEW_H - 97, 'bold 15px Georgia, serif', '#EAF2F8', 'center');
      });
    }
    // win screen
    if (state.quest.winShown) {
      ctx.fillStyle = 'rgba(10,16,34,0.62)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      panel(ctx, VIEW_W / 2 - 330, 150, 660, 400, 22);
      text(ctx, '✦  THE ISLES GLOW AGAIN  ✦', VIEW_W / 2, 222, 'bold 38px Georgia, serif', '#FFC857', 'center');
      text(ctx, 'Lanternroad: Courier of the Ember Isles', VIEW_W / 2, 262, 'italic 20px Georgia, serif', '#BFE9F2', 'center');
      var mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
      var lines = [
        'Beacons rekindled:  6 / 6',
        'Ember Shards:  ' + state.quest.shards + ' / 24',
        'Lost Letters:  ' + state.quest.letters + ' / 8',
        'Delivery time:  ' + mins + ':' + (secs < 10 ? '0' : '') + secs
      ];
      lines.forEach(function (line, i) {
        text(ctx, line, VIEW_W / 2, 322 + i * 42, 'bold 24px Georgia, serif', '#FFF8E6', 'center');
      });
      text(ctx, 'Press Enter to keep exploring', VIEW_W / 2, 516, 'bold 19px Georgia, serif', '#FFD98A', 'center');
    }
  }

  function wrapText(ctx, str, x, y, maxWidth, lineHeight, font, color) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left';
    var words = str.split(' ');
    var line = '', cy = y;
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word; cy += lineHeight;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, cy);
  }

  function draw(ctx, view, state) {
    if (!state.mapOpen) {
      drawMinimap(ctx, view, state);
      drawTracker(ctx, view, state);
      drawCompass(ctx, view, state);
    }
    drawBars(ctx, state);
    drawInventory(ctx, state);
    drawCounters(ctx, state);
    drawOverlays(ctx, view, state);
  }

  LR.hud = { draw: draw, panel: panel, text: text, miniImage: miniImage, fogImage: fogImage, wrapText: wrapText };
})();
