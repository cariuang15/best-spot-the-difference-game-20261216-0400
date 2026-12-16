// Senja di Pelabuhan — Harbor at Dusk
// A spot-the-difference game across five hand-drawn Indonesian scenes.
// Every picture is drawn with canvas paths at runtime: no images, no
// libraries, no network. The left picture is the original; the right one
// carries eight quiet changes. Ring each change on either picture before
// the evening light (the timer) runs out.
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280, H = 720;
const PANEL = { w: 560, h: 440, y: 158, x: [40, 680] };
const shot = new URLSearchParams(location.search).get('shot');

let scale = 1, ox = 0, oy = 0;
function resize() {
  cv.width = innerWidth * devicePixelRatio;
  cv.height = innerHeight * devicePixelRatio;
  scale = Math.min(cv.width / W, cv.height / H);
  ox = (cv.width - W * scale) / 2;
  oy = (cv.height - H * scale) / 2;
}
addEventListener('resize', resize); resize();

// ---------- drawing primitives (scene-local coordinates) ----------
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const tri = (c, x1, y1, x2, y2, x3, y3, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill(); };
const line = (c, x1, y1, x2, y2, col, w = 3) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
function sky(c, top, mid, bot) {
  const g = c.createLinearGradient(0, 0, 0, 440);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, 560, 440);
}
function cloud(c, x, y, s, col) {
  c.fillStyle = col;
  for (const [dx, dy, r] of [[0, 0, 26], [30, 6, 20], [-30, 8, 18], [8, -12, 20]]) {
    c.beginPath(); c.ellipse(x + dx * s, y + dy * s, r * s, r * 0.55 * s, 0, 0, 7); c.fill();
  }
}
function bird(c, x, y, s, col = '#2b2340') {
  c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
  c.beginPath(); c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
}
function star(c, x, y, r, col = '#ffe9a8') {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function lantern(c, x, y, lit, col = '#ffb84d') {
  if (lit) glow(c, x, y, 46, 'rgba(255,190,90,0.55)');
  line(c, x, y - 26, x, y - 12, '#3a2c4a', 2);
  ell(c, x, y, 13, 16, lit ? col : '#6b5a72');
  c.strokeStyle = 'rgba(90,50,20,0.5)'; c.lineWidth = 1.5;
  for (const dx of [-8, 0, 8]) { c.beginPath(); c.ellipse(x, y, Math.abs(dx) + 3, 16, 0, 0, 7); c.stroke(); }
  rect(c, x - 6, y - 19, 12, 5, '#8a4b2a'); rect(c, x - 6, y + 14, 12, 5, '#8a4b2a');
}
function cat(c, x, y, s = 1, col = '#241c33') {
  ell(c, x, y, 20 * s, 12 * s, col);
  circ(c, x + 18 * s, y - 10 * s, 10 * s, col);
  tri(c, x + 11 * s, y - 17 * s, x + 14 * s, y - 27 * s, x + 18 * s, y - 18 * s, col);
  tri(c, x + 20 * s, y - 18 * s, x + 25 * s, y - 27 * s, x + 27 * s, y - 16 * s, col);
  c.strokeStyle = col; c.lineWidth = 5 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 22 * s, y - 6 * s, 13 * s, Math.PI * 0.4, Math.PI * 1.5); c.stroke();
  circ(c, x + 21 * s, y - 11 * s, 1.8 * s, '#ffd76a');
}
function tree(c, x, y, s, leaf, fruit) {
  rect(c, x - 6 * s, y - 70 * s, 12 * s, 72 * s, '#5a3d2b');
  for (const [dx, dy, r] of [[0, -110, 46], [-38, -82, 34], [38, -82, 34], [0, -76, 38]])
    circ(c, x + dx * s, y + dy * s, r * s, leaf);
  if (fruit) for (const [dx, dy] of [[-30, -96], [18, -122], [40, -74], [-8, -66], [28, -96]])
    circ(c, x + dx * s, y + dy * s, 6 * s, '#ff7a59');
}
function person(c, x, y, s, shirt, hat) {
  circ(c, x, y - 52 * s, 11 * s, '#e8b08a');
  if (hat) { ell(c, x, y - 60 * s, 20 * s, 6 * s, hat); rr(c, x - 11 * s, y - 74 * s, 22 * s, 14 * s, 6 * s); c.fillStyle = hat; c.fill(); }
  rr(c, x - 13 * s, y - 42 * s, 26 * s, 34 * s, 9 * s); c.fillStyle = shirt; c.fill();
  line(c, x - 6 * s, y - 8 * s, x - 8 * s, y + 22 * s, '#33415e', 8 * s);
  line(c, x + 6 * s, y - 8 * s, x + 9 * s, y + 22 * s, '#33415e', 8 * s);
  line(c, x - 13 * s, y - 34 * s, x - 24 * s, y - 12 * s, shirt, 7 * s);
  line(c, x + 13 * s, y - 34 * s, x + 24 * s, y - 14 * s, shirt, 7 * s);
}
function windowLit(c, x, y, w, h, lit) {
  rect(c, x, y, w, h, lit ? '#ffd76a' : '#3d3a5e');
  c.strokeStyle = 'rgba(20,16,40,0.65)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
  line(c, x + w / 2, y, x + w / 2, y + h, 'rgba(20,16,40,0.65)', 2);
}

