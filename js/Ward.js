window.AfterimageWard = (function () {
  let active = false;
  let hp = 3;
  let keysCollected = 0;
  let keysNeeded = 2;
  let flashlightOn = true;
  let hiding = false;
  let staticLevel = 0;
  let hallucinationTimer = 0;
  let hallucinationPassing = false;

  let px = 1.5;
  let py = 1.5;
  let pAngle = 0;
  let moveForward = 0;
  let moveStrafe = 0;

  let map = [];
  let mapSize = 11;
  let items = [];
  let canvas, ctx, staticCanvas, sCtx, animId;

  function generateProceduralWard() {
    map = [];
    items = [];
    for (let y = 0; y < mapSize; y++) {
      const row = [];
      for (let x = 0; x < mapSize; x++) {
        if (x === 0 || y === 0 || x === mapSize - 1 || y === mapSize - 1) {
          row.push(1);
        } else if (x % 2 === 0 && y % 2 === 0) {
          row.push(1);
        } else {
          row.push(Math.random() < 0.35 ? 2 : 0);
        }
      }
      map.push(row);
    }

    for (let y = 1; y < mapSize - 1; y += 2) {
      for (let x = 1; x < mapSize - 1; x += 2) {
        map[y][x] = Math.random() < 0.3 ? 2 : 0;
        if (x + 1 < mapSize - 1 && Math.random() < 0.65) map[y][x + 1] = 0;
        if (y + 1 < mapSize - 1 && Math.random() < 0.65) map[y + 1][x] = 0;
      }
    }

    map[1][1] = 0;
    map[1][2] = 0;
    map[2][1] = 0;
    px = 1.5;
    py = 1.5;
    pAngle = 0;

    const stationSpots = [[3, 1], [5, 5], [7, 3], [3, 7], [7, 7]];
    let placedStations = 0;
    for (const spot of stationSpots) {
      const sx = spot.at(0);
      const sy = spot.at(1);
      if (placedStations < 3 && map[sy] && map[sy][sx] !== 1) {
        map[sy][sx] = 3;
        placedStations++;
      }
    }

    const keySpots = [[9, 1], [1, 9], [7, 9], [9, 5]];
    let placedKeys = 0;
    for (const spot of keySpots) {
      const kx = spot.at(0);
      const ky = spot.at(1);
      if (placedKeys < keysNeeded && map[ky]) {
        map[ky][kx] = 2;
        items.push({ x: kx + 0.5, y: ky + 0.5, collected: false });
        placedKeys++;
      }
    }

    map[mapSize - 2][mapSize - 2] = 4;
  }

  function updateHpHud() {
    const hud = document.getElementById('hp-hud');
    if (!hud) return;
    const clamped = Math.max(0, Math.min(3, hp));
    hud.src = './' + clamped + 'hp.png';
  }

  function setMsg(text) {
    const el = document.getElementById('ward-msg');
    if (el) el.textContent = text;
  }

  function isNearStation() {
    const checks = [
      [Math.floor(px), Math.floor(py)],
      [Math.floor(px + Math.cos(pAngle) * 0.85), Math.floor(py + Math.sin(pAngle) * 0.85)]
    ];
    for (const c of checks) {
      const cx = c.at(0);
      const cy = c.at(1);
      if (map[cy] && map[cy][cx] === 3) return true;
    }
    return false;
  }

  function toggleHide() {
    if (!hiding && !isNearStation()) return;
    hiding = !hiding;
    const hideView = document.getElementById('second-person-view');
    const hideBtn = document.getElementById('hide-btn');
    if (hiding) {
      if (hideView) hideView.classList.add('active');
      if (hideBtn) hideBtn.textContent = 'STAND UP';
      setMsg(flashlightOn ? 'TURN OFF FLASHLIGHT!' : 'COVERING EYES... STAY QUIET');
    } else {
      if (hideView) hideView.classList.remove('active');
      if (hideBtn) hideBtn.textContent = 'HIDE';
      setMsg('');
    }
  }

  function damagePlayer(reason) {
    hp = Math.max(0, hp - 1);
    updateHpHud();
    staticLevel = 0.25;
    hallucinationPassing = false;
    setMsg(reason);

    if (hp <= 0) {
      setTimeout(() => {
        setMsg('UH OH.... HER MIND OVERWHELMED HER');
        setTimeout(() => {
          stop();
          const menu = document.getElementById('menu');
          if (menu) menu.classList.add('open');
        }, 1800);
      }, 400);
    }
  }

  function update(dt) {
    if (!active || hp <= 0) return;

    if (!hiding) {
      const speed = 2.6 * dt;
      const dx = (Math.cos(pAngle) * moveForward - Math.sin(pAngle) * moveStrafe) * speed;
      const dy = (Math.sin(pAngle) * moveForward + Math.cos(pAngle) * moveStrafe) * speed;

      const nextX = px + dx;
      const nextY = py + dy;
      if (map[Math.floor(py)][Math.floor(nextX)] !== 1) px = nextX;
      if (map[Math.floor(nextY)][Math.floor(px)] !== 1) py = nextY;
    }

    const tile = map[Math.floor(py)] ? map[Math.floor(py)][Math.floor(px)] : 0;

    for (const item of items) {
      if (!item.collected && Math.hypot(px - item.x, py - item.y) < 0.65) {
        if (tile === 2 && !flashlightOn) {
          setMsg('TOO DARK TO SEE ITEM! TURN FLASHLIGHT ON');
        } else {
          item.collected = true;
          keysCollected++;
          setMsg('FOUND STAR KEY (' + keysCollected + '/' + keysNeeded + ') ★');
        }
      }
    }

    if (tile === 4) {
      if (keysCollected >= keysNeeded) {
        setMsg('ESCAPED WARD SECTOR 01! ★');
        setTimeout(() => {
          generateProceduralWard();
          keysCollected = 0;
          setMsg('ENTERED WARD SECTOR 02...');
        }, 1600);
      } else {
        setMsg('EXIT LOCKED — NEED ' + keysNeeded + ' STAR KEYS');
      }
    }

    const hideBtn = document.getElementById('hide-btn');
    if (hideBtn) {
      if (hiding || isNearStation()) {
        hideBtn.classList.add('visible');
      } else {
        hideBtn.classList.remove('visible');
      }
    }

    hallucinationTimer += dt;
    if (!hallucinationPassing && hallucinationTimer > 9) {
      hallucinationPassing = true;
      hallucinationTimer = 0;
      setMsg('STATIC RISING! TURN OFF FLASHLIGHT & HIDE!');
    }

    const hallucinationSprite = document.getElementById('hallucination-sprite');
    if (hallucinationPassing) {
      if (hallucinationSprite) hallucinationSprite.classList.add('passing');
      if (hiding && !flashlightOn) {
        staticLevel = Math.max(0.15, staticLevel - dt * 0.25);
        hallucinationTimer += dt;
        if (hallucinationTimer > 4.5) {
          hallucinationPassing = false;
          hallucinationTimer = 0;
          staticLevel = 0;
          if (hallucinationSprite) hallucinationSprite.classList.remove('passing');
          setMsg('THE HALLUCINATION FADED...');
        }
      } else {
        staticLevel += dt * (flashlightOn ? 0.42 : 0.26);
        if (staticLevel >= 1) {
          if (hallucinationSprite) hallucinationSprite.classList.remove('passing');
          damagePlayer(flashlightOn ? 'FLASHLIGHT DREW IT IN!' : 'CAUGHT IN THE OPEN!');
        }
      }
    } else {
      if (hallucinationSprite) hallucinationSprite.classList.remove('passing');
      if (tile === 2 && !flashlightOn) {
        staticLevel = Math.min(0.65, staticLevel + dt * 0.12);
      } else {
        staticLevel = Math.max(0, staticLevel - dt * 0.2);
      }
    }
  }

  function render3DWard() {
    const w = canvas.width;
    const h = canvas.height;
    const currentTile = map[Math.floor(py)] ? map[Math.floor(py)][Math.floor(px)] : 0;
    const inDarkRoom = currentTile === 2;

    ctx.fillStyle = inDarkRoom && !flashlightOn ? '#060911' : '#e6f5ff';
    ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = inDarkRoom && !flashlightOn ? '#090d18' : '#ffffff';
    ctx.fillRect(0, h / 2, w, h / 2);

    const numRays = 120;
    const fov = Math.PI / 3;
    const stripW = w / numRays;

    for (let i = 0; i < numRays; i++) {
      const rayAngle = pAngle - fov / 2 + (i / numRays) * fov;
      const sin = Math.sin(rayAngle);
      const cos = Math.cos(rayAngle);

      let dist = 0;
      let hitType = 0;
      while (dist < 12) {
        dist += 0.06;
        const rx = Math.floor(px + cos * dist);
        const ry = Math.floor(py + sin * dist);
        const cell = map[ry] ? map[ry][rx] : 1;
        if (cell === 1 || cell === 3 || cell === 4) {
          hitType = cell;
          break;
        }
      }

      const correctedDist = dist * Math.cos(rayAngle - pAngle);
      const wallH = Math.min(h * 1.4, h / Math.max(0.2, correctedDist));
      const top = (h - wallH) / 2;

      if (hitType === 3) {
        ctx.fillStyle = '#9ecff9';
      } else if (hitType === 4) {
        ctx.fillStyle = '#ffe699';
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#cce7ff' : '#d9eeff';
      }
      ctx.fillRect(i * stripW, top, stripW + 1, wallH);

      let darkness = Math.min(0.95, correctedDist / 10);
      if (inDarkRoom) {
        darkness = flashlightOn ? Math.min(0.88, correctedDist / 6.5) : 0.96;
      } else if (!flashlightOn) {
        darkness = Math.min(0.92, correctedDist / 5.5);
      }

      ctx.fillStyle = 'rgba(8, 14, 28,' + darkness + ')';
      ctx.fillRect(i * stripW, top, stripW + 1, wallH);
    }

    for (const item of items) {
      if (item.collected) continue;
      const dx = item.x - px;
      const dy = item.y - py;
      const dist = Math.hypot(dx, dy);
      let angleDiff = Math.atan2(dy, dx) - pAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      if (Math.abs(angleDiff) < fov * 0.6 && dist < 8) {
        if (!inDarkRoom || flashlightOn) {
          const sx = (0.5 + angleDiff / fov) * w;
          const sy = h * 0.56;
          const size = Math.min(64, 180 / Math.max(0.5, dist));
          ctx.fillStyle = '#fff5b8';
          ctx.font = 'bold ' + Math.floor(size) + 'px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', sx, sy);
        }
      }
    }

    if (flashlightOn) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.14, w / 2, h / 2, w * 0.55);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(6, 12, 24, 0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function renderStaticOverlay() {
    if (!sCtx) return;
    sCtx.clearRect(0, 0, staticCanvas.width, staticCanvas.height);
    if (staticLevel <= 0.02) return;

    const w = staticCanvas.width;
    const h = staticCanvas.height;
    const img = sCtx.createImageData(w, h);
    const d = img.data;
