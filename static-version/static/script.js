/* ============================================================
   christmas_tree.py — rotating 3D ASCII Christmas tree
   Thousands of monospace glyphs on a cone, perspective
   projected, depth sorted, gold garland helix, twinkling
   lights, ASCII gifts, snow, and a pixel Santa flying by.
   ============================================================ */
"use strict";

const scene = document.getElementById("scene");
const canvas = document.getElementById("treeCanvas");
const ctx = canvas.getContext("2d");
const bubble = document.getElementById("santaBubble");

const GLYPHS = "****####%%XW";           // foliage, weighted to * and #
const SNOW_GLYPHS = ".*+";               // frosty highlights
const GARLAND_GLYPHS = "#%&@+=";
const LIGHT_COLORS = ["#ff4757", "#4dd8ff", "#ffffff", "#ffd93d", "#ff7edb", "#b197fc"];
const GREENS = [
  "#0b3d1e", "#10512a", "#146636", "#1a7f42",
  "#21a653", "#2ecc71", "#57ff8a", "#a8ffc4",
];
const GOLDS = ["#b97f06", "#e8a93d", "#ffd93d", "#fff3b0"];

let W = 0, H = 0, DPR = 1;
let angle = 0.6;
let paused = false;
let storm = false;
let growthStart = performance.now();
let giftsDelivered = 6;
let lastHud = 0;

/* ---------- point cloud ---------- */
const isSmall = () => scene.clientWidth < 700;
const FOLIAGE_COUNT = isSmall() ? 4200 : 7600;
const GARLAND_COUNT = 900;
const LIGHT_COUNT = 105;

function makePoint(t, radiusScale) {
  const a = Math.random() * Math.PI * 2;
  return { t, a, r: radiusScale, phase: Math.random() * Math.PI * 2 };
}
const foliage = [];
for (let i = 0; i < FOLIAGE_COUNT; i++) {
  const t = 1 - Math.sqrt(Math.random());          // denser near the base
  const p = makePoint(t, 0.7 + Math.random() * 0.3);
  p.glyph = Math.random() < 0.07
    ? SNOW_GLYPHS[(Math.random() * SNOW_GLYPHS.length) | 0]
    : GLYPHS[(Math.random() * GLYPHS.length) | 0];
  p.frosty = p.glyph === "." || p.glyph === "+";
  p.shade = Math.random();
  foliage.push(p);
}
const garland = [];
for (let i = 0; i < GARLAND_COUNT; i++) {
  const t = i / GARLAND_COUNT;
  garland.push({
    t,
    a: t * Math.PI * 2 * 5,                        // 5-turn helix
    r: 1.02,
    glyph: GARLAND_GLYPHS[(Math.random() * GARLAND_GLYPHS.length) | 0],
    phase: Math.random() * Math.PI * 2,
    shade: Math.random(),
  });
}
const lights = [];
for (let i = 0; i < LIGHT_COUNT; i++) {
  const t = 1 - Math.sqrt(Math.random());
  const p = makePoint(t, 1.03);
  p.color = LIGHT_COLORS[(Math.random() * LIGHT_COLORS.length) | 0];
  lights.push(p);
}
const allPoints = [
  ...foliage.map((p) => ({ ...p, kind: "leaf" })),
  ...garland.map((p) => ({ ...p, kind: "garland" })),
  ...lights.map((p) => ({ ...p, kind: "light", glyph: "•" })),
];
document.getElementById("hudPoints").textContent =
  allPoints.length.toLocaleString("en-US");

/* projected buffers (reused every frame) */
const N = allPoints.length;
const px = new Float32Array(N), py = new Float32Array(N);
const pz = new Float32Array(N), pScale = new Float32Array(N);
const order = Array.from({ length: N }, (_, i) => i);

/* ---------- sky: stars + snow ---------- */
const stars = Array.from({ length: 150 }, () => ({
  x: Math.random(), y: Math.random() * 0.62,
  r: 0.6 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
}));
let snow = [];
function makeSnow() {
  const count = storm ? 380 : 160;
  snow = Array.from({ length: count }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * (storm ? 2.6 : 1.9),
    speed: 0.012 + Math.random() * (storm ? 0.05 : 0.028),
    sway: Math.random() * Math.PI * 2,
  }));
}
makeSnow();

