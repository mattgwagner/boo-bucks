// The monsters, drawn exactly as they look in the other games (Door Codes, The Math Maker, Midnight Line).
// Each one paints onto the context set by drawWith().
window.CAST = (() => {
let ctx = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function poly(pts, fill) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
function ell(x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function drawWith(c, fn) { const keep = ctx; ctx = c; try { fn(); } finally { ctx = keep; } }
function drawClonk(x, y, s, t, listen = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sway = Math.sin(t * 1.2) * 4 * (1 - listen), RED = "#d1312b", DK = "#9c1f1b";
  const brick = (bx, by, w, h, col = RED) => {
    ctx.fillStyle = col; rr(bx, by, w, h, 4); ctx.fill();
    ctx.fillStyle = "#ffffff22"; ctx.fillRect(bx + 3, by + 3, w - 6, 5);
    ctx.fillStyle = "#00000033"; ctx.fillRect(bx + 3, by + h - 6, w - 6, 4);
  };
  const studs = (bx, by, w, n, col = RED) => { for (let i = 0; i < n; i++) { const sx = bx + (w / n) * (i + 0.5); ctx.fillStyle = DK; ctx.fillRect(sx - 9, by - 6, 18, 8); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sx, by - 7, 9, 4, 0, 0, Math.PI * 2); ctx.fill(); } };
  // legs: stacks of bricks
  for (const lx of [-58, 14]) for (let i = 0; i < 3; i++) brick(lx, 70 + i * 36, 44, 34);
  // body: rows of bricks, staggered like a wall
  for (let r = 0; r < 4; r++) for (const [bx, w] of r % 2 ? [[-90, 26], [-62, 54], [-6, 54], [50, 26]] : [[-90, 54], [-34, 54], [22, 54]]) brick(bx, -70 + r * 36, w, 34);
  studs(-90, -70, 166, 4);
  // arms with big brick-block hands (2×2, studs on top)
  const arm = (side) => {
    const ax = side < 0 ? -112 : 86, sw = side < 0 ? sway : -sway;
    brick(ax, -60 + sw * 0.5, 26, 40, DK); brick(ax, -18 + sw, 26, 40, DK);
    const hx = ax - 16, hy = 26 + sw * 1.5;
    brick(hx, hy, 58, 46, "#f05a28"); studs(hx, hy, 58, 2, "#f05a28");
  };
  arm(-1); arm(1);
  // head: one big brick block, and the front of it is ALL mouth
  ctx.save(); ctx.translate(0, -78); ctx.rotate(listen * 0.22 * Math.sin(t * 2));
  brick(-70, -110, 140, 108); studs(-70, -110, 140, 4);
  ctx.fillStyle = "#2a0606"; rr(-58, -96, 116, 82, 10); ctx.fill();
  ctx.fillStyle = "#ff8f8f"; rr(-40, -40, 80, 20, 8); ctx.fill();
  ctx.fillStyle = "#fffbea";
  for (let i = 0; i < 5; i++) { ctx.fillRect(-54 + i * 22, -96, 18, 20); ctx.fillRect(-54 + i * 22, -34, 18, 20); }
  // no eyes, just two little round "ear" studs that perk up when he listens
  ctx.fillStyle = "#f05a28"; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * (74 + listen * 6), -60, 12 + listen * 4, 0, Math.PI * 2); ctx.fill(); }
  if (listen > 0.05) {
    ctx.strokeStyle = `rgba(255,220,120,${listen})`; ctx.lineWidth = 4;
    for (const sx of [-1, 1]) for (let k = 1; k <= 3; k++) { const ph = (t * 2 + k * 0.3) % 1; ctx.beginPath(); ctx.arc(sx * 90, -60, 14 + k * 12 + ph * 8, sx < 0 ? Math.PI * 0.7 : -Math.PI * 0.3, sx < 0 ? Math.PI * 1.3 : Math.PI * 0.3); ctx.stroke(); }
  }
  ctx.restore();
  ctx.restore();
}
function drawWedge(x, y, s, t, chomp = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.3) * 6); ctx.scale(s, s); ctx.rotate(Math.sin(t * 0.7) * 0.08);
  const R = 92, mid = -Math.PI / 4, gap = 0.42 + chomp * 0.5, a0 = mid + gap / 2, a1 = mid - gap / 2 + Math.PI * 2;
  ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 26;
  ctx.fillStyle = "#d9a35b"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#7b3fa0"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R - 14, a0 + 0.05, a1 - 0.05); ctx.closePath(); ctx.fill();
  // crust bumps and slice cuts
  ctx.fillStyle = "#b9803c"; for (let i = 0; i < 22; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 22; ctx.beginPath(); ctx.arc(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6), 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "#4a2264"; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { const a = mid + gap / 2 + i * ((Math.PI * 2 - gap) / 7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (R - 14), Math.sin(a) * (R - 14)); ctx.stroke(); }
  // star sprinkles
  ctx.fillStyle = "#fde68a"; for (const [sx, sy] of [[-50, -30], [-20, -62], [40, 40], [-58, 30], [10, 62], [55, 10]]) { ctx.save(); ctx.translate(sx, sy); ctx.rotate(t); ctx.fillRect(-3, -3, 6, 6); ctx.restore(); }
  // face
  ctx.fillStyle = "#fff"; for (const ex of [-38, 6]) { ctx.beginPath(); ctx.ellipse(ex, -8, 15, 18, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#16161c"; for (const ex of [-34, 10]) { ctx.beginPath(); ctx.arc(ex + Math.sin(t * 1.2) * 3, -4, 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#2a0f3a"; ctx.beginPath(); ctx.ellipse(-16, 34, 34, 10 + chomp * 14, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#fff"; for (const tx of [-40, -26, -6, 8]) { ctx.beginPath(); ctx.moveTo(tx, 34); ctx.lineTo(tx + 6, 34); ctx.lineTo(tx + 3, 44 + chomp * 4); ctx.closePath(); ctx.fill(); }
  // a little arm holding a fork
  ctx.strokeStyle = "#d9a35b"; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-R + 6, 20); ctx.lineTo(-R - 26, -6 + Math.sin(t * 2) * 6); ctx.stroke();
  ctx.save(); ctx.translate(-R - 30, -10 + Math.sin(t * 2) * 6); ctx.rotate(-0.4); ctx.fillStyle = "#c9d1dc"; ctx.fillRect(-3, -40, 6, 44); for (const fx of [-8, -2, 4]) ctx.fillRect(fx, -58, 4, 20); ctx.fillRect(-8, -42, 16, 5); ctx.restore();
  ctx.restore();
}
function drawHoot(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.3) * 0.06);
  // perch
  ctx.fillStyle = "#5a3d27"; rr(-60, 70, 120, 12, 6); ctx.fill();
  ctx.fillStyle = "#e0a030"; for (const sx of [-16, 16]) for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(sx + k, 70, 4, 0, Math.PI * 2); ctx.fill(); }
  // body and wings
  ctx.fillStyle = "#8a6a4a"; ctx.beginPath(); ctx.ellipse(0, 20, 46, 56, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4f34"; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 38, 24, 16, 42, sx * 0.15, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#e8d6b8"; ctx.beginPath(); ctx.ellipse(0, 30, 28, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a88a66"; ctx.lineWidth = 3; for (const [vx, vy] of [[-10, 14], [10, 14], [0, 30], [-12, 44], [12, 44]]) { ctx.beginPath(); ctx.moveTo(vx - 5, vy); ctx.lineTo(vx, vy + 5); ctx.lineTo(vx + 5, vy); ctx.stroke(); }
  // head with ear tufts
  for (const sx of [-1, 1]) poly([sx * 22, -60, sx * 44, -88, sx * 40, -52], "#8a6a4a");
  ctx.fillStyle = "#8a6a4a"; ctx.beginPath(); ctx.ellipse(0, -44, 46, 36, 0, 0, Math.PI * 2); ctx.fill();
  const blink = Math.sin(t * 0.9) > 0.96;
  for (const ex of [-19, 19]) {
    ctx.fillStyle = "#e8d6b8"; ctx.beginPath(); ctx.arc(ex, -44, 18, 0, Math.PI * 2); ctx.fill();
    if (blink) { ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 11, -44); ctx.lineTo(ex + 11, -44); ctx.stroke(); }
    else { ctx.fillStyle = "#ffb52e"; ctx.beginPath(); ctx.arc(ex, -44, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(ex, -44, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + 3, -47, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  poly([-7, -34, 7, -34, 0, -20], "#e0a030");
  // security guard cap
  ctx.save(); ctx.translate(0, -76); ctx.rotate(-0.12);
  ctx.fillStyle = "#24305e"; rr(-30, -18, 60, 20, 6); ctx.fill(); ctx.fillStyle = "#1a2348"; rr(-34, 0, 50, 7, 3); ctx.fill();
  ctx.fillStyle = "#f5c542"; ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}
function drawBoo(x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 8); ctx.scale(s, s);
  ctx.fillStyle = "#f4f1ff"; ctx.beginPath(); ctx.moveTo(-60, -40); ctx.arc(0, -120, 60, Math.PI, 0);
  ctx.lineTo(60, -10); for (let i = 0; i <= 5; i++) ctx.lineTo(60 - i * 24, -10 + (i % 2 ? -16 : 6)); ctx.closePath(); ctx.fill();
  ell(-20, -128, 9, 13, "#1d1530"); ell(20, -128, 9, 13, "#1d1530"); ell(0, -96, 12, 10, "#1d1530");
  ctx.restore();
}
function drawBatsy(x, y, s, t) {
  ctx.save(); ctx.translate(x, y - 90 + Math.sin(t * 5) * 10); ctx.scale(s, s);
  const f = Math.sin(t * 14) * 0.5;
  ctx.fillStyle = "#3a2350";
  for (const sx of [-1, 1]) { ctx.save(); ctx.scale(sx, 1); ctx.rotate(f); ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(90, -30); ctx.lineTo(80, 0); ctx.lineTo(64, -6); ctx.lineTo(56, 14); ctx.lineTo(40, 4); ctx.lineTo(26, 20); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ell(0, 0, 32, 34, "#4b2d6b");
  poly([-24, -22, -14, -54, -4, -26], "#4b2d6b"); poly([24, -22, 14, -54, 4, -26], "#4b2d6b");
  ell(-11, -4, 8, 9, "#ffe66d"); ell(11, -4, 8, 9, "#ffe66d"); ell(-11, -3, 3, 5, "#111"); ell(11, -3, 3, 5, "#111");
  poly([-6, 14, -2, 14, -4, 22], "#fff"); poly([2, 14, 6, 14, 4, 22], "#fff");
  ctx.restore();
}
function drawRattle(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const step = Math.sin(t * 6) * 12;
  ctx.strokeStyle = "#f2efe6"; ctx.lineWidth = 10; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-10, -70); ctx.lineTo(-18 + step, 0); ctx.moveTo(10, -70); ctx.lineTo(18 - step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -70); ctx.stroke();
  ctx.lineWidth = 7; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-22, -136 + i * 18); ctx.quadraticCurveTo(0, -128 + i * 18, 22, -136 + i * 18); ctx.stroke(); }
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-6, -146); ctx.lineTo(-40, -110 - step); ctx.moveTo(6, -146); ctx.lineTo(40, -110 + step); ctx.stroke();
  ell(0, -184, 34, 32, "#f2efe6"); ell(-12, -186, 9, 10, "#1b1622"); ell(12, -186, 9, 10, "#1b1622");
  poly([-3, -170, 3, -170, 0, -176], "#1b1622");
  ctx.fillStyle = "#1b1622"; for (let i = -2; i <= 2; i++) ctx.fillRect(i * 6 - 1, -164, 2, 8);
  ctx.restore();
}
function drawGloop(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sq = Math.sin(t * 4) * 0.08;
  ctx.fillStyle = "#6be06b"; ctx.beginPath(); ctx.moveTo(-70, 0);
  ctx.bezierCurveTo(-74 * (1 + sq), -90, -30, -130 * (1 - sq), 0, -130 * (1 - sq)); ctx.bezierCurveTo(30, -130 * (1 - sq), 74 * (1 + sq), -90, 70, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#9df59d"; ctx.beginPath(); ctx.ellipse(-24, -90, 12, 18, -0.4, 0, Math.PI * 2); ctx.fill();
  ell(-18, -70, 10, 12, "#123"); ell(18, -70, 10, 12, "#123"); ell(-15, -74, 3, 3, "#fff"); ell(21, -74, 3, 3, "#fff");
  ctx.strokeStyle = "#123"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -46, 14, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}
function drawJack(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const step = Math.sin(t * 6) * 10;
  ctx.fillStyle = "#2b2140"; rr(-24, -90, 48, 60, 12); ctx.fill();
  ctx.strokeStyle = "#2b2140"; ctx.lineWidth = 12; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(-14 + step, 0); ctx.moveTo(12, -34); ctx.lineTo(14 - step, 0); ctx.stroke();
  ctx.fillStyle = "#f08a24"; for (const dx of [-30, 0, 30]) { ctx.beginPath(); ctx.ellipse(dx * 0.8, -140, 34, 46, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#3d6b2a"; ctx.fillRect(-5, -196, 10, 20);
  ctx.fillStyle = "#ffd75e"; ctx.shadowColor = "#ffb000"; ctx.shadowBlur = 12;
  poly([-30, -152, -12, -152, -21, -168], "#ffd75e"); poly([12, -152, 30, -152, 21, -168], "#ffd75e");
  ctx.beginPath(); ctx.moveTo(-34, -126); ctx.lineTo(34, -126); ctx.lineTo(24, -110); ctx.lineTo(12, -118); ctx.lineTo(0, -106); ctx.lineTo(-12, -118); ctx.lineTo(-24, -110); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}
function drawFang(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sw = Math.sin(t * 3) * 8;
  ctx.fillStyle = "#7a1530"; ctx.beginPath(); ctx.moveTo(-14, -150); ctx.lineTo(-60 - sw, 0); ctx.lineTo(60 + sw, 0); ctx.lineTo(14, -150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#1c1424"; ctx.beginPath(); ctx.moveTo(-14, -150); ctx.lineTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(14, -150); ctx.closePath(); ctx.fill();
  poly([-30, -150, 0, -120, 30, -150, 40, -176, -40, -176], "#7a1530");
  ell(0, -182, 30, 32, "#d9e4f5");
  ctx.fillStyle = "#1c1424"; ctx.beginPath(); ctx.moveTo(-32, -186); ctx.quadraticCurveTo(0, -240, 32, -186); ctx.lineTo(0, -198); ctx.closePath(); ctx.fill();
  ell(-11, -182, 6, 7, "#c81e3a"); ell(11, -182, 6, 7, "#c81e3a");
  poly([-8, -166, -3, -166, -5.5, -156], "#fff"); poly([3, -166, 8, -166, 5.5, -156], "#fff");
  ctx.restore();
}
function drawExpress(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.shadowColor = "#7dffb0"; ctx.shadowBlur = 30;
  ctx.fillStyle = "#23262e"; rr(-200, -120, 150, 90, 8); ctx.fill();          // cab
  ctx.fillStyle = "#2f3340"; rr(-60, -96, 240, 66, 30); ctx.fill();            // boiler
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#151820"; rr(-212, -132, 174, 16, 4); ctx.fill();
  ctx.fillStyle = "#a6ffcf"; rr(-180, -104, 46, 36, 4); ctx.fill();          // lit window
  ctx.fillStyle = "#151820"; rr(110, -150, 28, 58, 4); ctx.fill(); rr(102, -158, 44, 12, 3); ctx.fill(); // stack
  ctx.fillStyle = "#ffeb8a"; ctx.shadowColor = "#ffeb8a"; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(186, -64, 14, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  poly([180, -30, 230, -30, 196, 0], "#3b3f4c");                              // cowcatcher
  ctx.fillStyle = "#c9a227"; ctx.fillRect(-60, -70, 240, 6);
  for (const [wx, wr] of [[-150, 30], [-60, 30], [30, 30], [120, 22]]) {
    ell(wx, -24, wr, wr, "#151820"); ctx.strokeStyle = "#7dffb0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(wx, -24, wr - 6, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(wx, -24); ctx.rotate(t * 8); ctx.beginPath(); ctx.moveTo(-wr + 6, 0); ctx.lineTo(wr - 6, 0); ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-150 + Math.cos(t * 8) * 12, -24 + Math.sin(t * 8) * 12); ctx.lineTo(30 + Math.cos(t * 8) * 12, -24 + Math.sin(t * 8) * 12); ctx.stroke();
  // ghostly steam
  for (let i = 0; i < 5; i++) { const p = (t * 0.8 + i / 5) % 1; ctx.globalAlpha = (1 - p) * 0.5; ell(124 - p * 160, -170 - p * 90, 20 + p * 30, 14 + p * 20, "#c8ffe4"); }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function drawCoach(x, y, s, t, seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.shadowColor = "#7dffb0"; ctx.shadowBlur = 24;
  ctx.fillStyle = "#2b2f3a"; rr(-100, -120, 200, 86, 10); ctx.fill();          // body
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#151820"; rr(-108, -132, 216, 16, 6); ctx.fill();           // roof
  ctx.fillStyle = "#c9a227"; ctx.fillRect(-100, -48, 200, 5);                  // gold stripe
  ctx.fillStyle = "#151820"; ctx.fillRect(-112, -42, 224, 6);                  // coupler
  for (let i = 0; i < 3; i++) {
    const wx = -84 + i * 58;
    const flick = 0.8 + 0.2 * Math.sin(t * 2 + seed * 3 + i);
    ctx.globalAlpha = flick; ctx.fillStyle = "#a6ffcf"; rr(wx, -106, 46, 44, 5); ctx.fill(); ctx.globalAlpha = 1;
    if ((seed + i) % 3 !== 2) {                                                // a ghost rider, bobbing
      const bob = Math.sin(t * 3 + seed + i * 1.7) * 3;
      ctx.fillStyle = "#f4fff8"; ctx.beginPath(); ctx.arc(wx + 23, -80 + bob, 15, Math.PI, 0); ctx.lineTo(wx + 38, -62); ctx.lineTo(wx + 8, -62); ctx.closePath(); ctx.fill();
      ell(wx + 18, -82 + bob, 3, 4, "#151820"); ell(wx + 28, -82 + bob, 3, 4, "#151820");
    }
  }
  for (const wx of [-62, 62]) {
    ell(wx, -24, 22, 22, "#151820"); ctx.strokeStyle = "#7dffb0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(wx, -24, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(wx, -24); ctx.rotate(t * 8); ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
return { drawWith, drawClonk, drawWedge, drawHoot, drawBoo, drawBatsy, drawRattle, drawGloop, drawJack, drawFang, drawExpress, drawCoach };
})();
