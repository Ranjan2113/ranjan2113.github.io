const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const navLinks = [...document.querySelectorAll('nav a')];
const sections = navLinks.map(link => document.querySelector(link.hash));
const marker = document.querySelector('#marker');
const progressBar = document.querySelector('#progress');
const contact = document.querySelector('#contact');
const preview = document.querySelector('#preview');
const words = [];
const clamp = n => Math.max(0, Math.min(1, n));

for (const paragraph of document.querySelectorAll('#about p')) {
  const tokens = paragraph.textContent.split(/(\s+)/);
  paragraph.replaceChildren(...tokens.map(token => {
    if (!token.trim()) return token;
    const word = document.createElement('span');
    word.textContent = token;
    words.push(word);
    return word;
  }));
}

let activeLink;
let frame;
function draw() {
  frame = 0;
  const limit = document.documentElement.scrollHeight - innerHeight;
  const tops = sections.map(section => section.getBoundingClientRect().top);
  const atEnd = scrollY >= limit - 2;
  const index = atEnd ? sections.length - 1 :
    Math.max(0, tops.findLastIndex(top => top <= Math.max(110, innerHeight * .34)));
  const link = navLinks[index];
  if (activeLink !== link) {
    activeLink?.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'location');
    activeLink = link;
  }
  marker.style.width = link.offsetWidth + 'px';
  marker.style.transform = 'translateX(' + link.offsetLeft + 'px)';
  progressBar.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, limit)) + ')';
  if (reduced.matches) return;

  const start = innerHeight * .85;
  const end = Math.min(innerHeight * .42, 150);
  const position = clamp((start - tops[1]) / (start - end)) * (words.length + 3);
  words.forEach((word, i) => {
    const level = clamp((position - i) / 3).toFixed(2);
    if (word.dataset.level !== level) {
      word.dataset.level = level;
      word.style.setProperty('--light', level * 100 + '%');
    }
  });
  const reveal = atEnd ? 1 : clamp((innerHeight - tops[3]) / Math.min(innerHeight * .44, contact.offsetHeight * .85));
  contact.style.setProperty('--arrival', reveal);
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
new ResizeObserver(schedule).observe(document.body);
reduced.addEventListener('change', schedule);
draw();

const floating = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 821px) and (prefers-reduced-motion: no-preference)');
const visuals = new Map();
for (const visual of [...preview.children]) {
  const row = document.getElementById(visual.dataset.for);
  visuals.set(row, visual);
  const thumbnail = document.createElement('div');
  thumbnail.className = 'thumbnail';
  thumbnail.setAttribute('aria-hidden', 'true');
  row.append(thumbnail);
  function placeVisual() {
    delete preview.dataset.show;
    visual.hidden = false;
    (floating.matches ? preview : thumbnail).append(visual);
  }
  floating.addEventListener('change', placeVisual);
  placeVisual();
}

// Scrolling can change the hovered row without firing a pointermove.
let pointer;
function updatePreview(row) {
  const visual = visuals.get(row);
  if (!visual || !floating.matches || !pointer) {
    delete preview.dataset.show;
    return;
  }
  if (preview.dataset.show !== visual.dataset.for) {
    preview.dataset.show = visual.dataset.for;
    for (const item of preview.children) item.hidden = item !== visual;
  }
  const width = preview.offsetWidth;
  const height = preview.offsetHeight;
  const x = Math.min(innerWidth - width - 24, Math.max(24, pointer.x - width / 2));
  const y = pointer.y > height + 115 ? pointer.y - height - 38 : pointer.y + 42;
  preview.style.translate = x + 'px ' + Math.min(y, innerHeight - height - 8) + 'px';
}
function clearPreview() {
  pointer = null;
  delete preview.dataset.show;
}
document.addEventListener('pointermove', event => {
  if (!floating.matches || event.pointerType === 'touch') return;
  pointer = { x: event.clientX, y: event.clientY };
  updatePreview(event.target.closest('#work-list a'));
});
document.documentElement.addEventListener('pointerleave', clearPreview);
window.addEventListener('blur', clearPreview);
floating.addEventListener('change', clearPreview);
function refreshPreview() {
  if (pointer) updatePreview(document.elementFromPoint(pointer.x, pointer.y)?.closest('#work-list a'));
}
window.addEventListener('scroll', refreshPreview, { passive: true });
window.addEventListener('resize', refreshPreview);
for (const button of document.querySelectorAll('.social a, #copy-email, .document')) {
  button.addEventListener('pointermove', event => {
    if (!fine.matches || reduced.matches) return;
    const rect = button.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    button.style.transform = button.matches('.document')
      ? 'perspective(850px) rotateX(' + (-10*y) + 'deg) rotateY(' + (12*x) + 'deg)'
      : 'translate(' + (14*x) + 'px,' + (10*y) + 'px)';
  });
  button.addEventListener('pointerleave', () => button.style.transform = '');
}