// ---------- scenes: draw(c, d) where d(id) is true on the changed picture ----------
function drawHarbor(c, d) {
  sky(c, '#3b2a63', '#b84a6e', '#ff9e5e');
  glow(c, 400, 168, 130, 'rgba(255,170,80,0.65)');
  circ(c, 400, 168, d('sun') ? 34 : 46, '#ffd76a');
  cloud(c, 110, 70, 1.1, 'rgba(255,180,160,0.85)');
  cloud(c, 300, 46, 0.8, 'rgba(255,160,170,0.7)');
  cloud(c, 500, 96, 0.9, 'rgba(255,190,150,0.8)');
  bird(c, 150, 120, 1); bird(c, 205, 100, 0.8);
  if (!d('bird')) bird(c, 255, 132, 0.9);
  // distant hills + sea
  tri(c, 0, 250, 150, 170, 320, 250, '#4a3568');
  tri(c, 240, 250, 430, 185, 560, 250, '#3c2c5c');
  const sea = c.createLinearGradient(0, 250, 0, 440);
  sea.addColorStop(0, '#7a4a7e'); sea.addColorStop(1, '#2c2a5e');
  c.fillStyle = sea; c.fillRect(0, 250, 560, 190);
  c.strokeStyle = 'rgba(255,200,130,0.55)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const y = 268 + i * 19, w = 26 + (i % 3) * 16, x = 400 - w / 2 + ((i * 37) % 41) - 20;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
  }
  // lighthouse
  rect(c, 58, 150, 44, 130, '#f2e8dc');
  rect(c, 58, 178, 44, 24, d('stripe') ? '#2a9d8f' : '#d64550');
  rect(c, 58, 226, 44, 24, d('stripe') ? '#2a9d8f' : '#d64550');
  tri(c, 50, 150, 80, 118, 110, 150, '#33264d');
  windowLit(c, 70, 128, 20, 18, true);
  glow(c, 80, 137, 60, 'rgba(255,215,106,0.5)');
  windowLit(c, 72, 205, 16, 20, !d('window'));
  // flag on the lighthouse
  line(c, 80, 118, 80, 88, '#33264d', 3);
  tri(c, 80, 88, 80, 104, 108, 96, d('flag') ? '#2a9d8f' : '#ffb84d');
  // big boat
  line(c, 330, 300, 330, 196, '#4a3226', 5);
  tri(c, 336, 202, 336, 292, 404, 292, '#fdf3e3');
  if (!d('sail')) { c.save(); c.beginPath(); c.moveTo(336, 202); c.lineTo(336, 292); c.lineTo(404, 292); c.closePath(); c.clip(); rect(c, 336, 238, 80, 16, '#d64550'); c.restore(); }
  tri(c, 324, 214, 324, 292, 272, 292, '#f6d8b8');
  c.fillStyle = '#8a4b2a'; c.beginPath();
  c.moveTo(258, 300); c.lineTo(424, 300); c.lineTo(398, 336); c.lineTo(284, 336); c.closePath(); c.fill();
  rect(c, 258, 292, 166, 10, '#6e3a20');
  person(c, 356, 268, 0.85, '#2a9d8f', '#ffb84d');
  // small boat
  tri(c, 150, 348, 150, 300, 186, 348, '#fdf3e3');
  line(c, 146, 348, 146, 296, '#4a3226', 4);
  c.fillStyle = '#5e7fb8'; c.beginPath();
  c.moveTo(116, 354); c.lineTo(200, 354); c.lineTo(186, 378); c.lineTo(130, 378); c.closePath(); c.fill();
  // dock
  rect(c, 0, 392, 560, 48, '#4a3226');
  for (let x = 8; x < 560; x += 46) rect(c, x, 392, 5, 48, '#3a2718');
  rect(c, 0, 386, 560, 9, '#6e4a2f');
  lantern(c, 470, 352, !d('lantern'));
  line(c, 470, 386, 470, 326, '#33264d', 5);
  // crates
  rect(c, 492, 352, 40, 36, '#a9713f'); rect(c, 492, 352, 40, 8, '#8a5a30');
  if (!d('crate')) { rect(c, 500, 320, 34, 32, '#b9834c'); rect(c, 500, 320, 34, 7, '#96683a'); }
  if (!d('cat')) cat(c, 196, 376, 0.95);
  person(c, 96, 356, 0.95, '#d64550', null);
}

