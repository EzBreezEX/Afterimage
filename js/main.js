import { sound } from "./audio.js";

const vhsIntro = document.getElementById("vhs-intro");
const staticCanvas = document.getElementById("static-canvas");
const ghostSilhouette = document.getElementById("ghost-silhouette");
const titleScreen = document.getElementById("title-screen");
const titleCardBtn = document.getElementById("title-card-btn");

const mainMenu = document.getElementById("main-menu");
const cosmeticsScreen = document.getElementById("cosmetics-screen");
const gamePlaceholder = document.getElementById("game-placeholder");
const menuStatus = document.getElementById("menu-status");

const btnStart = document.getElementById("btn-start");
const btnSave = document.getElementById("btn-save");
const btnCosmetics = document.getElementById("btn-cosmetics");
const btnExit = document.getElementById("btn-exit");
const btnBackMenu = document.getElementById("btn-back-menu");
const btnPlaceholderBack = document.getElementById("btn-placeholder-back");

const ctx = staticCanvas ? staticCanvas.getContext("2d") : null;
let staticAnimId = null;
let introFinished = false;

function resizeCanvas() {
  if (!staticCanvas) return;
  staticCanvas.width = Math.max(160, Math.floor(window.innerWidth / 3));
  staticCanvas.height = Math.max(160, Math.floor(window.innerHeight / 3));
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function renderStatic() {
  if (!ctx || !staticCanvas || introFinished) return;
  const w = staticCanvas.width;
  const h = staticCanvas.height;
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const grain = Math.random() * 65;
    const isBand = Math.random() > 0.985;
    const val = isBand ? 185 + Math.random() * 70 : grain;

    data[i] = val;
    data[i + 1] = Math.min(255, val + (isBand ? 12 : 4));
    data[i + 2] = Math.min(255, val + (isBand ? 24 : 10));
    data[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  staticAnimId = requestAnimationFrame(renderStatic);
}

function showScreen(target) {
  [vhsIntro, titleScreen, mainMenu, cosmeticsScreen, gamePlaceholder].forEach((screen) => {
    if (screen) screen.classList.remove("active");
  });
  if (target) target.classList.add("active");
}

function finishIntro() {
  if (introFinished) return;
  introFinished = true;
  if (staticAnimId) cancelAnimationFrame(staticAnimId);
  if (ghostSilhouette) ghostSilhouette.classList.remove("visible");
  showScreen(titleScreen);
  try {
    sound.startMusicBox();
  } catch (_) {}
}

function runEntrySequence() {
  introFinished = false;
  if (ghostSilhouette) ghostSilhouette.classList.remove("visible");
  showScreen(vhsIntro);
  renderStatic();

  // Frame 2: Dark silhouette burns through the VHS static at 1.3s
  setTimeout(() => {
    if (introFinished) return;
    if (ghostSilhouette) ghostSilhouette.classList.add("visible");
    try {
      sound.playStaticBurst(1.1);
    } catch (_) {}
  }, 1300);

  // Frame 3: Snap to full-screen Afterimage title card at 2.6s
  setTimeout(() => {
    finishIntro();
  }, 2600);
}

if (vhsIntro) {
  vhsIntro.addEventListener("click", () => {
    try { sound.init(); } catch (_) {}
    finishIntro();
  });
}

if (titleCardBtn) {
  titleCardBtn.addEventListener("click", () => {
    try {
      sound.init();
      sound.startMusicBox();
    } catch (_) {}
    if (menuStatus) menuStatus.textContent = "";
    showScreen(mainMenu);
  });
}

if (btnStart) {
  btnStart.addEventListener("click", () => {
    try { sound.stopMusicBox(); } catch (_) {}
    showScreen(gamePlaceholder);
  });
}

if (btnSave) {
  btnSave.addEventListener("click", () => {
    const saveData = {
      sector: 1,
      outfit: localStorage.getItem("afterimage_outfit") || "default",
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    localStorage.setItem("afterimage_save", JSON.stringify(saveData));
    if (menuStatus) menuStatus.textContent = `SAVED AT ${saveData.savedAt} ♪`;
  });
}

if (btnCosmetics) {
  btnCosmetics.addEventListener("click", () => {
    showScreen(cosmeticsScreen);
  });
}

if (btnExit) {
  btnExit.addEventListener("click", () => {
    try { sound.stopMusicBox(); } catch (_) {}
    runEntrySequence();
  });
}

if (btnBackMenu) {
  btnBackMenu.addEventListener("click", () => {
    if (menuStatus) menuStatus.textContent = "";
    showScreen(mainMenu);
  });
}

if (btnPlaceholderBack) {
  btnPlaceholderBack.addEventListener("click", () => {
    try { sound.startMusicBox(); } catch (_) {}
    showScreen(mainMenu);
  });
}

document.querySelectorAll(".cosmetic-item").forEach((item) => {
  item.addEventListener("click", () => {
    if (item.classList.contains("locked")) return;
    document.querySelectorAll(".cosmetic-item").forEach((el) => el.classList.remove("selected"));
    item.classList.add("selected");
    localStorage.setItem("afterimage_outfit", item.dataset.outfit);
  });
});

document.body.addEventListener("pointerdown", () => {
  try { sound.init(); } catch (_) {}
}, { once: true });

runEntrySequence();
