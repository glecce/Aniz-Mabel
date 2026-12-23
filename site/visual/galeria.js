import { countryAddress, countryLabel, getCountry, loadPhotos } from '../map/countries.js?v=20261120-11';

import { mountCanvas } from './canvas.js?v=20261221-8';

const wall = document.querySelector('.infinite-gallery');
const status = document.querySelector('.wall-status');
const viewer = document.querySelector('.photo-viewer');
const photoTitle = viewer.querySelector('.still-viewer-title');
const photoInfo = viewer.querySelector('.still-viewer-info');
const photoInfoToggle = photoInfo?.querySelector('summary');
const image = document.querySelector('.viewer-image');
const video = document.querySelector('.viewer-video');
const videoDescription = document.querySelector('.viewer-description');
const counter = document.querySelector('.viewer-counter');
const contextData = document.querySelector('.photo-data-context');
const cameraData = document.querySelector('.photo-data-camera');
const isCountryGallery = wall.hasAttribute('data-country-gallery');
const isVideoGallery = wall.hasAttribute('data-video-gallery');
const isSequencesGallery = wall.hasAttribute('data-sequences');
const englishMonth = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });
let viewerPhotos = [];
let active = -1;
let imageVersion = 0;
let viewerOpener = null;

const cameraProperties = [
  ['Camera', 'camera'],
  ['Lens', 'lens'],
  ['ISO', 'iso'],
  ['Shutter', 'shutter'],
  ['Aperture', 'aperture'],
];

function lensFocalRange(lens) {
  const match = lens?.match(/(\d+(?:[.,]\d+)?)(?:(?:\s*mm)?\s*[-–—]\s*(\d+(?:[.,]\d+)?))?\s*mm\b/i);
  if (!match) return '';
  const [, start, end] = match;
  return end ? `${start}-${end}mm` : `${start}mm`;
}

function photoLabel(photo, index, total) {
  if (!isSequencesGallery) return photo.title;
  return `${photo.title} · ${index + 1}/${total}`;
}

function makeCaption(photo, index) {
  const caption = document.createElement('span');
  caption.className = 'canvas-caption';
  caption.id = `canvas-caption-${index}`;
  const title = document.createElement('span');
  title.className = 'canvas-caption-title';
  title.textContent = photo.title;
  caption.append(title);

  const country = getCountry(photo.country)?.name || photo.country;
  const place = [photo.city, isCountryGallery ? null : country].filter(Boolean).join(', ');
  const exposure = [photo.iso && `ISO ${photo.iso}`, photo.shutter, photo.aperture];
  const focalDisplay = lensFocalRange(photo.lens) || photo.focalLength;
  const rows = isVideoGallery ? [[place], [photo.description]] :
    [[place, photoDate(photo.date)?.textContent], [photo.camera, focalDisplay], exposure];
  for (const values of rows) {
    const text = values.filter(Boolean).join(' · ');
    if (!text) continue;
    const line = document.createElement('span');
    line.textContent = text;
    caption.append(line);
  }
  return caption;
}

function makeVideoPreview(photo) {
  const clip = document.createElement('video');
  clip.className = 'canvas-preview';
  clip.setAttribute('aria-hidden', 'true');
  clip.muted = true;
  clip.playsInline = true;
  clip.loop = true;
  clip.preload = 'none';
  clip.src = photo.preview || photo.fallback || photo.src;
  return clip;
}

function watchVideoPreviews() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();

  function update() {
    for (const clip of visible) {
      if (viewer.open || document.hidden || reducedMotion.matches) {
        clip.pause();
        // Keep the first frame visible when automatic motion is disabled.
        if (reducedMotion.matches) clip.preload = 'metadata';
      } else {
        clip.play().catch(() => {}); // The tile still opens the player if autoplay is blocked.
      }
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else {
        visible.delete(target);
        target.pause();
      }
    }
    update();
  });
  wall.querySelectorAll('.canvas-preview').forEach(clip => observer.observe(clip));
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  new MutationObserver(update).observe(viewer, { attributes: true, attributeFilter: ['open'] });
}