function drawMarket(c, d) {
  sky(c, '#1d1b4b', '#43307a', '#7a4a7e');
  for (const [x, y, r] of [[60, 50, 5], [150, 90, 4], [250, 40, 5], [350, 76, 4], [520, 130, 4], [90, 140, 3.5], [300, 120, 3.5]])
    star(c, x, y, r);
  if (!d('star')) star(c, 440, 44, 7);
  circ(c, 492, 66, 30, '#fdf3d8');
  if (d('moon')) circ(c, 478, 58, 26, '#2a2560');
  // rooftops behind
  rect(c, 0, 190, 150, 160, '#33264d'); rect(c, 400, 180, 160, 170, '#2c2145');
  tri(c, -10, 192, 75, 140, 160, 192, '#241a3d');
  tri(c, 390, 182, 480, 128, 570, 182, '#201738');
  windowLit(c, 36, 226, 26, 32, true); windowLit(c, 92, 226, 26, 32, !d('window'));
  windowLit(c, 448, 216, 26, 32, true); windowLit(c, 504, 216, 26, 32, false);
  // lantern strings
  for (const [x1, y1, x2, y2] of [[0, 96, 280, 140], [280, 140, 560, 92]]) {
    c.strokeStyle = 'rgba(20,14,40,0.8)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 34, x2, y2); c.stroke();
    for (let i = 1; i < 6; i++) {
      const t = i / 6, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 34) + t * t * y2;
      const cols = ['#ffb84d', '#ff7a59', '#ffd76a', '#7ad3c3', '#ff9ecb'];
      lantern(c, x, y + 24, true, d('lantern') && i === 3 && x1 === 0 ? '#7ad3c3' : cols[i % 5]);
    }
  }
  // ground
  rect(c, 0, 350, 560, 90, '#3a2c50');
  ell(c, 280, 428, 300, 26, 'rgba(255,190,110,0.16)');
  // stalls
  const stall = (x, awn, stripe) => {
    rect(c, x, 286, 168, 74, '#6e4a2f');
    rect(c, x, 286, 168, 12, '#8a5f3a');
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? awn : stripe;
      c.beginPath();
      c.moveTo(x - 8 + i * 31, 252); c.lineTo(x + 23 + i * 31, 252);
      c.lineTo(x + 16 + i * 31, 222); c.lineTo(x - 1 + i * 31, 222);
      c.closePath(); c.fill();
      circ(c, x + 7 + i * 31, 254, 8, i % 2 ? awn : stripe);
    }
    rect(c, x + 6, 252, 7, 108, '#4a3226'); rect(c, x + 155, 252, 7, 108, '#4a3226');
  };
  stall(28, '#d64550', d('awning') ? '#2a9d8f' : '#fdf3e3');
  stall(364, '#2a9d8f', '#fdf3e3');
  // goods: fruit piles
  const pile = (x, y, col) => { for (const [dx, dy] of [[0, 0], [18, 0], [36, 0], [9, -14], [27, -14], [18, -27]]) circ(c, x + dx, y + dy, 11, col); };
  pile(52, 300, '#ff9e4d'); pile(122, 300, d('fruit') ? '#b388eb' : '#e64560');
  pile(388, 300, '#ffd76a'); pile(458, 300, '#7ac74f');
  // sign
  rect(c, 232, 196, 96, 44, '#fdf3e3');
  c.strokeStyle = '#8a4b2a'; c.lineWidth = 4; c.strokeRect(232, 196, 96, 44);
  c.fillStyle = '#b83a48'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'center';
  c.fillText(d('sign') ? 'SATE' : 'PASAR', 280, 228);
  line(c, 248, 196, 248, 172, '#33264d', 3); line(c, 312, 196, 312, 172, '#33264d', 3);
  // balloons
  const balloon = (x, y, col) => { ell(c, x, y, 17, 21, col); tri(c, x - 4, y + 20, x + 4, y + 20, x, y + 27, col); line(c, x, y + 27, x + 4, y + 66, 'rgba(240,230,255,0.7)', 1.5); };
  balloon(228, 300, '#ff7a59'); balloon(262, 282, '#7ad3c3');
  if (!d('balloon')) balloon(296, 302, '#ffd76a');
  person(c, 268, 384, 1.05, '#ffb84d', '#d64550');
  person(c, 120, 392, 0.95, '#7ad3c3', null);
  person(c, 452, 390, 0.95, '#ff9ecb', '#43307a');
  if (!d('cat')) cat(c, 336, 414, 0.9);
}

function drawPark(c, d) {
  sky(c, '#7ec8e3', '#bfe6f2', '#fdf3d8');
  glow(c, 84, 76, 90, 'rgba(255,225,140,0.7)');
  circ(c, 84, 76, 36, '#ffd76a');
  cloud(c, 250, 64, 1, 'rgba(255,255,255,0.95)');
  cloud(c, 470, 100, 0.85, 'rgba(255,255,255,0.9)');
  bird(c, 360, 70, 0.9, '#3a5a7a'); bird(c, 408, 92, 0.75, '#3a5a7a');
  if (!d('bird')) bird(c, 316, 98, 0.8, '#3a5a7a');
  // clock tower
  rect(c, 452, 130, 64, 190, '#e8dcc8');
  tri(c, 442, 132, 484, 84, 526, 132, '#b84a6e');
  circ(c, 484, 168, 24, '#fdfbf4');
  c.strokeStyle = '#5a4a6e'; c.lineWidth = 3; c.beginPath(); c.arc(484, 168, 24, 0, 7); c.stroke();
  line(c, 484, 168, 484, 152, '#33264d', 3.5);
  line(c, 484, 168, d('clock') ? 470 : 498, d('clock') ? 178 : 176, '#33264d', 3.5);
  windowLit(c, 472, 222, 24, 34, !d('window'));
  rect(c, 470, 282, 28, 38, '#8a5a30');
  // grass + path
  rect(c, 0, 300, 560, 140, '#7ac74f');
  ell(c, 120, 330, 190, 42, '#8fd45e'); ell(c, 470, 420, 200, 46, '#6cb844');
  c.fillStyle = '#e8d8ae'; c.beginPath();
  c.moveTo(238, 440); c.lineTo(322, 440); c.lineTo(296, 318); c.lineTo(264, 318); c.closePath(); c.fill();
  tree(c, 84, 330, 1.05, '#3e9e57', !d('fruit'));
  tree(c, 196, 316, 0.8, '#57b06a', false);
  tree(c, 392, 322, 0.9, '#3e9e57', true);
  // fountain
  ell(c, 280, 352, 62, 16, '#bfe6f2');
  c.strokeStyle = '#8ab8cc'; c.lineWidth = 5; c.beginPath(); c.ellipse(280, 352, 62, 16, 0, 0, 7); c.stroke();
  rect(c, 272, 306, 16, 42, '#cbbfa8');
  circ(c, 280, 300, 13, '#cbbfa8');
  c.strokeStyle = 'rgba(120,200,240,0.9)'; c.lineWidth = 3.5; c.lineCap = 'round';
  for (const dx of [-44, -22, 22, 44]) { c.beginPath(); c.moveTo(280, 292); c.quadraticCurveTo(280 + dx * 0.7, 268, 280 + dx, 344); c.stroke(); }
  if (!d('jet')) { c.beginPath(); c.moveTo(280, 290); c.lineTo(280, 246); c.stroke(); circ(c, 280, 242, 5, '#a8dcf5'); }
  // bench + lamp
  rect(c, 96, 382, 92, 10, '#8a5a30'); rect(c, 96, 362, 92, 9, '#a9713f');
  rect(c, 104, 392, 8, 26, '#5a3d2b'); rect(c, 172, 392, 8, 26, '#5a3d2b');
  line(c, 508, 418, 508, 316, '#33415e', 6);
  lantern(c, 508, 300, d('lamp'), '#ffe9a8');
  // kite
  if (!d('kite')) {
    tri(c, 150, 130, 178, 162, 150, 196, '#ff7a59');
    tri(c, 150, 130, 122, 162, 150, 196, '#ffd76a');
    c.strokeStyle = 'rgba(60,50,90,0.6)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(150, 196); c.quadraticCurveTo(190, 260, 238, 330); c.stroke();
    for (const t of [0.3, 0.55, 0.8]) circ(c, 150 + 88 * t, 196 + 134 * t, 4, '#d64550');
  }
  // flowers
  for (let i = 0; i < 14; i++) {
    const x = 24 + ((i * 83) % 520), y = 398 + ((i * 29) % 36);
    circ(c, x, y, 4.5, ['#ff9ecb', '#ffd76a', '#ffffff'][i % 3]);
  }
  person(c, 240, 386, 0.95, '#d64550', '#fdf3e3');
  // dog
  const dx = 356, dy = 404;
  ell(c, dx, dy, 24, 13, d('dog') ? '#8a5a30' : '#e8e2d4');
  circ(c, dx + 24, dy - 12, 12, d('dog') ? '#8a5a30' : '#e8e2d4');
  ell(c, dx + 18, dy - 20, 6, 10, '#5a3d2b');
  circ(c, dx + 28, dy - 13, 2.2, '#241c33');
  line(c, dx - 22, dy - 6, dx - 36, dy - 20, d('dog') ? '#8a5a30' : '#e8e2d4', 6);
  for (const lx of [-14, 12]) line(c, dx + lx, dy + 10, dx + lx, dy + 26, '#cbbfa8', 6);
  if (!d('cat')) cat(c, 142, 352, 0.8, '#8a6a4a');
}

