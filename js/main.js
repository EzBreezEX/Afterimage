const titleScreen = document.getElementById('title-screen');
const menu = document.getElementById('menu');
const status = document.getElementById('status');

let audioCtx = null;
let musicTimer = null;

// Try native landscape screen lock when supported on Android Chrome
function requestLandscape() {
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}

// Sweet, dreamy Tenshi-Kawaii celesta/music-box melody (major 7th & twinkling arpeggios)
function startMusic() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!audioCtx || musicTimer) return;

  // Bright, airy pastel chord progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
  const melody = [
    659.25, 783.99, 1046.50, 987.77, // E5 G5 C6 B5
    783.99, 880.00, 1174.66, 1046.50, // G5 A5 D6 C6
    587.33, 698.46, 880.00, 783.99,  // D5 F5 A5 G5
    659.25, 783.99, 987.77, 1046.50  // E5 G5 B5 C6
  ];
  let step = 0;

  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const freq = melody[step % melody.length];

    // Main bell tone
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    // Soft octave shimmer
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
  requestLandscape();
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

requestLandscape();

