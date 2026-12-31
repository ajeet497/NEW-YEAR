
'use strict';

// ======================================================
// 1. BASIC SETUP
// ======================================================

const $ = id => document.getElementById(id);

const canvas = $('sky');

if (!canvas) {
  throw new Error('Canvas element #sky was not found in index.html');
}

const ctx = canvas.getContext('2d');

if (!ctx) {
  throw new Error('Unable to initialise the canvas.');
}

const scene = $('scene');
const match = $('match');

const date = new Date();

const year = date.getMonth() === 11
  ? date.getFullYear() + 1
  : date.getFullYear();

const calm = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

let lit = false;
let drag = false;
let parts = [];
let rocket = null;
let timers = [];
let audioContext = null;
let gift = false;
let made = '';


// ======================================================
// 2. AUDIO ELEMENTS
// ======================================================

const partyMusic = $('partyMusic');
const crowdCheering = $('crowdCheering');
const childGreeting = $('childGreeting');

let musicPlaying = false;
let musicStartPending = false;
let celebrationAudioStarted = false;


// ======================================================
// 3. CANVAS SIZE
// ======================================================

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

resizeCanvas();

window.addEventListener('resize', resizeCanvas);

const later = (callback, delay) => {
  const timer = setTimeout(callback, delay);
  timers.push(timer);
  return timer;
};


// ======================================================
// 4. SVG HELPERS
// ======================================================

function moveMatch(x, y, rotation = 0) {
  match.setAttribute(
    'transform',
    `translate(${x} ${y}) rotate(${rotation})`
  );
}

function toSvg(event) {
  const matrix = scene.getScreenCTM();

  if (!matrix) {
    return { x: 0, y: 0 };
  }

  const point = new DOMPoint(
    event.clientX,
    event.clientY
  );

  return point.matrixTransform(matrix.inverse());
}


// ======================================================
// 5. FORM VALIDATION
// ======================================================

function ready() {
  const name = $('name');

  if (name.value.trim()) {
    return true;
  }

  $('hint').textContent = 'Type your friend’s name first.';
  name.focus();

  return false;
}


// ======================================================
// 6. AUDIO CONTEXT AND SOUND EFFECTS
// ======================================================

function wakeAudioContext() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(error => {
        console.warn('Audio context could not resume:', error);
      });
    }
  } catch (error) {
    console.warn('Audio context error:', error);
  }
}

function noise(at, length, volume, frequency, type) {
  if (!audioContext) return;

  const sampleCount = Math.floor(
    audioContext.sampleRate * length
  );

  const buffer = audioContext.createBuffer(
    1,
    sampleCount,
    audioContext.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < sampleCount; i++) {
    data[i] =
      (Math.random() * 2 - 1) *
      Math.pow(1 - i / sampleCount, 3);
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  source.buffer = buffer;
  filter.type = type;
  filter.frequency.value = frequency;
  gain.gain.value = volume;

  source.connect(filter)
    .connect(gain)
    .connect(audioContext.destination);

  source.start(audioContext.currentTime + at);
}

function tone(from, to, length, volume) {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  const now = audioContext.currentTime;

  oscillator.frequency.setValueAtTime(from, now);

  oscillator.frequency.exponentialRampToValueAtTime(
    to,
    now + length
  );

  gain.gain.setValueAtTime(volume, now);

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + length
  );

  oscillator.connect(gain)
    .connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + length);
}

function boom() {
  if (!audioContext) return;

  noise(0, 0.08, 0.9, 1500, 'highpass');
  noise(0, 1.2, 0.9, 500, 'lowpass');

  tone(130, 35, 0.6, 0.8);

  for (let i = 0; i < 35; i++) {
    noise(
      0.25 + Math.random() * 1.1,
      0.03,
      0.1 + Math.random() * 0.3,
      2500,
      'highpass'
    );
  }
}


// ======================================================
// 7. BACKGROUND PARTY MUSIC
// ======================================================

