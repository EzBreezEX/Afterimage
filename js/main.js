(function loadBubbleFont() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = ['https://fonts', '.googleapis', '.com/css2?family=Fredoka:wght@600;700&display=swap'].join('');
  document.head.appendChild(link);
})();

const titleScreen = document.getElementById('title-screen');
const menu = document.getElementById('menu');
const status = document.getElementById('status');

let audioCtx = null;
let musicTimer = null;

function forceLandscapeFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) {
    el.requestFullscreen().catch(() => {});
  }
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}

function startMusic() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!audioCtx || musicTimer) return;

  const melody = [
    659.25, 783.99, 1046.50, 987.77,
    783.99, 880.00, 1174.66, 1046.50,
    587.33, 698.46, 880.00, 783.99,
    659.25, 783.99, 987.77, 1046.50
  ];
  let step = 0;

  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const freq = melody[step % melody.length];

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    const shimmer = audioCtx.createOscillator();
    const shimmerGain = audioCtx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, now);

    shimmerGain.gain.setValueAtTime(0.001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 1.4);
    shimmer.start(now);
    shimmer.stop(now + 0.65);

    step++;
  }, 520);
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

titleScreen.onclick = () => {
  forceLandscapeFullscreen();
  startMusic();
  titleScreen.classList.add('hidden');
  status.textContent = '';
  menu.classList.add('open');
};

document.getElementById('startBtn').onclick = () => {
  forceLandscapeFullscreen();
  stopMusic();
  menu.classList.remove('open');
  if (window.AfterimageWard) {
    window.AfterimageWard.start();
  } else {
    status.textContent = 'WARD SCRIPT MISSING';
    menu.classList.add('open');
  }
};

document.getElementById('saveBtn').onclick = () => {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const t = h + ':' + m;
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
