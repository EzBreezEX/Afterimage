var audioCtx = null;
var musicTimer = null;
var staticNode = null;
var audioUnlocked = false;
var titleReady = false;
var grainAnimId = null;

var t1 = null;
var t2 = null;
var t3 = null;

var introStage = document.getElementById("intro-stage");
var layerGhost = document.getElementById("layer-ghost");
var layerClear = document.getElementById("layer-clear");
var liveGrain = document.getElementById("live-grain");
var bottomHint = document.getElementById("bottom-hint");

var mainMenu = document.getElementById("main-menu");
var cosmeticsScreen = document.getElementById("cosmetics-screen");
var gamePlaceholder = document.getElementById("game-placeholder");
var menuStatus = document.getElementById("menu-status");

var gCtx = liveGrain ? liveGrain.getContext("2d") : null;

if (liveGrain) {
  liveGrain.width = 160;
  liveGrain.height = 120;
}

function drawGrain() {
  if (titleReady || !gCtx) return;
  var w = liveGrain.width;
  var h = liveGrain.height;
  var img = gCtx.createImageData(w, h);
  var d = img.data;
  for (var i = 0; i < d.length; i += 4) {
    var v = Math.random() > 0.72 ? Math.floor(Math.random() * 195) : 0;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  gCtx.putImageData(img, 0, 0);
  grainAnimId = requestAnimationFrame(drawGrain);
}

function ensureAudio() {
  if (!audioCtx) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playVhsStaticSound() {
  ensureAudio();
  if (!audioCtx) return;
  stopVhsStaticSound();

  var dur = 6.5;
  var len = Math.floor(audioCtx.sampleRate * dur);
  var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  var ch = buf.getChannelData(0);
  for (var i = 0; i < len; i++) {
    ch[i] = (Math.random() * 2 - 1) * 0.25;
  }

  var src = audioCtx.createBufferSource();
  src.buffer = buf;

  var filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1150;

  var gain = audioCtx.createGain();
  var now = audioCtx.currentTime;
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.linearRampToValueAtTime(0.2, now + 3.5);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 6.3);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();
  staticNode = src;
}

function stopVhsStaticSound() {
  if (staticNode) {
    try { staticNode.stop(); } catch (e) {}
    staticNode = null;
  }
}

function startMusicBox() {
  ensureAudio();
  if (!audioCtx || musicTimer) return;
  var notes = [523.25, 622.25, 783.99, 739.99, 622.25, 493.88];
  var idx = 0;
  musicTimer = setInterval(function () {
    if (!audioCtx || audioCtx.state !== "running") return;
    var now = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(notes[idx % notes.length], now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.15);
    idx++;
  }, 900);
}

function stopMusicBox() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function showMenu(target) {
  if (mainMenu) mainMenu.classList.remove("active");
  if (cosmeticsScreen) cosmeticsScreen.classList.remove("active");
  if (gamePlaceholder) gamePlaceholder.classList.remove("active");
  if (target) target.classList.add("active");
}

function startSlowIntro() {
  clearTimeout(t1);
  clearTimeout(t2);
  clearTimeout(t3);
  if (grainAnimId) cancelAnimationFrame(grainAnimId);

  stopVhsStaticSound();
  stopMusicBox();
  titleReady = false;

  showMenu(null);
  if (introStage) introStage.classList.remove("hidden");
  if (layerGhost) layerGhost.classList.remove("fade-in");
  if (layerClear) layerClear.classList.remove("fade-in");
  if (liveGrain) liveGrain.classList.remove("faded");
  if (bottomHint) {
    bottomHint.classList.remove("ready");
    bottomHint.textContent = audioUnlocked ? "TUNING SIGNAL..." : "TAP SCREEN FOR VHS AUDIO";
  }

  drawGrain();
  if (audioUnlocked) {
    playVhsStaticSound();
  }

  // 1.5s: Slowly fade in dark ghost silhouette over 2.4s
  t1 = setTimeout(function () {
    if (layerGhost) layerGhost.classList.add("fade-in");
  }, 1500);

  // 3.8s: Slowly fade in full clear pastel title card over 2.6s
  t2 = setTimeout(function () {
    if (layerClear) layerClear.classList.add("fade-in");
    if (liveGrain) liveGrain.classList.add("faded");
  }, 3800);

  // 6.3s: Fully clear & ready to click
  t3 = setTimeout(function () {
    titleReady = true;
    if (grainAnimId) cancelAnimationFrame(grainAnimId);
    if (bottomHint) {
      bottomHint.textContent = "TAP TITLE TO ENTER";
      bottomHint.classList.add("ready");
    }
    if (audioUnlocked) {
      startMusicBox();
    }
  }, 6300);
}

if (introStage) {
  introStage.addEventListener("click", function () {
    if (!audioUnlocked) {
      audioUnlocked = true;
      ensureAudio();
      if (!titleReady) {
        playVhsStaticSound();
        if (bottomHint) bottomHint.textContent = "TUNING SIGNAL...";
        return;
      }
    }
    if (titleReady) {
      stopVhsStaticSound();
      startMusicBox();
      introStage.classList.add("hidden");
      if (menuStatus) menuStatus.textContent = "";
      showMenu(mainMenu);
    }
  });
}

var btnStart = document.getElementById("btn-start");
if (btnStart) {
  btnStart.addEventListener("click", function () {
    stopMusicBox();
    showMenu(gamePlaceholder);
  });
}

var btnSave = document.getElementById("btn-save");
if (btnSave) {
  btnSave.addEventListener("click", function () {
    var nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    localStorage.setItem("afterimage_save", JSON.stringify({ sector: 1, savedAt: nowStr }));
    if (menuStatus) menuStatus.textContent = "SAVED AT " + nowStr + " ♪";
  });
}

var btnCosmetics = document.getElementById("btn-cosmetics");
if (btnCosmetics) {
  btnCosmetics.addEventListener("click", function () {
    showMenu(cosmeticsScreen);
  });
}

var btnExit = document.getElementById("btn-exit");
if (btnExit) {
  btnExit.addEventListener("click", function () {
    startSlowIntro();
  });
}

var btnBack = document.getElementById("btn-back-menu");
if (btnBack) {
  btnBack.addEventListener("click", function () {
    if (menuStatus) menuStatus.textContent = "";
    showMenu(mainMenu);
  });
}

var btnPlaceholderBack = document.getElementById("btn-placeholder-back");
if (btnPlaceholderBack) {
  btnPlaceholderBack.addEventListener("click", function () {
    startMusicBox();
    showMenu(mainMenu);
  });
}

var items = document.querySelectorAll(".cosmetic-item");
for (var i = 0; i < items.length; i++) {
  items[i].addEventListener("click", function () {
    if (this.classList.contains("locked")) return;
    for (var j = 0; j < items.length; j++) {
      items[j].classList.remove("selected");
    }
    this.classList.add("selected");
    localStorage.setItem("afterimage_outfit", this.getAttribute("data-outfit"));
  });
}

startSlowIntro();
