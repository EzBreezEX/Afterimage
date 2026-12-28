window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, notesRead = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, halluX = 0, stepCd = 0;
  let px = 220, facing = 1, walkTime = 0, moveX = 0, flicker = 1;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null;
  let sideSprite = null, frontSprite = null, halluSprite = null;
  let sector = 1, wardW = 3800, stations = [], items = [], loreNotes = [], darkZones = [], exitX = 3600;
  const NEED = 2;

  const LORE = [
    "NOTE #01: 'THE LIGHTS HUM IN BABY BLUE. DO NOT LOOK WHEN THE TAPE REWINDS.'",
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
      // Tight crops between turnaround labels so neighboring poses never overlap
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
window.AfterimageWard = (function () {
  let active = false, hp = 3, keys = 0, notesRead = 0, flash = true, hiding = false;
  let staticLvl = 0, halluTimer = 0, halluActive = false, halluX = 0, stepCd = 0;
  let px = 220, facing = 1, walkTime = 0, moveX = 0, flicker = 1;
  let canvas, ctx, sCanvas, sCtx, animId, lastT = 0, aCtx = null;
  let sideSprite = null, frontSprite = null, halluSprite = null;
  let sector = 1, wardW = 3800, stations = [], items = [], loreNotes = [], darkZones = [], exitX = 3600;
  const NEED = 2;

  const LORE = [
    "NOTE #01: 'THE LIGHTS HUM IN BABY BLUE. DO NOT LOOK WHEN THE TAPE REWINDS.'",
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
      // Tight crops between turnaround labels so neighboring poses never overlap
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