function drawAquarium(c, d) {
  const g = c.createLinearGradient(0, 0, 0, 440);
  g.addColorStop(0, '#1d6f9e'); g.addColorStop(1, '#0d3a63');
  c.fillStyle = g; c.fillRect(0, 0, 560, 440);
  c.fillStyle = 'rgba(190,235,255,0.14)';
  for (const x of [70, 210, 360, 480]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 44, 0); c.lineTo(x + 96, 440); c.lineTo(x + 20, 440); c.closePath(); c.fill(); }
  // sand
  c.fillStyle = '#e8d8ae'; c.beginPath();
  c.moveTo(0, 396); c.quadraticCurveTo(160, 372, 320, 392); c.quadraticCurveTo(460, 408, 560, 390);
  c.lineTo(560, 440); c.lineTo(0, 440); c.closePath(); c.fill();
  // seaweed
  const weed = (x, h, col) => {
    c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 420);
    c.bezierCurveTo(x - 16, 420 - h * 0.4, x + 16, 420 - h * 0.7, x - 6, 420 - h); c.stroke();
  };
  weed(44, 150, '#2a9d6e'); weed(72, 110, '#35b57f'); weed(512, 140, '#2a9d6e');
  if (!d('weed')) weed(484, 96, '#35b57f');
  // coral
  const coral = (x, y, col) => {
    c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'round';
    for (const [dx, dy] of [[0, -44], [-24, -30], [24, -34], [-12, -52], [14, -56]]) {
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.4, y + dy * 0.6, x + dx, y + dy); c.stroke();
      circ(c, x + dx, y + dy, 6, col);
    }
  };
  coral(140, 412, d('coral') ? '#b388eb' : '#ff7a8a');
  coral(430, 416, '#ff9e6e');
  // treasure chest
  rect(c, 238, 382, 84, 42, '#8a5a30');
  c.fillStyle = '#a9713f'; c.beginPath(); c.arc(280, 384, 42, Math.PI, 0); c.fill();
  rect(c, 238, 378, 84, 9, '#ffd76a');
  rr(c, 270, 392, 20, 22, 4); c.fillStyle = '#ffd76a'; c.fill();
  circ(c, 280, 402, 4, '#8a5a30');
  if (!d('coins')) for (const [x, y] of [[226, 420], [244, 428], [322, 424], [338, 416]]) circ(c, x, y, 8, '#ffd76a');
  // fish
  const fish = (x, y, s, col, stripe) => {
    ell(c, x, y, 30 * s, 17 * s, col);
    tri(c, x - 26 * s, y, x - 46 * s, y - 16 * s, x - 46 * s, y + 16 * s, col);
    if (stripe) { c.save(); c.beginPath(); c.ellipse(x, y, 30 * s, 17 * s, 0, 0, 7); c.clip(); rect(c, x - 4 * s, y - 18 * s, 11 * s, 36 * s, '#fdfbf4'); c.restore(); }
    circ(c, x + 16 * s, y - 4 * s, 3.4 * s, '#14213d');
    ell(c, x + 2 * s, y + 8 * s, 10 * s, 6 * s, 'rgba(255,255,255,0.35)');
  };
  fish(150, 130, 1.15, '#ff9e4d', !d('stripe'));
  fish(330, 88, 0.85, '#ffd76a', true);
  fish(452, 168, 1, '#ff7a8a', false);
  fish(238, 218, 0.75, '#7ad3c3', true);
  if (!d('fish')) fish(96, 248, 0.8, '#b388eb', false);
  // turtle
  const tx = 392, ty = 282;
  ell(c, tx, ty, 46, 30, '#3e9e57');
  ell(c, tx, ty - 4, 34, 21, '#57b06a');
  for (const [dx, dy] of [[-16, -10], [10, -14], [0, 4], [22, 2]]) circ(c, tx + dx, ty + dy, 8, '#2f7d45');
  circ(c, tx + 52, ty - 8, 13, '#7ac74f');
  circ(c, tx + 56, ty - 11, 2.6, '#14213d');
  ell(c, tx - 34, ty + 24, 15, 8, '#7ac74f'); ell(c, tx + 30, ty + 26, 15, 8, '#7ac74f');
  // bubbles
  const bubble = (x, y, r) => { c.strokeStyle = 'rgba(220,245,255,0.85)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); circ(c, x - r * 0.35, y - r * 0.35, r * 0.22, 'rgba(255,255,255,0.8)'); };
  bubble(196, 180, 9); bubble(214, 146, 6); bubble(486, 96, 8); bubble(468, 64, 5);
  if (!d('bubble')) bubble(182, 216, 7);
  // starfish + shell
  star(c, 96, 416, 17, '#ff9e6e');
  if (!d('shell')) { ell(c, 368, 424, 17, 12, '#ffb8d1'); c.strokeStyle = '#e88bb0'; c.lineWidth = 2; for (const dx of [-9, 0, 9]) line(c, 368 + dx, 414, 368 + dx, 434, '#e88bb0', 2); }
  // jellyfish
  const jx = 512, jy = 210;
  c.fillStyle = d('jelly') ? '#7ad3c3' : '#ff9ecb';
  c.beginPath(); c.arc(jx, jy, 26, Math.PI, 0); c.quadraticCurveTo(jx, jy + 16, jx - 26, jy); c.fill();
  c.strokeStyle = d('jelly') ? '#7ad3c3' : '#ff9ecb'; c.lineWidth = 4; c.lineCap = 'round';
  for (const dx of [-16, -6, 6, 16]) { c.beginPath(); c.moveTo(jx + dx, jy + 8); c.quadraticCurveTo(jx + dx - 8, jy + 34, jx + dx + 4, jy + 58); c.stroke(); }
}

