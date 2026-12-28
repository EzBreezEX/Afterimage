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

  // Player state on a 2D raycast/3D-projected grid (runs at 60 FPS on any phone with zero external engine crashes!)
  let px = 1.5;
  let py = 1.5;
  let pAngle = 0;
  let moveForward = 0;
  let moveStrafe = 0;

  // Map legend: 1 = pastel wall, 0 = lit hall, 2 = dark room, 3 = nurse hiding station, 4 = exit door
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

    // Carve open walkways & place nurse stations (3)
    for (let y = 1; y < mapSize - 1; y += 2) {
      for (let x = 1; x < mapSize - 1; x += 2) {
        map[y][x] = Math.random() < 0.3 ? 2 : 0;
        if (x + 1 < mapSize - 1 && Math.random() < 0.65) map[y][x + 1] = 0;
        if (y + 1 < mapSize - 1 && Math.random() < 0.65) map[y + 1][x] = 0;
      }
    }

    // Safe start tile
    map[1][1] = 0;
    map[1][2] = 0;
    map[2][1] = 0;
    px = 1.5;
    py = 1.5;
    pAngle = 0;

    // Place 3 Nurse Hiding Stations
    const stationSpots = [[3, 1], [5, 5], [7, 3], [3, 7], [7, 7]];
    let placedStations = 0;
    for (const [sx, sy] of stationSpots) {
      if (placedStations < 3 && map[sy] && map[sy][sx] !== 1) {
        map[sy][sx] = 3;
        placedStations++;
      }
    }

    // Place 2 Star Keys inside dark/far rooms
    const keySpots = [[9, 1], [1, 9], [7, 9], [9, 5]];
    let placedKeys = 0;
    for (const [kx, ky] of keySpots) {
      if (placedKeys < keysNeeded && map[ky]) {
        map[ky][kx] = 2;
        items.push({ x: kx + 0.5, y: ky + 0.5, collected: false });
        placedKeys++;
      }
    }

    // Place Exit Door at far corner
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
    for (const [cx, cy] of checks) {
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

    // Movement when not hiding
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

    // Check Star Key pickups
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

    // Check Exit Door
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

    // Show/hide HIDE button near nurse station
    const hideBtn = document.getElementById('hide-btn');
    if (hideBtn) {
      if (hiding || isNearStation()) {
        hideBtn.classList.add('visible');
      } else {
        hideBtn.classList.remove('visible');
      }
    }

    // Hallucination & Static Escalation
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
        // Safe while hiding with flashlight off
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
        // Exposed or flashlight is ON during hallucination!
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

    // Flat unlit Tenshi-Kawaii ceiling & floor
    ctx.fillStyle = inDarkRoom && !flashlightOn ? '#060911' : '#e6f5ff';
    ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = inDarkRoom && !flashlightOn ? '#090d18' : '#ffffff';
    ctx.fillRect(0, h / 2, w, h / 2);

    // Fast 3D Raycaster for crisp pastel gingham walls & nurse stations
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

      // Flat pastel palette (Baby-blue walls, soft mint-blue nurse stations, star-gold exit)
      if (hitType === 3) {
        ctx.fillStyle = '#9ecff9'; // Nurse Hiding Station
      } else if (hitType === 4) {
        ctx.fillStyle = '#ffe699'; // Ward Exit Door
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#cce7ff' : '#d9eeff'; // Gingham wall strips
      }
      ctx.fillRect(i * stripW, top, stripW + 1, wallH);

      // Distance / Darkness Fog (Pitch dark if dark room & flashlight is OFF)
      let darkness = Math.min(0.95, correctedDist / 10);
      if (inDarkRoom) {
        darkness = flashlightOn ? Math.min(0.88, correctedDist / 6.5) : 0.96;
      } else if (!flashlightOn) {
        darkness = Math.min(0.92, correctedDist / 5.5);
      }

      ctx.fillStyle = 'rgba(8, 14, 28,' + darkness + ')';
      ctx.fillRect(i * stripW, top, stripW + 1, wallH);
    }

    // Draw glowing Star Keys in 3D view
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
