window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, stepCd = 0;
  let px = 140, py = 140, facing = 1, walkBob = 0, fwd = 0, str = 0;
  let rooms = [], items = [], stations = [], exitDoor = null;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null, halluSprite = null;
  const TILE = 84, COLS = 13, ROWS = 9, NEED = 2;

  function makeTransparentSprite(src) {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238) d[i + 3] = 0;
      }
      x.putImageData(id, 0, 0);
      halluSprite = c;
    };
  }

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
        row.push((r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) ? 1 : (Math.random() < 0.35 ? 2 : 0));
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
    [[3, 1], [7, 3], [5, 7]].forEach(p => { rooms[p[1]][p[0]] = 3; stations.push({ x: (p[0] + 0.5) * TILE, y: (p[1] + 0.5) * TILE }); });
    [[11, 1], [1, 7]].forEach(p => { rooms[p[1]][p[0]] = 2; items.push({ x: (p[0] + 0.5) * TILE, y: (p[1] + 0.5) * TILE, got: false }); });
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
    hp = Math.max(0, hp - 1); hudHp(); staticLvl = 0.2; halluActive = false; halluTimer = 0; msg(why);
    beep(110, 0.45, 'sawtooth', 0.15);
    if (hp <= 0) setTimeout(() => { msg('UH OH....'); setTimeout(() => { stop(); document.getElementById('menu').classList.add('open'); }, 1500); }, 400);
  }
  function update(dt) {
    if (!active || hp <= 0) return;
    if (!hiding && (Math.abs(fwd) > 0.05 || Math.abs(str) > 0.05)) {
      const sp = 210 * dt, vx = str * sp, vy = -fwd * sp;
      if (Math.abs(vx) > 0.1) facing = vx > 0 ? 1 : -1;
      if (canWalk(px + vx, py)) px += vx;
      if (canWalk(px, py + vy)) py += vy;
      walkBob += dt * 12; stepCd -= dt;
      if (stepCd <= 0) { beep(155 + Math.random() * 20, 0.06, 'sine', 0.04); stepCd = 0.38; }
    } else walkBob = 0;

    const r = Math.floor(py / TILE), c = Math.floor(px / TILE), tile = rooms[r] ? rooms[r][c] : 0;
    items.forEach(it => {
      if (!it.got && Math.hypot(px - it.x, py - it.y) < TILE * 0.65) {
        if (tile === 2 && !flash) msg('TOO DARK! TURN FLASHLIGHT ON');
        else { it.got = true; keys++; beep(880, 0.35, 'sine', 0.12); msg('STAR KEY (' + keys + '/' + NEED + ') ★'); }
      }
    });

    if (exitDoor && Math.hypot(px - exitDoor.x, py - exitDoor.y) < TILE * 0.7) {
      if (keys >= NEED) { beep(1046, 0.5, 'sine', 0.12); msg('ESCAPED SECTOR 01! ★'); setTimeout(() => { buildWard(); keys = 0; msg('SECTOR 02...'); }, 1400); }
      else msg('EXIT LOCKED — NEED ' + NEED + ' STAR KEYS');
    }

    const hb = document.getElementById('hide-btn');
    if (hb) hb.classList.toggle('visible', hiding || nearStation());

    // Hallucination spawns every ~22 seconds instead of 10 seconds
    halluTimer += dt;
    if (!halluActive && halluTimer > 22) { halluActive = true; halluTimer = 0; beep(95, 0.6, 'sawtooth', 0.08); msg('STATIC! LIGHT OFF & HIDE AT DESK!'); }
    const hs = document.getElementById('hallucination-sprite');
    if (halluActive) {
      if (hs) hs.classList.add('passing');
      if (hiding && !flash) {
        staticLvl = Math.max(0.1, staticLvl - dt * 0.25); halluTimer += dt;
        if (Math.random() < 0.06) beep(75, 0.12, 'sine', 0.06);
        if (halluTimer > 4.5) { halluActive = false; halluTimer = 0; staticLvl = 0; if (hs) hs.classList.remove('passing'); msg('HALLUCINATION FADED...'); }
      } else {
        staticLvl += dt * (flash ? 0.34 : 0.22);
        if (staticLvl >= 1) { if (hs) hs.classList.remove('passing'); hurt(flash ? 'FLASHLIGHT DREW IT IN!' : 'CAUGHT!'); }
      }
    } else {
      if (hs) hs.classList.remove('passing');
      staticLvl = (tile === 2 && !flash) ? Math.min(0.65, staticLvl + dt * 0.1) : Math.max(0, staticLvl - dt * 0.25);
    }
  }

  function drawCharacter(cx, cy) {
    const bob = Math.sin(walkBob) * 3;
    ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(facing, 1);
    ctx.fillStyle = 'rgba(126, 188, 242, 0.35)'; ctx.beginPath(); ctx.ellipse(0, 26, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbe7ff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-18, -26, 36, 46, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8dfff';
    ctx.beginPath(); ctx.roundRect(-12, 8, 10, 16, 4); ctx.roundRect(2, 8, 10, 16, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(-15, -8, 30, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff9f6';
    ctx.beginPath(); ctx.arc(0, -18, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8eeff';
    ctx.beginPath(); ctx.arc(0, -21, 15.5, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7ebcf2'; ctx.beginPath(); ctx.arc(5, -17, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-16, -15, 5, 8);
    ctx.restore();
  }

  function render() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#e8f6ff'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2 - px, h / 2 - py);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * TILE, y = r * TILE, t = rooms[r][c];
        if (t === 1) {
          ctx.fillStyle = '#b8dfff'; ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = '#8ecaff'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3);
        } else {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#f0f8ff'; ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = 'rgba(184, 223, 255, 0.45)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, TILE, TILE);
          if (t === 2) { ctx.fillStyle = 'rgba(10, 18, 36, 0.82)'; ctx.fillRect(x, y, TILE, TILE); }
        }
      }
    }

    stations.forEach(s => {
      ctx.fillStyle = '#cce7ff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(s.x - 28, s.y - 18, 56, 36, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 11px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE DESK', s.x, s.y + 4);
    });

    if (exitDoor) {
      ctx.fillStyle = '#fff3b8'; ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(exitDoor.x - 24, exitDoor.y - 28, 48, 56, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 11px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXIT', exitDoor.x, exitDoor.y + 4);
    }

    items.forEach(it => {
      if (it.got) return;
      ctx.fillStyle = '#ffe680'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 2;
      ctx.font = 'bold 30px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('★', it.x, it.y + 10); ctx.fillText('★', it.x, it.y + 10);
    });

    drawCharacter(px, py);
    ctx.restore();

    // Darkness & flashlight cone
    const curTile = rooms[Math.floor(py / TILE)] ? rooms[Math.floor(py / TILE)][Math.floor(px / TILE)] : 0;
    const rad = flash ? (curTile === 2 ? 155 : 230) : (curTile === 2 ? 48 : 110);
    const grad = ctx.createRadialGradient(w / 2, h / 2, rad * 0.35, w / 2, h / 2, rad);
    grad.addColorStop(0, 'rgba(8, 14, 28, 0)');
    grad.addColorStop(1, curTile === 2 && !flash ? 'rgba(6, 10, 22, 0.96)' : 'rgba(8, 14, 28, 0.72)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);

    // Draw transparent hallucination sprite clearly ABOVE the darkness layer so it is always visible!
    if (halluActive && halluSprite) {
      const hx = w / 2 + facing * 135, hy = h / 2 - 12 + Math.sin(halluTimer * 4) * 14;
      ctx.drawImage(halluSprite, hx - 68, hy - 68, 136, 136);
    }

    sCtx.clearRect(0, 0, sCanvas.width, sCanvas.height);
    if (staticLvl > 0.02) {
      const img = sCtx.createImageData(sCanvas.width, sCanvas.height), d = img.data, a = Math.floor(staticLvl * 220);
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = v; d[i + 1] = v; d[i + 2] = 255; d[i + 3] = Math.random() < staticLvl ? a : 0; }
      sCtx.putImageData(img, 0, 0);
    }
  }

  function loop(now) { if (!active) return; update(Math.min(0.05, (now - lastT) / 1000 || 0.016)); lastT = now; render(); animId = requestAnimationFrame(loop); }

  function bind() {
    const jz = document.getElementById('joy-zone'), fb = document.getElementById('flash-btn');
    let js = null;
    if (jz) {
      jz.ontouchstart = e => { const t = e.touches.item(0); if (t) js = { x: t.clientX, y: t.clientY }; };
      jz.ontouchmove = e => { const t = e.touches.item(0); if (js && t) { str = Math.max(-1, Math.min(1, (t.clientX - js.x) / 30)); fwd = Math.max(-1, Math.min(1, -(t.clientY - js.y) / 30)); } };
      jz.ontouchend = () => { js = null; fwd = 0; str = 0; };
    }
    if (fb) fb.onclick = () => { flash = !flash; beep(flash ? 620 : 320, 0.08, 'square', 0.06); fb.textContent = flash ? 'LIGHT: ON' : 'LIGHT: OFF'; fb.classList.toggle('off', !flash); };
    const hb = document.getElementById('hide-btn'), qb = document.getElementById('ward-quit-btn');
    if (hb) hb.onclick = toggleHide;
    if (qb) qb.onclick = () => { stop(); document.getElementById('menu').classList.add('open'); };
  }

  function start() {
    canvas = document.getElementById('ward-canvas'); sCanvas = document.getElementById('ward-static');
    if (!canvas || !sCanvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr); canvas.height = Math.floor(window.innerHeight * dpr);
    sCanvas.width = 240; sCanvas.height = 135;
    ctx = canvas.getContext('2d'); sCtx = sCanvas.getContext('2d');
    makeTransparentSprite('./hallucination.png');
    hp = 3; keys = 0; flash = true; hiding = false; staticLvl = 0; halluTimer = 0; halluActive = false;
    hudHp(); buildWard(); bind();
    document.getElementById('second-person-view').classList.remove('active');
    document.getElementById('ward-screen').classList.add('active');
    msg('FIND 2 STAR KEYS ★ — HIDE AT BLUE DESKS');
    active = true; lastT = performance.now(); animId = requestAnimationFrame(loop);
  }

  function stop() { active = false; if (animId) cancelAnimationFrame(animId); document.getElementById('ward-screen').classList.remove('active'); }
  return { start, stop };
})();


