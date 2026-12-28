const vhs1 = document.getElementById('vhs1');
const vhs2 = document.getElementById('vhs2');
const clear = document.getElementById('clear');
const stage = document.getElementById('stage');
const menu = document.getElementById('menu');
const hint = document.getElementById('hint');
const status = document.getElementById('status');

// Swap the two VHS images directly in JS so you don't even have to edit index.html
if (vhs1) vhs1.src = './preview-1023273-uNxI9xFWtu-high_0016.jpg';
if (vhs2) vhs2.src = './Untitled198_20261227160507.png';

// Load rounded Fredoka bubble font safely via JS
const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href = 'https://googleapis.com';
document.head.appendChild(fontLink);

let audioCtx = null;
let staticSrc = null;
let musicTimer = null;
let audioOn = false;
let ready = false;
let timers = [];
let flickerTimer = null;

function initAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playStatic() {
  initAudio();
  if (!audioCtx) return;
  stopStatic();
  const len = audioCtx.sampleRate * 6;
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.16;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.28, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 5.8);
  src.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();
  staticSrc = src;
}

function stopStatic() {
  if (staticSrc) {
    try { staticSrc.stop(); } catch (e) {}
    staticSrc = null;
  }
}

function startMusic() {
  initAudio();
  if (!audioCtx || musicTimer) return;
  const notes = [523.25, 622.25, 783.99, 739.99, 622.25, 493.88];
  let step = 0;
  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[step % notes.length], now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.15);
    step++;
  }, 900);
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function startStaticFlicker() {
  stopStaticFlicker();
  flickerTimer = setInterval(() => {
    if (ready) return;
    const dx = (Math.random() - 0.5) * 6;
    const dy = (Math.random() - 0.5) * 4;
    if (vhs1) vhs1.style.transform = `translate(${dx}px, ${dy}px) scale(1.03)`;
    if (vhs2) vhs2.style.transform = `translate(${-dx}px, ${-dy}px) scale(1.03)`;
  }, 75);
}

function stopStaticFlicker() {
  if (flickerTimer) {
    clearInterval(flickerTimer);
    flickerTimer = null;
  }
  if (vhs1) vhs1.style.transform = 'none';
  if (vhs2) vhs2.style.transform = 'none';
}

function startIntro() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
  stopStatic();
  stopMusic();

  ready = false;
  if (vhs2) vhs2.style.opacity = 0;
  if (clear) clear.style.opacity = 0;
  if (menu) menu.classList.remove('open');
  if (status) status.textContent = '';
  if (hint) hint.textContent = audioOn ? 'TUNING SIGNAL...' : 'TAP FOR VHS SOUND';

  startStaticFlicker();
  if (audioOn) playStatic();

  timers.push(setTimeout(() => {
    if (vhs2) vhs2.style.opacity = 1;
  }, 1400));

  timers.push(setTimeout(() => {
    if (clear) clear.style.opacity = 1;
  }, 3900));

  timers.push(setTimeout(() => {
    ready = true;
    stopStaticFlicker();
    if (hint) hint.textContent = 'TAP TITLE TO ENTER';
    if (audioOn) startMusic();
  }, 6400));
}

if (stage) {
  stage.onclick = () => {
    if (!audioOn) {
      audioOn = true;
      initAudio();
      if (!ready) {
        playStatic();
        if (hint) hint.textContent = 'TUNING SIGNAL...';
        return;
      }
    }
    if (ready) {
      stopStatic();
      startMusic();
      if (menu) menu.classList.add('open');
    }
  };
}

const startBtn = document.getElementById('startBtn');
if (startBtn) startBtn.onclick = () => { stopMusic(); if (status) status.textContent = 'WARD SECTOR 01 READY FOR MILESTONE 2!'; };

const saveBtn = document.getElementById('saveBtn');
if (saveBtn) saveBtn.onclick = () => {
  const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  localStorage.setItem('afterimage_save', t);
  if (status) status.textContent = 'SAVED AT ' + t + ' ♪';
};

const cosmeticsBtn = document.getElementById('cosmeticsBtn');
if (cosmeticsBtn) cosmeticsBtn.onclick = () => { if (status) status.textContent = 'EQUIPPED: TENSHI WARD (DEFAULT)'; };

const exitBtn = document.getElementById('exitBtn');
if (exitBtn) exitBtn.onclick = () => { startIntro(); };

startIntro();
