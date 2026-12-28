window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, notesRead = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, halluX = 0, stepCd = 0;
  let px = 220, facing = 1, walkTime = 0, moveX = 0, flicker = 1;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null;
  let sideSprite = null, frontSprite = null, halluSprite = null;
  let sector = 1, wardW = 3800, stations = [], items = [], loreNotes = [], darkZones = [], exitX = 3600;
  const NEED = 2;

  const LORE = [
    "NOTE #01: 'THE LIGHTS HUM IN BLUE. DO NOT LOOK WHEN THE TAPE REWINDS.'",
    "NOTE #02: 'SHE COVERED HER EYES SO THE AFTERIMAGES COULDN'T COUNT HER BLINKS.'",
    "NOTE #03: 'ROOM 104 HAS NO DOORS ON THE INSIDE. ONLY STATIC.'"
  ];

  function sliceClean(img, sx, sy, sw, sh, cb) {
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const x = c.getContext('2d');
    x.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const id = x.getImageData(0, 0, sw, sh), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 234 && d[i + 1] > 234 && d[i + 2] > 234) d[i + 3] = 0;
    }
    x.putImageData(id, 0, 0);
    cb(c);
  }

  function loadAssets() {
    const sheet = new Image();
    sheet.src = './character.png';
    sheet.onload = () => {
      const w = sheet.width, h = sheet.height;
      sliceClean(sheet, Math.floor(w * 0.065), Math.floor(h * 0.055), Math.floor(w * 0.195), Math.floor(h * 0.91), c => { frontSprite = c; });
      sliceClean(sheet, Math.floor(w * 0.285), Math.floor(h * 0.055), Math.floor(w * 0.135), Math.floor(h * 0.91), c => { sideSprite = c; });
    };
    const hImg = new Image();
    hImg.src = './hallucination.png';
    hImg.onload = () => sliceClean(hImg, 0, 0, hImg.width, hImg.height, c => { halluSprite = c; });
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
    wardW = 3800 + (sector - 1) * 450;
    px = 220; facing = 1; keys = 0;
    stations = [680, 1580, 2520, 3260].map(b => b + Math.floor((Math.random() - 0.5) * 120));
    darkZones = [{ x1: 920, x2: 1420 }, { x1: 1860, x2: 2360 }, { x1: 2740, x2: 3140 }];
    items = [
      { x: 1170 + Math.floor((Math.random() - 0.5) * 100), got: false },
      { x: 2110 + Math.floor((Math.random() - 0.5) * 100), got: false }
    ];
    loreNotes = [
      { x: 460, text: LORE[0], read: false },
      { x: 1710, text: LORE[1], read: false },
      { x: 2630, text: LORE[2], read: false }
    ];
    exitX = wardW - 190;
  }

  function msg(t) { const el = document.getElementById('ward-msg'); if (el) el.textContent = t; }
  function hudHp() { const el = document.getElementById('hp-hud'); if (el) el.src = './' + Math.max(0, hp) + 'hp.png'; }
  function nearStation() { return stations.some(sx => Math.abs(px - sx) < 95); }
  function inDark() { return darkZones.some(z => px >= z.x1 && px <= z.x2); }

  function toggleHide() {
    if (!hiding && !nearStation()) return;
    hiding = !hiding;
    beep(hiding ? 250 : 390, 0.18, 'triangle', 0.1);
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

  function update(dt) {
    if (!active || hp <= 0) return;
    flicker = Math.random() < 0.03 ? 0.55 : 1;

    if (!hiding && Math.abs(moveX) > 0.08) {
      facing = moveX > 0 ? 1 : -1;
      px = Math.max(100, Math.min(wardW - 100, px + moveX * 265 * dt));
      walkTime += dt * 7.5; stepCd -= dt;
      if (stepCd <= 0) { beep(155 + Math.random() * 20, 0.06, 'sine', 0.04); stepCd = 0.36; }
    } else walkTime = 0;

    const dark = inDark();
    items.forEach(it => {
      if (!it.got && Math.abs(px - it.x) < 68) {
        if (dark && !flash) msg('TOO DARK! TURN FLASHLIGHT ON');
        else { it.got = true; keys++; beep(880, 0.35, 'sine', 0.12); msg('STAR KEY (' + keys + '/' + NEED + ') ★'); }
      }
    });

    loreNotes.forEach(n => {
      if (!n.read && Math.abs(px - n.x) < 60) {
        n.read = true; notesRead++; beep(660, 0.22, 'triangle', 0.09); msg(n.text);
      }
    });

    if (Math.abs(px - exitX) < 78) {
      if (keys >= NEED) { beep(1046, 0.5, 'sine', 0.12); sector++; msg('SECTOR 0' + sector + ' — DEEPER IN THE WARD'); buildWard(); }
      else msg('EXIT LOCKED — NEED ' + NEED + ' STAR KEYS');
    }

    const hb = document.getElementById('hide-btn');
    if (hb) hb.classList.toggle('visible', hiding || nearStation());

    halluTimer += dt;
    if (!halluActive && halluTimer > 22) {
      halluActive = true; halluTimer = 0; halluX = px + facing * 420;
      beep(92, 0.65, 'sawtooth', 0.08); msg('STATIC RISING! LIGHT OFF & HIDE AT DESK!');
    }

    const hs = document.getElementById('hallucination-sprite');
    if (halluActive) {
      if (hs) hs.classList.add('passing');
      halluX += (px > halluX ? 1 : -1) * 95 * dt;
      if (hiding && !flash) {
        staticLvl = Math.max(0.1, staticLvl - dt * 0.25); halluTimer += dt;
        if (Math.random() < 0.06) beep(75, 0.12, 'sine', 0.06);
        if (halluTimer > 4.8) { halluActive = false; halluTimer = 0; staticLvl = 0; if (hs) hs.classList.remove('passing'); msg('THE AFTERIMAGE DISSIPATED...'); }
      } else {
        staticLvl += dt * (flash ? 0.34 : 0.22);
        if (staticLvl >= 1) { if (hs) hs.classList.remove('passing'); hurt(flash ? 'FLASHLIGHT DREW IT IN!' : 'CAUGHT IN THE HALL!'); }
      }
    } else {
      if (hs) hs.classList.remove('passing');
      staticLvl = (dark && !flash) ? Math.min(0.65, staticLvl + dt * 0.1) : Math.max(0, staticLvl - dt * 0.25);
    }
  }
  function render() {
    const w = canvas.width, h = canvas.height, floorY = h * 0.86, camX = px - w * 0.36;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#f2f9ff'; ctx.fillRect(0, 0, w, floorY);
    ctx.fillStyle = '#d8eeff'; ctx.fillRect(0, floorY - 125, w, 125);
    ctx.fillStyle = '#9ecff9'; ctx.fillRect(0, floorY - 129, w, 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();

    const span = 340, startX = Math.floor(camX / span) * span;
    for (let wx = startX, idx = Math.floor(camX / span); wx < camX + w + span; wx += span, idx++) {
      const sx = wx - camX;
      ctx.fillStyle = '#b8dfff'; ctx.fillRect(sx + 115, 0, 90, 14);
      ctx.fillStyle = flicker < 1 ? 'rgba(255,255,255,0.3)' : 'rgba(255, 252, 225, 0.65)';
      ctx.beginPath(); ctx.moveTo(sx + 120, 14); ctx.lineTo(sx + 200, 14); ctx.lineTo(sx + 260, floorY); ctx.lineTo(sx + 60, floorY); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#e6f4ff'; ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(sx + 35, floorY - 220, 105, 220, [14, 14, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 55, floorY - 195, 65, 75); ctx.strokeRect(sx + 55, floorY - 195, 65, 75);
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 12px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('RM 10' + (Math.abs(idx % 8) + 1), sx + 87, floorY - 230);

      ctx.strokeStyle = '#9ecff9'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx + 235, floorY); ctx.lineTo(sx + 235, floorY - 145); ctx.lineTo(sx + 250, floorY - 145); ctx.stroke();
      ctx.fillStyle = '#cce7ff'; ctx.fillRect(sx + 244, floorY - 142, 12, 22);
    }

    stations.forEach(stX => {
      const sx = stX - camX;
      if (sx < -160 || sx > w + 160) return;
      ctx.fillStyle = '#cce7ff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(sx - 72, floorY - 118, 144, 118, [18, 18, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 56, floorY - 96, 112, 28);
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 13px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE DESK', sx, floorY - 77);
    });

    loreNotes.forEach(n => {
      const sx = n.x - camX;
      ctx.fillStyle = n.read ? '#e1f2ff' : '#ffffff'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 2.5;
      ctx.fillRect(sx - 14, floorY - 46, 28, 34); ctx.strokeRect(sx - 14, floorY - 46, 28, 34);
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 11px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('?', sx, floorY - 25);
    });

    const exS = exitX - camX;
    if (exS > -160 && exS < w + 160) {
      ctx.fillStyle = '#fff5b8'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(exS - 58, floorY - 235, 116, 235, [20, 20, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ebcf2'; ctx.font = 'bold 18px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXIT ★', exS, floorY - 120);
    }

    items.forEach(it => {
      if (it.got) return;
      const sx = it.x - camX;
      ctx.fillStyle = '#ffe680'; ctx.strokeStyle = '#7ebcf2'; ctx.lineWidth = 3;
      ctx.font = 'bold 42px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('★', sx, floorY - 75); ctx.fillText('★', sx, floorY - 75);
    });

    const frame = Math.abs(moveX) > 0.08 ? Math.floor(walkTime) % 3 : 0;
    const yOff = frame === 1 ? -5 : (frame === 2 ? -2 : 0);
    const tilt = frame === 1 ? 0.04 : (frame === 2 ? -0.025 : 0);
    ctx.save();
    ctx.translate(w * 0.36, floorY + yOff);
    ctx.scale(-facing, 1); ctx.rotate(tilt);
    ctx.fillStyle = 'rgba(126, 188, 242, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, -3, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
    if (sideSprite) {
      const ch = Math.min(h * 0.68, 360), cw = ch * (sideSprite.width / sideSprite.height);
      ctx.drawImage(sideSprite, -cw / 2, -ch, cw, ch);
    }
    ctx.restore();

    const dark = inDark();
    if (dark || !flash) {
      ctx.save();
      ctx.fillStyle = dark && !flash ? 'rgba(6, 10, 22, 0.96)' : 'rgba(8, 14, 28, 0.85)';
      ctx.fillRect(0, 0, w, h);
      if (flash) {
        ctx.globalCompositeOperation = 'destination-out';
        const bx = w * 0.36 + facing * 24, by = floorY - 155;
        const grad = ctx.createRadialGradient(bx, by, 10, bx + facing * 220, by, 380);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.lineTo(bx + facing * 420, by - 165); ctx.lineTo(bx + facing * 420, by + 165);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    if (halluActive && halluSprite) {
      const hx = halluX - camX, hy = floorY - 210 + Math.sin(halluTimer * 4) * 14;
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
    hudHp(); buildWard(); bind();
    document.getElementById('second-person-view').classList.remove('active');
    document.getElementById('ward-screen').classList.add('active');
    msg('EXPLORE THE WARD → READ NOTES & FIND 2 STAR KEYS ★');
    active = true; lastT = performance.now(); animId = requestAnimationFrame(loop);
  }

  function stop() { active = false; if (animId) cancelAnimationFrame(animId); document.getElementById('ward-screen').classList.remove('active'); }
  return { start, stop };
})();
