window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, stepCd = 0;
  let px = 1.5, py = 1.5, pAng = 0, fwd = 0, str = 0;
  let map = [], items = [], stations = [], canvas, ctx, sCanvas, sCtx, animId, lastT = 0;
  let aCtx = null, halluImg = null;
  const SIZE = 11, NEED = 2;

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
    map = []; items = []; stations = [];
    for (let y = 0; y < SIZE; y++) {
      const row = [];
      for (let x = 0; x < SIZE; x++) {
        row.push((x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1 || (x % 2 === 0 && y % 2 === 0)) ? 1 : (Math.random() < 0.35 ? 2 : 0));
      }
      map.push(row);
    }
    for (let y = 1; y < SIZE - 1; y += 2) {
      for (let x = 1; x < SIZE - 1; x += 2) {
        map[y][x] = Math.random() < 0.3 ? 2 : 0;
        if (x + 1 < SIZE - 1 && Math.random() < 0.7) map[y][x + 1] = 0;
        if (y + 1 < SIZE - 1 && Math.random() < 0.7) map[y + 1][x] = 0;
      }
    }
    map[1][1] = 0; map[1][2] = 0; map[1][3] = 0; map[2][1] = 0;
    px = 1.5; py = 1.5; pAng = 0;
    [[3, 1], [5, 5], [7, 3]].forEach(p => { map[p[1]][p[0]] = 3; stations.push({ x: p[0] + 0.5, y: p[1] + 0.5 }); });
    [[9, 1], [1, 9]].forEach(p => { map[p[1]][p[0]] = 2; items.push({ x: p[0] + 0.5, y: p[1] + 0.5, got: false }); });
    map[SIZE - 2][SIZE - 2] = 4;
  }

  function canWalk(nx, ny) {
    const r = 0.26;
    return [[nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]].every(p => map[Math.floor(p[1])] && map[Math.floor(p[1])][Math.floor(p[0])] !== 1);
  }

  function msg(t) { const el = document.getElementById('ward-msg'); if (el) el.textContent = t; }
  function hudHp() { const el = document.getElementById('hp-hud'); if (el) el.src = './' + Math.max(0, hp) + 'hp.png'; }
  function nearStation() { return stations.some(s => Math.hypot(px - s.x, py - s.y) < 1.45); }

  function toggleHide() {
    if (!hiding && !nearStation()) return;
    hiding = !hiding;
    beep(hiding ? 260 : 380, 0.18, 'triangle', 0.1);
    const v = document.getElementById('second-person-view'), b = document.getElementById('hide-btn');
    if (v) v.classList.toggle('active', hiding);
    if (b) b.textContent = hiding ? 'STAND UP' : 'HIDE';
    msg(hiding ? (flash ? 'TURN OFF FLASHLIGHT!' : 'COVERING EYES...') : '');
  }

  function hurt(why) {
    hp = Math.max(0, hp - 1); hudHp(); staticLvl = 0.2; halluActive = false; msg(why);
    beep(110, 0.45, 'sawtooth', 0.15);
    if (hp <= 0) setTimeout(() => { msg('UH OH....'); setTimeout(() => { stop(); document.getElementById('menu').classList.add('open'); }, 1500); }, 400);
  }
  function update(dt) {
    if (!active || hp <= 0) return;
    if (!hiding && (Math.abs(fwd) > 0.05 || Math.abs(str) > 0.05)) {
      const sp = 2.8 * dt, dx = (Math.cos(pAng) * fwd - Math.sin(pAng) * str) * sp, dy = (Math.sin(pAng) * fwd + Math.cos(pAng) * str) * sp;
      if (canWalk(px + dx, py)) px += dx;
      if (canWalk(px, py + dy)) py += dy;
      stepCd -= dt;
      if (stepCd <= 0) { beep(150 + Math.random() * 20, 0.07, 'sine', 0.04); stepCd = 0.42; }
    }
    const tile = map[Math.floor(py)][Math.floor(px)];
    items.forEach(it => {
      if (!it.got && Math.hypot(px - it.x, py - it.y) < 0.75) {
        if (tile === 2 && !flash) msg('TOO DARK! TURN FLASHLIGHT ON');
        else { it.got = true; keys++; beep(880, 0.35, 'sine', 0.12); msg('STAR KEY (' + keys + '/' + NEED + ') ★'); }
      }
    });
    if (tile === 4) {
      if (keys >= NEED) { beep(1046, 0.5, 'sine', 0.12); msg('ESCAPED SECTOR 01! ★'); setTimeout(() => { buildWard(); keys = 0; msg('SECTOR 02...'); }, 1400); }
      else msg('EXIT LOCKED — NEED ' + NEED + ' KEYS');
    }
    const hb = document.getElementById('hide-btn');
    if (hb) hb.classList.toggle('visible', hiding || nearStation());

    halluTimer += dt;
    if (!halluActive && halluTimer > 10) { halluActive = true; halluTimer = 0; beep(95, 0.6, 'sawtooth', 0.08); msg('STATIC! LIGHT OFF & HIDE!'); }
    const hs = document.getElementById('hallucination-sprite');
    if (halluActive) {
      if (hs) hs.classList.add('passing');
      if (hiding && !flash) {
        staticLvl = Math.max(0.1, staticLvl - dt * 0.25); halluTimer += dt;
        if (Math.random() < 0.06) beep(75, 0.12, 'sine', 0.06);
        if (halluTimer > 4.5) { halluActive = false; halluTimer = 0; staticLvl = 0; if (hs) hs.classList.remove('passing'); msg('HALLUCINATION FADED...'); }
      } else {
        staticLvl += dt * (flash ? 0.38 : 0.24);
        if (staticLvl >= 1) { if (hs) hs.classList.remove('passing'); hurt(flash ? 'FLASHLIGHT DREW IT IN!' : 'CAUGHT!'); }
      }
    } else {
      if (hs) hs.classList.remove('passing');
      staticLvl = (tile === 2 && !flash) ? Math.min(0.65, staticLvl + dt * 0.1) : Math.max(0, staticLvl - dt * 0.25);
    }
  }

  function drawSprite(wx, wy, fn) {
    const dist = Math.hypot(wx - px, wy - py);
    let ad = Math.atan2(wy - py, wx - px) - pAng;
    while (ad > Math.PI) ad -= Math.PI * 2; while (ad < -Math.PI) ad += Math.PI * 2;
    if (Math.abs(ad) < Math.PI * 0.22 && dist < 9) fn((0.5 + ad / (Math.PI / 3)) * canvas.width, canvas.height * 0.54, Math.min(130, 320 / Math.max(0.45, dist)));
  }

  function render() {
    const w = canvas.width, h = canvas.height, dark = map[Math.floor(py)][Math.floor(px)] === 2;
    ctx.fillStyle = dark && !flash ? '#060911' : '#e6f5ff'; ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = dark && !flash ? '#090d18' : '#ffffff'; ctx.fillRect(0, h / 2, w, h / 2);
    const rays = 240, fov = Math.PI / 3, sw = w / rays;
    for (let i = 0; i < rays; i++) {
      const ra = pAng - fov / 2 + (i / rays) * fov, sin = Math.sin(ra), cos = Math.cos(ra);
      let d = 0, hit = 1;
      while (d < 12) { d += 0.04; const c = map[Math.floor(py + sin * d)][Math.floor(px + cos * d)]; if (c === 1 || c === 3 || c === 4) { hit = c; break; } }
      const wh = Math.min(h * 1.4, h / Math.max(0.2, d * Math.cos(ra - pAng))), top = (h - wh) / 2;
      ctx.fillStyle = hit === 3 ? '#8ecaff' : hit === 4 ? '#ffe082' : (Math.floor(i / 2) % 2 === 0 ? '#cce7ff' : '#dcefff');
      ctx.fillRect(i * sw, top, sw + 1, wh);
      const fog = dark ? (flash ? Math.min(0.88, d / 7) : 0.96) : (flash ? Math.min(0.92, d / 11) : Math.min(0.9, d / 6));
      ctx.fillStyle = 'rgba(8,14,28,' + fog + ')'; ctx.fillRect(i * sw, top, sw + 1, wh);
    }
    stations.forEach(st => drawSprite(st.x, st.y, (sx, sy, sc) => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3;
      ctx.font = 'bold ' + Math.max(12, Math.floor(sc * 0.24)) + 'px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('[HIDE DESK]', sx, sy - sc * 0.35); ctx.fillText('[HIDE DESK]', sx, sy - sc * 0.35);
    }));
    items.forEach(it => { if (!it.got && (!dark || flash)) drawSprite(it.x, it.y, (sx, sy, sc) => {
      ctx.fillStyle = '#fff5b8'; ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 3;
      ctx.font = 'bold ' + Math.floor(sc * 0.65) + 'px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('★', sx, sy + 10); ctx.fillText('★', sx, sy + 10);
    }); });
    if (halluActive && halluImg && halluImg.complete) {
      drawSprite(px + Math.cos(pAng) * 3.2, py + Math.sin(pAng) * 3.2, (sx, sy, sc) => ctx.drawImage(halluImg, sx - sc * 0.7, sy - sc * 0.7, sc * 1.4, sc * 1.4));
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
    const jz = document.getElementById('joy-zone'), lz = document.getElementById('look-zone'), fb = document.getElementById('flash-btn');
    let js = null, lx = null;
    if (jz) {
      jz.ontouchstart = e => { const t = e.touches.item(0); if (t) js = { x: t.clientX, y: t.clientY }; };
      jz.ontouchmove = e => { const t = e.touches.item(0); if (js && t) { str = Math.max(-1, Math.min(1, (t.clientX - js.x) / 32)); fwd = Math.max(-1, Math.min(1, -(t.clientY - js.y) / 32)); } };
      jz.ontouchend = () => { js = null; fwd = 0; str = 0; };
    }
    if (lz) {
      lz.ontouchstart = e => { const t = e.touches.item(0); if (t) lx = t.clientX; };
      lz.ontouchmove = e => { const t = e.touches.item(0); if (lx !== null && t) { pAng += (t.clientX - lx) * 0.007; lx = t.clientX; } };
      lz.ontouchend = () => { lx = null; };
    }
    if (fb) fb.onclick = () => { flash = !flash; beep(flash ? 620 : 320, 0.08, 'square', 0.06); fb.textContent = flash ? 'LIGHT: ON' : 'LIGHT: OFF'; fb.classList.toggle('off', !flash); };
    const hb = document.getElementById('hide-btn'), qb = document.getElementById('ward-quit-btn');
    if (hb) hb.onclick = toggleHide;
    if (qb) qb.onclick = () => { stop(); document.getElementById('menu').classList.add('open'); };
  }

  function start() {
    canvas = document.getElementById('ward-canvas'); sCanvas = document.getElementById('ward-static');
    if (!canvas || !sCanvas) return;
    canvas.width = 960; canvas.height = 540; sCanvas.width = 240; sCanvas.height = 135;
    ctx = canvas.getContext('2d'); sCtx = sCanvas.getContext('2d');
    halluImg = new Image(); halluImg.src = './hallucination.png';
    hp = 3; keys = 0; flash = true; hiding = false; staticLvl = 0; halluTimer = 0; halluActive = false;
    hudHp(); buildWard(); bind();
    document.getElementById('second-person-view').classList.remove('active');
    document.getElementById('ward-screen').classList.add('active');
    msg('FIND 2 STAR KEYS ★ — HIDE AT [HIDE DESK]');
    active = true; lastT = performance.now(); animId = requestAnimationFrame(loop);
  }

  function stop() { active = false; if (animId) cancelAnimationFrame(animId); document.getElementById('ward-screen').classList.remove('active'); }
  return { start, stop };
})();