/* ---------- pixel Santa sprite ---------- */
const PALETTE = {
  R: "#d62828", W: "#ffffff", S: "#ffd9b8", B: "#96622f",
  D: "#3a2410", G: "#ffd93d", g: "#2e7d4f", N: "#ff2e3e",
};
const SLEIGH = [
  "     gggg     RRRR              ",
  "    gggggg   RRRRRR             ",
  "   ggGGggg  RRWWWWWW            ",
  "  gggggggg  WWWSSSSW            ",
  "  ggggggg   WSSSSSSW    W       ",
  "   ggggg     WWWWWW   RR        ",
  "    gggg    RRRRRRRRR           ",
  "           RRWWRRRRR            ",
  "           RRRRRRRRR            ",
  "  RRRRRRRRRRRRRRRRRRRR          ",
  " RRRRRRRRRRRRRRRRRRRRRR         ",
  "  RRRGGRRRGGRRRGGRRRRR          ",
  "   RRRRRRRRRRRRRRRRR            ",
  "    GGGGGGGGGGGGGGGGG   G       ",
  "  GG                 GGG        ",
];
const DEER = [
  "                B   B   ",
  "               B B B B  ",
  "                BBB     ",
  "               BBBBB    ",
  "              BBBBBBBN  ",
  "   BBBBBBBBBBRRBBBB     ",
  "  BBBBBBBBBBBRRG        ",
  "  BBWWBBBBBBB           ",
  "   BBBBBBBBB            ",
  "   B  B    B  B         ",
  "  B    B  B    B        ",
  " BB     BB    BB        ",
];
function drawSprite(rows, x, y, s, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const col = PALETTE[row[c]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + c * s, y + r * s, s + 0.6, s + 0.6);
    }
  }
  ctx.restore();
}
const santa = { x: -340, speed: 62 };
let fallingGifts = [];
const GIFT_COLORS = ["#e64980", "#4dabf7", "#3ec97e", "#ffd93d", "#ff4757"];

/* ---------- ASCII gifts at the base ---------- */
const baseGifts = [
  { dx: -0.30, w: 9, h: 7, color: "#ff4757", ribbon: "#ffd93d" },
  { dx: -0.19, w: 7, h: 6, color: "#4dd8ff", ribbon: "#ffffff" },
  { dx: -0.07, w: 10, h: 8, color: "#3ec97e", ribbon: "#ff4757" },
  { dx: 0.06, w: 7, h: 6, color: "#ff7edb", ribbon: "#ffffff" },
  { dx: 0.16, w: 9, h: 7, color: "#ffd93d", ribbon: "#e64980" },
  { dx: 0.27, w: 7, h: 5, color: "#b197fc", ribbon: "#ffd93d" },
];
let giftRects = [];
function drawAsciiGift(cx, baseY, gw, gh, cell, color, ribbon) {
  const x0 = cx - (gw * cell) / 2;
  const y0 = baseY - gh * cell;
  ctx.font = `700 ${cell * 1.25}px "DejaVu Sans Mono", monospace`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let r = 0; r < gh; r++) {
    for (let c = 0; c < gw; c++) {
      const isRibbon = c === (gw >> 1) || r === 1;
      ctx.fillStyle = isRibbon ? ribbon : color;
      const glyph = r === 0 ? (c === (gw >> 1) - 1 || c === (gw >> 1) + 1 ? "*" : " ")
        : isRibbon ? "+" : "#";
      if (glyph !== " ") ctx.fillText(glyph, x0 + c * cell + cell / 2, y0 + r * cell + cell / 2);
    }
  }
  return { x: x0, y: y0, w: gw * cell, h: gh * cell };
}

