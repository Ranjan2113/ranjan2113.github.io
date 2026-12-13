const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mark = document.querySelector('.mark');
const canvas = document.querySelector('canvas');
const ink = canvas.getContext('2d');
const lines = document.querySelectorAll('h1 span');
const scrollButton = document.querySelector('#scroll');
const direction = document.querySelector('#direction');
const replay = document.querySelector('#replay');
const skipIntro = document.querySelector('#skip-intro');
const clamp = value => Math.max(0, Math.min(value, 1));
const { width, height } = canvas;
const projects = document.querySelector('.projects');
const cards = [...document.querySelectorAll('.project')];
const deck = document.querySelector('.deck');
const copy = document.querySelector('.copy');
const repository = document.querySelector('#repository');
const study = document.querySelector('dialog');
const articles = [...study.querySelectorAll('article')];
const linkedStudy = () => articles.find(article => article.dataset.study === location.hash.slice(1));
const linkedProject = () => cards.findIndex(card => card.dataset.study === location.hash.slice(1));
const sortFiles = document.querySelector('#sort-files');
const summary = document.querySelector('#summary');
const files = document.querySelector('#files');
const originalFiles = [...files.children];
const originalSummary = summary.textContent;
const images = [...deck.querySelectorAll('img')];
const firstProject = cards.findIndex(card => card.dataset.repo === 'Telegram-media-downloader');
let selected = firstProject;
let flight = 0;

function selectProject(index) {
  selected = (index + cards.length) % cards.length;
  cards.forEach((card, i) => {
    const half = Math.floor(cards.length / 2);
    const side = (i - selected + cards.length + half) % cards.length - half;
    card.inert = !reduced.matches && Math.abs(side) > 1;
    card.tabIndex = reduced.matches || i === selected ? 0 : -1;
    card.style.setProperty('--side', side);
    card.setAttribute('aria-pressed', String(i === selected));
  });
  const current = cards[selected];
  repository.href = '#' + current.dataset.study;
  repository.textContent = 'View case study ↗';
  repository.setAttribute('aria-label', 'View ' + current.querySelector('b').textContent + ' case study');
}