function drawBakery(c, d) {
  sky(c, '#f7c98b', '#f9dfae', '#fdf3d8');
  glow(c, 500, 70, 90, 'rgba(255,225,140,0.75)');
  circ(c, 500, 70, 34, '#ffd76a');
  cloud(c, 120, 60, 0.95, 'rgba(255,255,255,0.95)');
  cloud(c, 330, 92, 0.75, 'rgba(255,255,255,0.85)');
  bird(c, 220, 118, 0.85, '#8a6a5a');
  if (!d('bird')) bird(c, 268, 96, 0.7, '#8a6a5a');
  // buildings
  const building = (x, w, h, col, roof) => {
    rect(c, x, 360 - h, w, h, col);
    tri(c, x - 8, 360 - h, x + w / 2, 360 - h - 44, x + w + 8, 360 - h, roof);
  };
  building(16, 140, 210, '#f2d8c8', '#b84a6e');
  building(404, 140, 230, '#cfe0ee', '#5e7fb8');
  windowLit(c, 40, 196, 30, 38, true); windowLit(c, 96, 196, 30, 38, !d('window'));
  windowLit(c, 40, 262, 30, 38, false); windowLit(c, 96, 262, 30, 38, true);
  windowLit(c, 430, 182, 30, 38, true); windowLit(c, 486, 182, 30, 38, true);
  windowLit(c, 430, 248, 30, 38, false); windowLit(c, 486, 248, 30, 38, true);
  // bakery in the middle
  rect(c, 176, 190, 208, 170, '#fdf0dc');
  tri(c, 164, 192, 280, 128, 396, 192, '#d64550');
  rect(c, 206, 150, 148, 42, '#8a4b2a');
  c.fillStyle = '#fdf3d8'; c.font = 'bold 27px Georgia, serif'; c.textAlign = 'center';
  c.fillText(d('sign') ? 'KOPI' : 'ROTI', 280, 181);
  // awning
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? (d('awning') ? '#2a9d8f' : '#d64550') : '#fdfbf4';
    c.beginPath();
    c.moveTo(188 + i * 27, 252); c.lineTo(215 + i * 27, 252);
    c.lineTo(209 + i * 27, 222); c.lineTo(194 + i * 27, 222);
    c.closePath(); c.fill();
    circ(c, 201 + i * 27, 254, 7, i % 2 ? (d('awning') ? '#2a9d8f' : '#d64550') : '#fdfbf4');
  }
  // shop window with bread
  rect(c, 198, 266, 112, 76, '#ffe9b8');
  c.strokeStyle = '#8a4b2a'; c.lineWidth = 4; c.strokeRect(198, 266, 112, 76);
  line(c, 198, 304, 310, 304, '#8a4b2a', 3);
  const loaf = (x, y) => { ell(c, x, y, 17, 10, '#d99a4e'); line(c, x - 8, y - 6, x - 3, y - 1, '#b57a34', 2.5); line(c, x + 1, y - 7, x + 6, y - 2, '#b57a34', 2.5); };
  loaf(226, 290); loaf(262, 290); loaf(226, 328);
  if (!d('loaf')) loaf(262, 328);
  circ(c, 292, 288, 11, '#ff9ecb'); circ(c, 292, 326, 11, '#b388eb');
  // door + hanging sign
  rect(c, 326, 266, 44, 94, '#7a4a6e');
  circ(c, 362, 316, 4, '#ffd76a');
  windowLit(c, 334, 276, 28, 30, true);
  if (!d('hangsign')) {
    line(c, 392, 226, 392, 248, '#5a3d2b', 3);
    circ(c, 392, 268, 20, '#fdf3d8');
    c.strokeStyle = '#8a4b2a'; c.lineWidth = 3; c.beginPath(); c.arc(392, 268, 20, 0, 7); c.stroke();
    ell(c, 392, 268, 12, 8, '#d99a4e');
  }
  // street
  rect(c, 0, 360, 560, 80, '#9a8aa8');
  rect(c, 0, 360, 560, 12, '#cbbfa8');
  for (let x = 20; x < 560; x += 72) rect(c, x, 398, 38, 6, 'rgba(253,243,216,0.75)');
  // bicycle
  const bx = 96, by = 404;
  c.strokeStyle = '#33415e'; c.lineWidth = 4;
  for (const dx of [-30, 32]) { c.beginPath(); c.arc(bx + dx, by, 19, 0, 7); c.stroke(); }
  line(c, bx - 30, by, bx - 2, by - 26, d('bike') ? '#2a9d8f' : '#d64550', 4.5);
  line(c, bx - 2, by - 26, bx + 32, by, d('bike') ? '#2a9d8f' : '#d64550', 4.5);
  line(c, bx - 2, by - 26, bx + 2, by, d('bike') ? '#2a9d8f' : '#d64550', 4.5);
  line(c, bx + 26, by - 34, bx + 32, by, '#33415e', 4);
  line(c, bx - 10, by - 34, bx + 4, by - 34, '#5a3d2b', 5);
  rect(c, bx + 18, by - 40, 26, 18, '#a9713f');
  // lamp + planters + people + cat
  line(c, 452, 420, 452, 318, '#33415e', 6);
  lantern(c, 452, 302, d('lamp'), '#ffe9a8');
  for (const x of [176, 384]) {
    rect(c, x, 404, 34, 24, '#b84a6e');
    circ(c, x + 8, 398, 10, '#3e9e57'); circ(c, x + 24, 396, 11, '#57b06a');
    circ(c, x + 10, 392, 4, '#ff9ecb'); circ(c, x + 26, 390, 4, '#ffd76a');
  }
  person(c, 300, 398, 0.95, '#2a9d8f', '#ffb84d');
  if (!d('cat')) cat(c, 508, 418, 0.85, '#6e5a7e');
}

