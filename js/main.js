const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = ['https://fonts', '.googleapis', '.com/css2?family=Fredoka:wght@600;700&display=swap'].join('');
document.head.appendChild(link);

const titleScreen = document.getElementById('title-screen');
const menu = document.getElementById('menu');
const status = document.getElementById('status');
let audioCtx = null, musicTimer = null;

window.onerror = function (msg) {
  if (status) status.textContent = 'ERR: ' + msg;
};

function forceLandscape() {
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
  if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
}

function startMusic() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  if (!audioCtx || musicTimer) return;
  const notes = [659.25, 783.99, 1046.5, 987.77, 783.99, 880, 1174.66, 1046.5];
  let step = 0;
  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[step % notes.length], now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 1.25);
    step++;
  }, 520);
}

function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

titleScreen.onclick = () => {
  forceLandscape();
  startMusic();
  titleScreen.classList.add('hidden');
  status.textContent = '';
  menu.classList.add('open');
};

document.getElementById('startBtn').onclick = () => {
  forceLandscape();
  stopMusic();
  if (window.AfterimageWard) {
    menu.classList.remove('open');
    window.AfterimageWard.start();
  } else {
    status.textContent = 'WARD.JS NOT LOADED YET';
  }
};

document.getElementById('saveBtn').onclick = () => {
  const d = new Date();
  const t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  localStorage.setItem('afterimage_save', t);
  status.textContent = 'SAVED AT ' + t + ' ♪';
};

document.getElementById('cosmeticsBtn').onclick = () => {
  status.textContent = 'EQUIPPED: TENSHI WARD (DEFAULT)';
};

document.getElementById('exitBtn').onclick = () => {
  stopMusic();
  menu.classList.remove('open');
  titleScreen.classList.remove('hidden');
};