function startMusic() {
  if (!partyMusic) {
    console.warn('Party music element not found.');
    return;
  }

  // Do not restart music if it is already playing.
  if (!partyMusic.paused) {
    musicPlaying = true;
    return;
  }

  // Prevent duplicate simultaneous playback requests.
  if (musicStartPending) return;

  partyMusic.volume = 0.5;

  musicStartPending = true;

  let playback;

  try {
    // Important: call play directly during user interaction.
    playback = partyMusic.play();
  } catch (error) {
    musicStartPending = false;
    musicPlaying = false;

    console.error('Party music error:', error);
    return;
  }

  if (!playback || typeof playback.then !== 'function') {
    musicStartPending = false;
    return;
  }

  playback
    .then(() => {
      musicPlaying = true;
      musicStartPending = false;

      console.log('Party music started successfully!');

      removeMusicUnlockListeners();
    })
    .catch(error => {
      musicPlaying = false;
      musicStartPending = false;

      console.error(
        'Party music playback failed:',
        error
      );

      // Keep listeners active so another user interaction
      // can retry playback.
    });
}

function stopMusic() {
  musicPlaying = false;
  musicStartPending = false;

  [
    partyMusic,
    crowdCheering,
    childGreeting
  ].forEach(player => {
    if (player) player.pause();
  });
}


// ======================================================
// 8. MOBILE AUDIO UNLOCK
// ======================================================

function unlockCelebrationAudio() {
  startMusic();
}

function removeMusicUnlockListeners() {
  window.removeEventListener(
    'pointerdown',
    unlockCelebrationAudio
  );

  window.removeEventListener(
    'touchend',
    unlockCelebrationAudio
  );

  window.removeEventListener(
    'keydown',
    unlockCelebrationAudio
  );

  window.removeEventListener(
    'click',
    unlockCelebrationAudio
  );
}

// Try again after genuine user interaction.
window.addEventListener(
  'pointerdown',
  unlockCelebrationAudio
);

window.addEventListener(
  'touchend',
  unlockCelebrationAudio
);

window.addEventListener(
  'keydown',
  unlockCelebrationAudio
);

window.addEventListener(
  'click',
  unlockCelebrationAudio
);


// Keep track of the actual music state.
if (partyMusic) {
  partyMusic.addEventListener('play', () => {
    musicPlaying = true;
  });

  partyMusic.addEventListener('pause', () => {
    musicPlaying = false;
  });

  partyMusic.addEventListener('error', () => {
    console.error(
      'Party music file could not load:',
      partyMusic.currentSrc
    );
  });
}


// ======================================================
// 9. CELEBRATION AUDIO
// ======================================================

function playAudioFromStart(player, volume = 1) {
  if (!player) return;

  try {
    player.pause();
    player.currentTime = 0;
    player.volume = volume;

    const playback = player.play();

    if (playback && typeof playback.catch === 'function') {
      playback.catch(error => {
        console.warn(
          'Celebration audio playback failed:',
          error
        );
      });
    }
  } catch (error) {
    console.warn('Audio playback error:', error);
  }
}

function playCelebrationAudio() {
  if (celebrationAudioStarted) return;

  celebrationAudioStarted = true;

  playAudioFromStart(crowdCheering, 0.9);
  playAudioFromStart(childGreeting, 1);
}


// ======================================================
// 10. LIGHT THE MATCH
// ======================================================

function light() {
  if (lit || !ready()) return;

  // Start music while the visitor is interacting.
  startMusic();

  lit = true;
  drag = false;

  $('form').hidden = true;
  $('forward').style.display = 'none';

  wakeAudioContext();

  if (audioContext) {
    noise(0, 1.4, 0.15, 4000, 'highpass');
  }

  moveMatch(202, 160, 35);

  $('flame').removeAttribute('hidden');
  $('spark').removeAttribute('hidden');

  const start = performance.now();
  const fuse = $('fuse');

  function burn(time) {
    if (!lit) return;

    const progress = Math.min(
      (time - start) / 1400,
      1
    );

    const point = fuse.getPointAtLength(
      fuse.getTotalLength() * (1 - progress)
    );

    fuse.style.strokeDasharray = `${1 - progress} 1`;

    $('spark').setAttribute('cx', point.x);
    $('spark').setAttribute('cy', point.y);

    $('spark').setAttribute(
      'r',
      4 + Math.random() * 4
    );

    if (progress < 1) {
      requestAnimationFrame(burn);
    } else {
      launchRocket();
    }
  }

  requestAnimationFrame(burn);
}


