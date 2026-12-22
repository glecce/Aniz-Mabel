import { mountCanvas } from '../visual/canvas.js?v=20261222-2';

const gallery = document.querySelector('.music-gallery');
const touchControls = matchMedia('(any-pointer: coarse), (hover: none)');
const tracks = [...gallery.querySelectorAll('[data-preview]')];
const previewButtons = new Map();
const controls = document.querySelector('.music-player');
const playButton = controls.querySelector('.music-play');
const status = controls.querySelector('.music-preview-status');
const player = new Audio();
player.preload = 'none';
player.volume = .45;
let selected = tracks[0];
let manual = false;
let request = 0;

function previewTitle(track) {
  return track.dataset.previewTitle || track.querySelector('.canvas-caption-title').textContent;
}

function updateControls() {
  const playing = !player.paused;
  playButton.toggleAttribute('data-playing', playing);
  playButton.setAttribute('aria-label', playing ? 'Pause preview' : 'Play preview');
  for (const [track, button] of previewButtons) {
    const active = playing && track === selected;
    track.toggleAttribute('data-preview-playing', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function pausePreview() {
  request++;
  player.pause();
  updateControls();
}

function stopPreview() {
  manual = false;
  pausePreview();
  status.textContent = '';
  player.removeAttribute('src');
  player.load();
}

async function playPreview(track, explicit = false) {
  if (selected !== track) {
    stopPreview();
    selected = track;
  }
  manual = explicit;
  status.textContent = previewTitle(track);
  if (!player.hasAttribute('src')) player.src = track.dataset.preview;
  const version = ++request;
  try {
    const started = player.play();
    updateControls();
    await started;
  } catch (error) {
    if (version !== request) return;
    stopPreview();
    if (error.name !== 'NotAllowedError') status.textContent = 'Preview unavailable.';
  }
}

function togglePreview(track) {
  if (selected === track && !player.paused) pausePreview();
  else playPreview(track, true);
}

function changeTrack(direction) {
  const index = (tracks.indexOf(selected) + direction + tracks.length) % tracks.length;
  playPreview(tracks[index], true);
}

for (const track of tracks) {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'music-preview-toggle';
  toggle.setAttribute('aria-label', `Preview ${previewTitle(track)}`);
  toggle.setAttribute('aria-pressed', 'false');
  toggle.hidden = !touchControls.matches;
  previewButtons.set(track, toggle);
  track.after(toggle);
  toggle.addEventListener('click', () => togglePreview(track));

  // Hover previews must not interrupt a track chosen with the playback controls.
  const endPreview = () => {
    if (!manual && selected === track && player.hasAttribute('src')) stopPreview();
  };
  track.addEventListener('pointerenter', event => {
    if (!manual && toggle.hidden && event.pointerType === 'mouse' && !gallery.hasAttribute('data-dragging')) {
      playPreview(track);
    }
  });
  track.addEventListener('pointerleave', endPreview);
  track.addEventListener('focus', () => {
    if (!manual && toggle.hidden && track.matches(':focus-visible')) playPreview(track);
  });
  track.addEventListener('blur', endPreview);
}

if (selected) {
  controls.hidden = false;
  controls.querySelector('.music-previous').addEventListener('click', () => changeTrack(-1));
  controls.querySelector('.music-next').addEventListener('click', () => changeTrack(1));
  playButton.addEventListener('click', () => togglePreview(selected));
}
touchControls.addEventListener('change', () => {
  stopPreview();
  for (const toggle of previewButtons.values()) toggle.hidden = !touchControls.matches;
});
mountCanvas(gallery, [{}], { centered: true });
gallery.addEventListener('pointerdown', () => {
  // WebKit can restore :focus-visible to the whole gallery after the dialog closes.
  gallery.setAttribute('data-pointer-focus', '');
  if (!manual && player.hasAttribute('src')) stopPreview();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Tab' || event.target === gallery) gallery.removeAttribute('data-pointer-focus');
});
player.addEventListener('pause', updateControls);
player.addEventListener('playing', updateControls);
player.addEventListener('ended', stopPreview);
window.addEventListener('pagehide', stopPreview);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview();
});

const platformDialog = document.querySelector('.music-platforms');
const platformTitle = document.querySelector('#music-platform-title');
const platformLinks = document.querySelector('.music-platform-links');
const services = {
  artist: [
    ['Apple Music', 'https://music.apple.com/artist/banana-cookie/1765607432'],
    ['YouTube', 'https://www.youtube.com/channel/UCQgEEgqKbaVNDq6ii3sdREg'],
    ['Deezer', 'https://www.deezer.com/artist/280020551'],
    ['TIDAL', 'https://tidal.com/browse/artist/50149016'],
  ],
  feel: [
    ['Apple Music', 'https://music.apple.com/album/do-you-still-feel/1777273694?i=1777273698'],
    ['YouTube Music', 'https://music.youtube.com/watch?v=olVv_MXGsvY'],
    ['Amazon Music', 'https://music.amazon.in/albums/B0DLLD9QYB'],
    ['TIDAL', 'https://tidal.com/browse/track/396946091'],
  ],
  bad: [
    ['Apple Music', 'https://music.apple.com/album/bad-bitches/1765897283?i=1765897285'],
    ['YouTube Music', 'https://music.youtube.com/watch?v=4Ji7oTzPFl8'],
    ['Amazon Music', 'https://music.amazon.in/albums/B0DFTY6HVR'],
    ['Deezer', 'https://www.deezer.com/track/2973836641'],
    ['TIDAL', 'https://tidal.com/browse/track/384562156'],
  ],
  lecce: [
    ['Apple Music', 'https://music.apple.com/artist/lecce/1563538225'],
  ],
  canario: [],
  golfinho: [
    ['Apple Music', 'https://music.apple.com/album/golfinho-no-telhado/1565198580?i=1565198584'],
  ],
  ribs: [
    ['Apple Music', 'https://music.apple.com/album/bom-dia-sr-ribs-feat-vilem/1578317075'],
  ],
  bugiganga: [
    ['Apple Music', 'https://music.apple.com/album/bugiganga/1565198580'],
    ['TIDAL', 'https://tidal.com/browse/album/182255195'],
  ],
};

gallery.addEventListener('click', event => {
  const tile = event.target.closest('[data-platforms]');
  if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  stopPreview();
  platformTitle.textContent = tile.querySelector('.canvas-caption-title').textContent;
  const links = [['Spotify', tile.href], ...services[tile.dataset.platforms]];
  platformLinks.replaceChildren(...links.map(([name, href]) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = href;
    link.textContent = name;
    row.append(link);
    return row;
  }));
  platformDialog.showModal();
});