const SCENES = [
  { id: 'harbor', name: 'Pelabuhan Senja', sub: 'Harbor at Dusk', draw: drawHarbor, diffs: [
    ['sun', 400, 168, 52, 'the sun shrank'], ['bird', 255, 132, 30, 'a bird flew away'],
    ['stripe', 80, 190, 34, 'the lighthouse stripes changed colour'], ['flag', 94, 96, 30, 'the flag changed colour'],
    ['window', 80, 215, 26, 'a lighthouse window went dark'], ['sail', 368, 246, 44, 'the sail lost its stripe'],
    ['lantern', 470, 352, 32, 'the dock lantern went out'], ['crate', 517, 336, 34, 'a crate vanished'],
    ['cat', 196, 372, 36, 'the cat wandered off']] },
  { id: 'market', name: 'Pasar Malam', sub: 'Night Market', draw: drawMarket, diffs: [
    ['moon', 492, 66, 40, 'the moon changed phase'], ['star', 440, 44, 26, 'a star faded'],
    ['lantern', 140, 168, 32, 'a lantern changed colour'], ['window', 105, 242, 30, 'a window went dark'],
    ['awning', 112, 238, 52, 'the awning changed colour'], ['fruit', 140, 292, 40, 'the fruit changed'],
    ['sign', 280, 218, 52, 'the sign changed its word'], ['balloon', 296, 302, 34, 'a balloon floated away'],
    ['cat', 336, 410, 36, 'the cat wandered off']] },
  { id: 'park', name: 'Taman Kota', sub: 'City Park', draw: drawPark, diffs: [
    ['bird', 316, 98, 28, 'a bird flew away'], ['clock', 484, 168, 34, 'the clock hands moved'],
    ['window', 484, 239, 30, 'a tower window went dark'], ['fruit', 84, 224, 52, 'the tree lost its fruit'],
    ['jet', 280, 262, 34, 'the fountain jet stopped'], ['kite', 150, 162, 44, 'the kite flew away'],
    ['lamp', 508, 300, 32, 'the park lamp lit up'], ['dog', 356, 400, 42, 'the dog changed colour'],
    ['cat', 142, 348, 34, 'the cat wandered off']] },
  { id: 'aquarium', name: 'Akuarium', sub: 'The Aquarium', draw: drawAquarium, diffs: [
    ['stripe', 150, 130, 44, 'the clownfish lost its stripe'], ['fish', 96, 248, 40, 'a fish swam away'],
    ['bubble', 182, 216, 26, 'a bubble popped'], ['weed', 484, 372, 40, 'seaweed vanished'],
    ['coral', 140, 384, 46, 'the coral changed colour'], ['coins', 280, 422, 58, 'the coins vanished'],
    ['shell', 368, 424, 30, 'the shell vanished'], ['jelly', 512, 224, 44, 'the jellyfish changed colour']] },
  { id: 'bakery', name: 'Jalan Roti', sub: 'Bakery Street', draw: drawBakery, diffs: [
    ['bird', 268, 96, 28, 'a bird flew away'], ['window', 111, 215, 32, 'a window went dark'],
    ['sign', 280, 171, 56, 'the sign changed its word'], ['awning', 280, 238, 62, 'the awning changed colour'],
    ['loaf', 262, 328, 30, 'a loaf was sold'], ['hangsign', 392, 268, 34, 'the hanging sign vanished'],
    ['bike', 96, 392, 52, 'the bicycle changed colour'], ['lamp', 452, 302, 32, 'the street lamp lit up'],
    ['cat', 508, 414, 34, 'the cat wandered off']] },
];
// Every scene plays with eight differences; harbour/market/park/bakery
// define nine candidates and the ninth stays as a spare for variety.
for (const s of SCENES) s.diffs = s.diffs.slice(0, 8);