// ======================================================
// 11. ROCKET LAUNCH
// ======================================================

function launchRocket() {
  const rect = $('rocket').getBoundingClientRect();

  rocket = {
    x: rect.left + rect.width / 2,
    y: rect.top,
    velocity: 4
  };

  $('rocket').style.visibility = 'hidden';

  if (audioContext) {
    tone(500, 1900, 0.9, 0.12);
  }

  $('spark').setAttribute('hidden', '');
  $('flame').setAttribute('hidden', '');
}


// ======================================================
// 12. FIREWORKS
// ======================================================

function burst(px, py) {
  const hue = Math.random() * 360;

  const particleCount = calm ? 30 : 110;

  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.sqrt(Math.random()) * 6;

    parts.push({
      x: px,
      y: py,

      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,

      life: 1,

      color: `hsl(${hue + Math.random() * 40}, 100%, 65%)`
    });
  }

  boom();
}

function celebrate() {
  const px = rocket.x;
  const py = rocket.y;

  rocket = null;

  burst(px, py);

  playCelebrationAudio();

  for (let i = 1; i < (calm ? 3 : 9); i++) {
    later(() => {
      burst(
        canvas.width * (0.15 + Math.random() * 0.7),
        canvas.height * (0.1 + Math.random() * 0.4)
      );
    }, i * 550);
  }

  later(() => {
    $('title').textContent =
      `Happy New Year ${year}, ${$('name').value.trim()}!`;

    $('text').textContent =
      $('wish').value.trim() ||
      'May your year be full of good health, joy and success.';

    $('msg').style.display = 'block';
  }, 600);
}


// ======================================================
// 13. ANIMATION LOOP
// ======================================================

