const wall = document.querySelector('.wall');
const status = document.querySelector('.wall-status');
const viewer = document.querySelector('.viewer');
const media = viewer.querySelector('.media');
const viewerStatus = viewer.querySelector('.viewer-status');
const detail = viewer.querySelector('.work-detail');
const camera = viewer.querySelector('.camera');
const title = viewer.querySelector('#work-title');
const counter = viewer.querySelector('.counter');
const prev = viewer.querySelector('.prev');
const next = viewer.querySelector('.next');
const close = viewer.querySelector('.close');
const finishes = ['black', 'oak', 'walnut', 'bronze'];
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
const number = n => String(n).padStart(2, '0');
let items = [];
let active = -1;
let trigger;

async function readCatalog(name) {
  const response = await fetch(new URL(name, import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw new Error('Catalog unavailable');
  return response.json();
}

function frame(work, index) {
  const panel = document.createElement('li');
  panel.className = 'work';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'frame';
  button.dataset.finish = work.frame ?? finishes[index % finishes.length];
  button.setAttribute('aria-label', (work.type === 'video' ? 'Watch ' : 'View ') + work.title);
  const mat = document.createElement('span');
  mat.className = 'mat';
  const aperture = document.createElement('span');
  aperture.className = 'aperture';
  const image = new Image();
  image.alt = '';
  image.width = work.width ?? (work.type === 'video' ? 1280 : 640);
  image.height = work.height ?? (work.type === 'video' ? 720 : 480);
  image.decoding = index < 3 ? "sync" : "async";
  image.loading = index < 3 ? 'eager' : 'lazy';
  if (index === 1) image.fetchPriority = 'high';
  image.src = work.type === 'video' ? work.poster : work.src;
  image.addEventListener('error', () => {
    image.remove();
    aperture.style.aspectRatio = work.width && work.height ? work.width + ' / ' + work.height : '4 / 3';
  }, { once: true });
  aperture.append(image);
  if (work.type === 'video') {
    const badge = document.createElement('span');
    badge.className = 'film-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = '▶ Film';
    aperture.append(badge);
  }
  mat.append(aperture);
  button.append(mat);
  panel.append(button);
  button.addEventListener('click', () => {
    trigger = button;
    show(index);
  });
  return panel;
}

function stopMedia() {
  const video = media.querySelector('video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  media.replaceChildren();
}

function setError(text) {
  viewerStatus.textContent = text;
  viewerStatus.hidden = !text;
}

function show(index) {
  if (index < 0 || index >= items.length) return;
  const work = items[index];
  const oldNav = viewer.contains(document.activeElement) ? document.activeElement : null;
  active = index;
  stopMedia();
  setError('');
  title.textContent = work.title;
  let date;
  if (work.date) {
    const timestamp = new Date(work.date + 'T00:00:00Z');
    if (!Number.isNaN(+timestamp)) date = dateFormat.format(timestamp);
  }
  detail.textContent = [[work.city, work.country].filter(Boolean).join(', '), date, work.description].filter(Boolean).join(' · ');
  detail.hidden = !detail.textContent;
  camera.textContent = [work.camera, work.lens, work.iso && 'ISO ' + work.iso, work.shutter, work.aperture].filter(Boolean).join(' · ');
  camera.hidden = !camera.textContent;
  counter.textContent = number(index + 1) + ' / ' + number(items.length);
  prev.disabled = index === 0;
  next.disabled = index === items.length - 1;
  if (work.type === 'video') {
    const player = document.createElement('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'metadata';
    player.poster = work.poster;
    player.setAttribute('aria-label', work.title);
    if (work.captions) {
      const track = document.createElement('track');
      track.kind = 'captions';
      track.label = work.captionLabel ?? 'Captions';
      track.srclang = work.captionLanguage ?? 'en';
      track.src = work.captions;
      player.append(track);
    }
    player.addEventListener('error', () => {
      if (media.contains(player)) setError('This film could not be played. Try again later.');
    }, { once: true });
    player.src = work.src;
    media.append(player);
  } else {
    const image = new Image();
    image.alt = work.alt || work.title;
    image.addEventListener('error', () => {
      if (!media.contains(image)) return;
      if (image.dataset.fallback || !work.full || work.full === work.src) setError('This photograph could not be loaded.');
      else {
        image.dataset.fallback = 'true';
        image.src = work.src;
      }
    });
    image.src = work.full || work.src;
    media.append(image);
  }
  if (!viewer.open) viewer.showModal();
  else if (oldNav?.disabled) (oldNav === prev ? next : prev).focus();
}

prev.addEventListener('click', () => show(active - 1));
next.addEventListener('click', () => show(active + 1));
viewer.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('video')) return;
  if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    show(active + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  stopMedia();
  (trigger || wall.querySelector('.frame'))?.focus({ preventScroll: true });
  trigger = null;
});
close.addEventListener('click', () => setError(''));

try {
  const [selection, photos] = await Promise.all([readCatalog('parede.json'), readCatalog('fotos.json')]);
  const byId = new Map(photos.map(photo => [photo.id, photo]));
  items = selection.map(entry => entry.photo
    ? byId.has(entry.photo) && { ...byId.get(entry.photo), frame: entry.frame }
    : { ...entry, type: 'video' }).filter(Boolean);
  wall.replaceChildren(...items.map(frame));
  status.textContent = items.length ? '' : 'Nothing is hung on the wall yet.';
  status.hidden = Boolean(items.length);
  const workId = new URLSearchParams(location.search).get('work');
  const index = items.findIndex(item => item.id === workId && workId !== null);
  if (index !== -1) show(index);
} catch (error) {
  status.textContent = 'The gallery wall could not be loaded. Please try again.';
  console.error(error);
}