/* ---------- sizing ---------- */
function resize() {
  DPR = Math.min(1.6, window.devicePixelRatio || 1);
  W = scene.clientWidth; H = scene.clientHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
resize();
window.addEventListener("resize", resize);

/* ---------- sound ---------- */
let audioCtx = null, musicOn = false, musicTimer = null;
function tone(freq, dur = 0.24, type = "triangle", vol = 0.11, delay = 0) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* optional */ }
}
const hoHoHo = () => [392, 330, 262].forEach((n, i) => tone(n, 0.24, "triangle", 0.15, i * 0.19));
const JINGLE = [
  [659,1],[659,1],[659,2],[659,1],[659,1],[659,2],
  [659,1],[784,1],[523,1.5],[587,.5],[659,4],
  [698,1],[698,1],[698,1.5],[698,.5],[698,1],[659,1],[659,1],
  [659,1],[587,1],[587,1],[659,1],[587,2],[784,2],
];
function playJingle() {
  let t = 0;
  JINGLE.forEach(([note, beats]) => {
    tone(note, 0.34, "triangle", 0.12, t);
    tone(note * 2, 0.2, "sine", 0.04, t);
    t += beats * 0.27;
  });
  return t * 1000;
}

/* ---------- main render loop ---------- */
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  const time = now / 1000;
  if (!paused && !dragging) angle += dt * 0.38;

  const growth = Math.min(1, Math.max(0, (now - growthStart - 350) / 2150));
  const growEase = 1 - Math.pow(1 - growth, 2);

  const cx = W / 2;
  const treeH = H * 0.74;
  const baseY = H * 0.93;
  const maxR = Math.min(W * 0.31, treeH * 0.37);
  const focal = maxR * 3.4;
  const fontBase = Math.max(9, Math.min(16, H / 44));

  ctx.clearRect(0, 0, W, H);

  /* starfield */
  for (const s of stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + s.phase));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillStyle = "#dbe7ff";
    ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
    if (s.r > 1.9 && tw > 0.92) {
      ctx.strokeStyle = "rgba(219,231,255,.7)"; ctx.lineWidth = 1;
      const x = s.x * W, y = s.y * H, L = 7;
      ctx.beginPath();
      ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
      ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  /* reflective floor grid */
  ctx.strokeStyle = "rgba(110,140,200,.20)"; ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * maxR * 0.16, baseY + 4);
    ctx.lineTo(cx + i * maxR * 0.62, H + 10);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = baseY + 4 + Math.pow(i / 4, 1.7) * (H - baseY);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  /* glow pool under tree */
  const pool = ctx.createRadialGradient(cx, baseY + 8, 8, cx, baseY + 8, maxR * 1.25);
  pool.addColorStop(0, "rgba(61,255,122,.20)");
  pool.addColorStop(1, "rgba(61,255,122,0)");
  ctx.fillStyle = pool;
  ctx.save(); ctx.translate(cx, baseY + 8); ctx.scale(1, 0.24); ctx.translate(-cx, -(baseY + 8));
  ctx.beginPath(); ctx.arc(cx, baseY + 8, maxR * 1.25, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  /* project points */
  const cosA = Math.cos(angle), sinA = Math.sin(angle);
  for (let i = 0; i < N; i++) {
    const p = allPoints[i];
    const radius = (1 - p.t) * maxR * p.r + 2;
    const x3 = Math.cos(p.a) * radius;
    const z3 = Math.sin(p.a) * radius;
    const rx = x3 * cosA - z3 * sinA;
    const rz = x3 * sinA + z3 * cosA;
    const scale = focal / (focal + rz);
    px[i] = cx + rx * scale;
    py[i] = baseY - p.t * treeH * (0.96 + 0.04 * scale);
    pz[i] = rz;
    pScale[i] = scale;
  }
  order.sort((a, b) => pz[b] - pz[a]);   // far first

  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let lastFont = "";
  for (const i of order) {
    const p = allPoints[i];
    if (p.t > growEase) continue;
    const depth = 0.5 - pz[i] / (maxR * 2.2);          // 0 far .. 1 near
    const shimmer = 0.5 + 0.5 * Math.sin(time * 3 + p.phase);
    const size = Math.round(fontBase * pScale[i] * (p.kind === "light" ? 1.5 : 1));
    const font = `700 ${size}px "DejaVu Sans Mono", Consolas, monospace`;
    if (font !== lastFont) { ctx.font = font; lastFont = font; }

    if (p.kind === "light") {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.4 + p.phase));
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color; ctx.shadowBlur = 9;
      ctx.fillText("•", px[i], py[i]);
      ctx.shadowBlur = 0;
    } else if (p.kind === "garland") {
      const idx = Math.min(3, Math.max(0, ((depth * 2.4 + shimmer * 0.9) | 0)));
      ctx.globalAlpha = 0.55 + depth * 0.45;
      ctx.fillStyle = GOLDS[idx];
      ctx.fillText(p.glyph, px[i], py[i]);
    } else if (p.frosty) {
      ctx.globalAlpha = 0.35 + depth * 0.55;
      ctx.fillStyle = "#cfe9ff";
      ctx.fillText(p.glyph, px[i], py[i]);
    } else {
      const idx = Math.min(7, Math.max(0,
        ((depth * 4.6 + p.shade * 2.2 + shimmer * 1.1) | 0)));
      ctx.globalAlpha = 0.5 + depth * 0.5;
      ctx.fillStyle = GREENS[idx];
      ctx.fillText(p.glyph, px[i], py[i]);
    }
  }
  ctx.globalAlpha = 1;

  /* trunk flecks */
  if (growEase > 0.04) {
    ctx.font = `700 ${fontBase}px "DejaVu Sans Mono", monospace`;
    ctx.fillStyle = "#8a5a2e";
    const trunkGlyphs = "|:;.";
    for (let r = 0; r < 3; r++) {
      for (let c = -2; c <= 2; c++) {
        ctx.fillText(trunkGlyphs[(r + c + 5) % 4], cx + c * fontBase * 0.62, baseY + 4 + r * fontBase * 0.8);
      }
    }
  }

  /* star on top */
  const apexY = baseY - treeH - fontBase * 0.6;
  const starR = treeH * 0.052 * (1 + 0.09 * Math.sin(time * 2.6));
  const halo = ctx.createRadialGradient(cx, apexY, 2, cx, apexY, starR * 3.1);
  halo.addColorStop(0, "rgba(255,217,61,.5)");
  halo.addColorStop(1, "rgba(255,217,61,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, apexY, starR * 3.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,243,176,.75)"; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const a = time * 0.5 + i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * starR * 1.25, apexY + Math.sin(a) * starR * 1.25);
    ctx.lineTo(cx + Math.cos(a) * starR * 2.1, apexY + Math.sin(a) * starR * 2.1);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? starR : starR * 0.46;
    const x = cx + Math.cos(a) * r, y = apexY + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffd93d";
  ctx.shadowColor = "#ffd93d"; ctx.shadowBlur = 22;
  ctx.fill(); ctx.shadowBlur = 0;

  /* gifts at the base */
  giftRects = [];
  const cell = Math.max(7, Math.min(12, W / 95));
  for (const g of baseGifts) {
    const gx = cx + g.dx * W;
    /* faint reflection */
    ctx.globalAlpha = 0.16; ctx.fillStyle = g.color;
    ctx.beginPath(); ctx.ellipse(gx, baseY + 16, g.w * cell * 0.55, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    giftRects.push(drawAsciiGift(gx, baseY + 12, g.w, g.h, cell, g.color, g.ribbon));
  }

  /* pixel Santa flying */
  santa.x += santa.speed * dt;
  if (santa.x > W + 60) santa.x = -430;
  const s = Math.max(2.1, Math.min(3.9, W / 330));
  const santaY = H * 0.13 + Math.sin(time * 1.7) * 9;
  const deerBob = Math.sin(time * 6) * 3;
  /* sparkle trail */
  ctx.font = `700 ${fontBase}px "DejaVu Sans Mono", monospace`;
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.75 - i * 0.14;
    ctx.fillText(i % 2 ? "+" : "*",
      santa.x - 14 - i * 22, santaY + 34 * s * 0.4 + Math.sin(time * 5 + i) * 6);
  }
  ctx.globalAlpha = 1;
  /* reins */
  ctx.strokeStyle = "rgba(160,110,60,.9)"; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(santa.x + 31 * s, santaY + 9 * s);
  ctx.quadraticCurveTo(santa.x + 52 * s, santaY + 2 * s, santa.x + 71 * s, santaY + 6 * s);
  ctx.moveTo(santa.x + 31 * s, santaY + 11 * s);
  ctx.quadraticCurveTo(santa.x + 58 * s, santaY + 12 * s, santa.x + 88 * s, santaY + 13 * s);
  ctx.stroke();
  drawSprite(DEER, santa.x + 58 * s, santaY - 15 * s - deerBob, s * 0.86, 0.92);
  drawSprite(DEER, santa.x + 76 * s, santaY + 1 * s + deerBob, s, 1);
  drawSprite(SLEIGH, santa.x, santaY, s, 1);
  santa.rect = { x: santa.x, y: santaY - 16 * s, w: 104 * s, h: 34 * s };
  if (bubble.classList.contains("show")) {
    bubble.style.left = (santa.x + 20 * s) + "px";
    bubble.style.top = santaY + "px";
  }

  /* falling gifts */
  fallingGifts = fallingGifts.filter((g) => {
    g.vy += 260 * dt;
    g.y += g.vy * dt;
    g.x += Math.sin(time * 4 + g.phase) * 42 * dt;
    const landY = baseY - 6;
    if (g.y >= landY) {
      giftsDelivered += 1;
      document.getElementById("giftCount").textContent = giftsDelivered;
      document.getElementById("hudGifts").textContent = giftsDelivered;
      tone(880, 0.18, "sine", 0.1); tone(1175, 0.22, "sine", 0.09, 0.12);
      return false;
    }
    drawAsciiGift(g.x, g.y + 30, 7, 6, 6.5, g.color, "#ffffff");
    return true;
  });

  /* snow */
  ctx.fillStyle = "#ffffff";
  for (const f of snow) {
    f.y += f.speed * dt;
    f.sway += dt * 1.6;
    f.x += Math.sin(f.sway) * 0.0006 + (storm ? 0.0011 : 0);
    if (f.y > 1.01) { f.y = -0.01; f.x = Math.random(); }
    if (f.x > 1.01) f.x = -0.01;
    ctx.globalAlpha = 0.5 + f.r * 0.18;
    ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  /* HUD */
  if (now - lastHud > 160) {
    lastHud = now;
    const deg = Math.round(((angle * 180 / Math.PI) % 360 + 360) % 360);
    document.getElementById("hudAngle").textContent = deg + "°";
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- interactions ---------- */
function showBubble(text) {
  bubble.textContent = text;
  bubble.classList.add("show");
  clearTimeout(bubble._t);
  bubble._t = setTimeout(() => bubble.classList.remove("show"), 2200);
}
function dropGift() {
  const s = Math.max(2.1, Math.min(3.9, W / 330));
  fallingGifts.push({
    x: santa.x + 16 * s, y: santa.y ?? H * 0.2,
    vy: 24, phase: Math.random() * 6,
    color: GIFT_COLORS[(Math.random() * GIFT_COLORS.length) | 0],
  });
  fallingGifts[fallingGifts.length - 1].y = H * 0.13 + 16 * s;
  tone(1568, 0.3, "sine", 0.08); tone(2093, 0.24, "sine", 0.05, 0.14);
}

let dragging = false, dragMoved = 0, lastDragX = 0;
canvas.addEventListener("pointerdown", (e) => {
  dragging = true; dragMoved = 0; lastDragX = e.clientX;
});
window.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastDragX;
  lastDragX = e.clientX;
  dragMoved += Math.abs(dx);
  angle += dx * 0.008;
});
window.addEventListener("pointerup", (e) => {
  if (!dragging) return;
  dragging = false;
  if (dragMoved > 7) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  if (santa.rect && x > santa.rect.x && x < santa.rect.x + santa.rect.w &&
      y > santa.rect.y && y < santa.rect.y + santa.rect.h) {
    showBubble("Ho Ho Ho! Merry Christmas!");
    hoHoHo(); dropGift();
    return;
  }
  if (giftRects.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)) {
    openGift();
  }
});