function draw() {
  ctx.clearRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  if (rocket) {
    rocket.velocity += 0.25;
    rocket.y -= rocket.velocity;

    // Rocket exhaust trail.
    const trail = ctx.createLinearGradient(
      rocket.x,
      rocket.y + 8,
      rocket.x,
      rocket.y + 92
    );

    trail.addColorStop(
      0,
      'rgba(255,238,166,.95)'
    );

    trail.addColorStop(
      0.28,
      'rgba(255,174,65,.58)'
    );

    trail.addColorStop(
      1,
      'rgba(255,105,55,0)'
    );

    ctx.fillStyle = trail;

    ctx.beginPath();

    ctx.moveTo(rocket.x - 5, rocket.y + 12);
    ctx.lineTo(rocket.x + 5, rocket.y + 12);
    ctx.lineTo(rocket.x + 16, rocket.y + 92);
    ctx.lineTo(rocket.x - 16, rocket.y + 92);

    ctx.closePath();
    ctx.fill();

    // Rocket body.
    ctx.save();

    ctx.translate(rocket.x, rocket.y);

    ctx.shadowColor = '#ffbd55';
    ctx.shadowBlur = 20;

    ctx.fillStyle = '#e83f59';

    ctx.beginPath();

    ctx.moveTo(0, -25);
    ctx.quadraticCurveTo(13, -12, 11, 10);

    ctx.lineTo(11, 22);
    ctx.lineTo(-11, 22);
    ctx.lineTo(-11, 10);

    ctx.quadraticCurveTo(-13, -12, 0, -25);

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffd36b';

    ctx.fillRect(-10, -2, 20, 6);
    ctx.fillRect(-10, 10, 20, 5);

    ctx.fillStyle = '#39c4c1';

    ctx.beginPath();
    ctx.moveTo(-9, 14);
    ctx.lineTo(-19, 28);
    ctx.lineTo(-9, 24);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(9, 14);
    ctx.lineTo(19, 28);
    ctx.lineTo(9, 24);
    ctx.fill();

    ctx.fillStyle = '#9ee8ff';

    ctx.beginPath();

    ctx.arc(
      0,
      -9,
      4,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();

    // Rocket embers.
    for (let i = 0; i < 3; i++) {
      parts.push({
        x: rocket.x + (Math.random() - 0.5) * 9,
        y: rocket.y + 27,

        vx: (Math.random() - 0.5) * 1.8,
        vy: 2 + Math.random() * 2,

        life: 0.65,

        color: Math.random() > 0.5
          ? '#ffc43d'
          : '#ff8054'
      });
    }

    if (rocket.y < canvas.height * 0.22) {
      celebrate();
    }
  }

  // Update firework particles.
  parts = parts.filter(particle => particle.life > 0);

  for (const particle of parts) {
    particle.x += particle.vx;
    particle.y += particle.vy;

    particle.vy += 0.05;
    particle.vx *= 0.98;

    particle.life -= 0.012;

    ctx.globalAlpha = Math.max(particle.life, 0);
    ctx.fillStyle = particle.color;

    ctx.beginPath();

    ctx.arc(
      particle.x,
      particle.y,
      2.5,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.globalAlpha = 1;

  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);


// ======================================================
// 14. MATCH INTERACTIONS
// ======================================================

$('form').onsubmit = event => {
  event.preventDefault();
  light();
};

match.onpointerdown = event => {
  if (!lit) {
    startMusic();
    wakeAudioContext();

    drag = true;

    match.setPointerCapture(event.pointerId);
  }
};

match.onpointermove = event => {
  if (!drag) return;

  const point = toSvg(event);

  moveMatch(point.x, point.y, 20);

  if (
    Math.hypot(
      point.x - 202,
      point.y - 158
    ) < 24
  ) {
    light();

    if (!lit) {
      drag = false;
      moveMatch(262, 244, 70);
    }
  }
};

match.onpointerup = match.onpointercancel = () => {
  if (drag) {
    drag = false;
    moveMatch(262, 244, 70);
  }
};

$('box').onclick = light;

$('box').onkeydown = event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    light();
  }
};


// ======================================================
// 15. PERSONAL GREETING LINKS
// ======================================================

const hex = string => {
  return [...new TextEncoder().encode(string)]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
};

const unhex = string => {
  return new TextDecoder().decode(
    new Uint8Array(
      (string.match(/../g) || [])
        .map(value => parseInt(value, 16))
    )
  );
};

function makeUrl(name, wish) {
  const hash =
    `#w-${hex(name.trim())}-${hex(wish.trim())}`;

  return location.href.split('#')[0] + hash;
}


// ======================================================
// 16. COPY LINK
// ======================================================

async function copyText(inputId, hintId) {
  const field = $(inputId);
  const target = $(hintId);

  if (!field || !target) return;

  field.focus();
  field.select();

  field.setSelectionRange(
    0,
    field.value.length
  );

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(field.value);

      target.textContent =
        '✓ Link copied! Send it to your friend.';
    } else {
      target.textContent =
        'Link selected. Copy it and send it to your friend.';
    }
  } catch (error) {
    console.warn('Clipboard copy failed:', error);

    target.textContent =
      'Link selected. Copy it and send it to your friend.';
  }
}

$('make').onclick = () => {
  if (!ready()) return;

  $('link').value = makeUrl(
    $('name').value,
    $('wish').value
  );

  $('link').hidden = false;
  $('copyLink').hidden = false;

  $('hint').textContent =
    location.protocol === 'file:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
      ? 'Link created for preview. Publish this page online before sharing it.'
      : 'Your friend’s personal link is ready. Copy it and send it!';
};

$('copyLink').onclick = () => {
  copyText('link', 'hint');
};


// ======================================================
// 17. LOAD PERSONAL GREETING
// ======================================================

