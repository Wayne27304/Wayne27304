/* Christmas tree intro (ported from the Python/Tkinter version).
 * Usage: <script src="intro.js"></script> just before </body>.
 * Shows once per browser session. Add ?intro to the URL to force it again.
 * Skip: click / tap, press ESC / SPACE / Enter, or use the button.
 */
(function () {
  "use strict";

  var FORCE = /[?&]intro\b/.test(location.search);
  try {
    if (!FORCE && sessionStorage.getItem("introSeen")) return;
  } catch (e) {}
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches && !FORCE) return;

  var DURATION = 9;    // seconds before the intro closes by itself
  var MUSIC_URL = "https://wayne27304.vercel.app/way.mp3";
  var KEEP_MUSIC = true;  // true = keep playing after the intro closes, false = fade out with it

  /* ------------------------------------------------------------ overlay -- */
  var css = document.createElement("style");
  css.textContent =
    "#xmas-intro{position:fixed;inset:0;z-index:99999;background:#000;display:flex;" +
    "align-items:center;justify-content:center;flex-direction:column;cursor:pointer;" +
    "transition:opacity .9s ease;}" +
    "#xmas-intro.hide{opacity:0;pointer-events:none;}" +
    "#xmas-intro canvas{width:min(100vmin,900px);height:min(100vmin,900px);" +
    "image-rendering:pixelated;display:block;}" +
    "#xmas-title{position:absolute;left:0;right:0;bottom:9vh;text-align:center;color:#fff;" +
    "font:600 clamp(22px,4vw,40px) 'Google Sans','Noto Sans TC',sans-serif;letter-spacing:2px;" +
    "opacity:0;transition:opacity 1.2s ease;pointer-events:none;text-shadow:0 0 18px #000;}" +
    "#xmas-title.show{opacity:1;}" +
    "#xmas-skip{position:absolute;top:18px;right:20px;padding:8px 18px;border-radius:30px;" +
    "border:1px solid #ffffff55;background:#00000066;color:#fff;font:500 14px 'Google Sans'," +
    "'Noto Sans TC',sans-serif;cursor:pointer;}" +
    "#xmas-skip:hover{background:#ffffff22;}" +
    "#xmas-hint{position:absolute;left:0;right:0;bottom:9vh;text-align:center;color:#fff;" +
    "font:500 clamp(20px,3.5vw,34px) 'Google Sans','Noto Sans TC',sans-serif;letter-spacing:3px;" +
    "opacity:0;transition:opacity .4s;pointer-events:none;text-shadow:0 0 18px #000;}" +
    "#xmas-hint.show{animation:xmas-pulse 1.6s ease-in-out infinite;}" +
    "@keyframes xmas-pulse{0%,100%{opacity:.35}50%{opacity:1}}" +
    "#xmas-hint.show{opacity:1;}";
  document.head.appendChild(css);

  var overlay = document.createElement("div");
  overlay.id = "xmas-intro";
  overlay.innerHTML =
    '<canvas width="805" height="805"></canvas>' +
    '<div id="xmas-title">Merry Christmas 🎄</div>' +
    '<div id="xmas-hint">Click to enter</div>' +
    '<button id="xmas-skip" type="button">略過 Skip</button>';
  document.body.appendChild(overlay);
  var prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";

  var canvas = overlay.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var title = overlay.querySelector("#xmas-title");
  var hint = overlay.querySelector("#xmas-hint");

  /* -------------------------------------------------------------- music -- */
  var audio = new Audio(MUSIC_URL);
  audio.preload = "auto";
  audio.volume = 0.8;
  audio.loop = KEEP_MUSIC;       // keep going until the visitor leaves the page
  window.xmasAudio = audio;      // keeps the player alive after the overlay is removed
  var needGesture = false, audioFailed = false;
  audio.addEventListener("error", function () {
    audioFailed = true; needGesture = false; hint.classList.remove("show");
  });
  function startMusic() {
    var p;
    try { p = audio.play(); } catch (e) { return; }
    if (p && p.then) {
      p.then(function () { needGesture = false; hint.classList.remove("show"); })
       .catch(function () {
         if (needGesture) {                      // failed even after a click: just run silently
           audioFailed = true; needGesture = false; hint.classList.remove("show");
         } else { needGesture = true; hint.classList.add("show"); } // autoplay blocked: wait for a click
       });
    }
  }
  startMusic();
  function fadeOutMusic() {
    var iv = setInterval(function () {
      if (audio.volume > 0.08) audio.volume = Math.max(0, audio.volume - 0.08);
      else { clearInterval(iv); audio.pause(); }
    }, 90);
  }

  /* ------------------------------------------------------------- random -- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rand = mulberry32(7);
  function uni(a, b) { return a + (b - a) * rand(); }
  function normal() {
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ----------------------------------------------------------- geometry -- */
  var W = 805, H = 805;
  var TREE_H = 2.5, TREE_R = 1.15, BASE_Y = -1.2, TIERS = 5;
  var CAM_DIST = 9.0, FOCAL = 2250.0 * 805 / 900, TILT = 0.22;

  var GOLD = [255, 205, 70], RED = [230, 45, 50];
  var BAUBLES = [RED, GOLD, [70, 130, 255], [255, 125, 190], [255, 150, 40], [170, 90, 230]];

  // angle(deg), distance, size, yaw(deg), box color, ribbon color, delay
  var GIFTS = [
    [200, 1.20, [.55, .42, .50], 25, [150, 100, 210], GOLD, 0.00],
    [250, 1.05, [.42, .55, .42], -15, [60, 170, 90], RED, 0.25],
    [320, 1.30, [.60, .40, .50], 40, RED, GOLD, 0.50],
    [10, 1.20, [.45, .35, .45], 10, [60, 100, 230], RED, 0.75],
    [80, 1.25, [.50, .45, .50], -30, [235, 120, 40], GOLD, 1.00],
    [140, 1.10, [.38, .30, .38], 20, RED, GOLD, 1.25]
  ];

  function treeRadius(h) {
    var frac = (h * TIERS) % 1;
    return TREE_R * (1 - h) * (0.62 + 0.38 * (1 - frac));
  }
  function clamp255(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

  /* -------------------------------------------------------------- scene -- */
  var P = [], C = [], T = [];
  function add(x, y, z, col, t) {
    P.push(x, y, z);
    C.push(clamp255(col[0]), clamp255(col[1]), clamp255(col[2]));
    T.push(t);
  }
  function addSphere(cx, cy, cz, rad, n, col, t) {
    for (var i = 0; i < n; i++) {
      var x = normal(), y = normal(), z = normal();
      var l = Math.hypot(x, y, z) || 1;
      add(cx + x / l * rad, cy + y / l * rad, cz + z / l * rad, col, t);
    }
  }

  function buildScene() {
    var i, n, a, r, h, k;

    // ground disc
    n = 34000;
    for (i = 0; i < n; i++) {
      r = 1.8 * Math.sqrt(rand()); a = rand() * 2 * Math.PI;
      var shade = 190 + rand() * 60;
      add(r * Math.cos(a), BASE_Y - 0.02, r * Math.sin(a),
          [shade * .85, shade * .93, shade], r * 0.35);
    }
    // trunk
    for (i = 0; i < 120; i++) {
      a = rand() * 2 * Math.PI;
      add(.13 * Math.cos(a), BASE_Y + rand() * .3, .13 * Math.sin(a), [110, 70, 40], 0.2);
    }
    // tree body
    n = 22000;
    for (i = 0; i < n; i++) {
      h = Math.pow(rand(), 0.85); a = rand() * 2 * Math.PI;
      r = treeRadius(h) * (1 - Math.pow(rand(), 3) * 0.85);
      k = rand();
      add(r * Math.cos(a), BASE_Y + h * TREE_H, r * Math.sin(a),
          [15 + 35 * k, 105 + 125 * k, 25 + 40 * k], 0.4 + h * 2.8 + rand() * .25);
    }
    // garland
    n = 3500;
    for (i = 0; i < n; i++) {
      h = uni(0.07, 0.90);
      var ang = h * 5.5 * 2 * Math.PI;
      r = treeRadius(h) * 1.04;
      var m = uni(.8, 1.1);
      add(r * Math.cos(ang), BASE_Y + h * TREE_H + uni(-.02, .02), r * Math.sin(ang),
          [RED[0] * m, RED[1] * m, RED[2] * m], 3.4 + (h - .07) * 2.2);
    }
    // baubles
    for (i = 0; i < 20; i++) {
      h = uni(0.08, 0.85); a = uni(0, 2 * Math.PI);
      r = treeRadius(h) * 0.97;
      addSphere(r * Math.cos(a), BASE_Y + h * TREE_H - .03, r * Math.sin(a), .1, 260,
                BAUBLES[i % BAUBLES.length], 4.6 + i * .12);
    }
    // star
    var cy = BASE_Y + TREE_H + 0.13, cnt = 0, STAR = [255, 215, 80];
    while (cnt < 800) {
      var x = uni(-1, 1), y = uni(-1, 1);
      var an = Math.atan2(y, x), rad = Math.hypot(x, y);
      var q = 2 * Math.PI / 5;
      var md = (((an - Math.PI / 2 + Math.PI / 5) % q) + q) % q;
      var d = Math.abs(md - Math.PI / 5);
      if (rad <= 1.0 + (0.42 - 1.0) * d / (Math.PI / 5)) {
        add(x * .19, cy + y * .19, uni(-.04, .04), STAR, 4.2);
        cnt++;
      }
    }
    // gifts
    GIFTS.forEach(function (g) {
      var deg = g[0], dist = g[1], size = g[2], yaw = g[3] * Math.PI / 180;
      var color = g[4], rib = g[5], delay = g[6];
      var ga = deg * Math.PI / 180;
      var sx = size[0], sy = size[1], sz = size[2];
      var bx = dist * Math.cos(ga), by = BASE_Y + sy / 2, bz = dist * Math.sin(ga);
      var areas = [sy * sz, sy * sz, sx * sz, sx * sz, sx * sy, sx * sy];
      var total = areas.reduce(function (s, v) { return s + v; }, 0);
      var w = .06 * (sx + sz);
      var c = Math.cos(yaw), s = Math.sin(yaw);
      function place(px, py, pz, col, t) {
        add(c * px + s * pz + bx, py + by, -s * px + c * pz + bz, col, t);
      }
      for (var j = 0; j < 3200; j++) {
        var u = rand() * total, f = 0;
        while (f < 5 && u > areas[f]) { u -= areas[f]; f++; }
        var p = [uni(-.5, .5) * sx, uni(-.5, .5) * sy, uni(-.5, .5) * sz];
        var axis = f >> 1, sign = (f & 1) ? 1 : -1;
        p[axis] = sign * size[axis] / 2;
        var isRib = (Math.abs(p[0]) < w && axis !== 0) || (Math.abs(p[2]) < w && axis !== 2);
        var m = uni(.85, 1.1), cc = isRib ? rib : color;
        place(p[0], p[1], p[2], [cc[0] * m, cc[1] * m, cc[2] * m],
              5.4 + delay + (p[1] / sy + .5) * .4 + (isRib ? .35 : 0));
      }
      [-1, 1].forEach(function (sg) {
        for (var b = 0; b < 40; b++) {
          var vx = normal(), vy = normal(), vz = normal();
          var l = Math.hypot(vx, vy, vz) || 1;
          place(sg * .07 + vx / l * .055, sy / 2 + .03 + vy / l * .055, vz / l * .055, rib, 6.6 + delay);
        }
      });
    });
  }
  buildScene();

  var N = T.length;
  var pos = new Float32Array(P), col = new Uint8Array(C), t0 = new Float32Array(T);
  P = C = T = null;

  /* ----------------------------------------------------------- glyphs ---- */
  var CW = 5, CH = 7, COLS = Math.floor(W / CW), ROWS = Math.floor(H / CH);
  var GLYPH_ROWS = [
    [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."], // 0
    ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."], // 1
    [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."], // #
    ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."], // $
    ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"], // %
    [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"], // &
    [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."], // *
    [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."], // +
    [".....", ".....", "#####", ".....", "#####", ".....", "....."], // =
    [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."]  // @
  ];
  var GL = GLYPH_ROWS.map(function (rows) {
    var m = new Uint8Array(CW * CH);
    for (var y = 0; y < CH; y++)
      for (var x = 0; x < CW; x++) m[y * CW + x] = rows[y][x] === "#" ? 1 : 0;
    return m;
  });

  /* ------------------------------------------------------------- snow ---- */
  var NSNOW = 380;
  var snow = new Float32Array(NSNOW * 3), fall = new Float32Array(NSNOW), phase = new Float32Array(NSNOW);
  for (var s = 0; s < NSNOW; s++) {
    snow[s * 3] = uni(-3, 3); snow[s * 3 + 1] = uni(BASE_Y, 2.4); snow[s * 3 + 2] = uni(-3, 3);
    fall[s] = uni(.25, .7); phase[s] = uni(0, 6.28);
  }

  /* ----------------------------------------------------------- render ---- */
  var img = ctx.createImageData(W, H);
  var buf32 = new Uint32Array(img.data.buffer);
  var zbuf = new Float32Array(ROWS * COLS);
  var ibuf = new Int32Array(ROWS * COLS);
  var cosT = Math.cos(TILT), sinT = Math.sin(TILT);

  function render(t, angle) {
    buf32.fill(0xff000000);
    zbuf.fill(-1e9);
    var ca = Math.cos(angle), sa = Math.sin(angle), i;

    for (i = 0; i < N; i++) {
      if (t0[i] > t) continue;
      var px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
      var rx = ca * px + sa * pz, rz = -sa * px + ca * pz;
      var y = py * cosT - rz * sinT, z = py * sinT + rz * cosT;
      var k = FOCAL / (CAM_DIST - z);
      var cx = Math.floor((W / 2 + rx * k) / CW), cy = Math.floor((H / 2 - y * k) / CH);
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) continue;
      var cell = cy * COLS + cx;
      if (z > zbuf[cell]) { zbuf[cell] = z; ibuf[cell] = i; }
    }

    for (var cell2 = 0; cell2 < ROWS * COLS; cell2++) {
      var z2 = zbuf[cell2];
      if (z2 === -1e9) continue;
      var idx = ibuf[cell2];
      var sh = 0.45 + 0.55 * (z2 + 2.2) / 4.4;
      sh = sh < .45 ? .45 : sh > 1 ? 1 : sh;
      var r = (col[idx * 3] * sh) | 0, g = (col[idx * 3 + 1] * sh) | 0, b = (col[idx * 3 + 2] * sh) | 0;
      var bright = 0xff000000 | (b << 16) | (g << 8) | r;
      var dr = (r * 97) >> 8, dg = (g * 97) >> 8, db = (b * 97) >> 8;
      var dim = 0xff000000 | (db << 16) | (dg << 8) | dr;
      var glyph = GL[idx % 10];
      var x0 = (cell2 % COLS) * CW, y0 = ((cell2 / COLS) | 0) * CH;
      for (var yy = 0; yy < CH; yy++) {
        var o = (y0 + yy) * W + x0;
        for (var xx = 0; xx < CW; xx++) buf32[o + xx] = glyph[yy * CW + xx] ? bright : dim;
      }
    }

    // snow
    for (var q = 0; q < NSNOW; q++) {
      var sx0 = snow[q * 3], sy0 = snow[q * 3 + 1], sz0 = snow[q * 3 + 2];
      var rx2 = ca * sx0 + sa * sz0, rz2 = -sa * sx0 + ca * sz0;
      var y2 = sy0 * cosT - rz2 * sinT, zz = sy0 * sinT + rz2 * cosT;
      var kk = FOCAL / (CAM_DIST - zz);
      var X = Math.floor(W / 2 + rx2 * kk), Y = Math.floor(H / 2 - y2 * kk);
      var v = Math.round(255 * Math.min(1, Math.max(.5, .5 + .5 * (zz + 2.2) / 4.4)));
      var c32 = 0xff000000 | (v << 16) | (v << 8) | v;
      for (var dx = 0; dx < 2; dx++)
        for (var dy = 0; dy < 2; dy++) {
          var ex = X + dx, ey = Y + dy;
          if (ex >= 0 && ex < W && ey >= 0 && ey < H) buf32[ey * W + ex] = c32;
        }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ------------------------------------------------------------ loop ----- */
  var state = { t: 0, angle: 0, last: performance.now(), done: false, raf: 0 };

  function close() {
    if (state.done) return;
    state.done = true;
    try { sessionStorage.setItem("introSeen", "1"); } catch (e) {}
    overlay.classList.add("hide");
    if (!KEEP_MUSIC) fadeOutMusic();
    document.documentElement.style.overflow = prevOverflow;
    document.removeEventListener("keydown", onKey);
    setTimeout(function () {
      cancelAnimationFrame(state.raf);
      overlay.remove();
      css.remove();
    }, 1000);
  }
  function onKey(e) {
    if (e.key === "Escape" || e.key === " " || e.key === "Enter") { e.preventDefault(); close(); }
  }
  overlay.addEventListener("click", function (e) {
    // If the browser blocked autoplay, the first click starts the music instead of skipping.
    if (needGesture && !audioFailed && e.target.id !== "xmas-skip") { startMusic(); return; }
    close();
  });
  document.addEventListener("keydown", onKey);

  function frame(now) {
    if (state.done && overlay.classList.contains("hide") === false) return;
    var dt = Math.min(0.1, (now - state.last) / 1000);
    state.last = now;
    if (needGesture) dt = 0;   // hold the animation until the visitor clicks "Click to enter"
    state.t += dt;
    state.angle += dt * 0.5;

    for (var q = 0; q < NSNOW; q++) {
      snow[q * 3 + 1] -= fall[q] * dt;
      snow[q * 3] += Math.sin(state.t * 1.3 + phase[q]) * .15 * dt;
      if (snow[q * 3 + 1] < BASE_Y) { snow[q * 3 + 1] = 2.4; snow[q * 3] = uni(-3, 3); }
    }

    render(state.t, state.angle);
    if (state.t > 6) title.classList.add("show");
    if (state.t > DURATION) close();
    state.raf = requestAnimationFrame(frame);
  }
  state.raf = requestAnimationFrame(frame);
})();