function makeTile({ photo, group, position }, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wall-photo';
  button.setAttribute('aria-label', `${isVideoGallery ? 'Play' : 'Enlarge'}: ${photo.alt || photo.title}`);
  if (isVideoGallery) {
    button.append(makeVideoPreview(photo));
    if (photo.width && photo.height) button.style.setProperty('--video-ratio', photo.width / photo.height);
  } else {
    const thumbnail = document.createElement('img');
    thumbnail.src = photo.src;
    thumbnail.draggable = false;
    thumbnail.alt = '';
    if (photo.width && photo.height) {
      thumbnail.width = photo.width;
      thumbnail.height = photo.height;
    }
    thumbnail.loading = index < 12 ? 'eager' : 'lazy';
    thumbnail.decoding = 'async';
    button.append(thumbnail);
  }
  if (!isSequencesGallery) {
    const caption = makeCaption(photo, index);
    button.append(caption);
    button.setAttribute('aria-describedby', caption.id);
  }
  const clearPointerReturn = () => button.removeAttribute('data-pointer-return');
  button.addEventListener('blur', clearPointerReturn);
  button.addEventListener('keydown', clearPointerReturn);
  button.addEventListener('click', event => {
    viewerOpener = { button, fromPointer: event.detail > 0 };
    // Some browsers leave focus on the canvas when a button is clicked.
    button.focus({ preventScroll: true });
    resetTrackpad();
    viewerPhotos = group;
    showPhoto(position);
    viewer.showModal();
  });
  return button;
}

function makeRow(label, value) {
  const row = document.createElement('div');
  const name = document.createElement('dt');
  const content = document.createElement('dd');
  name.textContent = label;
  content.textContent = value;
  row.append(name, content);
  return row;
}

function photoCountry(value) {
  const country = getCountry(value);
  if (!country) return value;
  const label = countryLabel(country);
  if (isCountryGallery) return label;
  const link = document.createElement('a');
  link.href = countryAddress(country);
  link.append(label);
  return link;
}

function photoDate(date) {
  if (!date) return null;
  const [year, , day] = date.split('-');
  const time = document.createElement('time');
  time.dateTime = date;
  time.lang = 'en';
  time.textContent = [day, englishMonth.format(new Date(date)), year].join('/');
  return time;
}

function showPhoto(index) {
  active = (index + viewerPhotos.length) % viewerPhotos.length;
  const photo = viewerPhotos[active];
  const version = ++imageVersion;
  if (isVideoGallery) {
    const source = document.createElement('source');
    source.src = photo.src;
    if (photo.sourceType) source.type = photo.sourceType;
    video.replaceChildren(source);
    if (photo.fallback) {
      const fallback = document.createElement('source');
      fallback.src = photo.fallback;
      video.append(fallback);
    }
    video.setAttribute('aria-label', photo.title);
    if (photo.poster) video.poster = photo.poster;
    else video.removeAttribute('poster');
    videoDescription.textContent = photo.description || '';
    videoDescription.hidden = !photo.description;
    for (const nav of viewer.querySelectorAll('.viewer-nav')) nav.hidden = viewerPhotos.length === 1;
    video.load();
    // If playback is blocked, the native controls remain available.
    video.play().catch(() => {});
  } else {
    photoInfo.open = false;
    photoTitle.textContent = photoLabel(photo, active, viewerPhotos.length);
    image.src = photo.src;
    image.alt = photo.alt || photo.title;
  }
  if (counter) counter.textContent = isVideoGallery && viewerPhotos.length === 1 ? photo.title : `${active + 1} / ${viewerPhotos.length}`;
  const context = [photo.city, photoCountry(photo.country), isVideoGallery ? null : photoDate(photo.date)].filter(Boolean);
  contextData.replaceChildren(...context.map(value => {
    const item = document.createElement('span');
    item.append(value);
    return item;
  }));
  cameraData?.replaceChildren(...cameraProperties.flatMap(([label, key]) => {
    const value = key === 'lens' ? lensFocalRange(photo.lens) : photo[key];
    return value ? [makeRow(label, value)] : [];
  }));

  if (image && photo.full && photo.full !== photo.src) {
    const full = new Image();
    full.fetchPriority = 'high';
    full.onload = () => { if (version === imageVersion) image.src = photo.full; };
    full.src = photo.full;
  }
}

viewer.addEventListener('cancel', event => {
  if (!photoInfo?.open) return;
  event.preventDefault();
  photoInfo.open = false;
  photoInfoToggle.focus();
});

let swipeStart = null;
image?.addEventListener('touchstart', event => {
  swipeStart = event.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1.01
    ? event.touches[0]
    : null;
}, { passive: true });