document.getElementById("regrowBtn").addEventListener("click", () => {
  growthStart = performance.now();
  tone(523, 0.2, "triangle", 0.1); tone(784, 0.24, "triangle", 0.1, 0.13);
});
document.getElementById("pauseBtn").addEventListener("click", (e) => {
  paused = !paused;
  e.currentTarget.textContent = paused ? "▶ Resume Rotation" : "❚❚ Pause Rotation";
});
document.getElementById("dropGiftBtn").addEventListener("click", () => {
  showBubble("Gift asche!");
  dropGift();
});
document.getElementById("jingleBtn").addEventListener("click", () => {
  playJingle();
  showBubble("Jingle bells, jingle bells!");
});
document.getElementById("snowBtn").addEventListener("click", (e) => {
  storm = !storm;
  e.currentTarget.textContent = storm ? "❄ Calm the Snow" : "❄ Snow Storm";
  makeSnow();
});

/* ---------- gift surprise (static list) ---------- */
const backdrop = document.getElementById("modalBackdrop");
function openGift() {
  const show = (gift) => {
    document.getElementById("modalEmoji").textContent = gift.emoji;
    document.getElementById("modalTitle").textContent = gift.name + "!";
    document.getElementById("modalText").textContent = gift.message;
    backdrop.hidden = false;
    [659, 784, 988, 1319].forEach((n, i) => tone(n, 0.26, "triangle", 0.11, i * 0.12));
  };
  const GIFTS = [
    { name: "Toy Train", emoji: "🚂", message: "Choo choo! A shiny red toy train for you!" },
    { name: "Teddy Bear", emoji: "🧸", message: "A soft cuddly teddy bear, full of hugs!" },
    { name: "Candy Box", emoji: "🍬", message: "Sweet candies from the North Pole!" },
    { name: "Story Book", emoji: "📖", message: "A magical Christmas story book!" },
    { name: "Toy Rocket", emoji: "🚀", message: "Zoom! A rocket that flies to the moon!" },
    { name: "Chocolate Cake", emoji: "🍰", message: "Yummy chocolate cake, baked by Mrs. Claus!" },
    { name: "Snow Globe", emoji: "🔮", message: "Shake it and watch the snow fall inside!" },
    { name: "Jingle Bell", emoji: "🔔", message: "Ring ring! Santa's own jingle bell!" },
  ];
  show(GIFTS[(Math.random() * GIFTS.length) | 0]);
}
if (backdrop) {
  document.getElementById("modalClose").addEventListener("click", () => { backdrop.hidden = true; });
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") backdrop.hidden = true; });
}

