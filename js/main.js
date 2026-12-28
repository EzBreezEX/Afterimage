const titleScreen = document.getElementById('title-screen');
const menu = document.getElementById('menu');
const status = document.getElementById('status');

let audioCtx = null;
let musicTimer = null;

function startMusic() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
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

// Tap anywhere on the full-screen title card to open the flannel star menu
titleScreen.onclick = () => {
  startMusic();
  titleScreen.classList.add('hidden');
  status.textContent = '';
  menu.classList.add('open');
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
  stopMusic();
  menu.classList.remove('open');
  titleScreen.classList.remove('hidden');
};