image?.addEventListener('touchend', event => {
  const start = swipeStart;
  swipeStart = null;
  const end = event.changedTouches[0];
  if (!start || !end || end.identifier !== start.identifier || event.touches.length) return;
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    showPhoto(active + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

image?.addEventListener('touchcancel', () => { swipeStart = null; });
let lastHorizontalWheel = -Infinity;
let wheelDistance = 0;
let wheelNavigated = false;

function resetTrackpad() {
  lastHorizontalWheel = -Infinity;
  wheelDistance = 0;
  wheelNavigated = false;
}

viewer.addEventListener('wheel', event => {
  if (!image || !viewer.open || event.ctrlKey) return;
  const { deltaX, deltaY, timeStamp } = event;
  if (Math.abs(deltaX) <= Math.abs(deltaY) * 1.15) return;

  event.preventDefault();
  // Ignore momentum until the trackpad has been quiet long enough for a new gesture.
  if (timeStamp - lastHorizontalWheel > 140) resetTrackpad();
  lastHorizontalWheel = timeStamp;
  if (wheelNavigated) return;

  const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewer.clientWidth : 1;
  wheelDistance += deltaX * multiplier;
  if (Math.abs(wheelDistance) >= 15) {
    wheelNavigated = true;
    showPhoto(active + (wheelDistance > 0 ? 1 : -1));
  }
}, { passive: false });

document.querySelector('.viewer-prev')?.addEventListener('click', () => showPhoto(active - 1));
document.querySelector('.viewer-next')?.addEventListener('click', () => showPhoto(active + 1));
viewer.addEventListener('keydown', event => {
  if (event.target === video || viewerPhotos.length < 2) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showPhoto(active + (event.key === 'ArrowLeft' ? -1 : 1));
});
viewer.addEventListener('close', () => {
  if (viewer.open) return;
  const opener = viewerOpener;
  viewerOpener = null;
  if (opener?.button.isConnected) {
    const { button, fromPointer } = opener;
    button.toggleAttribute('data-pointer-return', fromPointer);
    if (document.activeElement !== button) button.focus({ preventScroll: true });
  }
  if (photoInfo) photoInfo.open = false;
  swipeStart = null;
  ++imageVersion;
  image?.removeAttribute('src');
  if (video) {
    video.pause();
    video.replaceChildren();
    video.removeAttribute('poster');
    video.load();
  }
});

export function renderGallery(items) {
  // Keep the canvas order independent of the viewer's per-sequence navigation.
  const groups = new Map();
  const entries = items.map(photo => {
    const key = photo.sequence || null;
    if (!groups.has(key)) groups.set(key, []);
    const group = groups.get(key);
    const position = group.length;
    group.push(photo);
    return { photo, group, position };
  });
  wall.replaceChildren(...entries.map(makeTile));
}

async function loadVideos() {
  const response = await fetch('/visual/trabalhos.json');
  if (!response.ok) throw new Error('Video catalog unavailable.');
  const catalog = await response.json();
  return catalog.video.filter(item => item.type !== 'image');
}

async function loadGallery() {
  if (isVideoGallery) return loadVideos();
  const catalog = await loadPhotos();
  if (isSequencesGallery) return catalog.filter(photo => photo.sequence);
  return catalog.filter(photo => !photo.sequence && photo.wall !== false);
}

if (!isCountryGallery) {
  const label = isVideoGallery ? 'Videos' : isSequencesGallery ? 'Sequences' : 'Photographs';
  try {
    const items = await loadGallery();
    const shortcut = wall.querySelector('.sequences-tile');
    const intro = wall.querySelector('.sequence-intro');
    const layout = [...items];
    renderGallery(items);
    if (isVideoGallery) watchVideoPreviews();
    if (intro) {
      const text = document.getElementById(intro.getAttribute('aria-controls'));
      intro.addEventListener('click', () => {
        text.showModal();
        text.querySelector('article').scrollTop = 0;
      });
      wall.prepend(intro);
      layout.unshift({ intrinsicSize: true });
    }
    if (shortcut) {
      // Include the shortcut in the canvas, outside the viewer's photo navigation.
      const index = intro ? layout.length : Math.min(layout.length, wall.clientWidth < 600 ? 4 : 7);
      wall.insertBefore(shortcut, wall.children[index] ?? null);
      layout.splice(index, 0, { intrinsicSize: true });
    }
    if (layout.length) mountCanvas(wall, layout, {
      centered: isVideoGallery && layout.length === 1,
      portfolio: !items.length,
    });
    else status.textContent = `${label} coming soon.`;
  } catch (error) {
    status.textContent = `Could not load ${label.toLowerCase()}.`;
    console.error(error);
  }
}
