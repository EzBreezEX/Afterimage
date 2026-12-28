import { sound } from "./audio.js";

const vcrScreen = document.getElementById("vcr-screen");
const vcrClock = document.getElementById("vcr-clock");
const staticCanvas = document.getElementById("static-canvas");
const titleScreen = document.getElementById("title-screen");
const startBtn = document.getElementById("start-btn");
const gamePlaceholder = document.getElementById("game-placeholder");

const ctx = staticCanvas.getContext("2d");
let staticAnimId = null;
let sequenceTriggered = false;

// Resize static canvas cleanly for mobile & desktop
function resizeCanvas() {
  staticCanvas.width = Math.floor(window.innerWidth / 2);
  staticCanvas.height = Math.floor(window.innerHeight / 2);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Tick VCR timestamp
let seconds = 1;
const clockInterval = setInterval(() => {
  seconds++;
  const secStr = String(seconds).padStart(2, "0");
  vcrClock.textContent = `1. 1.2000 00:00:${secStr}`;
}, 1000);

// Draw VHS tracking static with RGB chromatic aberration
function renderStatic() {
  const w = staticCanvas.width;
  const h = staticCanvas.height;
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const shade = Math.random() * 255;
    // Slight baby-blue / pink VHS chromatic shift
    data[i] = Math.min(255, shade + (Math.random() > 0.85 ? 60 : 0));     // R
    data[i + 1] = Math.min(255, shade + (Math.random() > 0.85 ? 30 : 0)); // G
    data[i + 2] = Math.min(255, shade + 25);                              // B
    data[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  staticAnimId = requestAnimationFrame(renderStatic);
}

// Transition: Blue VCR -> Zoom + Static -> Afterimage Title Screen
function triggerIntroTransition() {
  if (sequenceTriggered) return;
  sequenceTriggered = true;
  clearInterval(clockInterval);

  vcrScreen.classList.add("zooming");
  staticCanvas.classList.add("active");
  renderStatic();
  sound.playStaticBurst(1.1);

  setTimeout(() => {
    vcrScreen.classList.remove("active");
    titleScreen.classList.add("active");
  }, 650);

  setTimeout(() => {
    staticCanvas.classList.remove("active");
    cancelAnimationFrame(staticAnimId);
    sound.startMusicBox();
  }, 1250);
}

// Auto-trigger after 2.5s or let player tap to skip
setTimeout(triggerIntroTransition, 2500);
vcrScreen.addEventListener("click", triggerIntroTransition);

// Unlock audio on first screen tap anywhere
document.body.addEventListener("pointerdown", () => {
  sound.init();
}, { once: true });

// Start Game hook (Milestone 2 will replace this with the 3D ward)
startBtn.addEventListener("click", () => {
  sound.stopMusicBox();
  titleScreen.classList.remove("active");
  gamePlaceholder.classList.add("active");
});
