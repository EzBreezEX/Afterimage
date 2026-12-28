window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, stepCd = 0;
  let px = 140, py = 140, facing = 1, walkBob = 0, fwd = 0, str = 0;
  let rooms = [], items = [], stations = [], exitDoor = null;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null;
  let halluImg = null, charImg = null;
  const TILE = 84, COLS = 13, ROWS = 9, NEED = 2;

  function beep(freq, dur, type, vol) {
    if (!aCtx) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) aCtx = new Ctx(); }
    if (aCtx && aCtx.state === 'suspended') aCtx.resume();
    if (!aCtx) return;
    const now = aCtx.currentTime, o = aCtx.createOscillator(), g = aCtx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol || 0.08, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(aCtx.destination); o.start(now); o.stop(now + dur + 0.02);
  }

  function buildWard() {
    rooms = []; items = []; stations = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        if (r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) row.push(1);
        else row.push(Math.random() < 0.35 ? 2 : 0);
      }
      rooms.push(row);
    }
    for (let r = 1; r < ROWS - 1; r += 2) {
      for (let c = 1; c < COLS - 1; c += 2) {
        rooms[r][c] = Math.random() < 0.3 ? 2 : 0;
        if (c + 1 < COLS - 1 && Math.random() < 0.72) rooms[r][c + 1] = 0;
        if (r + 1 < ROWS - 1 && Math.random() < 0.72) rooms[r + 1][c] = 0;
      }
    }
    rooms[1][1] = 0; rooms[1][2] = 0; rooms[1][3] = 0; rooms[2][1] = 0;
    px = 1.5 * TILE; py = 1.5 * TILE; facing = 1;

    [[3, 1], [7, 3], [5, 7]].forEach(p => {
      rooms[p[1]][p[0]] = 3;
      stations.push({ x: (p[0] + 0.5) * TILE, y: (p[1] + 0.5) * TILE });
    });
    [[11, 1], [1, 7]].forEach(p => {
      rooms[p[1]][p[0]] = 2;
      items.push({ x: (p[0] + 0.5) * TILE, y: (p[1] + 0.5) * TILE, got: false });
    });
    rooms[ROWS - 2][COLS - 2] = 4;
    exitDoor = { x: (COLS - 1.5) * TILE, y: (ROWS - 1.5) * TILE };
  }

  function canWalk(nx, ny) {
    const pad = 20;
    return [[nx - pad, ny - pad], [nx + pad, ny - pad], [nx - pad, ny + pad], [nx + pad, ny + pad]].every(p => {
      const c = Math.floor(p[0] / TILE), r = Math.floor(p[1] / TILE);
      return rooms[r] && rooms[r][c] !== 1;
    });
  }

  function msg(t) { const el = document.getElementById('ward-msg'); if (el) el.textContent = t; }
  function hudHp() { const el = document.getElementById('hp-hud'); if (el) el.src = './' + Math.max(0, hp) + 'hp.png'; }
  function nearStation() { return stations.some(s => Math.hypot(px - s.x, py - s.y) < TILE * 1.15); }

  function toggleHide() {
    if (!hiding && !nearStation()) return;
    hiding = !hiding;
    beep(hiding ? 260 : 380, 0.18, 'triangle', 0.1);
    const v = document.getElementById('second-person-view'), b = document.getElementById('hide-btn');
    if (v) v.classList.toggle('active', hiding);
    if (b) b.textContent = hiding ? 'STAND UP' : 'HIDE';
    msg(hiding ? (flash ? 'TURN OFF FLASHLIGHT!' : 'COVERING EYES... STAY QUIET') : '');
  }

  function hurt(why) {
    hp = Math.max(0, hp - 1); hudHp(); staticLvl = 0.2; halluActive = false; msg(why);
    beep(110, 0.45, 'sawtooth', 0.15);
    if (hp <= 0) setTimeout(() => { msg('UH OH....'); setTimeout(() => { stop(); document.getElementById('menu').classList.add('open'); }, 1500); }, 400);
  }

