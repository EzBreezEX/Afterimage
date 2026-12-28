window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false;
  let px = 1.5, py = 1.5, pAng = 0, fwd = 0, str = 0;
  let map = [], items = [], canvas, ctx, sCanvas, sCtx, animId, lastT = 0;
  const SIZE = 11, NEED = 2;

  function buildWard() {
    map = []; items = [];
    for (let y = 0; y < SIZE; y++) {
      const row = [];
      for (let x = 0; x < SIZE; x++) {
        if (x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1 || (x % 2 === 0 && y % 2 === 0)) row.push(1);
        else row.push(Math.random() < 0.35 ? 2 : 0);
      }
      map.push(row);
    }
    for (let y = 1; y < SIZE - 1; y += 2) {
      for (let x = 1; x < SIZE - 1; x += 2) {
        map[y][x] = Math.random() < 0.3 ? 2 : 0;
        if (x + 1 < SIZE - 1 && Math.random() < 0.65) map[y][x + 1] = 0;
        if (y + 1 < SIZE - 1 && Math.random() < 0.65) map[y + 1][x] = 0;
      }
    }
    map[1][1] = 0; map[1][2] = 0; map[2][1] = 0;
    px = 1.5; py = 1.5; pAng = 0;
    [[3, 1], [5, 5], [7, 3]].forEach(p => { if (map[p[1]][p[0]] !== 1) map[p[1]][p[0]] = 3; });
    [[9, 1], [1, 9]].forEach(p => { map[p[1]][p[0]] = 2; items.push({ x: p[0] + 0.5, y: p[1] + 0.5, got: false }); });
    map[SIZE - 2][SIZE - 2] = 4;
  }

  function msg(t) { const el = document.getElementById('ward-msg'); if (el) el.textContent = t; }
  function hudHp() { const el = document.getElementById('hp-hud'); if (el) el.src = './' + Math.max(0, hp) + 'hp.png'; }

  function nearStation() {
    const fx = Math.floor(px + Math.cos(pAng) * 0.85), fy = Math.floor(py + Math.sin(pAng) * 0.85);
    return map[Math.floor(py)][Math.floor(px)] === 3 || (map[fy] && map[fy][fx] === 3);
  }

  function toggleHide() {
    if (!hiding && !nearStation()) return;
    hiding = !hiding;
    const v = document.getElementById('second-person-view'), b = document.getElementById('hide-btn');
    if (v) v.classList.toggle('active', hiding);
    if (b) b.textContent = hiding ? 'STAND UP' : 'HIDE';
    msg(hiding ? (flash ? 'TURN OFF FLASHLIGHT!' : 'COVERING EYES...') : '');
  }

  function hurt(why) {
    hp = Math.max(0, hp - 1); hudHp(); staticLvl = 0.2; halluActive = false; msg(why);
    if (hp <= 0) setTimeout(() => { msg('UH OH....'); setTimeout(() => { stop(); document.getElementById('menu').classList.add('open'); }, 1500); }, 400);
  }

  function update(dt) {
    if (!active || hp <= 0) return;
    if (!hiding) {
      const sp = 2.6 * dt;
      const nx = px + (Math.cos(pAng) * fwd - Math.sin(pAng) * str) * sp;
      const ny = py + (Math.sin(pAng) * fwd + Math.cos(pAng) * str) * sp;
      if (map[Math.floor(py)][Math.floor(nx)] !== 1) px = nx;
      if (map[Math.floor(ny)][Math.floor(px)] !== 1) py = ny;
    }
    const tile = map[Math.floor(py)][Math.floor(px)];
    items.forEach(it => {
      if (!it.got && Math.hypot(px - it.x, py - it.y) < 0.65) {
        if (tile === 2 && !flash) msg('TOO DARK! TURN FLASHLIGHT ON');
        else { it.got = true; keys++; msg('STAR KEY (' + keys + '/' + NEED + ') ★'); }
      }
    });
    if (tile === 4) {
      if (keys >= NEED) { msg('ESCAPED SECTOR 01! ★'); setTimeout(() => { buildWard(); keys = 0; msg('SECTOR 02...'); }, 1400); }
      else msg('EXIT LOCKED — NEED ' + NEED + ' KEYS');
    }
    const hb = document.getElementById('hide-btn');
    if (hb) hb.classList.toggle('visible', hiding || nearStation());

    halluTimer += dt;
    if (!halluActive && halluTimer > 9) { halluActive = true; halluTimer = 0; msg('STATIC! LIGHT OFF & HIDE!'); }
    const hs = document.getElementById('hallucination-sprite');
    if (halluActive) {
      if (hs) hs.classList.add('passing');
      if (hiding && !flash) {
        staticLvl = Math.max(0.1, staticLvl - dt * 0.25); halluTimer += dt;
        if (halluTimer > 4.5) { halluActive = false; halluTimer = 0; staticLvl = 0; if (hs) hs.classList.remove('passing'); msg('HALLUCINATION FADED...'); }
      } else {
        staticLvl += dt * (flash ? 0.42 : 0.26);
        if (staticLvl >= 1) { if (hs) hs.classList.remove('passing'); hurt(flash ? 'FLASHLIGHT DREW IT IN!' : 'CAUGHT!'); }
      }
    } else {
      if (hs) hs.classList.remove('passing');
      staticLvl = (tile === 2 && !flash) ? Math.min(0.65, staticLvl + dt * 0.12) : Math.max(0, staticLvl - dt * 0.2);
    }
  }

  function render() {
    const w = canvas.width, h = canvas.height, dark = map[Math.floor(py)][Math.floor(px)] === 2;
    ctx.fillStyle = dark && !flash ? '#060911' : '#e6f5ff'; ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = dark && !flash ? '#090d18' : '#ffffff'; ctx.fillRect(0, h / 2, w, h / 2);
    const rays = 110, fov = Math.PI / 3, sw = w / rays;
    for (let i = 0; i < rays; i++) {
      const ra = pAng - fov / 2 + (i / rays) * fov, sin = Math.sin(ra), cos = Math.cos(ra);
      let d = 0, hit = 1;
      while (d < 12) { d += 0.07; const c = map[Math.floor(py + sin * d)][Math.floor(px + cos * d)]; if (c === 1 || c === 3 || c === 4) { hit = c; break; } }
      const wh = Math.min(h * 1.4, h / Math.max(0.2, d * Math.cos(ra - pAng))), top = (h - wh) / 2;
      ctx.fillStyle = hit === 3 ? '#9ecff9' : hit === 4 ? '#ffe699' : (i % 2 === 0 ? '#cce7ff' : '#d9eeff');
      ctx.fillRect(i * sw, top, sw + 1, wh);
      let fog = dark ? (flash ? Math.min(0.88, d / 6.5) : 0.96) : (flash ? Math.min(0.95, d / 10) : Math.min(0.92, d / 5.5));
      ctx.fillStyle = 'rgba(8,14,28,' + fog + ')'; ctx.fillRect(i * sw, top, sw + 1, wh);
    }
    items.forEach(it => {
      if (it.got) return;
      const dist = Math.hypot(it.x - px, it.y - py);
      let ad = Math.atan2(it.y - py, it.x - px) - pAng;
      while (ad > Math.PI) ad -= Math.PI * 2; while (ad < -Math.PI) ad += Math.PI * 2;
      if (Math.abs(ad) < fov * 0.6 && dist < 8 && (!dark || flash)) {
        ctx.fillStyle = '#fff5b8'; ctx.font = 'bold ' + Math.min(60, Math.floor(170 / Math.max(0.5, dist))) + 'px Fredoka, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('★', (0.5 + ad / fov) * w, h * 0.56);
      }
    });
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
      jz.ontouchmove = e => { const t = e.touches.item(0); if (js && t) { str = Math.max(-1, Math.min(1, (t.clientX - js.x) / 36)); fwd = Math.max(-1, Math.min(1, -(t.clientY - js.y) / 36)); } };
      jz.ontouchend = () => { js = null; fwd = 0; str = 0; };
    }
    if (lz) {
      lz.ontouchstart = e => { const t = e.touches.item(0); if (t) lx = t.clientX; };
      lz.ontouchmove = e => { const t = e.touches.item(0); if (lx !== null && t) { pAng += (t.clientX - lx) * 0.008; lx = t.clientX; } };
      lz.ontouchend = () => { lx = null; };
    }
    if (fb) fb.onclick = () => { flash = !flash; fb.textContent = flash ? 'LIGHT: ON' : 'LIGHT: OFF'; fb.classList.toggle('off', !flash); };
    const hb = document.getElementById('hide-btn'), qb = document.getElementById('ward-quit-btn');
    if (hb) hb.onclick = toggleHide;
    if (qb) qb.onclick = () => { stop(); document.getElementById('menu').classList.add('open'); };
  }

  function start() {
    canvas = document.getElementById('ward-canvas'); sCanvas = document.getElementById('ward-static');
    if (!canvas || !sCanvas) return;
    canvas.width = 480; canvas.height = 270; sCanvas.width = 160; sCanvas.height = 90;
    ctx = canvas.getContext('2d'); sCtx = sCanvas.getContext('2d');
    hp = 3; keys = 0; flash = true; hiding = false; staticLvl = 0; halluTimer = 0; halluActive = false;
    hudHp(); buildWard(); bind();
    document.getElementById('second-person-view').classList.remove('active');
    document.getElementById('ward-screen').classList.add('active');
    msg('FIND 2 STAR KEYS ★ — HIDE AT BLUE STATIONS');
    active = true; lastT = performance.now(); animId = requestAnimationFrame(loop);
  }

  function stop() { active = false; if (animId) cancelAnimationFrame(animId); document.getElementById('ward-screen').classList.remove('active'); }
  return { start, stop };
})();
