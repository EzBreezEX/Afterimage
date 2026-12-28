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

const ctx = staticCanvas.getContext("2d");
let staticAnimId = null;
let introFinished = false;

function resizeCanvas() {
  staticCanvas.width = Math.floor(window.innerWidth / 2);
  staticCanvas.height = Math.floor(window.innerHeight / 2);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Render dark VHS grain & tracking noise (Frame 1 & Frame 2)
function renderStatic() {
  const w = staticCanvas.width;
  const h = staticCanvas.height;
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const grain = Math.random() * 58;
    const isTrackingBand = Math.random() > 0.985;
    const val = isTrackingBand ? 180 + Math.random() * 75 : grain;

    data[i] = val;
    data[i + 1] = val + (isTrackingBand ? 10 : 4);
    data[i + 2] = val + (isTrackingBand ? 20 : 8);
    data[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  staticAnimId = requestAnimationFrame(renderStatic);
}

function showScreen(target) {
  [vhsIntro, titleScreen, mainMenu, cosmeticsScreen, gamePlaceholder].forEach((s) => {
    s.classList.remove("active");
  });
  target.classList.add("active");
}

// Sequence: Frame 1 (Black PLAY static) -> Frame 2 (Dark silhouette glitch) -> Frame 3 (Full-screen title)
function runEntrySequence() {
  introFinished = false;
  ghostSilhouette.classList.remove("visible");
  showScreen(vhsIntro);
  renderStatic();

  // At 1.3s: Dark silhouette burns through the VHS static (Frame 2)
  setTimeout(() => {
    if (introFinished) return;
    ghostSilhouette.classList.add("visible");
    sound.playStaticBurst(1.1);
  }, 1300);

  // At 2.5s: Snap cleanly to the full-screen pastel Afterimage card (Frame 3)
  setTimeout(() => {
    finishIntro();
  }, 2500);
}

function finishIntro() {
  if (introFinished) return;
  introFinished = true;
  cancelAnimationFrame(staticAnimId);
  ghostSilhouette.classList.remove("visible");
  showScreen(titleScreen);
  sound.startMusicBox();
}

// Allow tapping during VHS intro to skip straight to full title card
vhsIntro.addEventListener("click", () => {
  sound.init();
  finishIntro();
});

// Tapping the full-screen Afterimage title opens the Main Menu
titleCardBtn.addEventListener("click", () => {
  sound.init();
  sound.startMusicBox();
  menuStatus.textContent = "";
  showScreen(mainMenu);
});

// Main Menu Actions
btnStart.addEventListener("click", () => {
  sound.stopMusicBox();
  showScreen(gamePlaceholder);
});

btnSave.addEventListener("click", () => {
  const saveData = {
    sector: 1,
    outfit: localStorage.getItem("afterimage_outfit") || "default",
    savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };
  localStorage.setItem("afterimage_save", JSON.stringify(saveData));
  menuStatus.textContent = `SAVED AT ${saveData.savedAt} ♪`;
});

btnCosmetics.addEventListener("click", () => {
  showScreen(cosmeticsScreen);
});

btnExit.addEventListener("click", () => {
  sound.stopMusicBox();
  runEntrySequence();
});

btnBackMenu.addEventListener("click", () => {
  menuStatus.textContent = "";
  showScreen(mainMenu);
});

btnPlaceholderBack.addEventListener("click", () => {
  sound.startMusicBox();
  showScreen(mainMenu);
});

// Cosmetics selection preview
document.querySelectorAll(".cosmetic-item").forEach((item) => {
  item.addEventListener("click", () => {
    if (item.classList.contains("locked")) return;
    document.querySelectorAll(".cosmetic-item").forEach((el) => el.classList.remove("selected"));
    item.classList.add("selected");
    localStorage.setItem("afterimage_outfit", item.dataset.outfit);
  });
});

// Unlock Web Audio on first tap anywhere
document.body.addEventListener("pointerdown", () => sound.init(), { once: true });

// Boot!
runEntrySequence();