function load() {
  const message = location.hash.match(
    /^#w-([0-9a-f]+)-([0-9a-f]*)$/i
  );

  if (!message || lit || location.hash === made) {
    return;
  }

  gift = true;

  $('name').value = unhex(message[1]);
  $('wish').value = unhex(message[2]);

  $('name').hidden = true;
  $('wish').hidden = true;
  $('make').hidden = true;
  $('link').hidden = true;
  $('copyLink').hidden = true;

  $('form').querySelector('h1').textContent =
    `A New Year rocket for you, ${$('name').value}!`;

  $('introText').textContent =
    `Please light the rocket, ${$('name').value}, to see your surprise!`;

  $('launchButton').hidden = true;

  $('hint').textContent =
    '🚀 रॉकेट जलाने के लिए नीचे दिए गए माचिस के डिब्बे को छुएँ। ✨';
}

window.addEventListener('hashchange', load);

load();


// ======================================================
// 18. PLAY AGAIN
// ======================================================

$('again').onclick = () => {
  timers.forEach(clearTimeout);
  timers = [];

  parts = [];

  lit = false;
  rocket = null;
  drag = false;

  celebrationAudioStarted = false;

  $('msg').style.display = 'none';
  $('forward').style.display = 'none';

  $('rocket').style.visibility = '';

  $('fuse').style.strokeDasharray = '1';

  $('spark').setAttribute('hidden', '');
  $('flame').setAttribute('hidden', '');

  moveMatch(262, 244, 70);

  if (gift) {
    $('name').value = '';
    $('wish').value = '';

    $('name').hidden = false;
    $('wish').hidden = false;

    $('make').hidden = false;

    $('link').hidden = true;
    $('copyLink').hidden = true;

    $('form').hidden = false;

    $('form').querySelector('h1').textContent =
      'Light up their 2027';

    $('introText').textContent =
      'A little spark, a big wish, and a celebration made just for someone special.';

    $('launchButton').hidden = false;

    $('hint').textContent =
      'Enter another friend’s name to make a new greeting.';

    gift = false;

    history.replaceState(
      null,
      '',
      location.href.split('#')[0]
    );

  } else {
    $('name').value = '';
    $('wish').value = '';

    $('form').hidden = false;

    $('link').hidden = true;
    $('copyLink').hidden = true;

    $('hint').textContent =
      'Enter your friend’s name, then create a personal link.';

    $('name').focus();
  }
};


// ======================================================
// 19. FORWARD GREETING
// ======================================================

$('showForward').onclick = () => {
  $('forward').style.display = 'grid';
  $('nextName').focus();
};

$('closeForward').onclick = () => {
  $('forward').style.display = 'none';
};

$('createForward').onclick = () => {
  const name = $('nextName').value.trim();

  if (!name) {
    $('nextName').focus();

    $('nextName').placeholder =
      'Please enter a friend’s name';

    return;
  }

  $('forwardLink').value = makeUrl(
    name,
    $('nextWish').value
  );

  $('forwardLink').hidden = false;
  $('copyForward').hidden = false;

  $('forwardHint').textContent =
    'Your next friend’s greeting link is ready.';
};

$('copyForward').onclick = () => {
  copyText('forwardLink', 'forwardHint');
};


// ======================================================
// 20. CITY SKYLINE
// ======================================================

let city = '';

for (let i = 0, px = -400; px < 760; i++) {
  const width = 34 + (i * 17) % 23;
  const height = 60 + (i * 53) % 110;

  const y = 292 - height;

  city += `
    <rect
      x="${px}"
      y="${y}"
      width="${width}"
      height="${height}"
      fill="${i % 2 ? '#252c66' : '#303878'}"
    />
  `;

  for (let wy = y + 9; wy < 280; wy += 17) {
    for (let wx = px + 6; wx < px + width - 8; wx += 12) {
      if ((wx * 7 + wy * 3 + i) % 5 < 2) {
        city += `
          <rect
            x="${wx}"
            y="${wy}"
            width="5"
            height="8"
            fill="#ffd97a"
          />
        `;
      }
    }
  }

  px += width + 3;
}

scene.insertAdjacentHTML('afterbegin', city);
