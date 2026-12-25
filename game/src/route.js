// route.js — A* pathfinding over the tile cost grid (exports LR.route.findRoute / smoothRoute).
(function () {
  'use strict';
  // Grid codes: 0 blocked, 1 grass (cost 3), 2 dirt (cost 2), 3 road (cost 1), 4 bridge (cost 1).
  var COST = [Infinity, 3, 2, 1, 1];
  var SQRT2 = Math.SQRT2;

  // Snap a blocked/out-of-bounds point to the nearest walkable tile within radius 3.
  function snapWalkable(grid, width, height, p) {
    var px = Math.round(p.x), py = Math.round(p.y);
    if (px >= 0 && py >= 0 && px < width && py < height && grid[py * width + px] !== 0) {
      return { x: px, y: py };
    }
    var best = null, bestD = Infinity;
    for (var dy = -3; dy <= 3; dy++) {
      for (var dx = -3; dx <= 3; dx++) {
        var x = px + dx, y = py + dy;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if (grid[y * width + x] === 0) continue;
        var d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = { x: x, y: y }; }
      }
    }
    return best;
  }

  // Binary min-heap keyed by f-score, storing tile indices.
  function Heap() { this.items = []; this.keys = []; }
  Heap.prototype.push = function (item, key) {
    var items = this.items, keys = this.keys;
    items.push(item); keys.push(key);
    var i = items.length - 1;
    while (i > 0) {
      var parent = (i - 1) >> 1;
      if (keys[parent] <= keys[i]) break;
      var ti = items[parent]; items[parent] = items[i]; items[i] = ti;
      var tk = keys[parent]; keys[parent] = keys[i]; keys[i] = tk;
      i = parent;
    }
  };
  Heap.prototype.pop = function () {
    var items = this.items, keys = this.keys;
    var top = items[0];
    var lastItem = items.pop(), lastKey = keys.pop();
    if (items.length > 0) {
      items[0] = lastItem; keys[0] = lastKey;
      var i = 0;
      for (;;) {
        var left = i * 2 + 1, right = left + 1, smallest = i;
        if (left < items.length && keys[left] < keys[smallest]) smallest = left;
        if (right < items.length && keys[right] < keys[smallest]) smallest = right;
        if (smallest === i) break;
        var ti = items[smallest]; items[smallest] = items[i]; items[i] = ti;
        var tk = keys[smallest]; keys[smallest] = keys[i]; keys[i] = tk;
        i = smallest;
      }
    }
    return top;
  };
  Heap.prototype.size = function () { return this.items.length; };

  // Octile distance heuristic (admissible: cheapest tile cost is 1).
  function octile(ax, ay, bx, by) {
    var dx = Math.abs(ax - bx), dy = Math.abs(ay - by);
    return (dx + dy) + (SQRT2 - 2) * Math.min(dx, dy);
  }

  // findRoute(grid, width, height, start, goal) -> [{x,y}, ...] from start to goal, or null.
  // 8-directional movement; diagonal steps may not cut corners past blocked tiles.
  function findRoute(grid, width, height, start, goal) {
    var s = snapWalkable(grid, width, height, start);
    var g = snapWalkable(grid, width, height, goal);
    if (!s || !g) return null;
    var startIdx = s.y * width + s.x;
    var goalIdx = g.y * width + g.x;
    if (startIdx === goalIdx) return [{ x: s.x, y: s.y }];

    var total = width * height;
    var gScore = new Float64Array(total).fill(Infinity);
    var cameFrom = new Int32Array(total).fill(-1);
    var closed = new Uint8Array(total);
    var open = new Heap();
    gScore[startIdx] = 0;
    open.push(startIdx, octile(s.x, s.y, g.x, g.y));

    while (open.size() > 0) {
      var cur = open.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === goalIdx) {
        var path = [];
        var node = cur;
        while (node !== -1) {
          path.push({ x: node % width, y: (node / width) | 0 });
          node = cameFrom[node];
        }
        path.reverse();
        return path;
      }
      var cx = cur % width, cy = (cur / width) | 0;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          var nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          var nIdx = ny * width + nx;
          var code = grid[nIdx];
          if (code === 0 || closed[nIdx]) continue;
          var diagonal = dx !== 0 && dy !== 0;
          if (diagonal) {
            // No corner cutting: both orthogonal neighbours must be walkable.
            if (grid[cy * width + nx] === 0 || grid[ny * width + cx] === 0) continue;
          }
          var step = COST[code] * (diagonal ? SQRT2 : 1);
          var tentative = gScore[cur] + step;
          if (tentative < gScore[nIdx]) {
            gScore[nIdx] = tentative;
            cameFrom[nIdx] = cur;
            open.push(nIdx, tentative + octile(nx, ny, g.x, g.y));
          }
        }
      }
    }
    return null;
  }

  // smoothRoute(path) — drop collinear intermediate points, keep turns and endpoints.
  function smoothRoute(path) {
    if (!path || path.length <= 2) return path ? path.slice() : path;
    var out = [path[0]];
    for (var i = 1; i < path.length - 1; i++) {
      var a = out[out.length - 1], b = path[i], c = path[i + 1];
      var cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (cross !== 0) out.push(b);
    }
    out.push(path[path.length - 1]);
    return out;
  }

  var api = { findRoute: findRoute, smoothRoute: smoothRoute, snapWalkable: snapWalkable };
  if (typeof window !== 'undefined') {
    window.LR = window.LR || {};
    window.LR.route = api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
