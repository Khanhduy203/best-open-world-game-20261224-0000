// world.js — seeded Ember Isles generation: terrain, zones, roads, landmarks, buildings, trees (exports LR.world).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};
  LR.W = 80; LR.H = 80; LR.TW = 64; LR.TH = 32;

  // Deterministic RNG (mulberry32) so every visit and every ?shot= frame is identical.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Stable per-tile hash in [0,1) for ground detail placement.
  function hash2(x, y, salt) {
    var h = Math.imul(x * 374761393 + y * 668265263 + (salt || 0) * 974634211, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  LR.mulberry32 = mulberry32; LR.hash2 = hash2;

  var T = LR.T = {
    SEA: 0, SHALLOW: 1, SAND: 2, GRASS: 3, GRASS2: 4, FOREST: 5, SNOW: 6, MARSH: 7,
    DUNE: 8, FARM: 9, PLAZA: 10, COBBLE: 11, DIRT: 12, BRIDGE: 13, RIVER: 14, ROCK: 15
  };

  LR.PALETTE = {
    sea: '#1E5F74', shallows: '#5FC1C9', foam: '#E9FBFF', sand: '#E8D3A0',
    grass: '#5E9845', grass2: '#7DB35A', grass3: '#9CCB6B', forest: '#2F6B3F',
    snow: '#EEF3F7', marsh: '#6B7F4A', cobble: '#B9A88C', dirt: '#A27B52',
    gold: '#FFC857', route: '#3DF5FF', panel: 'rgba(20,33,61,0.82)', navy: '#14213D',
    wall: '#F2E6C9', roofRed: '#C8553D', roofTeal: '#2E8B8B', scarf: '#D64545'
  };

  // The 12 named landmarks. labelSide picks which side the floating name sits on.
  LR.LANDMARKS = [
    { id: 'lighthouse', name: 'Ember Lighthouse', x: 15, y: 62, kind: 'lighthouse', major: true },
    { id: 'clocktower', name: 'Clocktower Plaza', x: 35, y: 37, kind: 'clocktower', major: true },
    { id: 'windmill', name: 'Old Windmill', x: 17, y: 36, kind: 'windmill', major: true },
    { id: 'bridge', name: 'Great Bridge', x: 42, y: 38, kind: 'bridge', major: true },
    { id: 'observatory', name: 'Star Observatory', x: 61, y: 17, kind: 'observatory', major: true },
    { id: 'springs', name: 'Hot Springs', x: 60, y: 60, kind: 'springs', major: true },
    { id: 'stones', name: 'Stone Circle', x: 38, y: 15, kind: 'stones', major: true },
    { id: 'shrine', name: 'Shrine of the First Lantern', x: 66, y: 40, kind: 'shrine', major: true },
    { id: 'mine', name: 'Copper Mine', x: 56, y: 20, kind: 'mine', major: false },
    { id: 'lookout', name: 'Ranger Lookout', x: 27, y: 19, kind: 'lookout', major: false },
    { id: 'obelisk', name: 'Dune Obelisk', x: 68, y: 50, kind: 'obelisk', major: false },
    { id: 'arch', name: 'Sunken Arch', x: 18, y: 68, kind: 'arch', major: false }
  ];

  LR.ZONES = [
    { name: 'Harbor Town', x: 20, y: 58, r: 11 },
    { name: 'Old Town', x: 35, y: 37, r: 10 },
    { name: 'The Farmlands', x: 19, y: 40, r: 11 },
    { name: 'Whisperwood', x: 38, y: 16, r: 15 },
    { name: 'Frostpeak', x: 61, y: 17, r: 12 },
    { name: 'Ember Dunes', x: 65, y: 45, r: 13 },
    { name: 'Lantern Marsh', x: 58, y: 62, r: 12 }
  ];

  // Road network: cobble highways (ring + spokes) and dirt trails.
  var COBBLE_ROADS = [
    [[20, 58], [26, 50], [31, 43], [35, 38]],                 // Harbor -> Clocktower
    [[35, 38], [39, 39], [42, 38], [48, 39], [56, 40], [64, 40]], // Clocktower -> Great Bridge -> Shrine
    [[35, 37], [30, 32], [24, 33], [18, 36]],                 // Clocktower -> Windmill
    [[35, 37], [36, 29], [38, 21], [38, 16]],                 // Clocktower -> Stone Circle
    [[38, 16], [46, 18], [53, 19], [56, 20], [60, 18]],       // Stone Circle -> Mine -> Observatory
    [[20, 58], [18, 64], [16, 62]],                           // Harbor -> Lighthouse
    [[64, 40], [66, 46], [64, 54], [61, 59]],                 // Shrine -> Hot Springs
    [[19, 40], [19, 48], [20, 56]]                            // Farmlands -> Harbor
  ];
  var DIRT_TRAILS = [
    [[27, 19], [32, 24], [36, 30]],
    [[17, 36], [21, 28], [26, 21]],
    [[56, 40], [58, 48], [61, 56]],
    [[64, 40], [67, 45], [68, 49]],
    [[48, 39], [52, 32], [55, 24]],
    [[35, 38], [40, 46], [47, 54], [55, 60]]
  ];

  function distToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy || 1;
    var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    var qx = ax + t * dx, qy = ay + t * dy;
    return Math.hypot(px - qx, py - qy);
  }
  function distToRoads(x, y, roads) {
    var best = Infinity;
    for (var r = 0; r < roads.length; r++) {
      var pts = roads[r];
      for (var i = 0; i < pts.length - 1; i++) {
        var d = distToSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d < best) best = d;
      }
    }
    return best;
  }

  // Value-noise field from a coarse seeded lattice, bilinearly interpolated.
  function makeNoise(rng, cells) {
    var grid = [];
    for (var i = 0; i < (cells + 1) * (cells + 1); i++) grid.push(rng());
    return function (x, y) {
      var gx = (x / LR.W) * cells, gy = (y / LR.H) * cells;
      var ix = Math.floor(gx), iy = Math.floor(gy);
      var fx = gx - ix, fy = gy - iy;
      var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      var a = grid[iy * (cells + 1) + ix], b = grid[iy * (cells + 1) + ix + 1];
      var c = grid[(iy + 1) * (cells + 1) + ix], d = grid[(iy + 1) * (cells + 1) + ix + 1];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }

  function zoneAt(x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < LR.ZONES.length; i++) {
      var z = LR.ZONES[i];
      var d = Math.hypot(x - z.x, y - z.y) / z.r;
      if (d < bestD) { bestD = d; best = z; }
    }
    return best ? best.name : 'Ember Isles';
  }
  LR.zoneAt = zoneAt;

  function buildWorld() {
    var W = LR.W, H = LR.H;
    var rng = mulberry32(20261224);
    var coastNoise = makeNoise(rng, 8);
    var elevNoise = makeNoise(rng, 10);
    var moistNoise = makeNoise(rng, 7);
    var terrain = new Uint8Array(W * H);
    var elevation = new Float32Array(W * H);

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var idx = y * W + x;
        // Island mask: ellipse warped by noise, sea all around.
        var ex = (x - 40) / 36.5, ey = (y - 40) / 34.5;
        var d = Math.sqrt(ex * ex + ey * ey) + (coastNoise(x, y) - 0.5) * 0.22;
        // Frostpeak massif in the NE raises elevation (snow + rock).
        var peak = Math.exp(-(Math.pow(x - 63, 2) + Math.pow(y - 14, 2)) / 90);
        var elev = elevNoise(x, y) * 0.55 + peak * 0.85;
        elevation[idx] = elev;
        if (d > 1.06) { terrain[idx] = T.SEA; continue; }
        if (d > 0.985) { terrain[idx] = T.SHALLOW; continue; }
        if (d > 0.94) { terrain[idx] = T.SAND; continue; }

        // River: the NE-SW diagonal x + y = 80, widened by noise.
        var riverDist = Math.abs(x + y - 80) / Math.SQRT2 + (coastNoise(y, x) - 0.5) * 0.8;
        if (riverDist < 1.55 && elev < 0.95) { terrain[idx] = T.RIVER; continue; }

        var moist = moistNoise(x, y);
        if (elev > 0.92) terrain[idx] = T.SNOW;
        else if (elev > 0.8) terrain[idx] = T.ROCK;
        else if (x > 54 && y > 30 && y < 58 && moist < 0.62) terrain[idx] = T.DUNE;       // Ember Dunes
        else if (x > 46 && y > 52 && moist > 0.38) terrain[idx] = T.MARSH;                 // Lantern Marsh
        else if (y < 27 && x > 20 && x < 56) terrain[idx] = T.FOREST;                       // Whisperwood
        else if (x < 28 && y > 30 && y < 52 && hash2((x / 4) | 0, (y / 4) | 0, 7) > 0.35) terrain[idx] = T.FARM;
        else terrain[idx] = hash2(x, y, 3) > 0.5 ? T.GRASS : T.GRASS2;
      }
    }

    // Force walkable land around every landmark (except the drowned arch) and town centre.
    LR.LANDMARKS.forEach(function (lm) {
      if (lm.kind === 'arch' || lm.kind === 'bridge') return;
      for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) {
        var x = lm.x + dx, y = lm.y + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        var t = terrain[y * W + x];
        if (t === T.SEA || t === T.SHALLOW || t === T.RIVER) terrain[y * W + x] = T.GRASS;
      }
    });
    // Town plazas and harbor quay.
    [[35, 38, 4], [20, 58, 4], [64, 41, 3]].forEach(function (p) {
      for (var y = p[1] - p[2]; y <= p[1] + p[2]; y++) for (var x = p[0] - p[2]; x <= p[0] + p[2]; x++) {
        if (Math.hypot(x - p[0], y - p[1]) <= p[2] && x >= 0 && y >= 0 && x < W && y < H) {
          terrain[y * W + x] = T.PLAZA;
        }
      }
    });

    // Roads painted over terrain; cobble crossing the river becomes bridge deck.
    for (var yy = 0; yy < H; yy++) {
      for (var xx = 0; xx < W; xx++) {
        var i2 = yy * W + xx;
        if (terrain[i2] === T.SEA || terrain[i2] === T.SHALLOW) continue;
        var dc = distToRoads(xx + 0.5, yy + 0.5, COBBLE_ROADS);
        if (dc < 1.05) {
          terrain[i2] = terrain[i2] === T.RIVER ? T.BRIDGE : T.COBBLE;
          continue;
        }
        var dd = distToRoads(xx + 0.5, yy + 0.5, DIRT_TRAILS);
        if (dd < 0.8 && terrain[i2] !== T.RIVER && terrain[i2] !== T.PLAZA) terrain[i2] = T.DIRT;
      }
    }
    // Two extra footbridges where dirt trails cross the river.
    [[52, 28], [28, 52]].forEach(function (b) {
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) {
        var bx = b[0] + dx2, by = b[1] + dy2;
        if (terrain[by * W + bx] === T.RIVER && Math.abs(dx2 - dy2) <= 1) terrain[by * W + bx] = T.BRIDGE;
      }
    });

    var world = {
      terrain: terrain, elevation: elevation,
      buildings: [], trees: [], lamps: [], fences: [], rocks: [],
      pumps: [
        { x: 22.5, y: 56.5, name: 'Harbor Fuel Pump' },
        { x: 38.5, y: 35.5, name: 'Clocktower Fuel Pump' },
        { x: 61.5, y: 42.5, name: 'Dunes Fuel Pump' }
      ],
      beacons: [
        { x: 17, y: 60, name: 'Harbor Beacon', lit: false },
        { x: 33, y: 34, name: 'Clocktower Beacon', lit: false },
        { x: 38, y: 12.5, name: 'Stone Circle Beacon', lit: false },
        { x: 58.5, y: 16, name: 'Frostpeak Beacon', lit: false },
        { x: 62.5, y: 57, name: 'Marsh Beacon', lit: false },
        { x: 63, y: 37, name: 'Shrine Beacon', lit: false }
      ],
      shards: [], letters: [], detailCount: 0
    };

    function tileAt(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= W || y >= H) return T.SEA;
      return terrain[y * W + x];
    }
    world.tileAt = tileAt;
    function isWater(x, y) {
      var t = tileAt(x, y);
      return t === T.SEA || t === T.SHALLOW || t === T.RIVER;
    }
    world.isWater = isWater;

    // --- Buildings: clustered houses in Harbor Town, Old Town, farms, dune village.
    var clusters = [
      { x: 20, y: 57, r: 7.5, n: 14 }, { x: 35, y: 37, r: 8.5, n: 15 },
      { x: 19, y: 41, r: 7, n: 8 }, { x: 62, y: 44, r: 5.5, n: 6 }, { x: 30, y: 23, r: 4.5, n: 4 }
    ];
    var occupied = new Uint8Array(W * H);
    clusters.forEach(function (c) {
      var placed = 0, guard = 0;
      while (placed < c.n && guard++ < 1500) {
        var bx = Math.round(c.x + (rng() * 2 - 1) * c.r);
        var by = Math.round(c.y + (rng() * 2 - 1) * c.r);
        var bw = rng() > 0.7 ? 3 : 2, bd = 2;
        var ok = true;
        for (var dy = -1; dy < bd + 1 && ok; dy++) for (var dx = -1; dx < bw + 1; dx++) {
          var tx = bx + dx, ty = by + dy;
          if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) { ok = false; break; }
          var tt = terrain[ty * W + tx];
          var inFootprint = dx >= 0 && dx < bw && dy >= 0 && dy < bd;
          if (inFootprint && (tt === T.SEA || tt === T.SHALLOW || tt === T.RIVER || tt === T.COBBLE || tt === T.BRIDGE || tt === T.PLAZA)) { ok = false; break; }
          if (!inFootprint && (tt === T.SEA || tt === T.RIVER)) { ok = false; break; }
          if (inFootprint && occupied[ty * W + tx]) { ok = false; break; }
        }
        if (!ok) continue;
        if (distToRoads(bx + bw / 2, by + bd / 2, COBBLE_ROADS) < 2.6) continue;
        for (var j = 0; j < LR.LANDMARKS.length; j++) {
          if (Math.hypot(bx - LR.LANDMARKS[j].x, by - LR.LANDMARKS[j].y) < 4) { ok = false; break; }
        }
        if (!ok) continue;
        for (var fy = 0; fy < bd; fy++) for (var fx = 0; fx < bw; fx++) occupied[(by + fy) * W + bx + fx] = 1;
        world.buildings.push({
          x: bx, y: by, w: bw, d: bd,
          h: 34 + rng() * 30,
          roof: rng() > 0.45 ? LR.PALETTE.roofRed : LR.PALETTE.roofTeal,
          wall: ['#F2E6C9', '#EFD9B4', '#F6ECD4', '#E8DCC0'][(rng() * 4) | 0],
          chimney: rng() > 0.4, seed: rng()
        });
        placed++;
      }
    });

    // --- Trees: ~500, dense in Whisperwood, pines on Frostpeak, palms on the coast.
    var treeGuard = 0;
    while (world.trees.length < 520 && treeGuard++ < 20000) {
      var tx2 = 2 + rng() * (W - 4), ty2 = 2 + rng() * (H - 4);
      var tt2 = tileAt(tx2, ty2);
      var density = tt2 === T.FOREST ? 0.92 : tt2 === T.GRASS || tt2 === T.GRASS2 ? 0.34 :
        tt2 === T.MARSH ? 0.4 : tt2 === T.SNOW || tt2 === T.ROCK ? 0.3 : tt2 === T.SAND ? 0.12 : 0;
      if (rng() > density) continue;
      if (occupied[Math.floor(ty2) * W + Math.floor(tx2)]) continue;
      var nearLm = LR.LANDMARKS.some(function (lm) {
        var clearR = lm.kind === 'stones' ? 5.2 : lm.kind === 'springs' ? 4.2 : lm.kind === 'shrine' ? 3.6 : 2.6;
        return Math.hypot(tx2 - lm.x, ty2 - lm.y) < clearR;
      });
      if (nearLm) continue;
      var kind = tt2 === T.SNOW || tt2 === T.ROCK || (tt2 === T.FOREST && rng() > 0.55) ? 'pine' :
        tt2 === T.SAND ? 'palm' : tt2 === T.MARSH ? 'willow' : 'oak';
      world.trees.push({ x: tx2, y: ty2, kind: kind, s: 0.8 + rng() * 0.55, seed: rng(), big: rng() > 0.75 });
    }

    // --- Lamp posts along cobble roads, roughly every 6 tiles.
    COBBLE_ROADS.forEach(function (road) {
      var carry = 0;
      for (var i = 0; i < road.length - 1; i++) {
        var ax = road[i][0], ay = road[i][1], bx = road[i + 1][0], by = road[i + 1][1];
        var len = Math.hypot(bx - ax, by - ay);
        for (var sPos = carry; sPos < len; sPos += 6) {
          var t = sPos / len;
          var px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
          var nx = -(by - ay) / len, ny = (bx - ax) / len;
          var side = (world.lamps.length % 2 === 0) ? 1.5 : -1.5;
          var lx = px + nx * side, ly = py + ny * side;
          if (!isWater(lx, ly)) world.lamps.push({ x: lx, y: ly });
        }
        carry = (carry + len) % 6;
      }
    });

    // --- Farm fences: rectangular paddocks in the Farmlands.
    [[13, 33, 19, 38], [20, 43, 26, 48], [12, 44, 17, 49]].forEach(function (r) {
      for (var fx = r[0]; fx <= r[2]; fx++) {
        world.fences.push({ x: fx, y: r[1] }); world.fences.push({ x: fx, y: r[3] });
      }
      for (var fy = r[1]; fy <= r[3]; fy++) {
        world.fences.push({ x: r[0], y: fy }); world.fences.push({ x: r[2], y: fy });
      }
    });

    // --- Scatter rocks on high ground and shores.
    for (var ri = 0; ri < 90; ri++) {
      var rx = 2 + rng() * (W - 4), ry = 2 + rng() * (H - 4);
      var rt = tileAt(rx, ry);
      if (rt === T.ROCK || rt === T.SNOW || rt === T.SAND || rt === T.DUNE) {
        world.rocks.push({ x: rx, y: ry, s: 0.5 + rng(), seed: rng() });
      }
    }

    // --- Collectibles: 24 Ember Shards near landmarks/roads, 8 Lost Letters in towns.
    var shardSpots = [
      [19.5, 59.5], [16, 60], [23, 54], [28, 46], [33, 40], [36, 34], [41, 38], [46, 40],
      [53, 39], [60, 41], [65, 43], [68, 49], [63, 55], [60, 62], [52, 58], [44, 50],
      [38, 27], [38, 18], [31, 21], [24, 27], [18, 34], [15, 42], [49, 24], [58, 18]
    ];
    shardSpots.forEach(function (p, i) {
      world.shards.push({ x: p[0], y: p[1], id: i, taken: false, phase: rng() * 6.28 });
    });
    var letterSpots = [[21, 55], [34, 41], [37, 33], [18, 39], [29, 24], [57, 22], [63, 46], [59, 58]];
    letterSpots.forEach(function (p, i) {
      world.letters.push({ x: p[0], y: p[1], id: i, taken: false, phase: rng() * 6.28 });
    });

    // Count deterministic ground details (flowers / grass tufts / stones) across the isle.
    var details = 0;
    for (var dy3 = 0; dy3 < H; dy3++) for (var dx3 = 0; dx3 < W; dx3++) {
      var gt = terrain[dy3 * W + dx3];
      if (gt === T.GRASS || gt === T.GRASS2 || gt === T.FOREST || gt === T.MARSH || gt === T.FARM) {
        details += 1 + ((hash2(dx3, dy3, 11) * 3) | 0);
      }
    }
    world.detailCount = details;

    // --- Route cost grid + collision grid.
    var grid = new Uint8Array(W * H);
    var blocked = new Uint8Array(W * H);
    for (var cy = 0; cy < H; cy++) {
      for (var cx = 0; cx < W; cx++) {
        var ci = cy * W + cx, ct = terrain[ci];
        if (ct === T.SEA || ct === T.SHALLOW || ct === T.RIVER) { grid[ci] = 0; blocked[ci] = 1; }
        else if (ct === T.COBBLE || ct === T.PLAZA) grid[ci] = 3;
        else if (ct === T.BRIDGE) grid[ci] = 4;
        else if (ct === T.DIRT) grid[ci] = 2;
        else grid[ci] = 1;
        if (occupied[ci]) { grid[ci] = 0; blocked[ci] = 1; }
      }
    }
    // Big trees and landmark footprints block movement (route snap handles quest targets).
    world.trees.forEach(function (tr) {
      if (!tr.big) return;
      var ti = Math.floor(tr.y) * W + Math.floor(tr.x);
      if (grid[ti] === 1) { grid[ti] = 0; blocked[ti] = 1; }
    });
    LR.LANDMARKS.forEach(function (lm) {
      if (lm.kind === 'bridge' || lm.kind === 'arch' || lm.kind === 'stones' || lm.kind === 'springs') return;
      var li = Math.floor(lm.y) * W + Math.floor(lm.x);
      grid[li] = 0; blocked[li] = 1;
    });
    world.grid = grid;
    world.blocked = blocked;
    world.isBlocked = function (x, y) {
      var ix = Math.floor(x), iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= W || iy >= H) return true;
      return blocked[iy * W + ix] === 1;
    };
    return world;
  }

  LR.world = buildWorld();
})();