cards.forEach((card, index) => {
  card.addEventListener('click', () => {
    if (index === selected || reduced.matches) {
      selectProject(index);
      location.assign(repository.href);
    } else selectProject(index);
  });
});
document.querySelector('#prev').addEventListener('click', () => selectProject(selected - 1));
document.querySelector('#next').addEventListener('click', () => selectProject(selected + 1));
// Leave vertical scrolling and pinch zoom to the browser.
let swipeStart;
deck.addEventListener('touchstart', event => {
  swipeStart = !reduced.matches && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
deck.addEventListener('touchcancel', () => { swipeStart = null; });
deck.addEventListener('touchend', event => {
  if (!swipeStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - swipeStart.clientX;
  const dy = end.clientY - swipeStart.clientY;
  swipeStart = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
  event.preventDefault();
  selectProject(selected + (dx < 0 ? 1 : -1));
}, { passive: false });
projects.addEventListener('keydown', event => {
  if (reduced.matches) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  selectProject(selected + (event.key === 'ArrowLeft' ? -1 : 1));
  cards[selected].focus({ preventScroll: true });
});
selectProject(firstProject);

function resetBatch() {
  files.replaceChildren(...originalFiles);
  sortFiles.textContent = 'Sort files ↓';
  summary.textContent = originalSummary;
}

sortFiles.addEventListener('click', () => {
  if (!files.contains(originalFiles[0])) {
    resetBatch();
    return;
  }
  const folders = new Map();
  for (const row of originalFiles) {
    const [name, source] = row.children;
    const [client, date] = source.textContent.split(' · ');
    const [month, year] = date.split(' ');
    const folder = [client, year, month].join('/');
    if (!folders.has(folder)) folders.set(folder, new Set());
    folders.get(folder).add(name.textContent);
  }
  files.replaceChildren();
  let saved = 0;
  for (const [folder, names] of folders) {
    const row = document.createElement('li');
    const path = document.createElement('span');
    const list = document.createElement('span');
    path.textContent = folder;
    list.textContent = [...names].join(', ');
    row.append(path, list);
    files.append(row);
    if (!reduced.matches) {
      row.animate([{ opacity: 0, translate: '0 -12px' }, { opacity: 1, translate: '0 0' }],
        { duration: 350, delay: saved * 90, fill: 'backwards' });
    }
    saved += names.size;
  }
  summary.textContent = saved + ' files saved · ' + (originalFiles.length - saved) + ' duplicate skipped';
  sortFiles.textContent = 'Reset ↻';
});

const threshold = document.querySelector('#threshold');
const scores = [12, 26, 38, 45, 64, 89];
const bars = scores.map(score => {
  const bar = document.createElement('span');
  bar.style.height = score + '%';
  document.querySelector('.scores').append(bar);
  return bar;
});
function updateScores() {
  const cutoff = threshold.valueAsNumber;
  bars.forEach((bar, index) => bar.classList.toggle('flag', scores[index] >= cutoff));
  const count = scores.filter(score => score >= cutoff).length;
  document.querySelector('#flagged').textContent = cutoff + '% threshold · ' + count + ' of 6 flagged';
}
threshold.addEventListener('input', updateScores);

function choose(button) {
  for (const sibling of button.parentElement.children) {
    sibling.setAttribute('aria-pressed', String(sibling === button));
  }
  const { sales, decision, source } = button.dataset;
  if (button.dataset.example) {
    button.closest('.sample').querySelector('output').textContent = button.dataset.example;
  } else if (sales) {
    document.querySelector('#sales-meter').value = Number(sales);
    document.querySelector('#sales').textContent = button.textContent + ' · $' + sales + 'K in sales';
  } else if (decision) {
    document.querySelector('#feedback').textContent = decision === 'reject'
      ? 'Correct. “By Friday” keeps the deadline and simplifies the wording.'
      : 'This changes the deadline to Monday. Try “by Friday” instead.';
  } else {
    study.querySelectorAll('.match').forEach(span => span.classList.remove('match'));
    const passage = source ? document.getElementById(source) : null;
    passage?.classList.add('match');
    document.querySelector('#answer').textContent = passage
      ? 'Answer · ' + passage.textContent
      : 'The FAQ does not cover refunds.';
  }
}
study.querySelectorAll('.choices button').forEach(button => {
  button.addEventListener('click', () => choose(button));
});

const saved = document.querySelector('#saved');
function updateSavings() {
  const amount = saved.valueAsNumber;
  const remaining = Number(saved.max) - amount;
  document.querySelector('#remaining').textContent =
    '₹' + amount.toLocaleString('en-IN') + ' saved · ₹' + remaining.toLocaleString('en-IN') + ' remaining';
}
saved.addEventListener('input', updateSavings);

function syncStudy() {
  const active = linkedStudy();
  if (!active) {
    study.close();
    return;
  }
  const index = linkedProject();
  if (index >= 0) selectProject(index);
  const card = cards[index];
  for (const article of articles) {
    article.hidden = article !== active;
    if (!article.hidden) document.querySelector('#category').textContent = article.dataset.category;
  }
  document.querySelector('#case-title').textContent = active.dataset.title || card.querySelector('b').textContent;
  document.querySelector('#source-link').href = 'https://github.com/Ranjan2113/' + (active.dataset.repo || card.dataset.repo);
  const firstExample = active.querySelector('[data-example]');
  if (firstExample) choose(firstExample);
  saved.value = saved.defaultValue;
  updateSavings();
  resetBatch();
  threshold.value = threshold.defaultValue;
  updateScores();
  choose(study.querySelector('[data-sales="472.13"]'));
  choose(study.querySelector('[data-source="hours"]'));
  study.querySelectorAll('[data-decision]').forEach(button => button.removeAttribute('aria-pressed'));
  document.querySelector('#feedback').textContent = '';
  if (!study.open) study.showModal();
  study.scrollTop = 0;
}

function closeStudy() {
  if (new URLSearchParams(location.search).get('from') === 'archive' || linkedProject() < 0) {
    location.replace('explore.html' + location.hash);
    return;
  }
  history.replaceState(null, '', location.pathname + location.search);
  study.close();
  if (!reduced.matches) {
    window.scrollTo(0, root.scrollHeight);
    updateScroll();
  }
  cards[selected].focus({ preventScroll: true });
}

document.querySelector('#close-study').addEventListener('click', closeStudy);
study.addEventListener('cancel', event => {
  event.preventDefault();
  closeStudy();
});
window.addEventListener('hashchange', syncStudy);

// The mosaic uses a bold silhouette so the small tiles stay legible.
ink.fillStyle = '#f3efe7';
ink.font = 'bold 979px Arial';
ink.letterSpacing = '-63px';
ink.textAlign = 'center';
ink.textBaseline = 'middle';
ink.fillText('RJ', width / 2 - 31, height / 2 + 30);
const mask = ink.getImageData(0, 0, width, height).data;

let seed = 2113;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}

const palette = ['#f3efe7', '#ff6940', '#f3efe7', '#f39a71', '#b4cde4',
  '#8fb5f1', '#c7c5ce', '#7cc5b3', '#f3efe7', '#ff6940'];
const tiles = [];
for (let y = 12; y < height; y += 24) {
  for (let x = 12; x < width; x += 24) {
    const inside = mask[4 * (y * width + x) + 3] > 128;
    if (!inside && random() > .13) continue;
    tiles.push({
      x, y, inside,
      size: inside ? 14 + random() * 8 : 2 + random() * 6,
      color: palette[Math.floor(random() * palette.length)],
      opacity: inside ? .55 + random() * .45 : .15 + random() * .42,
      pattern: Math.floor(random() * 5),
      phase: random() * 6.28,
      depth: .35 + random() * 1.55
    });
  }
}
tiles.sort((a, b) => a.depth - b.depth);

const pointer = { x: -500, y: -500 };
let progress = 0;
let frame = 0;
let started = 0;
let offsetX = 0;
let offsetY = 0;
let introActive = false;

function paint(sweep) {
  ink.resetTransform();
  ink.clearRect(0, 0, canvas.width, canvas.height);
  if (flight > 0) {
    ink.translate(canvas.width / 2, canvas.height / 2);
    ink.scale(.5, .5);
    ink.translate(-width / 2, -height / 2);
  }
  for (const tile of tiles) {
    const { x, y, size, inside } = tile;
    if (x > sweep) continue;
    const distance = Math.hypot(x - pointer.x, y - pointer.y);
    const hover = flight ? 0 : clamp(1 - distance / 235);
    const glow = clamp(1 - (sweep - x) / 160);
    // Project each tile from its own depth as the camera moves through RJ.
    const z = 1 - flight * tile.depth;
    if (z < .08) continue;
    const scatter = (inside ? 0 : progress * 68) + flight * 440;
    const left = width / 2 + (x - width / 2 - size / 2 + Math.cos(tile.phase) * scatter) / z
      + (x - pointer.x) * hover * .32;
    const top = height / 2 + (y - height / 2 - size / 2 + Math.sin(tile.phase) * scatter) / z
      + (y - pointer.y) * hover * .32;
    const side = size / z;
    if (flight && (left + side < -width / 2 || top + side < -height / 2 ||
        left > width * 1.5 || top > height * 1.5)) continue;
    ink.globalAlpha = Math.min(1, tile.opacity + glow + hover);
    ink.fillStyle = hover > .38 || glow > .18 ? '#ff6940' : tile.color;
    const image = images[Math.floor(tile.phase * images.length / (2 * Math.PI))];
    if (inside && tile.pattern < 2 && image.naturalWidth && !hover && !glow) {
      ink.drawImage(image, left, top, side, side);
      continue;
    }
    ink.fillRect(left, top, side, side);
    if (!inside) continue;

    // Small document, chart and workflow motifs echo the featured projects.
    ink.fillStyle = '#101012aa';
    if (tile.pattern === 0) {
      ink.fillRect(left + 3, top + 4, size - 6, 2);
      ink.fillRect(left + 3, top + 8, size / 2, 2);
    } else if (tile.pattern === 1) {
      for (let i = 0; i < 3; i++) {
        const bar = 4 + i * 3;
        ink.fillRect(left + 3 + i * 4, top + size - bar - 2, 2, bar);
      }
    } else if (tile.pattern === 2) {
      ink.fillRect(left + 3, top + size / 2, size - 6, 1);
      ink.fillRect(left + 2, top + size / 2 - 2, 4, 4);
      ink.fillRect(left + size - 6, top + size / 2 - 2, 4, 4);
    }
  }
  ink.globalAlpha = 1;
}

function render(time) {
  frame = 0;
  const duration = 1100;
  const fraction = introActive ? clamp((time - started) / duration) : 1;
  const eased = 1 - (1 - fraction) ** 3;
  mark.style.transform = `translate(${offsetX * (1 - eased + flight)}px, ${offsetY * (1 - eased + flight)}px)`;
  paint((width + 180) * eased);
  if (fraction < 1) requestDraw();
  else introActive = false;
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(render);
}

function updateScroll() {
  if (root.classList.contains('opening')) return;
  const range = root.scrollHeight - innerHeight;
  progress = range > 0 && !reduced.matches ? clamp(scrollY / range) : 0;
  const nextFlight = clamp((progress - .36) / .64);
  if (Boolean(nextFlight) !== Boolean(flight)) {
    canvas.style.transform = nextFlight ? 'scale(2)' : '';
    canvas.style.pointerEvents = nextFlight ? 'none' : '';
  }
  flight = nextFlight;
  const focus = reduced.matches ? 1 : clamp((flight - .38) / .57);
  copy.style.opacity = 1 - clamp(flight * 3);
  copy.style.translate = -flight * 40 + '% 0';
  canvas.style.opacity = 1 - flight ** 2 * .88;
  projects.classList.toggle('show', focus > 0);
  projects.inert = focus < .8;
  projects.style.opacity = focus;
  deck.style.transform = focus === 1 ? 'none' :
    `translateZ(${-1800 * (1 - focus)}px) rotateX(${(1 - focus) * 25}deg)`;
  lines.forEach((line, index) => {
    const position = clamp(1.22 + progress * 5.5 - index);
    line.style.setProperty('--edge', (position * 130 - 15) + '%');
  });
  const up = progress > .98;
  scrollButton.classList.toggle('up', up);
  const label = up ? 'Back to top' : 'Scroll to explore';
  if (direction.textContent !== label) direction.textContent = label;
  if (up && focusAfterScroll) {
    focusAfterScroll = false;
    if (document.activeElement === scrollButton) cards[selected].focus({ preventScroll: true });
  }
  requestDraw();
}

const signature = document.querySelector('.signature');
const strokes = signature.querySelectorAll('path');
const strokeDurations = [310, 640, 210, 570];
let loading;

function writeInitials() {
  const start = performance.now();
  function drawStroke(time) {
    let elapsed = time - start;
    for (const [index, stroke] of strokes.entries()) {
      const duration = strokeDurations[index];
      const t = clamp(elapsed / duration);
      const drawn = t * t * (3 - 2 * t);
      stroke.style.strokeDashoffset = 1 - drawn;
      stroke.style.visibility = drawn ? 'visible' : 'hidden';
      elapsed -= duration + 60;
    }
    if (elapsed < 260) loading = requestAnimationFrame(drawStroke);
    else reveal();
  }
  drawStroke(start);
}

function reveal(skip = false) {
  const returnFocus = document.activeElement === skipIntro;
  root.classList.remove('opening');
  if (!skip && !reduced.matches && !linkedStudy()) {
    signature.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in' });
    const box = mark.getBoundingClientRect();
    offsetX = (innerWidth - box.width) / 2 - box.left;
    offsetY = (innerHeight - box.height) / 2 - box.top;
    document.querySelectorAll('header, footer, .copy').forEach((element, i) => {
      element.animate([{ opacity: 0, transform: 'translateY(24px)' },
        { opacity: 1, transform: 'translateY(0)' }],
        { duration: 630, delay: 130 + i * 80, fill: 'backwards', easing: 'ease-out' });
    });
    started = performance.now();
    introActive = true;
  }
  root.classList.add('ready');
  updateScroll();
  if (returnFocus) document.querySelector('header a').focus({ preventScroll: true });
}

function play() {
  cancelAnimationFrame(loading);
  cancelAnimationFrame(frame);
  frame = 0;
  introActive = false;
  offsetX = offsetY = 0;
  mark.style.transform = '';
  copy.style.opacity = 1;
  copy.style.translate = '';
  selectProject(firstProject);
  root.classList.remove('ready');
  root.classList.toggle('opening', !reduced.matches);
  window.scrollTo(0, 0);
  if (linkedStudy()) {
    if (linkedProject() >= 0) selectProject(linkedProject());
    reveal();
    if (reduced.matches) cards[selected].scrollIntoView({ block: 'center' });
    else window.scrollTo(0, root.scrollHeight);
    updateScroll();
    syncStudy();
  } else if (reduced.matches) reveal();
  else writeInitials();
}

canvas.addEventListener('pointermove', event => {
  if (reduced.matches || event.pointerType === 'touch') return;
  const box = canvas.getBoundingClientRect();
  pointer.x = (event.clientX - box.left) * width / box.width;
  pointer.y = (event.clientY - box.top) * height / box.height;
  requestDraw();
});
canvas.addEventListener('pointerleave', () => {
  pointer.x = pointer.y = -500;
  requestDraw();
});
let focusAfterScroll = false;
scrollButton.addEventListener('click', event => {
  focusAfterScroll = event.detail === 0 && progress <= .98;
  scrollTo({ top: progress > .98 ? 0 : root.scrollHeight, behavior: 'smooth' });
});
skipIntro.addEventListener('click', () => {
  cancelAnimationFrame(loading);
  reveal(true);
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && root.classList.contains('opening')) skipIntro.click();
});
replay.addEventListener('click', play);
window.addEventListener('scroll', () => {
  if (!reduced.matches) updateScroll();
}, { passive: true });
window.addEventListener('resize', updateScroll);
images.forEach(image => image.addEventListener('load', requestDraw));
reduced.addEventListener('change', play);
history.scrollRestoration = 'manual';
clearTimeout(window.openingFallback);
play();