// ---------- game state ----------
const state = {
  scene: 0, found: new Set(), score: 0, combo: 0, comboT: 0,
  time: 150, playing: true, done: false, zoom: false,
  hint: null, hintT: 0, shake: 0, msg: '', msgT: 0, pointer: null,
  grades: {}, started: performance.now(),
};
function loadScene(i, keepScore = true) {
  state.scene = (i + SCENES.length) % SCENES.length;
  state.found = new Set(); state.time = 150; state.done = false;
  state.playing = true; state.combo = 0; state.hint = null;
  if (!keepScore) state.score = 0;
  const s = SCENES[state.scene];
  statusEl.textContent = `${s.name} — ${s.sub}. Find 8 differences.`;
}
const scene = () => SCENES[state.scene];
const remaining = () => scene().diffs.length - state.found.size;

function grade() {
  const t = state.time;
  return t > 95 ? 'S' : t > 65 ? 'A' : t > 35 ? 'B' : 'C';
}
function say(text) { state.msg = text; state.msgT = 2.6; statusEl.textContent = text; }

function clickPanel(px, py) {
  if (!state.playing || state.done) return;
  for (const x0 of PANEL.x) {
    const lx = px - x0, ly = py - PANEL.y;
    if (lx < 0 || ly < 0 || lx > PANEL.w || ly > PANEL.h) continue;
    const hit = scene().diffs.find(([id, x, y, r]) =>
      !state.found.has(id) && Math.hypot(lx - x, ly - y) <= r + 14);
    if (hit) {
      state.found.add(hit[0]);
      state.combo++; state.comboT = 4;
      const pts = 100 + (state.combo - 1) * 25;
      state.score += pts;
      say(`Found it — ${hit[4]}! +${pts}${state.combo > 1 ? `  combo x${state.combo}` : ''}`);
      if (remaining() === 0) {
        state.done = true;
        const g = grade();
        state.grades[scene().id] = g;
        state.score += Math.round(state.time) * 2;
        say(`Scene complete! Grade ${g}. Time bonus +${Math.round(state.time) * 2}.`);
      }
    } else {
      state.combo = 0; state.shake = 0.35;
      state.time = Math.max(0, state.time - 5);
      say('Not there — the light dims a little. (-5s)');
    }
    return;
  }
}
function useHint() {
  if (!state.playing || state.done || remaining() === 0) return;
  const left = scene().diffs.filter(([id]) => !state.found.has(id));
  state.hint = left[Math.floor(Math.random() * left.length)];
  state.hintT = 2.2; state.score = Math.max(0, state.score - 40);
  say('The lantern glows near one difference. (-40)');
}

// ---------- buttons ----------
const BUTTONS = [
  { id: 'hint', x: 872, y: 648, w: 118, h: 46, label: '💡 Hint' },
  { id: 'zoom', x: 1002, y: 648, w: 118, h: 46, label: '🔍 Zoom' },
  { id: 'next', x: 1132, y: 648, w: 118, h: 46, label: 'Next ▸' },
];
function pressButton(id) {
  if (id === 'hint') useHint();
  if (id === 'zoom') { state.zoom = !state.zoom; say(state.zoom ? 'Zoom lens on — move over a picture.' : 'Zoom lens off.'); }
  if (id === 'next') loadScene(state.scene + 1);
}
function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return [((e.clientX - r.left) * devicePixelRatio - ox) / scale,
          ((e.clientY - r.top) * devicePixelRatio - oy) / scale];
}
cv.addEventListener('pointermove', (e) => { state.pointer = toLogical(e); });
cv.addEventListener('pointerdown', (e) => {
  const [x, y] = toLogical(e);
  state.pointer = [x, y];
  for (const b of BUTTONS)
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return pressButton(b.id);
  for (let i = 0; i < SCENES.length; i++)
    if (Math.hypot(x - (70 + i * 46), y - 671) < 20) return loadScene(i);
  clickPanel(x, y);
});
addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') useHint();
  if (e.key === 'z' || e.key === 'Z') pressButton('zoom');
  if (e.key === 'n' || e.key === 'N' || e.key === 'ArrowRight') loadScene(state.scene + 1);
  if (e.key === 'ArrowLeft') loadScene(state.scene - 1);
});