/* ---------- countdown ---------- */
function tickCountdown() {
  const now = new Date();
  let target = new Date(now.getFullYear(), 11, 25);
  if (now > new Date(now.getFullYear(), 11, 26)) target = new Date(now.getFullYear() + 1, 11, 25);
  const diff = Math.max(0, target - now);
  const pad = (n) => String(n).padStart(2, "0");
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("cdDays", Math.floor(diff / 86400000));
  set("cdHours", pad(Math.floor(diff / 3600000) % 24));
  set("cdMins", pad(Math.floor(diff / 60000) % 60));
  set("cdSecs", pad(Math.floor(diff / 1000) % 60));
}
tickCountdown();
setInterval(tickCountdown, 1000);

/* ---------- wish wall (browser localStorage) ---------- */
const wishWall = document.getElementById("wishWall");
const wishStatus = document.getElementById("wishStatus");
function renderWishes(wishes) {
  if (!wishWall) return;
  wishWall.innerHTML = "";
  [...wishes].reverse().forEach((w) => {
    const card = document.createElement("article");
    card.className = "wish-card";
    const who = document.createElement("div");
    who.className = "who";
    who.textContent = "* " + w.name;
    const p = document.createElement("p");
    p.textContent = w.wish;
    card.append(who, p);
    wishWall.appendChild(card);
  });
}
const WISH_KEY = "ascii-christmas-wishes";
function loadLocalWishes() {
  try {
    const saved = JSON.parse(localStorage.getItem(WISH_KEY) || "[]");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (e) { /* ignore */ }
  return [{ name: "Santa", wish: "Merry Christmas to everyone! Ho ho ho!" }];
}
if (wishWall) renderWishes(loadLocalWishes());
const wishForm = document.getElementById("wishForm");
if (wishForm) {
  wishForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("wishName").value.trim();
    const wish = document.getElementById("wishText").value.trim();
    if (!name || !wish) return;
    const wishes = loadLocalWishes();
    wishes.push({ name, wish });
    try { localStorage.setItem(WISH_KEY, JSON.stringify(wishes.slice(-60))); } catch (e) { /* ignore */ }
    renderWishes(wishes);
    wishStatus.textContent = "# wish delivered! santa is happy *";
    document.getElementById("wishText").value = "";
    showBubble("Wish peyechi, " + name + "!");
    hoHoHo();
  });
}

setTimeout(() => showBubble("Ho Ho Ho! Merry Christmas!"), 1100);
