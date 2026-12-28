const vhs2 = document.getElementById('vhs2');
const clear = document.getElementById('clear');
const stage = document.getElementById('stage');
const menu = document.getElementById('menu');
const hint = document.getElementById('hint');
const status = document.getElementById('status');

let audioCtx = null;
let staticSrc = null;
let musicTimer = null;
let audioOn = false;
let ready = false;
let timers = [];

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

function startIntro() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
  stopStatic();
  stopMusic();

  ready = false;
  vhs2.style.opacity = 0;
  clear.style.opacity = 0;
  menu.classList.remove('open');
  status.textContent = '';
  hint.textContent = audioOn ? 'TUNING SIGNAL...' : 'TAP FOR VHS SOUND';

  if (audioOn) playStatic();

  timers.push(setTimeout(() => {
    vhs2.style.opacity = 1;
  }, 1400));

  timers.push(setTimeout(() => {
    clear.style.opacity = 1;
  }, 3900));

  timers.push(setTimeout(() => {
    ready = true;
    hint.textContent = 'TAP TITLE TO ENTER';
    if (audioOn) startMusic();
  }, 6400));
}

stage.onclick = () => {
  if (!audioOn) {
    audioOn = true;
    initAudio();
    if (!ready) {
      playStatic();
      hint.textContent = 'TUNING SIGNAL...';
      return;
    }
  }
  if (ready) {
    stopStatic();
    startMusic();
    menu.classList.add('open');
  }
};

document.getElementById('startBtn').onclick = () => {
  stopMusic();
  status.textContent = 'WARD SECTOR 01 READY FOR MILESTONE 2!';
};

document.getElementById('saveBtn').onclick = () => {
  const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  localStorage.setItem('afterimage_save', t);
  status.textContent = 'SAVED AT ' + t + ' ♪';
};

document.getElementById('cosmeticsBtn').onclick = () => {
  status.textContent = 'EQUIPPED: TENSHI WARD (DEFAULT)';
};

document.getElementById('exitBtn').onclick = () => {
  startIntro();
};

startIntro();