// ---------- rendering ----------
function drawPanel(x0, changed) {
  ctx.save();
  ctx.translate(x0, PANEL.y);
  rr(ctx, 0, 0, PANEL.w, PANEL.h, 18); ctx.clip();
  const ids = new Set(scene().diffs.map(([id]) => id));
  scene().draw(ctx, (id) => changed && ids.has(id));
  ctx.restore();
  ctx.save();
  ctx.translate(x0, PANEL.y);
  rr(ctx, 0, 0, PANEL.w, PANEL.h, 18);
  ctx.strokeStyle = 'rgba(255,220,170,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // rings on found differences, mirrored on both pictures
  for (const [id, x, y, r] of scene().diffs) {
    if (!state.found.has(id)) continue;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, Math.min(r, 44), 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,140,80,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, Math.min(r, 44) + 6, 0, 7); ctx.stroke();
  }
  if (state.hint && state.hintT > 0) {
    const [, x, y] = state.hint;
    const pulse = 34 + Math.sin(performance.now() / 140) * 8;
    glow(ctx, x, y, 90, 'rgba(255,215,106,0.5)');
    ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(x, y, pulse, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}
function drawZoomLens() {
  if (!state.zoom || !state.pointer) return;
  const [px, py] = state.pointer;
  for (const x0 of PANEL.x) {
    const lx = px - x0, ly = py - PANEL.y;
    if (lx < 0 || ly < 0 || lx > PANEL.w || ly > PANEL.h) continue;
    const R = 105;
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, R, 0, 7); ctx.clip();
    ctx.fillStyle = '#14102a'; ctx.fillRect(px - R, py - R, R * 2, R * 2);
    ctx.translate(px, py); ctx.scale(2, 2); ctx.translate(-lx, -ly);
    const ids = new Set(scene().diffs.map(([id]) => id));
    scene().draw(ctx, (id) => x0 === PANEL.x[1] && ids.has(id));
    ctx.restore();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px, py, R, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('2×', px, py - R - 10);
  }
}
function text(str, x, y, size, col, align = 'left', weight = '600') {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(str, x, y);
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14102a'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#241a45'); bg.addColorStop(1, '#171226');
  ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
  for (let i = 0; i < 46; i++)
    circ(ctx, (i * 173) % W, (i * 97) % 130 + 8, 1.6, 'rgba(255,240,200,0.5)');

  text('Senja di Pelabuhan', 40, 56, 33, '#fdf3d8', 'left', '800');
  text('Harbor at Dusk — spot the difference', 42, 86, 17, '#cbb8e8');
  text(`${scene().name} · ${scene().sub}`, 716, 54, 24, '#ffd76a', 'center', '800');
  text(`Found ${state.found.size} / ${scene().diffs.length}`, 716, 86, 19, '#fdf3d8', 'center');
  text(`Score ${state.score}`, 1240, 56, 27, '#fdf3d8', 'right', '800');
  if (state.combo > 1 && state.comboT > 0)
    text(`combo x${state.combo}`, 1240, 88, 19, '#ffb84d', 'right', '800');

  // evening-light timer bar
  const frac = Math.max(0, state.time / 150);
  rr(ctx, 40, 108, 1200, 16, 8); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const tg = ctx.createLinearGradient(40, 0, 1240, 0);
  tg.addColorStop(0, '#ff7a59'); tg.addColorStop(0.6, '#ffb84d'); tg.addColorStop(1, '#ffd76a');
  rr(ctx, 40, 108, 1200 * frac, 16, 8); ctx.fillStyle = tg; ctx.fill();
  text(`☀ ${Math.ceil(state.time)}s`, 1240, 145, 17, '#ffcf9e', 'right');

  drawPanel(PANEL.x[0], false);
  drawPanel(PANEL.x[1], true);
  text('original', PANEL.x[0] + 280, PANEL.y + PANEL.h + 30, 17, '#a894cc', 'center');
  text('changed — ring every difference', PANEL.x[1] + 280, PANEL.y + PANEL.h + 30, 17, '#a894cc', 'center');
  drawZoomLens();

  // scene dots
  SCENES.forEach((s, i) => {
    const x = 70 + i * 46, y = 671;
    circ(ctx, x, y, i === state.scene ? 17 : 13, i === state.scene ? '#ffb84d' : 'rgba(255,255,255,0.18)');
    text(state.grades[s.id] ?? String(i + 1), x, y + 6, 16, i === state.scene ? '#33264d' : '#fdf3d8', 'center', '800');
  });
  text(scene().name, 330, 678, 19, '#cbb8e8');
  for (const b of BUTTONS) {
    const active = b.id === 'zoom' && state.zoom;
    rr(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fillStyle = active ? '#ffb84d' : 'rgba(255,255,255,0.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + 30, 19, active ? '#33264d' : '#fdf3d8', 'center', '700');
  }
  if (state.msgT > 0) text(state.msg, 640, 640, 21, '#ffe9b8', 'center', '700');

  if (state.done || (state.time <= 0 && !state.done)) {
    ctx.fillStyle = 'rgba(16,10,36,0.72)'; ctx.fillRect(0, 0, W, H);
    rr(ctx, 390, 218, 500, 264, 24); ctx.fillStyle = '#2c2145'; ctx.fill();
    ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 3; ctx.stroke();
    if (state.done) {
      text('Scene complete!', 640, 292, 38, '#fdf3d8', 'center', '800');
      circ(ctx, 640, 362, 44, '#ffb84d');
      text(grade(), 640, 380, 52, '#33264d', 'center', '900');
      text(`${scene().name} · ${Math.ceil(state.time)}s of light to spare`, 640, 442, 20, '#cbb8e8', 'center');
    } else {
      text('The light has gone…', 640, 300, 36, '#fdf3d8', 'center', '800');
      text(`${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding in ${scene().name}.`, 640, 352, 21, '#cbb8e8', 'center');
      text('Press Next to try the next scene,', 640, 396, 20, '#cbb8e8', 'center');
      text('or tap a scene dot to retry this one.', 640, 424, 20, '#cbb8e8', 'center');
    }
  }
}

// ---------- loop + screenshot poses ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot && state.playing && !state.done && state.time > 0) state.time -= dt;
  if (state.comboT > 0) { state.comboT -= dt; if (state.comboT <= 0) state.combo = 0; }
  if (state.hintT > 0) state.hintT -= dt;
  if (state.msgT > 0) state.msgT -= dt;
  if (state.shake > 0) state.shake -= dt;
  render();
  requestAnimationFrame(frame);
}
if (shot === 'market') { loadScene(1); state.found = new Set(['moon', 'sign', 'awning']); state.score = 340; state.time = 112; }
else if (shot === 'park') { loadScene(2); state.found = new Set(['kite', 'clock']); state.score = 225; state.time = 96; state.zoom = true; state.pointer = [920, 380]; }
else if (shot === 'complete') { loadScene(0); state.found = new Set(scene().diffs.map(([id]) => id)); state.done = true; state.score = 1180; state.time = 104; state.grades.harbor = 'S'; }
else { loadScene(0); if (shot === 'play') { state.found = new Set(['bird', 'flag', 'sail']); state.score = 350; state.combo = 3; state.comboT = 9; state.time = 121; } }
requestAnimationFrame(frame);
