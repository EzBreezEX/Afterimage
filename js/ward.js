window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, stepCd = 0;
  let px = 220, facing = 1, walkTime = 0, moveX = 0;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null;
  let sideSprite = null, frontSprite = null, halluSprite = null;
  let sector = 1, wardWidth = 3400, stations = [], items = [], darkZones = [], exitX = 3200;
  const NEED = 2;

  function sliceTransparent(img, sx, sy, sw, sh, cb) {
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const x = c.getContext('2d');
    x.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const id = x.getImageData(0, 0, sw, sh), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 236 && d[i + 1] > 236 && d[i + 2] > 236) d[i + 3] = 0;
    }
    x.putImageData(id, 0, 0);
    cb(c);
  }

  function loadAssets() {
    const charSheet = new Image();
    charSheet.src = './character.png';
    charSheet.onload = () => {
      const w = charSheet.width, h = charSheet.height;
      // Automatically extract exact Front (left) and Side (second from left) full-proportion poses
      sliceTransparent(charSheet, Math.floor(w * 0.06), Math.floor(h * 0.03), Math.floor(w * 0.22), Math.floor(h * 0.94), c => { frontSprite = c; });
      sliceTransparent(charSheet, Math.floor(w * 0.28), Math.floor(h * 0.03), Math.floor(w * 0.16), Math.floor(h * 0.94), c => { sideSprite = c; });
    };

    const hImg = new Image();
    hImg.src = './hallucination.png';
    hImg.onload = () => {
      sliceTransparent(hImg, 0, 0, hImg.width, hImg.height, c => { halluSprite = c; });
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

  function buildSideWard() {
    wardWidth = 3400 + (sector - 1) * 400;
    px = 200; facing = 1; keys = 0;
    // Procedural nurse hiding desks along the 2D hallway
    stations = [620, 1480, 2360, 2920].map(base => base + Math.floor((Math.random() - 0.5) * 140));
    // Dark rooms requiring flashlight to spot Star Keys
    darkZones = [
      { x1: 860, x2: 1320 },
      { x1: 1820, x2: 2240 },
      { x1: 2520, x2: 2820 }
    ];
    items = [
      { x: 1090 + Math.floor((Math.random() - 0.5) * 120), got: false },
      { x: 2040 + Math.floor((Math.random() - 0.5) * 120), got: false }
    ];
    exitX = wardWidth - 180;
  }

  function msg(t) { const el = document.getElementById('ward-msg'); if (el) el.textContent = t; }
  function hudHp() { const el = document.getElementById('hp-hud'); if (el) el.src = './' + Math.max(0, hp) + 'hp.png'; }
  function nearStation() { return stations.some(sx => Math.abs(px - sx) < 95); }

  function toggleHide() {
    if (!hiding && !nearStation()) return;
    hiding = !hiding;
    beep(hiding ? 260 : 380, 0.18, 'triangle', 0.1);
    const v = document.getElementById('second-person-view'), b = document.getElementById('hide-btn');
    if (v) v.classList.toggle('active', hiding);
    if (b) b.textContent = hiding ? 'STAND UP' : 'HIDE';
    msg(hiding ? (flash ? 'TURN OFF FLASHLIGHT!' : 'COVERING EYES... STAY STILL') : '');
  }

  function hurt(why) {
    hp = Math.max(0, hp - 1); hudHp(); staticLvl = 0.2; halluActive = false; halluTimer = 0; msg(why);
    beep(110, 0.45, 'sawtooth', 0.15);
    if (hp <= 0) setTimeout(() => { msg('UH OH....'); setTimeout(() => { stop(); document.getElementById('menu').classList.add('open'); }, 1500); }, 400);
  }

  function inDarkZone() {
    return darkZones.some(z => px >= z.x1 && px <= z.x2);
  }

  function update(dt) {
    if (!active || hp <= 0) return;
    if (!hiding && Math.abs(moveX) > 0.08) {
      facing = moveX > 0 ? 1 : -1;
      px = Math.max(90, Math.min(wardWidth - 90, px + moveX * 260 * dt));
      walkTime += dt * 7.5;
      stepCd -= dt;
      if (stepCd <= 0) { beep(155 + Math.random() * 20, 0.06, 'sine', 0.04); stepCd = 0.36; }
    } else {
      walkTime = 0;
    }

    const dark = inDarkZone();
    items.forEach(it => {
      if (!it.got && Math.abs(px - it.x) < 68) {
        if (dark && !flash) msg('TOO DARK TO SEE! TURN FLASHLIGHT ON');
        else { it.got = true; keys++; beep(880, 0.35, 'sine', 0.12); msg('STAR KEY (' + keys + '/' + NEED + ') ★'); }
      }
    });

    if (Math.abs(px - exitX) < 75) {
      if (keys >= NEED) {
        beep(1046, 0.5, 'sine', 0.12);
        sector++;
        msg('ESCAPED TO WARD SECTOR 0' + sector + '! ★');
        buildSideWard();
      } else msg('EXIT LOCKED — NEED ' + NEED + ' STAR KEYS');
    }

    const hb = document.getElementById('hide-btn');
    if (hb) hb.classList.toggle('visible', hiding || nearStation());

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
      staticLvl = (dark && !flash) ? Math.min(0.65, staticLvl + dt * 0.1) : Math.max(0, staticLvl - dt * 0.25);
    }
  }

  function drawFullCharacter(screenX, floorY) {
    // 3-Frame Side-Scrolling Walk Cycle (0: Contact, 1: Stride Lean, 2: Passing Lift)
    const frame = Math.abs(moveX) > 0.08 ? Math.floor(walkTime) % 3 : 0;
    const yOff = frame === 1 ? -5 : (frame === 2 ? -2 : 0);
    const tilt = frame === 1 ? 0.045 : (frame === 2 ? -0.025 : 0);
    const scaleX = frame === 1 ? 1.03 : 1.0;

    ctx.save();
    ctx.translate(screenX, floorY + yOff);
    // Note: Side turnaround faces left by default, so flip when facing right (1)
    ctx.scale(-facing * scaleX, 1);
    ctx.rotate(tilt);

    // Soft pastel shadow on floor
    ctx.fillStyle = 'rgba(126, 188, 242, 0.32)';
    ctx.beginPath(); ctx.ellipse(0, -4, 34, 9, 0, 0, Math.PI * 2); ctx.fill();

    if (sideSprite) {
      const charH = Math.min(canvas.height * 0.68, 360);
      const charW = charH * (sideSprite.width / sideSprite.height);
      ctx.drawImage(sideSprite, -charW / 2, -charH, charW, charH);
    }
    ctx.restore();
  }

  function render() {
    const w = canvas.width, h = canvas.height, floorY = h * 0.86;
    const camX = px - w * 0.36;
    ctx.clearRect(0, 0, w, h);

    // Baby-blue & white Tenshi Kawaii hospital hallway backdrop
    ctx.fillStyle = '#eef8ff'; ctx.fillRect(0, 0, w, floorY);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();

    // Repeating pastel gingham wall panels & ward doors
    const panelW = 280;
    const firstPanel = Math.floor(camX / panelW) * panelW;
    for (let wx = firstPanel; wx < camX + w + panelW; wx += panelW) {
      const sx = wx - camX;
      ctx.fillStyle = '#dff1ff'; ctx.fillRect(sx + 20, h * 0.18, panelW - 40, floorY - h * 0.18);
      ctx.strokeStyle = '#b8dfff'; ctx.lineWidth = 3; ctx.strokeRect(sx + 20, h * 0.18, panelW - 40, floorY - h * 0.18);
      // Ward window
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 65, h * 0.26, panelW - 130, h * 0.22);
      ctx.strokeRect(sx + 65, h * 0.26, panelW - 130, h * 0.22);
    }

    // Nurse Hiding Stations
    stations.forEach(stX => {
      const sx = stX - camX;
      if (sx < -150 || sx > w + 150) return;
      ctx.fillStyle = '#cce7ff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(sx - 68, floorY - 115, 136, 115, [18, 18, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 54, floorY - 95, 108, 28);
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 14px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE DESK', sx, floorY - 76);
    });

    // Ward Exit Door
    const exScreen = exitX - camX;
    if (exScreen > -150 && exScreen < w + 150) {
      ctx.fillStyle = '#fff5b8'; ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(exScreen - 55, floorY - 230, 110, 230, [20, 20, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 18px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXIT ★', exScreen, floorY - 120);
    }

    // Star Keys
    items.forEach(it => {
      if (it.got) return;
      const sx = it.x - camX;
      ctx.fillStyle = '#ffe680'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3;
      ctx.font = 'bold 42px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('★', sx, floorY - 75); ctx.fillText('★', sx, floorY - 75);
    });

    // Full-Proportion 3-Frame Walking Character
    drawFullCharacter(w * 0.36, floorY);

    // Dark Room Overlay + Directional Flashlight Cone
    const dark = inDarkZone();
    if (dark || !flash) {
      ctx.save();
      ctx.fillStyle = dark && !flash ? 'rgba(6, 10, 22, 0.96)' : 'rgba(8, 14, 28, 0.84)';
      ctx.fillRect(0, 0, w, h);
      if (flash) {
        ctx.globalCompositeOperation = 'destination-out';
        const beamX = w * 0.36 + facing * 30, beamY = floorY - 150;
        const grad = ctx.createRadialGradient(beamX + facing * 140, beamY, 20, beamX + facing * 180, beamY, 320);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(beamX + facing * 160, beamY, 320, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Transparent Hallucination Sprite in Side Hallway
    if (halluActive && halluSprite) {
      const hx = w * 0.36 + facing * 240, hy = floorY - 210 + Math.sin(halluTimer * 4) * 16;
      ctx.drawImage(halluSprite, hx - 95, hy - 95, 190, 190);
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
    let jsX = null;
    if (jz) {
      jz.ontouchstart = e => { const t = e.touches.item(0); if (t) jsX = t.clientX; };
      jz.ontouchmove = e => { const t = e.touches.item(0); if (jsX !== null && t) moveX = Math.max(-1, Math.min(1, (t.clientX - jsX) / 28)); };
      jz.ontouchend = () => { jsX = null; moveX = 0; };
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
    loadAssets();
    hp = 3; sector = 1; flash = true; hiding = false; staticLvl = 0; halluTimer = 0; halluActive = false; moveX = 0;
    hudHp(); buildSideWard(); bind();
    document.getElementById('second-person-view').classList.remove('active');
    document.getElementById('ward-screen').classList.add('active');
    msg('WALK RIGHT → FIND 2 STAR KEYS ★ IN DARK ROOMS');
    active = true; lastT = performance.now(); animId = requestAnimationFrame(loop);
  }

  function stop() { active = false; if (animId) cancelAnimationFrame(animId); document.getElementById('ward-screen').classList.remove('active'); }
  return { start, stop };
})();
