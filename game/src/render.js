// render.js — isometric Canvas renderer: terrain, roads, landmarks, glow, labels (exports LR.render).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};
  var T = LR.T, P = LR.PALETTE;
  var VIEW_W = 1280, VIEW_H = 720;

  // view = {camX, camY} in iso pixels, zoom, time, dt.
  function toScreen(view, x, y) {
    var p = LR.iso(x, y);
    return { x: VIEW_W / 2 + (p.x - view.camX) * view.zoom, y: VIEW_H / 2 + (p.y - view.camY) * view.zoom };
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  var TILE_COLORS = {};
  TILE_COLORS[T.SEA] = P.sea; TILE_COLORS[T.SHALLOW] = P.shallows; TILE_COLORS[T.SAND] = P.sand;
  TILE_COLORS[T.GRASS] = P.grass; TILE_COLORS[T.GRASS2] = P.grass2; TILE_COLORS[T.FOREST] = '#4A7C43';
  TILE_COLORS[T.SNOW] = P.snow; TILE_COLORS[T.MARSH] = P.marsh; TILE_COLORS[T.DUNE] = '#E4C98C';
  TILE_COLORS[T.FARM] = '#C9A86A'; TILE_COLORS[T.PLAZA] = '#C4B294'; TILE_COLORS[T.COBBLE] = P.cobble;
  TILE_COLORS[T.DIRT] = P.dirt; TILE_COLORS[T.BRIDGE] = '#9A6B4F'; TILE_COLORS[T.RIVER] = '#2E7FA3';
  TILE_COLORS[T.ROCK] = '#8A8D93';

  function diamond(ctx, cx, cy, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
  }

  function drawTile(ctx, view, x, y, type) {
    var c = LR.iso(x + 0.5, y + 0.5);
    var vary = ((LR.hash2(x, y, 5) - 0.5) * 22) | 0;
    diamond(ctx, c.x, c.y, LR.TW + 1, LR.TH + 1);
    ctx.fillStyle = shade(TILE_COLORS[type], vary);
    ctx.fill();

    var h1 = LR.hash2(x, y, 11), h2 = LR.hash2(x, y, 23), h3 = LR.hash2(x, y, 37);
    if (type === T.SEA || type === T.SHALLOW || type === T.RIVER) {
      // Animated shimmer strokes + foam flecks near shore.
      ctx.strokeStyle = type === T.SHALLOW ? 'rgba(233,251,255,0.75)' : 'rgba(160,225,235,0.5)';
      ctx.lineWidth = 2;
      var off = Math.sin(view.time * 1.6 + x * 1.3 + y * 2.1) * 5;
      ctx.beginPath();
      ctx.moveTo(c.x - 14 + off + h1 * 10, c.y - 2 + h2 * 6);
      ctx.lineTo(c.x + 2 + off + h1 * 10, c.y - 2 + h2 * 6);
      ctx.stroke();
      if (type === T.SHALLOW && h3 > 0.45) {
        ctx.strokeStyle = 'rgba(233,251,255,0.9)';
        ctx.beginPath(); ctx.arc(c.x + (h1 - 0.5) * 30, c.y + (h2 - 0.5) * 14, 5 + h3 * 5, 0.2, 2.6); ctx.stroke();
      }
    } else if (type === T.GRASS || type === T.GRASS2 || type === T.FOREST || type === T.MARSH) {
      // Ground detail: grass tufts, flowers, tiny stones (>3000 across the isle).
      var tufts = 2 + ((h1 * 3) | 0);
      ctx.strokeStyle = type === T.FOREST ? '#2F6B3F' : '#4E7D3A';
      ctx.lineWidth = 1.8;
      for (var i = 0; i < tufts; i++) {
        var gx = c.x + (LR.hash2(x, y, 50 + i) - 0.5) * 40;
        var gy = c.y + (LR.hash2(x, y, 70 + i) - 0.5) * 18;
        ctx.beginPath();
        ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 6);
        ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 3.5, gy - 7);
        ctx.stroke();
      }
      if (h2 > 0.72) {
        var flowerColors = ['#FF8FAB', '#FFC857', '#FFFFFF', '#C77DFF'];
        ctx.fillStyle = flowerColors[(h3 * 4) | 0];
        for (var f = 0; f < 3; f++) {
          ctx.beginPath();
          ctx.arc(c.x + (LR.hash2(x, y, 90 + f) - 0.5) * 38, c.y + (LR.hash2(x, y, 110 + f) - 0.5) * 16, 2.4, 0, 6.29);
          ctx.fill();
        }
      }
      if (type === T.MARSH && h3 > 0.6) {
        ctx.fillStyle = 'rgba(95,193,201,0.55)';
        ctx.beginPath(); ctx.ellipse(c.x, c.y, 13, 5, 0, 0, 6.29); ctx.fill();
      }
    } else if (type === T.FARM) {
      ctx.strokeStyle = 'rgba(122,84,40,0.55)'; ctx.lineWidth = 2.4;
      for (var r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(c.x - 20, c.y + r * 7 + 5); ctx.lineTo(c.x + 20, c.y + r * 7 - 5);
        ctx.stroke();
      }
      if (h1 > 0.4) {
        ctx.fillStyle = '#9CCB6B';
        for (var s = 0; s < 4; s++) {
          ctx.beginPath();
          ctx.arc(c.x - 15 + s * 10, c.y + (h2 - 0.5) * 10, 3, 0, 6.29); ctx.fill();
        }
      }
    } else if (type === T.COBBLE || type === T.PLAZA) {
      ctx.strokeStyle = 'rgba(90,74,52,0.4)'; ctx.lineWidth = 1.4;
      diamond(ctx, c.x, c.y, LR.TW * 0.55, LR.TH * 0.55); ctx.stroke();
      ctx.fillStyle = 'rgba(90,74,52,0.35)';
      ctx.beginPath(); ctx.arc(c.x + (h1 - 0.5) * 26, c.y + (h2 - 0.5) * 12, 2.2, 0, 6.29); ctx.fill();
    } else if (type === T.DIRT) {
      ctx.fillStyle = 'rgba(92,61,46,0.4)';
      ctx.beginPath(); ctx.arc(c.x + (h1 - 0.5) * 30, c.y + (h2 - 0.5) * 14, 2.6, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(c.x + (h3 - 0.5) * 30, c.y + (h1 - 0.5) * 14, 1.8, 0, 6.29); ctx.fill();
    } else if (type === T.BRIDGE) {
      ctx.strokeStyle = 'rgba(70,45,28,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x - 22, c.y - 6); ctx.lineTo(c.x + 22, c.y + 6);
      ctx.moveTo(c.x - 22, c.y + 4); ctx.lineTo(c.x + 22, c.y - 8);
      ctx.stroke();
    } else if (type === T.SAND || type === T.DUNE) {
      ctx.strokeStyle = 'rgba(180,150,90,0.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.x + (h1 - 0.5) * 24, c.y + (h2 - 0.5) * 10, 8, 0.3, 2.4); ctx.stroke();
      if (h3 > 0.8) {
        ctx.fillStyle = '#FFF6E5';
        ctx.beginPath(); ctx.arc(c.x + (h2 - 0.5) * 30, c.y, 2.4, 0, 6.29); ctx.fill();
      }
    } else if (type === T.SNOW) {
      if (h1 > 0.55) {
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath(); ctx.arc(c.x + (h2 - 0.5) * 34, c.y + (h3 - 0.5) * 14, 1.8, 0, 6.29); ctx.fill();
      }
    }
  }

  // Dashed, glowing, animated cyan route ribbon on the ground.
  function drawRoute(ctx, view, path) {
    if (!path || path.length < 2) return;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,60,80,0.55)'; ctx.lineWidth = 11;
    tracePath(ctx, path, 3); ctx.stroke();
    ctx.strokeStyle = P.route; ctx.lineWidth = 7;
    ctx.shadowColor = P.route; ctx.shadowBlur = 12;
    ctx.setLineDash([16, 11]);
    ctx.lineDashOffset = -view.time * 46;
    tracePath(ctx, path, 3); ctx.stroke();
    ctx.restore();
  }
  function tracePath(ctx, path, lift) {
    ctx.beginPath();
    for (var i = 0; i < path.length; i++) {
      var p = LR.iso(path[i].x + 0.5, path[i].y + 0.5);
      if (i === 0) ctx.moveTo(p.x, p.y - lift); else ctx.lineTo(p.x, p.y - lift);
    }
  }

  function shadow(ctx, sx, sy, rx) {
    ctx.fillStyle = 'rgba(20,33,61,0.26)';
    ctx.beginPath(); ctx.ellipse(sx, sy, rx, rx * 0.36, 0, 0, 6.29); ctx.fill();
  }

  function drawTree(ctx, sx, sy, tree, view) {
    var s = tree.s * (tree.big ? 1.25 : 1);
    shadow(ctx, sx, sy, 17 * s);
    ctx.save(); ctx.translate(sx, sy); ctx.scale(s, s);
    var sway = Math.sin(view.time * 1.3 + tree.seed * 9) * 1.6;
    if (tree.kind === 'pine') {
      ctx.fillStyle = '#5C3D2E'; ctx.fillRect(-3, -16, 6, 16);
      var greens = ['#24513A', '#2F6B3F', '#3A7D4C'];
      for (var i = 0; i < 3; i++) {
        var w = 30 - i * 7, baseY = -14 - i * 17;
        ctx.fillStyle = greens[i];
        ctx.beginPath();
        ctx.moveTo(-w / 2, baseY); ctx.lineTo(w / 2, baseY); ctx.lineTo(sway * (i + 1) * 0.5, baseY - 26);
        ctx.closePath(); ctx.fill();
      }
    } else if (tree.kind === 'palm') {
      ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -26, 13 + sway, -44); ctx.stroke();
      ctx.strokeStyle = '#3A9D5C'; ctx.lineWidth = 4;
      for (var f = 0; f < 6; f++) {
        var a = (f / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(13 + sway, -44);
        ctx.quadraticCurveTo(13 + sway + Math.cos(a) * 18, -52 + Math.sin(a) * 6,
          13 + sway + Math.cos(a) * 27, -42 + Math.sin(a) * 12);
        ctx.stroke();
      }
    } else {
      // oak / willow canopy: layered circles, willows droop
      ctx.fillStyle = '#5C3D2E';
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.lineTo(-2.5, -24); ctx.lineTo(2.5, -24); ctx.lineTo(4.5, 0);
      ctx.closePath(); ctx.fill();
      var droop = tree.kind === 'willow' ? 12 : 0;
      var blobs = [[0, -44, 21], [-15, -34, 15], [15, -34, 15], [-7, -52, 14], [8, -53, 13]];
      var cols = tree.kind === 'willow' ? ['#5E8C4A', '#6FA055', '#86B364'] : ['#2F6B3F', '#3E834E', '#5E9845'];
      blobs.forEach(function (b, bi) {
        ctx.fillStyle = cols[bi % cols.length];
        ctx.beginPath();
        ctx.ellipse(b[0] + sway, b[1] + droop * 0.4, b[2], b[2] * (tree.kind === 'willow' ? 1.05 : 0.82), 0, 0, 6.29);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(156,203,107,0.8)';
      ctx.beginPath(); ctx.ellipse(-6 + sway, -54 + droop * 0.4, 9, 6, -0.4, 0, 6.29); ctx.fill();
      if (tree.seed > 0.72) { // fruit dots
        ctx.fillStyle = '#FFC857';
        for (var d = 0; d < 5; d++) {
          ctx.beginPath();
          ctx.arc((LR.hash2(d, (tree.seed * 100) | 0, 3) - 0.5) * 34 + sway, -34 - LR.hash2(d, 7, 4) * 22, 2.3, 0, 6.29);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawBuilding(ctx, view, b, darkness) {
    var A = LR.iso(b.x, b.y), B = LR.iso(b.x + b.w, b.y);
    var C = LR.iso(b.x + b.w, b.y + b.d), D = LR.iso(b.x, b.y + b.d);
    var h = b.h;
    shadow(ctx, C.x - 8, C.y + 2, (b.w + b.d) * 15);
    function up(p, dy) { return { x: p.x, y: p.y - dy }; }
    function poly(points, fill) {
      ctx.fillStyle = fill; ctx.beginPath();
      points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.closePath(); ctx.fill();
    }
    poly([D, C, up(C, h), up(D, h)], shade(b.wall, -14));           // SW face
    poly([B, C, up(C, h), up(B, h)], shade(b.wall, -34));           // SE face
    // timber beams
    ctx.strokeStyle = 'rgba(92,61,46,0.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(D.x, D.y - h + 4); ctx.lineTo(C.x, C.y - h + 4);
    ctx.moveTo(B.x, B.y - h + 4); ctx.lineTo(C.x, C.y - h + 4);
    ctx.stroke();
    // hip roof with overhang
    var cx = (A.x + C.x) / 2, cy = (A.y + C.y) / 2 - h - 24 - b.w * 4;
    var eA = { x: A.x - 4, y: A.y - h + 2 }, eB = { x: B.x + 7, y: B.y - h + 2 };
    var eC = { x: C.x, y: C.y - h + 8 }, eD = { x: D.x - 7, y: D.y - h + 2 };
    poly([eD, eC, { x: cx, y: cy }], shade(b.roof, -16));
    poly([eC, eB, { x: cx, y: cy }], shade(b.roof, -40));
    poly([eB, eA, { x: cx, y: cy }], shade(b.roof, 12));
    poly([eA, eD, { x: cx, y: cy }], shade(b.roof, -4));
    ctx.fillStyle = '#FFC857';
    ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, 6.29); ctx.fill();
    // door + windows (golden when dark)
    var doorX = (D.x + C.x) / 2, doorY = (D.y + C.y) / 2;
    ctx.fillStyle = '#5C3D2E';
    ctx.fillRect(doorX - 6, doorY - 22, 12, 22);
    ctx.fillStyle = '#FFC857'; ctx.fillRect(doorX + 2.5, doorY - 12, 2.6, 2.6);
    var winGlow = darkness > 0.12 || LR.day.golden() > 0.35;
    ctx.fillStyle = winGlow ? '#FFD98A' : '#7FB6C9';
    var w1x = D.x + (C.x - D.x) * 0.22, w1y = D.y + (C.y - D.y) * 0.22;
    var w2x = B.x + (C.x - B.x) * 0.55, w2y = B.y + (C.y - B.y) * 0.55;
    ctx.fillRect(w1x - 5, w1y - h + 14, 10, 12);
    ctx.fillRect(w2x - 5, w2y - h + 14, 10, 12);
    ctx.strokeStyle = 'rgba(92,61,46,0.8)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(w1x - 5, w1y - h + 14, 10, 12);
    ctx.strokeRect(w2x - 5, w2y - h + 14, 10, 12);
    // chimney + drifting smoke puffs
    if (b.chimney) {
      var chX = cx + 16, chY = cy + 16;
      ctx.fillStyle = '#9A6B4F'; ctx.fillRect(chX - 4, chY - 14, 8, 15);
      for (var i = 0; i < 4; i++) {
        var t = (view.time * 0.22 + b.seed + i * 0.25) % 1;
        ctx.fillStyle = 'rgba(245,245,248,' + (0.5 * (1 - t)) + ')';
        ctx.beginPath();
        ctx.arc(chX + t * 20, chY - 18 - t * 44, 4.5 + t * 9, 0, 6.29);
        ctx.fill();
      }
    }
  }

  // ---- The 12 hand-drawn landmarks, each 2-4x house scale. ----
  function drawLandmark(ctx, view, lm, darkness) {
    var p = LR.iso(lm.x + 0.5, lm.y + 0.5);
    var x = p.x, y = p.y, time = view.time;
    ctx.save(); ctx.translate(x, y);
    if (lm.kind === 'lighthouse') {
      shadow(ctx, 0, 4, 44);
      // rocky base
      ctx.fillStyle = '#6E7278';
      ctx.beginPath(); ctx.ellipse(0, 0, 42, 15, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8A8D93';
      ctx.beginPath(); ctx.ellipse(-8, -4, 30, 11, 0, 0, 6.29); ctx.fill();
      // striped tower
      for (var i = 0; i < 5; i++) {
        var wBottom = 34 - i * 2.6, wTop = 34 - (i + 1) * 2.6;
        var yB = -6 - i * 30, yT = yB - 30;
        ctx.fillStyle = i % 2 === 0 ? '#F6ECD4' : '#C8553D';
        ctx.beginPath();
        ctx.moveTo(-wBottom / 2, yB); ctx.lineTo(wBottom / 2, yB);
        ctx.lineTo(wTop / 2, yT); ctx.lineTo(-wTop / 2, yT);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(20,33,61,0.16)';
        ctx.beginPath();
        ctx.moveTo(wBottom * 0.18, yB); ctx.lineTo(wBottom / 2, yB);
        ctx.lineTo(wTop / 2, yT); ctx.lineTo(wTop * 0.18, yT);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#14213D'; ctx.fillRect(-6, -34, 12, 26); // door
      ctx.fillStyle = '#FFD98A'; ctx.fillRect(-4, -96, 8, 11); ctx.fillRect(-4, -140, 8, 11);
      // gallery + lamp room + rotating beam
      ctx.fillStyle = '#3D405B'; ctx.fillRect(-20, -162, 40, 7);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-11, -184, 22, 22);
      ctx.fillStyle = '#FFF3C4'; ctx.fillRect(-6, -180, 12, 14);
      ctx.fillStyle = '#C8553D';
      ctx.beginPath(); ctx.moveTo(-15, -184); ctx.lineTo(15, -184); ctx.lineTo(0, -204); ctx.closePath(); ctx.fill();
      if (darkness > 0.1 || LR.day.golden() > 0.3) {
        var ang = time * 0.55;
        ctx.save();
        ctx.translate(0, -173); ctx.rotate(Math.sin(ang) * 0.5);
        var beam = ctx.createLinearGradient(0, 0, 320, 0);
        beam.addColorStop(0, 'rgba(255,220,140,0.4)');
        beam.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(320, -34); ctx.lineTo(320, 34); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (lm.kind === 'clocktower') {
      shadow(ctx, 0, 4, 40);
      ctx.fillStyle = '#E8DCC0'; ctx.fillRect(-21, -128, 42, 128);
      ctx.fillStyle = 'rgba(20,33,61,0.15)'; ctx.fillRect(8, -128, 13, 128);
      ctx.fillStyle = '#C8553D'; ctx.fillRect(-25, -138, 50, 12);
      ctx.beginPath(); ctx.moveTo(-25, -138); ctx.lineTo(25, -138); ctx.lineTo(0, -182); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(0, -186, 5, 0, 6.29); ctx.fill();
      // clock face showing the live game time
      ctx.fillStyle = '#FFF8E6'; ctx.beginPath(); ctx.arc(0, -104, 17, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#14213D'; ctx.lineWidth = 3; ctx.stroke();
      var mins = LR.day.minutes;
      var hAng = ((mins / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
      var mAng = (mins % 60) / 60 * Math.PI * 2 - Math.PI / 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(Math.cos(hAng) * 9, -104 + Math.sin(hAng) * 9); ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(Math.cos(mAng) * 13, -104 + Math.sin(mAng) * 13); ctx.stroke();
      ctx.fillStyle = '#5C3D2E'; ctx.fillRect(-8, -30, 16, 30);
      ctx.fillStyle = '#FFD98A'; ctx.fillRect(-13, -70, 9, 13); ctx.fillRect(5, -70, 9, 13);
      // bunting to the plaza
      ctx.strokeStyle = 'rgba(20,33,61,0.5)'; ctx.lineWidth = 1.6;
      var flagCols = ['#C8553D', '#FFC857', '#2E8B8B', '#E9C46A'];
      [-1, 1].forEach(function (side) {
        ctx.beginPath(); ctx.moveTo(0, -124);
        ctx.quadraticCurveTo(side * 52, -96, side * 92, -62); ctx.stroke();
        for (var f = 1; f < 7; f++) {
          var t = f / 7;
          var fx = side * 92 * t, fy = -124 + (62 * t) + Math.sin(t * Math.PI) * 16;
          ctx.fillStyle = flagCols[f % 4];
          ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx + 5, fy); ctx.lineTo(fx, fy + 11); ctx.closePath(); ctx.fill();
        }
      });
    } else if (lm.kind === 'windmill') {
      shadow(ctx, 0, 4, 38);
      ctx.fillStyle = '#F2E6C9';
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.lineTo(14, -104); ctx.lineTo(-14, -104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(20,33,61,0.14)';
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(24, 0); ctx.lineTo(14, -104); ctx.lineTo(5, -104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2E8B8B';
      ctx.beginPath(); ctx.moveTo(-19, -104); ctx.lineTo(19, -104); ctx.lineTo(0, -132); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5C3D2E'; ctx.fillRect(-7, -28, 14, 28);
      ctx.fillStyle = '#FFD98A'; ctx.fillRect(-5, -72, 10, 12);
      // four lattice sails, turning slowly
      ctx.save(); ctx.translate(0, -108); ctx.rotate(time * 0.35);
      for (var s = 0; s < 4; s++) {
        ctx.save(); ctx.rotate(s * Math.PI / 2);
        ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
        ctx.fillStyle = 'rgba(246,236,212,0.92)';
        ctx.fillRect(2, -62, 17, 44);
        ctx.strokeStyle = 'rgba(138,90,51,0.7)'; ctx.lineWidth = 1.6;
        ctx.strokeRect(2, -62, 17, 44);
        ctx.beginPath(); ctx.moveTo(2, -48); ctx.lineTo(19, -48); ctx.moveTo(2, -33); ctx.lineTo(19, -33); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#C8553D'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.29); ctx.fill();
      ctx.restore();
      // flour sacks + cart
      ctx.fillStyle = '#E8DCC0';
      ctx.beginPath(); ctx.ellipse(30, -5, 10, 8, 0, 0, 6.29); ctx.ellipse(42, -4, 9, 7, 0, 0, 6.29); ctx.fill();
    } else if (lm.kind === 'bridge') {
      // Stone rails + lamp pillars over the deck (deck tiles drawn as terrain).
      var a = LR.iso(lm.x - 4.5, lm.y - 1.2), b = LR.iso(lm.x + 4.5, lm.y - 1.2);
      var c = LR.iso(lm.x - 4.5, lm.y + 2.2), d = LR.iso(lm.x + 4.5, lm.y + 2.2);
      ctx.restore(); ctx.save();
      [[a, b], [c, d]].forEach(function (rail) {
        ctx.strokeStyle = '#8A7A5F'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rail[0].x, rail[0].y - 20);
        ctx.quadraticCurveTo((rail[0].x + rail[1].x) / 2, (rail[0].y + rail[1].y) / 2 - 34, rail[1].x, rail[1].y - 20);
        ctx.stroke();
        ctx.strokeStyle = '#B9A88C'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rail[0].x, rail[0].y - 24);
        ctx.quadraticCurveTo((rail[0].x + rail[1].x) / 2, (rail[0].y + rail[1].y) / 2 - 38, rail[1].x, rail[1].y - 24);
        ctx.stroke();
        for (var i = 0; i <= 6; i++) {
          var t = i / 6;
          var px = rail[0].x + (rail[1].x - rail[0].x) * t;
          var py = rail[0].y + (rail[1].y - rail[0].y) * t - 20 - Math.sin(t * Math.PI) * 12;
          ctx.fillStyle = '#9A8A6E'; ctx.fillRect(px - 2.5, py, 5, 20);
        }
      });
      // banner poles at mid-span
      [a, c].forEach(function (base, bi) {
        var mx = base.x + (bi === 0 ? (b.x - a.x) / 2 : (d.x - c.x) / 2);
        var my = base.y + (bi === 0 ? (b.y - a.y) / 2 : (d.y - c.y) / 2) - 30;
        ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(mx, my + 14); ctx.lineTo(mx, my - 34); ctx.stroke();
        ctx.fillStyle = bi === 0 ? '#C8553D' : '#2E8B8B';
        var wave = Math.sin(time * 3 + bi) * 3;
        ctx.beginPath();
        ctx.moveTo(mx, my - 34); ctx.lineTo(mx + 24, my - 28 + wave); ctx.lineTo(mx, my - 20);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(mx, my - 37, 3.6, 0, 6.29); ctx.fill();
      });
    } else if (lm.kind === 'observatory') {
      shadow(ctx, 0, 4, 42);
      ctx.fillStyle = '#DDE3EA'; ctx.fillRect(-27, -66, 54, 66);
      ctx.fillStyle = 'rgba(20,33,61,0.16)'; ctx.fillRect(10, -66, 17, 66);
      ctx.fillStyle = '#2E8B8B';
      ctx.beginPath(); ctx.arc(0, -66, 30, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-11, -84, 10, 15, -0.5, 0, 6.29); ctx.fill();
      // telescope poking from the dome slit
      ctx.save(); ctx.translate(8, -88); ctx.rotate(-0.62);
      ctx.fillStyle = '#C8553D'; ctx.fillRect(0, -6, 52, 12);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(44, -7.5, 9, 15);
      ctx.fillStyle = '#14213D'; ctx.fillRect(-8, -4, 9, 8);
      ctx.restore();
      ctx.fillStyle = '#5C3D2E'; ctx.fillRect(-7, -26, 14, 26);
      ctx.fillStyle = '#BFE9F2'; ctx.fillRect(-20, -48, 10, 12); ctx.fillRect(11, -48, 10, 12);
      // star chart board
      ctx.fillStyle = '#14213D'; ctx.fillRect(32, -34, 24, 30);
      ctx.fillStyle = '#FFFFFF';
      for (var st = 0; st < 9; st++) {
        ctx.beginPath();
        ctx.arc(36 + LR.hash2(st, 4, 8) * 16, -30 + LR.hash2(st, 9, 2) * 22, 1.5, 0, 6.29); ctx.fill();
      }
    } else if (lm.kind === 'springs') {
      // Steaming turquoise pools ringed with stones and lanterns.
      [[0, 0, 52], [-44, 14, 30], [46, 12, 34]].forEach(function (pool, pi) {
        ctx.fillStyle = '#8A7A5F';
        ctx.beginPath(); ctx.ellipse(pool[0], pool[1], pool[2], pool[2] * 0.42, 0, 0, 6.29); ctx.fill();
        var grad = ctx.createRadialGradient(pool[0], pool[1], 4, pool[0], pool[1], pool[2]);
        grad.addColorStop(0, '#9BE8E2'); grad.addColorStop(1, '#3FA7B8');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.ellipse(pool[0], pool[1], pool[2] - 7, (pool[2] - 7) * 0.42, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(233,251,255,0.8)'; ctx.lineWidth = 2;
        var ripple = (time * 0.5 + pi * 0.37) % 1;
        ctx.beginPath();
        ctx.ellipse(pool[0], pool[1], 8 + ripple * (pool[2] - 16), (8 + ripple * (pool[2] - 16)) * 0.42, 0, 0, 6.29);
        ctx.globalAlpha = 1 - ripple; ctx.stroke(); ctx.globalAlpha = 1;
        for (var i = 0; i < 5; i++) {
          var t = (time * 0.16 + i * 0.2 + pi * 0.13) % 1;
          ctx.fillStyle = 'rgba(255,255,255,' + (0.4 * (1 - t)) + ')';
          ctx.beginPath();
          ctx.arc(pool[0] + Math.sin(i * 7 + time) * 16, pool[1] - 8 - t * 52, 6 + t * 13, 0, 6.29);
          ctx.fill();
        }
      });
    } else if (lm.kind === 'stones') {
      shadow(ctx, 0, 6, 62);
      // ring of standing stones around a carved altar
      for (var i = 0; i < 9; i++) {
        var a = (i / 9) * Math.PI * 2 + 0.2;
        var sx = Math.cos(a) * 58, sy = Math.sin(a) * 27;
        var tall = 52 + LR.hash2(i, 3, 6) * 30;
        ctx.fillStyle = i % 2 ? '#7C828A' : '#8A8D93';
        ctx.save(); ctx.translate(sx, sy); ctx.rotate((LR.hash2(i, 8, 1) - 0.5) * 0.14);
        ctx.beginPath();
        ctx.moveTo(-11, 0); ctx.lineTo(-8, -tall); ctx.lineTo(7, -tall - 6); ctx.lineTo(11, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(20,33,61,0.2)'; ctx.fillRect(2, -tall, 8, tall);
        ctx.fillStyle = '#5E8C4A';
        ctx.beginPath(); ctx.ellipse(-4, -tall + 8, 6, 4, 0.4, 0, 6.29); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#6E7278';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 13, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8A8D93'; ctx.fillRect(-17, -16, 34, 13);
      ctx.fillStyle = '#FFC857';
      ctx.beginPath(); ctx.arc(0, -22, 5 + Math.sin(time * 3) * 1.2, 0, 6.29); ctx.fill();
    } else if (lm.kind === 'shrine') {
      shadow(ctx, 0, 4, 48);
      // vermilion torii-style gate + the First Lantern itself
      ctx.fillStyle = '#C8553D';
      ctx.fillRect(-34, -96, 11, 96); ctx.fillRect(23, -96, 11, 96);
      ctx.fillStyle = '#A63E2A';
      ctx.beginPath();
      ctx.moveTo(-52, -108); ctx.quadraticCurveTo(0, -122, 52, -108);
      ctx.lineTo(48, -94); ctx.quadraticCurveTo(0, -106, -48, -94);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-40, -84, 80, 9);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-4, -104, 8, 20);
      // stone lantern, always burning
      ctx.fillStyle = '#8A8D93'; ctx.fillRect(-7, -34, 14, 34);
      ctx.fillStyle = '#6E7278'; ctx.fillRect(-13, -46, 26, 12);
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-8, -44, 16, 9);
      ctx.fillStyle = '#FFF3C4'; ctx.fillRect(-4, -42.5, 8, 6);
      ctx.fillStyle = '#8A8D93';
      ctx.beginPath(); ctx.moveTo(-16, -46); ctx.lineTo(16, -46); ctx.lineTo(0, -60); ctx.closePath(); ctx.fill();
      // prayer flags
      var cols = ['#C8553D', '#FFC857', '#2E8B8B', '#5B7DB1', '#F6ECD4'];
      [-1, 1].forEach(function (side) {
        ctx.strokeStyle = 'rgba(20,33,61,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(side * 28, -92);
        ctx.quadraticCurveTo(side * 62, -70, side * 84, -34); ctx.stroke();
        for (var f = 1; f < 6; f++) {
          var t = f / 6;
          ctx.fillStyle = cols[f % cols.length];
          ctx.fillRect(side * (28 + 56 * t) - 4, -92 + 58 * t + Math.sin(t * 3.14) * 8, 8, 10);
        }
      });
    } else if (lm.kind === 'mine') {
      shadow(ctx, 0, 4, 46);
      // rocky hill with a timbered tunnel mouth
      ctx.fillStyle = '#7C6A58';
      ctx.beginPath();
      ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-40, -74, 0, -82);
      ctx.quadraticCurveTo(44, -76, 58, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#94806A';
      ctx.beginPath();
      ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-40, -74, -6, -80);
      ctx.quadraticCurveTo(-26, -40, -24, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2A211C';
      ctx.beginPath();
      ctx.moveTo(-19, 0); ctx.lineTo(-19, -34); ctx.quadraticCurveTo(0, -52, 19, -34); ctx.lineTo(19, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(-21, -38); ctx.lineTo(21, -38); ctx.lineTo(21, 0); ctx.stroke();
      ctx.fillStyle = '#FFC857'; ctx.fillRect(-4, -46, 8, 8);
      // copper crystals glinting on the hill
      ctx.fillStyle = '#E07856';
      [[-38, -44], [34, -52], [44, -26], [-48, -20]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0], c[1] - 12); ctx.lineTo(c[0] + 6, c[1]); ctx.lineTo(c[0] - 6, c[1]);
        ctx.closePath(); ctx.fill();
      });
      // rails + ore cart
      ctx.strokeStyle = '#5C4A38'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(-16, 30); ctx.moveTo(7, 2); ctx.lineTo(2, 30); ctx.stroke();
      ctx.fillStyle = '#6E4A2F'; ctx.fillRect(24, -16, 26, 15);
      ctx.fillStyle = '#E07856';
      ctx.beginPath(); ctx.arc(31, -18, 5, 0, 6.29); ctx.arc(41, -19, 6, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#22252D';
      ctx.beginPath(); ctx.arc(30, 1, 4.5, 0, 6.29); ctx.arc(45, 1, 4.5, 0, 6.29); ctx.fill();
    } else if (lm.kind === 'lookout') {
      shadow(ctx, 0, 4, 30);
      ctx.strokeStyle = '#6E4A2F'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(-11, -84); ctx.moveTo(18, 0); ctx.lineTo(11, -84);
      ctx.moveTo(-15, -42); ctx.lineTo(15, -42); ctx.moveTo(-17, -8); ctx.lineTo(13, -76);
      ctx.moveTo(17, -8); ctx.lineTo(-13, -76);
      ctx.stroke();
      ctx.fillStyle = '#8A5A33'; ctx.fillRect(-22, -92, 44, 9);
      ctx.fillStyle = '#F2E6C9'; ctx.fillRect(-17, -122, 34, 30);
      ctx.fillStyle = '#2E8B8B';
      ctx.beginPath(); ctx.moveTo(-22, -122); ctx.lineTo(22, -122); ctx.lineTo(0, -146); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#BFE9F2'; ctx.fillRect(-12, -116, 24, 13);
      ctx.strokeStyle = '#5C3D2E'; ctx.lineWidth = 2; ctx.strokeRect(-12, -116, 24, 13);
      ctx.fillStyle = '#C8553D';
      var wv = Math.sin(time * 4) * 3;
      ctx.beginPath(); ctx.moveTo(0, -146); ctx.lineTo(20, -141 + wv); ctx.lineTo(0, -135); ctx.closePath(); ctx.fill();
    } else if (lm.kind === 'obelisk') {
      shadow(ctx, 0, 4, 30);
      ctx.fillStyle = '#C9B18C'; ctx.fillRect(-20, -12, 40, 12);
      ctx.fillStyle = '#E0CDA6';
      ctx.beginPath();
      ctx.moveTo(-11, -12); ctx.lineTo(-7, -118); ctx.lineTo(0, -140); ctx.lineTo(7, -118); ctx.lineTo(11, -12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(20,33,61,0.16)';
      ctx.beginPath();
      ctx.moveTo(2, -12); ctx.lineTo(4, -118); ctx.lineTo(7, -118); ctx.lineTo(11, -12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#C8553D';
      ctx.beginPath(); ctx.arc(0, -96, 6, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(138,90,51,0.8)'; ctx.lineWidth = 2;
      for (var i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-5, -78 + i * 15); ctx.lineTo(5, -78 + i * 15); ctx.stroke();
      }
      ctx.fillStyle = '#FFC857';
      ctx.beginPath(); ctx.arc(0, -140, 4 + Math.sin(time * 2.4) * 1, 0, 6.29); ctx.fill();
    } else if (lm.kind === 'arch') {
      // A drowned stone arch rising from the shallows, gulls nesting on top.
      ctx.strokeStyle = 'rgba(233,251,255,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 4, 46, 13, 0, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#7C828A';
      ctx.fillRect(-40, -58, 15, 62); ctx.fillRect(25, -58, 15, 62);
      ctx.fillStyle = 'rgba(20,33,61,0.18)'; ctx.fillRect(33, -58, 7, 62);
      ctx.strokeStyle = '#8A8D93'; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.arc(0, -56, 33, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = '#5E8C4A'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(-6, -58, 33, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(10, -94, 7, 4.5, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFC857'; ctx.fillRect(15, -96, 5, 2);
    }
    ctx.restore();
  }

  var LANDMARK_LABEL_LIFT = {
    lighthouse: 222, clocktower: 200, windmill: 188, bridge: 160, observatory: 150,
    springs: 84, stones: 118, shrine: 142, mine: 112, lookout: 164, obelisk: 160, arch: 118
  };

  function drawLamp(ctx, sx, sy, darkness, view) {
    shadow(ctx, sx, sy, 9);
    ctx.strokeStyle = '#2B3448'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 40); ctx.stroke();
    ctx.fillStyle = '#14213D'; ctx.fillRect(sx - 6, sy - 54, 12, 15);
    var lit = darkness > 0.08 || LR.day.golden() > 0.25;
    ctx.fillStyle = lit ? '#FFC857' : '#C9D6DF';
    ctx.fillRect(sx - 4, sy - 52, 8, 11);
    if (lit) {
      ctx.fillStyle = '#FFF3C4'; ctx.fillRect(sx - 2, sy - 50, 4, 7);
    }
    ctx.fillStyle = '#2B3448';
    ctx.beginPath(); ctx.moveTo(sx - 8, sy - 54); ctx.lineTo(sx + 8, sy - 54); ctx.lineTo(sx, sy - 62); ctx.closePath(); ctx.fill();
  }

  function drawBeacon(ctx, sx, sy, beacon, view, darkness) {
    shadow(ctx, sx, sy, 20);
    ctx.fillStyle = '#6E7278';
    ctx.beginPath(); ctx.ellipse(sx, sy, 19, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8A5A33'; ctx.fillRect(sx - 3.5, sy - 44, 7, 44);
    ctx.fillStyle = '#5C3D2E'; ctx.fillRect(sx - 13, sy - 58, 26, 7);
    if (beacon.lit) {
      var flick = Math.sin(view.time * 9 + sx) * 2.5;
      var flame = ctx.createRadialGradient(sx, sy - 66, 2, sx, sy - 66, 26);
      flame.addColorStop(0, '#FFF3C4'); flame.addColorStop(0.45, '#FFC857'); flame.addColorStop(1, 'rgba(232,110,46,0)');
      ctx.fillStyle = flame;
      ctx.beginPath(); ctx.ellipse(sx, sy - 68, 15, 22 + flick, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#E86E2E';
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 56);
      ctx.quadraticCurveTo(sx - 4, sy - 84 - flick, sx, sy - 92 - flick);
      ctx.quadraticCurveTo(sx + 5, sy - 82, sx + 8, sy - 56);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFD98A';
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 56);
      ctx.quadraticCurveTo(sx, sy - 76 - flick, sx + 4, sy - 56);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#4A3A2C';
      ctx.beginPath(); ctx.ellipse(sx, sy - 58, 11, 5, 0, 0, 6.29); ctx.fill();
      // unlit beacons pulse a faint gold ring so the objective reads at a glance
      var pulse = (view.time * 0.8) % 1;
      ctx.strokeStyle = 'rgba(255,200,87,' + (0.75 * (1 - pulse)) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(sx, sy + 2, 16 + pulse * 22, (16 + pulse * 22) * 0.42, 0, 0, 6.29); ctx.stroke();
    }
  }

  function drawPump(ctx, sx, sy) {
    shadow(ctx, sx, sy, 15);
    ctx.fillStyle = '#C8553D'; ctx.fillRect(sx - 10, sy - 38, 20, 38);
    ctx.fillStyle = '#A63E2A'; ctx.fillRect(sx + 3, sy - 38, 7, 38);
    ctx.fillStyle = '#FFF8E6'; ctx.fillRect(sx - 7, sy - 34, 14, 15);
    ctx.fillStyle = '#14213D';
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('FUEL', sx, sy - 23);
    ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(sx, sy - 43, 6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#22252D'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx + 10, sy - 30); ctx.quadraticCurveTo(sx + 20, sy - 18, sx + 15, sy - 4); ctx.stroke();
  }

  function drawShard(ctx, sx, sy, shard, view) {
    var bobY = Math.sin(view.time * 2.6 + shard.phase) * 4;
    ctx.save(); ctx.translate(sx, sy - 16 + bobY);
    ctx.shadowColor = '#FFC857'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#FFC857';
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 13); ctx.lineTo(-8, 0);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,200,87,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx, sy + 2, 11, 4.5, 0, 0, 6.29); ctx.stroke();
  }

  function drawLetter(ctx, sx, sy, letter, view) {
    var bobY = Math.sin(view.time * 2.2 + letter.phase) * 3;
    ctx.save(); ctx.translate(sx, sy - 14 + bobY); ctx.rotate(Math.sin(view.time + letter.phase) * 0.12);
    ctx.fillStyle = '#FFF8E6'; ctx.fillRect(-11, -7, 22, 14);
    ctx.strokeStyle = '#C8553D'; ctx.lineWidth = 1.8; ctx.strokeRect(-11, -7, 22, 14);
    ctx.beginPath(); ctx.moveTo(-11, -7); ctx.lineTo(0, 2); ctx.lineTo(11, -7); ctx.stroke();
    ctx.fillStyle = '#C8553D'; ctx.beginPath(); ctx.arc(0, 2, 3, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // Main world draw. state carries player/quest/route; view carries camera.
  function draw(ctx, view, state) {
    var world = LR.world;
    var darkness = LR.day.darkness();
    var golden = LR.day.golden();

    // Sea backdrop (screen space) so the horizon never shows void.
    var seaGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    seaGrad.addColorStop(0, shade(P.sea, 26));
    seaGrad.addColorStop(1, shade(P.sea, -18));
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(view.zoom, view.zoom);
    ctx.translate(-view.camX, -view.camY);

    var viewL = view.camX - VIEW_W / 2 / view.zoom - 90;
    var viewR = view.camX + VIEW_W / 2 / view.zoom + 90;
    var viewT = view.camY - VIEW_H / 2 / view.zoom - 130;
    var viewB = view.camY + VIEW_H / 2 / view.zoom + 90;

    // Terrain tiles in painter order (back to front).
    for (var sum = 0; sum <= (LR.W - 1) + (LR.H - 1); sum++) {
      for (var x = Math.max(0, sum - (LR.H - 1)); x <= Math.min(LR.W - 1, sum); x++) {
        var y = sum - x;
        var c = LR.iso(x + 0.5, y + 0.5);
        if (c.x < viewL || c.x > viewR || c.y < viewT || c.y > viewB) continue;
        drawTile(ctx, view, x, y, world.terrain[y * LR.W + x]);
      }
    }

    // Route ribbon sits on the ground, under every object.
    drawRoute(ctx, view, state.routePath);

    // Gather visible drawables, sort by depth (x + y), draw back-to-front.
    var items = [];
    function add(kind, x, y, ref) {
      var p = LR.iso(x, y);
      if (p.x < viewL - 60 || p.x > viewR + 60 || p.y < viewT - 60 || p.y > viewB + 120) return;
      items.push({ kind: kind, x: x, y: y, depth: x + y, ref: ref });
    }
    world.trees.forEach(function (t) { add('tree', t.x, t.y, t); });
    world.buildings.forEach(function (b) { add('building', b.x + b.w / 2, b.y + b.d, b); });
    LR.LANDMARKS.forEach(function (lm) { add('landmark', lm.x + 0.5, lm.y + 0.5, lm); });
    world.lamps.forEach(function (l) { add('lamp', l.x, l.y, l); });
    world.fences.forEach(function (f) { add('fence', f.x + 0.5, f.y + 0.5, f); });
    world.rocks.forEach(function (r) { add('rock', r.x, r.y, r); });
    world.pumps.forEach(function (p) { add('pump', p.x, p.y, p); });
    world.beacons.forEach(function (b) { add('beacon', b.x, b.y, b); });
    world.shards.forEach(function (s) { if (!s.taken) add('shard', s.x, s.y, s); });
    world.letters.forEach(function (l) { if (!l.taken) add('letter', l.x, l.y, l); });
    LR.entities.villagers.forEach(function (v) { add('npc', v.x, v.y, v); });
    LR.entities.questNpcs.forEach(function (n) { add('npc', n.x, n.y, n); });
    LR.entities.animals.forEach(function (a) { add('animal', a.x, a.y, a); });
    LR.life.boats.forEach(function (b) { add('boat', b.x, b.y, b); });
    LR.life.stalls.forEach(function (s) { add('stall', s.x, s.y, s); });
    add('pet', LR.life.pet.x, LR.life.pet.y, null);
    add('postbox', 36.5, 39.5, null);
    if (!LR.vehicle.mounted) add('scooter', LR.vehicle.x, LR.vehicle.y, null);
    add('player', state.player.x, state.player.y, null);
    items.sort(function (a, b) { return a.depth - b.depth; });

    items.forEach(function (item) {
      var p = LR.iso(item.x, item.y);
      switch (item.kind) {
        case 'tree': drawTree(ctx, p.x, p.y, item.ref, view); break;
        case 'building': drawBuilding(ctx, view, item.ref, darkness); break;
        case 'landmark': drawLandmark(ctx, view, item.ref, darkness); break;
        case 'lamp': drawLamp(ctx, p.x, p.y, darkness, view); break;
        case 'fence':
          ctx.fillStyle = '#8A5A33';
          ctx.fillRect(p.x - 2, p.y - 15, 4.4, 15);
          ctx.fillRect(p.x - 15, p.y - 12, 30, 3.4);
          ctx.fillRect(p.x - 15, p.y - 6, 30, 3);
          break;
        case 'rock':
          shadow(ctx, p.x, p.y, 13 * item.ref.s);
          ctx.fillStyle = '#8A8D93';
          ctx.beginPath();
          ctx.moveTo(p.x - 13 * item.ref.s, p.y);
          ctx.lineTo(p.x - 6 * item.ref.s, p.y - 13 * item.ref.s);
          ctx.lineTo(p.x + 5 * item.ref.s, p.y - 16 * item.ref.s);
          ctx.lineTo(p.x + 13 * item.ref.s, p.y);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.moveTo(p.x - 6 * item.ref.s, p.y - 13 * item.ref.s);
          ctx.lineTo(p.x + 5 * item.ref.s, p.y - 16 * item.ref.s);
          ctx.lineTo(p.x + 2 * item.ref.s, p.y - 6 * item.ref.s);
          ctx.closePath(); ctx.fill();
          break;
        case 'pump': drawPump(ctx, p.x, p.y); break;
        case 'beacon': drawBeacon(ctx, p.x, p.y, item.ref, view, darkness); break;
        case 'shard': drawShard(ctx, p.x, p.y, item.ref, view); break;
        case 'letter': drawLetter(ctx, p.x, p.y, item.ref, view); break;
        case 'postbox':
          shadow(ctx, p.x, p.y, 13);
          ctx.fillStyle = '#C8553D'; ctx.fillRect(p.x - 9, p.y - 34, 18, 34);
          ctx.beginPath(); ctx.arc(p.x, p.y - 34, 9, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#14213D'; ctx.fillRect(p.x - 6, p.y - 36, 12, 3.4);
          ctx.fillStyle = '#FFF8E6'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
          ctx.fillText('POST', p.x, p.y - 16);
          break;
        case 'animal': LR.entities.drawAnimal(ctx, p.x, p.y, item.ref); break;
        case 'boat': LR.life.drawBoat(ctx, p.x, p.y, item.ref, view.time); break;
        case 'stall': LR.life.drawStall(ctx, p.x, p.y, item.ref, view.time); break;
        case 'pet': LR.life.drawPet(ctx, p.x, p.y, view.time); break;
        case 'npc': {
          var n = item.ref;
          LR.entities.drawPerson(ctx, p.x, p.y, {
            tunic: n.tunic, skin: n.skin, hair: n.hair, hat: n.hat,
            facing: n.facing, moving: n.moving, phase: n.phase, scale: 1.12
          });
          if (n.quest && n.marker) {
            var bobM = Math.sin(view.time * 3.4 + n.phase) * 4;
            ctx.fillStyle = '#FFC857';
            ctx.beginPath(); ctx.arc(p.x, p.y - 78 + bobM, 13, 0, 6.29); ctx.fill();
            ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2.6; ctx.stroke();
            ctx.fillStyle = '#14213D';
            ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(n.marker, p.x, p.y - 77 + bobM);
            ctx.textBaseline = 'alphabetic';
          }
          break;
        }
        case 'scooter':
          LR.vehicle.draw(ctx, p.x, p.y, view.time);
          break;
        case 'player': {
          var pl = state.player;
          // pulsing gold ring under the hero: the eye lands here first
          var ringPulse = 1 + Math.sin(view.time * 4) * 0.07;
          ctx.strokeStyle = 'rgba(255,200,87,0.95)'; ctx.lineWidth = 3.4;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 27 * ringPulse, 11 * ringPulse, 0, 0, 6.29); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,248,230,0.65)'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 33 * ringPulse, 13.5 * ringPulse, 0, 0, 6.29); ctx.stroke();
          if (LR.vehicle.mounted) {
            // dust trail under the scooter
            LR.vehicle.dust.forEach(function (dust) {
              var dp = LR.iso(dust.x, dust.y);
              ctx.fillStyle = 'rgba(216,196,160,' + (0.4 * dust.life / dust.maxLife) + ')';
              ctx.beginPath(); ctx.arc(dp.x, dp.y - 6, dust.r, 0, 6.29); ctx.fill();
            });
            LR.vehicle.draw(ctx, p.x, p.y, view.time);
            LR.entities.drawPerson(ctx, p.x - 2, p.y - 30, {
              tunic: '#1F7A7A', skin: '#F1C27D', hair: '#3B2A20', hat: 'cap',
              facing: pl.facing, moving: false, phase: view.time * 2,
              scarf: true, lantern: true, satchel: true, hero: true, scale: 1.38
            });
          } else {
            LR.entities.drawPerson(ctx, p.x, p.y, {
              tunic: '#1F7A7A', skin: '#F1C27D', hair: '#3B2A20', hat: 'cap',
              facing: pl.facing, moving: pl.moving, phase: pl.phase,
              scarf: true, lantern: true, satchel: true, hero: true, scale: 1.48
            });
          }
          break;
        }
      }
    });

    // Second route pass over decks and rails: the ribbon never breaks.
    ctx.save(); ctx.globalAlpha = 0.62;
    drawRoute(ctx, view, state.routePath);
    ctx.restore();

    // String lights over the lanes, then the balloon above everything.
    LR.life.drawSwags(ctx, view.time);
    LR.life.drawBalloon(ctx, view, state);

    // Hero nameplate: who you are, readable in any screenshot.
    var heroP = LR.iso(state.player.x, state.player.y);
    var plateY = heroP.y - (LR.vehicle.mounted ? 118 : 96);
    ctx.font = 'bold 14px Georgia, serif';
    var plateW = ctx.measureText('YOU · COURIER').width + 24;
    ctx.fillStyle = 'rgba(20,33,61,0.88)';
    ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(heroP.x - plateW / 2, plateY - 15, plateW, 24, 12);
    else ctx.rect(heroP.x - plateW / 2, plateY - 15, plateW, 24);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFC857'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('YOU · COURIER', heroP.x, plateY - 2);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFC857';
    ctx.beginPath();
    ctx.moveTo(heroP.x - 6, plateY + 9); ctx.lineTo(heroP.x + 6, plateY + 9);
    ctx.lineTo(heroP.x, plateY + 18); ctx.closePath(); ctx.fill();

    // Seagulls above the harbor.
    LR.entities.gulls.forEach(function (g) {
      var a = g.phase + view.time * g.speed;
      var gx = g.cx + Math.cos(a) * g.r, gy = g.cy + Math.sin(a) * g.r;
      var gp = LR.iso(gx, gy);
      if (gp.x < viewL || gp.x > viewR || gp.y < viewT || gp.y > viewB) return;
      LR.entities.drawGull(ctx, gp.x, gp.y - g.height + Math.sin(view.time * 2 + g.phase) * 6,
        view.time * 9 + g.phase * 7);
    });

    // Speech bubble over the staged / nearest quest NPC.
    if (state.bubble) {
      var bp = LR.iso(state.bubble.x, state.bubble.y);
      ctx.font = 'bold 17px Georgia, serif';
      var textW = ctx.measureText(state.bubble.text).width + 30;
      var bx = bp.x - textW / 2, by = bp.y - 138;
      ctx.fillStyle = 'rgba(255,248,230,0.96)';
      ctx.strokeStyle = '#14213D'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, textW, 36, 12); else ctx.rect(bx, by, textW, 36);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bp.x - 7, by + 35); ctx.lineTo(bp.x + 7, by + 35); ctx.lineTo(bp.x, by + 48);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#14213D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(state.bubble.text, bp.x, by + 19);
      ctx.textBaseline = 'alphabetic';
    }

    ctx.restore();

    // ---- Atmosphere overlays (screen space) ----
    if (golden > 0.03) {
      ctx.fillStyle = 'rgba(255,150,60,' + (0.14 * golden) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (darkness > 0.02) {
      // Night tint capped at 40% so the world never goes unreadable.
      ctx.fillStyle = 'rgba(16,24,64,' + (0.4 * darkness) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (LR.day.weather === 'cloudy') {
      ctx.fillStyle = 'rgba(90,105,130,0.12)';
      for (var ci = 0; ci < 4; ci++) {
        var cloudX = ((view.time * 14 + ci * 380) % 1600) - 160;
        ctx.beginPath(); ctx.ellipse(cloudX, 90 + ci * 150, 260, 62, 0, 0, 6.29); ctx.fill();
      }
    }

    // ---- Additive glows after the tint: lanterns, lamps, beacons, headlight ----
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    function glow(sx, sy, r, alpha) {
      var g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
      g.addColorStop(0, 'rgba(255,200,87,' + alpha + ')');
      g.addColorStop(1, 'rgba(255,200,87,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.29); ctx.fill();
    }
    var glowStrength = 0.25 + darkness * 0.75 + golden * 0.3;
    var playerScreen = toScreen(view, state.player.x, state.player.y);
    glow(playerScreen.x - 12, playerScreen.y - 44, 105, 0.42 * glowStrength);
    world.lamps.forEach(function (l) {
      var s = toScreen(view, l.x, l.y);
      if (s.x < -80 || s.x > VIEW_W + 80 || s.y < -80 || s.y > VIEW_H + 80) return;
      glow(s.x, s.y - 46 * view.zoom, 62 * view.zoom, 0.34 * glowStrength);
    });
    world.beacons.forEach(function (b) {
      var s = toScreen(view, b.x, b.y);
      if (s.x < -160 || s.x > VIEW_W + 160 || s.y < -400 || s.y > VIEW_H + 80) return;
      if (b.lit) {
        glow(s.x, s.y - 68 * view.zoom, 130 * view.zoom, 0.5 * glowStrength);
        // pillar of light into the sky
        var beamGrad = ctx.createLinearGradient(0, s.y - 70 * view.zoom, 0, s.y - 460 * view.zoom);
        beamGrad.addColorStop(0, 'rgba(255,210,110,' + (0.55 * glowStrength) + ')');
        beamGrad.addColorStop(1, 'rgba(255,210,110,0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(s.x - 9 * view.zoom, s.y - 66 * view.zoom);
        ctx.lineTo(s.x + 9 * view.zoom, s.y - 66 * view.zoom);
        ctx.lineTo(s.x + 30 * view.zoom, s.y - 460 * view.zoom);
        ctx.lineTo(s.x - 30 * view.zoom, s.y - 460 * view.zoom);
        ctx.closePath(); ctx.fill();
      }
    });
    var shrine = toScreen(view, 66.5, 40.5);
    glow(shrine.x, shrine.y - 40 * view.zoom, 90 * view.zoom, 0.4 * glowStrength);
    LR.vehicle.drawHeadlight(ctx, playerScreen.x, playerScreen.y, darkness);
    ctx.restore();

    // Ember motes drift through golden light.
    if (golden > 0.25) {
      for (var mi = 0; mi < 42; mi++) {
        var mx2 = state.player.x + (LR.hash2(mi, 4, 6) - 0.5) * 30 + Math.sin(view.time * 0.5 + mi * 2.1) * 2;
        var my2 = state.player.y + (LR.hash2(mi, 7, 3) - 0.5) * 30 + Math.cos(view.time * 0.4 + mi * 1.7) * 2;
        var ms = toScreen(view, mx2, my2);
        if (ms.x < 0 || ms.x > VIEW_W || ms.y < 0 || ms.y > VIEW_H) continue;
        ctx.fillStyle = 'rgba(255,200,87,' + (0.55 * golden) + ')';
        ctx.beginPath();
        ctx.arc(ms.x, ms.y - 30 - (view.time * 9 + mi * 37) % 90, 2.4, 0, 6.29); ctx.fill();
      }
    }

    // Fireflies drift in the dark (forest + around the player).
    if (darkness > 0.35) {
      for (var fi = 0; fi < 80; fi++) {
        var fx = state.player.x + (LR.hash2(fi, 3, 9) - 0.5) * 26 + Math.sin(view.time * 0.7 + fi * 2.4) * 1.6;
        var fy = state.player.y + (LR.hash2(fi, 8, 4) - 0.5) * 26 + Math.cos(view.time * 0.55 + fi * 1.9) * 1.6;
        var fs = toScreen(view, fx, fy);
        if (fs.x < 0 || fs.x > VIEW_W || fs.y < 0 || fs.y > VIEW_H) continue;
        var twinkle = 0.35 + 0.65 * Math.abs(Math.sin(view.time * 2.2 + fi * 3.1));
        ctx.fillStyle = 'rgba(190,255,140,' + (0.85 * twinkle * darkness) + ')';
        ctx.beginPath(); ctx.arc(fs.x, fs.y - 26 - Math.sin(view.time + fi) * 12, 2.6, 0, 6.29); ctx.fill();
      }
    }

    // Moon + stars once it is properly dark.
    if (darkness > 0.45) {
      for (var sti = 0; sti < 90; sti++) {
        var stx = LR.hash2(sti, 5, 2) * VIEW_W;
        var sty = LR.hash2(sti, 9, 7) * 300;
        var tw2 = 0.35 + 0.65 * Math.abs(Math.sin(view.time * 1.6 + sti * 2.3));
        ctx.fillStyle = 'rgba(255,248,230,' + (0.8 * tw2 * darkness) + ')';
        ctx.beginPath(); ctx.arc(stx, sty, sti % 7 === 0 ? 2.2 : 1.3, 0, 6.29); ctx.fill();
      }
      var moonX = 922, moonY = 82;
      var moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
      moonGlow.addColorStop(0, 'rgba(255,244,200,0.5)');
      moonGlow.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath(); ctx.arc(moonX, moonY, 90, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath(); ctx.arc(moonX, moonY, 27, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(16,24,64,0.92)';
      ctx.beginPath(); ctx.arc(moonX + 13, moonY - 7, 23, 0, 6.29); ctx.fill();
    }

    // Grey wolves at the treeline, kept back by the lantern light.
    if (state.wolves) {
      state.wolves.forEach(function (w, wi) {
        var ws = toScreen(view, w.x, w.y);
        LR.life.drawWolf(ctx, ws.x, ws.y, w, view.time, wi);
      });
    }

    // Rain streaks.
    if (LR.day.weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,225,245,0.55)';
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      LR.day.rainDrops.forEach(function (drop) {
        drop.y += drop.v * view.dt;
        drop.x -= drop.v * 0.22 * view.dt;
        if (drop.y > VIEW_H) { drop.y = -20; drop.x = Math.random() * (VIEW_W + 200); }
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 5, drop.y + 17);
      });
      ctx.stroke();
      ctx.fillStyle = 'rgba(70,100,140,0.14)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Speed lines while riding fast.
    if (LR.vehicle.mounted && LR.vehicle.speed > 5.5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (var si = 0; si < 14; si++) {
        var sideX = si % 2 === 0 ? 30 + LR.hash2(si, 2, 5) * 180 : VIEW_W - 210 + LR.hash2(si, 6, 1) * 180;
        var lineY = (LR.hash2(si, 9, 3) * VIEW_H + view.time * 620) % VIEW_H;
        ctx.beginPath(); ctx.moveTo(sideX, lineY); ctx.lineTo(sideX + (si % 2 === 0 ? -46 : 46), lineY + 12); ctx.stroke();
      }
    }

    // Landmark name labels: nearest three, big type, navy outline — readable shrunk.
    var labelled = LR.LANDMARKS
      .map(function (lm) {
        return { lm: lm, dist: Math.hypot(lm.x - state.player.x, lm.y - state.player.y) };
      })
      .filter(function (e) { return e.dist < 21; })
      .sort(function (a, b) { return a.dist - b.dist; })
      .slice(0, 3);
    labelled.forEach(function (e) {
      var s = toScreen(view, e.lm.x + 0.5, e.lm.y + 0.5);
      var ly = s.y - (LANDMARK_LABEL_LIFT[e.lm.kind] || 120) * view.zoom;
      if (s.x < 150 || s.x > VIEW_W - 150 || ly < 66 || ly > VIEW_H - 150 || s.y > VIEW_H + 30) return;
      var label = e.lm.name;
      var distText = Math.round(e.dist * 10) + ' m';
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,33,61,0.92)'; ctx.lineJoin = 'round';
      ctx.strokeText(label, s.x, ly);
      ctx.fillStyle = '#FFF8E6';
      ctx.fillText(label, s.x, ly);
      ctx.font = 'bold 15px Georgia, serif';
      ctx.lineWidth = 5;
      ctx.strokeText(distText, s.x, ly + 20);
      ctx.fillStyle = '#FFC857';
      ctx.fillText(distText, s.x, ly + 20);
    });
  }

  LR.render = { draw: draw, toScreen: toScreen, VIEW_W: VIEW_W, VIEW_H: VIEW_H };
})();
